<?php

defined('ABSPATH') || exit;

final class Bagged_Assistant_Fields {
    public array $fields = [];
    public array $choices = [];
    private array $writers = [];

    public function options(string $name, array $choices): void {
        $this->choices[$name] = [];
        foreach (array_slice($choices, 0, 60, true) as $value => $label) {
            $this->choices[$name][] = ['value' => (string) $value, 'label' => self::plain($label, 120)];
        }
    }

    public static function plain(string $html, int $limit = 280): string {
        $separated = preg_replace('/<\/?(?:p|br|li|h[1-6])\b[^>]*>/i', ' ', $html) ?? $html;
        $plain = html_entity_decode(wp_strip_all_tags($separated), ENT_QUOTES, 'UTF-8');
        return wp_html_excerpt(trim(preg_replace('/\s+/u', ' ', $plain) ?? ''), $limit, '');
    }

    public function add(string $id, string $label, string $type, string $current, ?string $options, string $editor, ?string $screen, ?callable $write = null): void {
        if (count($this->fields) >= 235 || !$screen) {
            return;
        }
        $label = self::plain($label, 150);
        $current = self::plain($current);
        $this->fields[$id] = compact('id', 'label', 'type', 'current', 'options', 'editor', 'screen');
        $this->writers[$id] = $write;
    }

    public function edit(array $edits): array {
        $checked = [];
        if (!$edits || count($edits) > 6) {
            throw new InvalidArgumentException('Choose between one and six changes to apply.');
        }
        foreach ($edits as $edit) {
            $id = $edit['id'] ?? null;
            $value = $edit['value'] ?? null;
            if (!is_string($id) || !isset($this->writers[$id]) || isset($checked[$id]) || !is_string($value)) {
                throw new InvalidArgumentException('One of those fields has changed. Ask me to prepare the edits again.');
            }
            $field = $this->fields[$id];
            $checked[$id] = $this->normalize($value, $field);
        }
        $saved = [];
        foreach ($checked as $id => $value) {
            try {
                if (!(($this->writers[$id])($value))) {
                    throw new RuntimeException('WordPress did not save the value.');
                }
                $saved[] = $id;
            } catch (Throwable $error) {
                error_log('[Bagged assistant] WordPress write failed for ' . $id);
                return ['saved' => $saved, 'failed' => $id];
            }
        }
        return ['saved' => $saved, 'failed' => null];
    }

    private function normalize(string $value, array $field): string {
        $value = trim($value);
        $type = $field['type'];
        if (strlen($value) > ($type === 'copy' ? 6400 : 650) || str_contains($value, "\0")) {
            throw new InvalidArgumentException('One of the proposed values is too long.');
        }
        if ($field['options'] !== null) {
            if (in_array($value, array_column($this->choices[$field['options']], 'value'), true)) {
                return $value;
            }
        } elseif ($type === 'usd' && preg_match('/^\d{1,5}(?:\.\d{1,2})?$/D', $value)) {
            return 'US$' . number_format((float) $value, 2, '.', '');
        } elseif ($type === 'position' && preg_match('/^[1-9]\d?$/D', $value)) {
            return $value;
        } elseif ($type === 'url' && !preg_match('/[\s<>\\\\]/u', $value)) {
            if (preg_match('~^/(?!/)~', $value) || preg_match('~^https?://[^/?#]+~i', $value)) {
                $url = esc_url_raw($value, ['http', 'https']);
                if ($url !== '') return $url;
            }
        } elseif (in_array($type, ['text', 'copy', 'draft'], true) && !preg_match('/<\/?[a-z!]/i', $value)) {
            $clean = $type === 'copy' ? sanitize_textarea_field($value) : sanitize_text_field($value);
            if ($clean !== '' || $type === 'copy') {
                return $clean;
            }
        }
        throw new InvalidArgumentException('A proposed value does not match the choices or format for its WordPress field.');
    }
}

function bagged_assistant_screen(string $kind, string $field, int $id = 0, array $extra = []): ?string {
    return bagged_workspace_inspect(compact('kind', 'field', 'id') + $extra);
}

function bagged_assistant_update_post(int $id, array $values): bool {
    return !is_wp_error(wp_update_post(wp_slash(['ID' => $id] + $values), true));
}

function bagged_assistant_catalog(): Bagged_Assistant_Fields {
    $catalog = new Bagged_Assistant_Fields();
    $catalog->options('status', ['draft' => 'Draft', 'publish' => 'Published']);
    $media = [0 => 'No image'];
    foreach (get_posts(['post_type' => 'attachment', 'post_status' => 'inherit', 'post_mime_type' => 'image', 'numberposts' => 45]) as $photo) {
        if (current_user_can('edit_post', $photo->ID)) {
            $media[$photo->ID] = $photo->post_title ?: wp_basename(get_attached_file($photo->ID) ?: 'Image');
        }
    }
    $catalog->options('media', $media);
    $catalog->options('photos', array_diff_key($media, [0 => true]));
    $page_posts = bagged_workspace_posts('page', ['publish', 'draft', 'pending']);
    // Keep existing storefront controls discoverable when optional drafts fill the catalog.
    usort($page_posts, static fn (WP_Post $first, WP_Post $second): int =>
        ($second->post_status === 'publish') <=> ($first->post_status === 'publish'));
    $posts = array_merge($page_posts, bagged_workspace_posts('food_special', ['publish', 'draft', 'pending']));
    $pages = [];
    foreach ($posts as $post) {
        if ($post->post_type === 'page' && $post->post_status === 'publish' && current_user_can('edit_post', $post->ID)) {
            $pages[$post->ID] = $post->post_title ?: 'Untitled page';
        }
    }
    $catalog->options('pages', $pages);
    if (current_user_can('manage_options')) {
        foreach (['title' => ['Site name', 'blogname'], 'tagline' => ['Site tagline', 'blogdescription']] as $field => [$label, $option]) {
            $catalog->add("site.$field", $label, $field === 'tagline' ? 'copy' : 'text', (string) get_option($option), null,
                'WordPress · Site identity', bagged_assistant_screen('identity', $field),
                static fn (string $value): bool => update_option($option, $value) || get_option($option) === $value);
        }
        if ($pages) {
            $front = (int) get_option('page_on_front');
            $catalog->add('site.homepage', 'Static homepage', 'choice', $pages[$front] ?? 'No page selected', 'pages', 'WordPress · Reading',
                bagged_assistant_screen('settings', 'homepage'), static function (string $value): bool {
                    update_option('page_on_front', (int) $value);
                    update_option('show_on_front', 'page');
                    return (int) get_option('page_on_front') === (int) $value && get_option('show_on_front') === 'page';
                });
        }
    }
    if (current_user_can('customize')) {
        $catalog->add('site.logo', 'Site logo', 'image', $media[(int) get_theme_mod('custom_logo')] ?? 'Current image', 'media',
            'WordPress · Site identity', bagged_assistant_screen('identity', 'logo'), static function (string $value): bool {
                set_theme_mod('custom_logo', (int) $value);
                return (int) get_theme_mod('custom_logo') === (int) $value;
            });
        $design_controls = function_exists('food_site_design_controls') ? food_site_design_controls() : [];
        foreach ($design_controls as $field => [$label, $labels]) {
            $catalog->options($field, $labels);
            $catalog->add("design.$field", $label, 'choice', $labels[food_site_design()[$field]], $field, 'WordPress · Storefront design',
                bagged_assistant_screen('design', $field === 'type' ? 'fonts' : $field), static function (string $value) use ($field): bool {
                    $design = food_site_design();
                    $design[$field] = $value;
                    set_theme_mod('bagged_storefront_design', $design);
                    return food_site_design()[$field] === $value;
                });
        }
    }
    foreach ([
        'media' => ['Upload a photo or manage the Media Library', '/wp-admin/upload.php', 'upload_files'],
        'pages' => ['Manage, delete or duplicate pages', '/wp-admin/edit.php?post_type=page', 'edit_pages'],
        'patterns' => ['Restaurant patterns and starter kit', '/wp-admin/themes.php?page=bagged-restaurant-starter', 'edit_pages'],
        'specials' => ['Manage Specials and offers', '/wp-admin/edit.php?post_type=food_special', 'edit_posts'],
        'navigation' => ['Manage navigation links, nesting and menus', '/wp-admin/nav-menus.php', 'edit_theme_options'],
        'settings' => ['General WordPress settings', '/wp-admin/options-general.php', 'manage_options'],
    ] as $key => [$label, $screen, $capability]) {
        if (current_user_can($capability)) {
            $catalog->add("guide.$key", $label, 'guide', '', null, 'WordPress', $screen);
        }
    }
    bagged_assistant_add_drafts($catalog);
    bagged_assistant_add_navigation($catalog, $pages);
    foreach ($posts as $post) {
        if (current_user_can('edit_post', $post->ID)) {
            bagged_assistant_add_post($catalog, $post, $media);
        }
    }
    return $catalog;
}

function bagged_assistant_add_drafts(Bagged_Assistant_Fields $catalog): void {
    if (!current_user_can('edit_pages')) {
        return;
    }
    $templates = ['page' => 'Blank page', 'special' => 'Special']
        + (function_exists('food_site_starter_templates') ? food_site_starter_templates() : []);
    foreach ($templates as $key => $label) {
        $screen = $key === 'special' ? '/wp-admin/post-new.php?post_type=food_special' : bagged_assistant_screen('new-page', 'title');
        $catalog->add("new.$key", "Create $label draft (value is the title)", 'draft', 'New draft', null, 'WordPress · Add New', $screen,
            static function (string $value) use ($key): bool {
                $type = $key === 'special' ? 'food_special' : 'page';
                $pattern = in_array($key, ['page', 'special'], true) ? null
                    : WP_Block_Patterns_Registry::get_instance()->get_registered("food-site/$key");
                $existing = get_posts(['post_type' => $type, 'post_status' => ['draft', 'pending', 'publish'], 'title' => $value, 'numberposts' => 1]);
                if ($existing) {
                    return false;
                }
                $result = wp_insert_post(wp_slash(['post_type' => $type, 'post_title' => $value,
                    'post_content' => $pattern['content'] ?? '', 'post_status' => 'draft']), true);
                return $result && !is_wp_error($result);
            });
    }
    if (get_option('bagged_starter') === 'scratch' && current_user_can('edit_pages') &&
        function_exists('food_site_starter_existing_page') && !food_site_starter_existing_page('home', 'Home')) {
        $catalog->add('new.home-intro', 'Create a Home draft with this welcome heading', 'text', 'New draft', null,
            'WordPress · Home template', bagged_assistant_screen('new-page', 'title'), static function (string $value): bool {
                if (!current_user_can('edit_pages') || food_site_starter_existing_page('home', 'Home')) return false;
                $pattern = WP_Block_Patterns_Registry::get_instance()->get_registered('food-site/home');
                $content = str_replace('>Introduce your business</h1>', '>' . esc_html($value) . '</h1>', $pattern['content'] ?? '', $replaced);
                if ($replaced !== 1) return false;
                $id = wp_insert_post(wp_slash([
                    'post_type' => 'page', 'post_title' => 'Home', 'post_status' => 'draft', 'post_content' => $content,
                    'meta_input' => ['_bagged_starter_pattern' => 'home'],
                ]), true);
                return is_int($id) && $id > 0;
            });
    }
}

function bagged_assistant_add_navigation(Bagged_Assistant_Fields $catalog, array $pages): void {
    if (!current_user_can('edit_theme_options')) {
        return;
    }
    $primary = (int) (get_nav_menu_locations()['primary'] ?? 0);
    $editor = 'WordPress · Navigation';
    if ($pages) {
        $catalog->add('nav.add', 'Add a published page to primary navigation', 'choice', 'New link', 'pages', $editor,
            bagged_assistant_screen('navigation', 'navigation'), static function (string $value) use ($primary): bool {
                $menu = $primary ?: wp_create_nav_menu('Primary navigation');
                if (!$menu || is_wp_error($menu)) {
                    return false;
                }
                foreach (wp_get_nav_menu_items($menu) ?: [] as $item) {
                    if ($item->object === 'page' && (int) $item->object_id === (int) $value) {
                        return false;
                    }
                }
                $item = wp_update_nav_menu_item($menu, 0, [
                    'menu-item-object' => 'page', 'menu-item-object-id' => (int) $value,
                    'menu-item-type' => 'post_type', 'menu-item-status' => 'publish',
                ]);
                if (is_wp_error($item)) {
                    return false;
                }
                set_theme_mod('nav_menu_locations', ['primary' => (int) $menu] + get_nav_menu_locations());
                return (bool) $item;
            });
    }
    foreach ($primary ? (wp_get_nav_menu_items($primary) ?: []) : [] as $item) {
        $id = (int) $item->ID;
        $screen = bagged_assistant_screen('navigation', 'navigation', $id);
        $label = $item->title ?: 'Untitled link';
        $catalog->add("nav.$id.label", "Navigation link $label label", 'text', $label, null, $editor, $screen,
            static fn (string $value): bool => bagged_assistant_update_post($id, ['post_title' => $value]));
        $catalog->add("nav.$id.position", "Navigation link $label position", 'position', (string) $item->menu_order, null, $editor, $screen,
            static function (string $value) use ($id, $primary): bool {
                $ordered = array_map(static fn ($entry): int => (int) $entry->ID, wp_get_nav_menu_items($primary) ?: []);
                $ordered = array_values(array_diff($ordered, [$id]));
                array_splice($ordered, (int) $value - 1, 0, $id);
                foreach ($ordered as $index => $item_id) {
                    if (!bagged_assistant_update_post($item_id, ['menu_order' => $index + 1])) {
                        return false;
                    }
                }
                return true;
            });
        if ($item->type === 'custom') {
            $catalog->add("nav.$id.url", "Navigation link $label destination", 'url', $item->url, null, $editor, $screen,
                static fn (string $value): bool => (bool) update_post_meta($id, '_menu_item_url', $value) || get_post_meta($id, '_menu_item_url', true) === $value);
        }
    }
}

function bagged_assistant_add_post(Bagged_Assistant_Fields $catalog, WP_Post $post, array $media): void {
    $id = $post->ID;
    $title = ($post->post_title ?: 'Untitled') . ($post->post_type === 'food_special' ? ' Special' : ' page');
    $editor = 'WordPress · Block editor';
    $fields = ['title' => ['page title', 'text', 'post_title'], 'excerpt' => ['excerpt', 'copy', 'post_excerpt']];
    foreach ($fields as $field => [$label, $type, $key]) {
        $catalog->add("post.$id.$field", "$title · $label", $type, $post->$key, null, $editor, bagged_assistant_screen('post', $field, $id),
            static fn (string $value): bool => bagged_assistant_update_post($id, [$key => $value]));
    }
    if (current_user_can($post->post_type === 'page' ? 'publish_pages' : 'publish_posts')) {
        $catalog->add("post.$id.status", "$title · publication status", 'choice', $post->post_status, 'status', $editor,
            bagged_assistant_screen('post', 'content', $id), static fn (string $value): bool => bagged_assistant_update_post($id, ['post_status' => $value]));
    }
    $featured = get_post_thumbnail_id($id);
    $catalog->add("post.$id.featured", "$title · featured image", 'image', $media[(int) $featured] ?? 'Current image', 'media', $editor,
        bagged_assistant_screen('post', 'featured-image', $id), static function (string $value) use ($id): bool {
            if ((int) $value) {
                set_post_thumbnail($id, (int) $value);
            } else {
                delete_post_thumbnail($id);
            }
            return (int) get_post_thumbnail_id($id) === (int) $value;
        });
    $document = did_action('elementor/loaded') ? \Elementor\Plugin::$instance->documents->get($id) : null;
    if ($document?->is_built_with_elementor()) {
        bagged_assistant_widgets($catalog, $id, $title, $document->get_elements_data(), $media);
    } elseif (has_blocks($post->post_content)) {
        bagged_assistant_blocks($catalog, $id, $title, parse_blocks($post->post_content), $media);
    } elseif (!preg_match('~<(?!/?(?:p|br)\b)|\[[a-z][\w-]*~i', $post->post_content)) {
        $catalog->add("post.$id.body", "$title · body text", 'copy', $post->post_content, null, $editor,
            bagged_assistant_screen('post', 'content', $id), static function (string $value) use ($id): bool {
                $blocks = [];
                foreach (explode("\n", $value) as $paragraph) {
                    $blocks[] = '<!-- wp:paragraph --><p>' . esc_html($paragraph) . '</p><!-- /wp:paragraph -->';
                }
                return bagged_assistant_update_post($id, ['post_content' => implode("\n\n", $blocks)]);
            });
    }
}

function bagged_assistant_widgets(Bagged_Assistant_Fields $catalog, int $post, string $title, array $elements, array $media, string $section = ''): void {
    foreach ($elements as $element) {
        $settings = $element['settings'] ?? [];
        $classes = (string) ($settings['_css_classes'] ?? $settings['css_classes'] ?? '');
        $widget = $element['id'] ?? '';
        $kind = $element['widgetType'] ?? '';
        $children = $element['elements'] ?? [];
        $context = $section;
        if (str_contains($classes, 'bagged-hero')) {
            $context = 'Hero';
        } elseif (str_contains($classes, 'bagged-menu-item') || str_contains($classes, 'bagged-visit-grid') || str_contains($classes, 'bagged-card')) {
            $context = Bagged_Assistant_Fields::plain((string) ($children[0]['settings']['title'] ?? $section), 70);
        }
        $controls = match ($kind) {
            'heading' => ['title' => [str_contains($classes, 'bagged-eyebrow') ? 'eyebrow' : 'heading', 'text', 'title']],
            'text-editor' => ['editor' => [
                str_contains($classes, 'bagged-price') ? 'price' : ($context === 'Hours' ? 'opening hours' : 'text'),
                str_contains($classes, 'bagged-price') ? 'usd' : 'copy',
                str_contains($classes, 'bagged-price') ? 'price' : 'content',
            ]],
            'button' => ['text' => ['button label', 'text', 'button'], 'link' => ['button link', 'url', 'link']],
            'image' => ['image' => ['photo', 'image', 'image']],
            default => [],
        };
        if (is_string($widget) && preg_match('/^[0-9a-f]{3,32}$/iD', $widget)) {
            foreach ($controls as $setting => [$label, $type, $field]) {
                if (isset($settings['__dynamic__'][$setting]) || str_contains($classes, 'bagged-jump-links')) {
                    continue;
                }
                $value = $settings[$setting] ?? '';
                $label = implode(' · ', array_filter([$title, $context, $label]));
                $display = match ($type) {
                    'image' => $media[(int) ($value['id'] ?? 0)] ?? 'Current image',
                    'url' => (string) ($value['url'] ?? ''),
                    default => is_string($value) ? $value : '',
                };
                $catalog->add("widget.$post.$widget.$setting", $label, $type, $display, $type === 'image' ? 'media' : null,
                    'Elementor', bagged_assistant_screen('post', $field, $post, ['widget' => $widget]),
                    static function (string $value) use ($post, $widget, $setting, $type): bool {
                        $document = \Elementor\Plugin::$instance->documents->get($post);
                        $elements = $document->get_elements_data();
                        if (!bagged_assistant_widget_edit($elements, $widget, $setting, $type, $value)) {
                            return false;
                        }
                        return $document->save(['elements' => $elements]);
                    });
            }
        }
        if ($children) {
            bagged_assistant_widgets($catalog, $post, $title, $children, $media, $context);
        }
    }
}

function bagged_assistant_image(int $id): array {
    return ['id' => $id, 'url' => $id ? (wp_get_attachment_url($id) ?: '') : ''];
}

function bagged_assistant_paragraphs(string $value): string {
    return implode('', array_map(static fn (string $line): string => '<p>' . esc_html($line) . '</p>', explode("\n", $value)));
}

function bagged_assistant_widget_edit(array &$elements, string $widget, string $setting, string $type, string $value): bool {
    foreach ($elements as &$element) {
        if (($element['id'] ?? '') === $widget) {
            $settings = &$element['settings'];
            if (isset($settings['__dynamic__'][$setting])) {
                return false;
            }
            $settings[$setting] = match ($type) {
                'image' => bagged_assistant_image((int) $value),
                'url' => ['url' => $value] + (is_array($settings[$setting] ?? null) ? $settings[$setting] : []),
                'copy', 'usd' => bagged_assistant_paragraphs($value),
                default => esc_html($value),
            };
            return true;
        }
        if (!empty($element['elements']) && bagged_assistant_widget_edit($element['elements'], $widget, $setting, $type, $value)) {
            return true;
        }
    }
    return false;
}

function bagged_assistant_blocks(Bagged_Assistant_Fields $catalog, int $post, string $title, array $blocks, array $media, array $ancestry = []): void {
    foreach ($blocks as $index => $block) {
        $path = [...$ancestry, $index];
        $name = $block['blockName'];
        $content = $block['innerHTML'];
        $fields = match ($name) {
            'core/heading' => ['heading' => ['heading', 'text', $content]],
            'core/paragraph' => ['text' => ['paragraph', 'copy', $content]],
            'core/list-item' => $block['innerBlocks'] ? [] : ['text' => ['list item', 'copy', $content]],
            'core/button' => [
                'label' => ['button label', 'text', $content],
                'url' => ['button link', 'url', bagged_assistant_html_attribute($content, 'A', 'href')],
            ],
            'core/image' => ['image' => ['photo', 'image', $media[(int) ($block['attrs']['id'] ?? 0)] ?? 'Current image']],
            default => [],
        };
        foreach ($fields as $field => [$label, $type, $value]) {
            $target = implode('.', $path);
            $catalog->add("block.$post.$target.$field", "$title · $label " . ($index + 1), $type, $value, $type === 'image' ? 'photos' : null,
                'WordPress · Block editor', bagged_assistant_screen('post', 'block', $post, ['block' => $target]),
                static function (string $value) use ($post, $path, $field, $name): bool {
                    $current = get_post($post);
                    $blocks = parse_blocks($current->post_content);
                    if (!bagged_assistant_block_edit($blocks, $path, $field, $name, $value)) {
                        return false;
                    }
                    return bagged_assistant_update_post($post, ['post_content' => serialize_blocks($blocks)]);
                });
        }
        if ($block['innerBlocks']) {
            bagged_assistant_blocks($catalog, $post, $title, $block['innerBlocks'], $media, $path);
        }
    }
}

function bagged_assistant_html_attribute(string $html, string $tag, string $attribute): string {
    $processor = new WP_HTML_Tag_Processor($html);
    return $processor->next_tag($tag) ? (string) $processor->get_attribute($attribute) : '';
}

function bagged_assistant_block_edit(array &$blocks, array $path, string $field, string $name, string $value): bool {
    $index = array_shift($path);
    if (!isset($blocks[$index])) {
        return false;
    }
    $block = &$blocks[$index];
    if ($path) {
        return bagged_assistant_block_edit($block['innerBlocks'], $path, $field, $name, $value);
    }
    if ($block['blockName'] !== $name || $block['innerBlocks']) {
        return false;
    }
    $html = $block['innerHTML'];
    if (in_array($field, ['image', 'url'], true)) {
        $processor = new WP_HTML_Tag_Processor($html);
        if (!$processor->next_tag($field === 'image' ? 'IMG' : 'A')) {
            return false;
        }
        if ($field === 'url') {
            $processor->set_attribute('href', $value);
        } else {
            $id = (int) $value;
            $image = bagged_assistant_image($id);
            if (!$image['url']) {
                return false;
            }
            if (!empty($block['attrs']['id'])) {
                $processor->remove_class('wp-image-' . $block['attrs']['id']);
            }
            $block['attrs']['id'] = $id;
            $processor->set_attribute('src', $image['url']);
            $processor->set_attribute('alt', (string) get_post_meta($id, '_wp_attachment_image_alt', true));
            $processor->add_class('wp-image-' . $id);
        }
        $html = $processor->get_updated_html();
    } else {
        $text = str_replace("\n", '<br>', esc_html($value));
        $html = preg_replace_callback('~(<(p|li|h[1-6]|a)\b[^>]*>).*?(</\2>)~is',
            static fn (array $match): string => $match[1] . $text . $match[3], $html, 1, $replacements);
        if (!$replacements || !is_string($html)) {
            return false;
        }
    }
    $block['innerHTML'] = $html;
    $block['innerContent'] = [$html];
    return true;
}

function bagged_workspace_assistant(string $action, mixed $target): void {
    if ($action === 'assistant-fields') {
        $revision = bagged_workspace_change_id();
        $catalog = bagged_assistant_catalog();
        if (!hash_equals($revision, bagged_workspace_change_id())) {
            echo wp_json_encode(['error' => 'WordPress is still saving. Give it a moment and try again.']);
            return;
        }
        echo wp_json_encode(['data' => [
            'fields' => array_values($catalog->fields), 'choices' => (object) $catalog->choices,
            'revision' => $revision,
        ]]);
        return;
    }
    try {
        if (!is_array($target) || !is_string($target['revision'] ?? null) ||
            !hash_equals(bagged_workspace_change_id(), $target['revision']) || !is_array($target['edits'] ?? null)) {
            throw new InvalidArgumentException('WordPress has newer changes. Ask me to review your request again.');
        }
        $catalog = bagged_assistant_catalog();
        if (!hash_equals(bagged_workspace_change_id(), $target['revision'])) {
            throw new InvalidArgumentException('WordPress changed while checking the review. Ask me to prepare it again.');
        }
        echo wp_json_encode(['data' => $catalog->edit($target['edits'])]);
    } catch (InvalidArgumentException $error) {
        echo wp_json_encode(['error' => $error->getMessage()]);
    }
}
