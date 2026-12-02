<?php

defined('ABSPATH') || exit;

require_once __DIR__ . '/workspace-assistant-elementor.php';

require_once __DIR__ . '/workspace-assistant-blocks.php';
require_once __DIR__ . '/workspace-assistant-media.php';
require_once __DIR__ . '/workspace-assistant-settings.php';

final class Bagged_Assistant_Fields {
    private const LIMIT = 235;
    public array $fields = [];
    public array $choices = [];
    private array $writers = [];
    private array $validators = [];
    private array $scores = [];
    private array $terms;
    private string $query;
    private array $requested;

    public function __construct(string $query = '', array $requested = []) {
        $this->query = self::search_text($query);
        if (str_contains(' ' . $this->query . ' ', ' homepage ')) $this->query .= ' home';
        if (preg_match('/\bhome\b/u', $this->query) &&
            preg_match('/\b(?:big|main|first|top|banner) photo\b/u', $this->query)) $this->query .= ' homepage hero photo';
        if (preg_match('/(?:\$\s*\d|\bUSD\s*\d)/i', $query)) $this->query .= ' price';
        $this->terms = array_slice(array_diff(self::words($this->query), ['a', 'an', 'the', 'my', 'to', 'in', 'for', 'on', 'and', 'page', 'site']), 0, 64);
        $this->requested = array_fill_keys($requested, true);
    }

    private static function search_text(string $value): string {
        $lower = function_exists('mb_strtolower') ? mb_strtolower($value, 'UTF-8') : strtolower($value);
        $lower = preg_replace(['/\b(?:business name|site title)\b/u', '/\bheadlines?\b/u', '/\b(?:home|front) page\b/u',
            '/\bprices\b/u', '/\b(?:pictures?|photos)\b/u'],
            ['site name', 'heading', 'homepage', 'price', 'photo'], $lower) ?? $lower;
        return trim(preg_replace('/[^\p{L}\p{N}]+/u', ' ', $lower) ?? '');
    }

    private static function words(string $value): array {
        return array_unique(explode(' ', $value));
    }

    private function score(string $id, string $label, string $current): int {
        $score = count(array_intersect($this->terms, self::words(self::search_text($label))));
        foreach (explode(' · ', $label) as $part) {
            $phrase = self::search_text($part);
            if (str_contains($phrase, ' ') && str_contains(' ' . $this->query . ' ', ' ' . $phrase . ' ')) $score += 6;
        }
        $current = self::search_text($current);
        if (strlen($current) > 5 && str_contains($current, ' ') && str_contains(' ' . $this->query . ' ', ' ' . $current . ' ')) $score += 6;
        // Keep the small shared settings catalog available even on pages with many native style controls.
        return $score + (preg_match('/^(?:site|design)\./D', $id) ? 24 : 0);
    }

    public function ordered_fields(): array {
        $scores = $this->scores;
        arsort($scores, SORT_NUMERIC);
        return array_map(fn (string $id): array => $this->fields[$id], array_keys($scores));
    }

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

    public function add(string $id, string $label, string $type, string $current, ?string $options, string $editor, ?string $screen, ?callable $write = null, ?callable $validate = null): void {
        if (!$screen || ($this->requested && !isset($this->requested[$id]))) return;
        $label = self::plain($label, 150);
        $current = self::plain($current);
        $score = $this->score($id, $label, $current);
        if (count($this->fields) >= self::LIMIT) {
            if (!$score || $score <= ($lowest = min($this->scores))) return;
            $remove = array_search($lowest, array_reverse($this->scores, true), true);
            unset($this->fields[$remove], $this->writers[$remove], $this->validators[$remove], $this->scores[$remove]);
        }
        $this->fields[$id] = compact('id', 'label', 'type', 'current', 'options', 'editor', 'screen');
        $this->writers[$id] = $write;
        $this->scores[$id] = $score;
        if ($validate) $this->validators[$id] = $validate;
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
            $value = $this->normalize($value, $field);
            if (isset($this->validators[$id]) && !(($this->validators[$id])($value))) {
                throw new InvalidArgumentException('One of the proposed values cannot be used for its WordPress field.');
            }
            $checked[$id] = $value;
        }
        bagged_assistant_check_block_batch(array_keys($checked));
        bagged_assistant_check_list_batch($checked);
        bagged_assistant_check_elementor_caption_batch($checked);
        $checked = bagged_assistant_prepare_elementor_style_edits($checked);
        bagged_assistant_check_page_parent_batch($checked);
        bagged_assistant_check_publication_batch(array_keys($checked));
        $saved = [];
        foreach (bagged_assistant_order_review_edits($checked) as $id => $value) {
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
        } elseif ($type === 'url' && ($url = bagged_assistant_url($value))) {
            return $url;
        } elseif (in_array($type, ['text', 'copy', 'draft'], true) && !preg_match('/<\/?[a-z!]/i', $value)) {
            $clean = $type === 'copy' ? sanitize_textarea_field($value) : sanitize_text_field($value);
            if ($clean !== '' || $type === 'copy') {
                return $clean;
            }
        }
        throw new InvalidArgumentException('A proposed value does not match the choices or format for its WordPress field.');
    }
}

function bagged_assistant_url(string $value): ?string {
    if (preg_match('/[\s<>\\\\]/u', $value)) return null;
    if (!preg_match('~^/(?!/)~', $value) && !preg_match('~^https?://[^/?#]+~i', $value)) return null;
    return esc_url_raw($value, ['http', 'https']) ?: null;
}

function bagged_assistant_screen(string $kind, string $field, int $id = 0, array $extra = []): ?string {
    return bagged_workspace_inspect(compact('kind', 'field', 'id') + $extra);
}

function bagged_assistant_update_post(int $id, array $values): bool {
    return wp_update_post(wp_slash(['ID' => $id] + $values), true) === $id;
}

function bagged_assistant_document_matches(string $query, array $requested, array $statuses): array {
    $types = ['page', 'food_special'];
    if (!$requested) {
        return $query === '' ? [] : bagged_assistant_find_titled_posts($query, ['post_type' => $types, 'post_status' => $statuses]);
    }
    $matches = [];
    foreach ($requested as $field) {
        if (!preg_match('/^(?:post|block|widget|elementor|elstyle)\.([1-9][0-9]{0,9})\./D', $field, $parts)) continue;
        $id = (int) $parts[1];
        if (isset($matches[$id])) continue;
        $post = get_post($id);
        if ($post && in_array($post->post_type, $types, true) && in_array($post->post_status, $statuses, true)) {
            $matches[$id] = $post;
        }
    }
    return $matches;
}

function bagged_assistant_catalog(string $query = '', array $requested = [], array $selections = []): Bagged_Assistant_Fields {
    $catalog = new Bagged_Assistant_Fields($query, $requested);
    bagged_assistant_add_settings($catalog);
    $catalog->options('status', ['draft' => 'Draft', 'pending' => 'Pending review', 'publish' => 'Published', 'private' => 'Private']);
    $catalog->options('blockpattern', bagged_assistant_block_patterns());
    $catalog->options('blockstructure', bagged_assistant_block_actions());
    [$media, $icons] = bagged_assistant_image_choices($query, array_unique(array_filter([
        ...$selections, (int) get_theme_mod('custom_logo'), (int) get_option('site_icon'),
    ])));
    $catalog->options('media', $media);
    bagged_assistant_add_media_metadata($catalog, $query, $requested);
    $catalog->options('photos', array_diff_key($media, [0 => true]));
    $statuses = ['publish', 'draft', 'pending'];
    $page_posts = bagged_workspace_posts('page', $statuses);
    // Keep existing storefront controls discoverable when optional drafts fill the catalog.
    $front = static fn (WP_Post $post): int => $post->post_status !== 'publish' ? 0
        : (get_post_meta($post->ID, '_bagged_fixture_key', true) === 'page-visit' ? 2 : 1);
    usort($page_posts, static fn (WP_Post $first, WP_Post $second): int => $front($second) <=> $front($first));
    $named = bagged_assistant_document_matches($query, $requested, [...$statuses, 'private', 'future']);
    $posts = array_filter($named, static fn (WP_Post $post): bool => in_array($post->post_status, $statuses, true))
        + array_column($page_posts, null, 'ID')
        + array_column(bagged_workspace_posts('food_special', $statuses), null, 'ID');
    $publication_only = array_filter($named, static fn (WP_Post $post): bool =>
        ($post->post_password !== '' || in_array($post->post_status, ['private', 'future'], true)) &&
        ($requested || bagged_assistant_names_post($query, $post)));
    $posts = array_filter($posts, static fn (WP_Post $post): bool => $post->post_password === '');
    $page_choices = [];
    foreach ($selections as $id) {
        $post = get_post($id);
        if ($post) $page_choices[$id] = $post;
    }
    if (preg_match('/\b(?:page|homepage|home page|navigation|header|menu|parent|child|nest|beneath|under)\b/i', $query)) {
        $page_choices += bagged_assistant_find_titled_posts($query, ['post_type' => 'page', 'post_status' => 'publish']);
    }
    $page_choices += array_column($page_posts, null, 'ID');
    $pages = [];
    foreach ($page_choices as $post) {
        if ($post->post_type === 'page' && $post->post_status === 'publish' && $post->post_password === '' && current_user_can('edit_post', $post->ID)) {
            $pages[$post->ID] = $post->post_title ?: 'Untitled page';
        }
    }
    $catalog->options('pages', $pages);
    $catalog->options('pageparents', [0 => 'No parent (top level)'] + $pages);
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
        if (current_user_can('manage_options')) {
            $icon = (int) get_option('site_icon');
            $catalog->options('icons', $icons);
            $catalog->add('site.icon', 'Site icon (square image, at least 512 × 512)', 'image', $icons[$icon] ?? $media[$icon] ?? 'Current icon', 'icons',
                'WordPress · Site identity', bagged_assistant_screen('identity', 'site-icon'), static function (string $value): bool {
                    update_option('site_icon', (int) $value);
                    return (int) get_option('site_icon') === (int) $value;
                });
        }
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
    bagged_assistant_elementor_lifecycle($catalog, $posts);
    bagged_assistant_add_navigation($catalog, $pages);
    bagged_assistant_add_menu_management($catalog, $pages);
    bagged_assistant_add_lifecycle($catalog, $posts, bagged_assistant_document_matches($query, $requested, ['trash']));
    foreach ($posts as $post) {
        if (current_user_can('edit_post', $post->ID)) {
            bagged_assistant_add_post($catalog, $post, $media);
        }
    }
    foreach ($publication_only as $post) bagged_assistant_add_publication($catalog, $post);
    bagged_assistant_elementor_catalog($catalog, $posts);
    foreach ($posts as $post) {
        if ($post->post_type === 'page' && current_user_can('edit_post', $post->ID)) {
            bagged_assistant_add_page_attributes($catalog, $post, $pages);
        }
    }
    return $catalog;
}

function bagged_assistant_add_drafts(Bagged_Assistant_Fields $catalog): void {
    $templates = ['page' => 'Blank page', 'special' => 'Special']
        + (function_exists('food_site_starter_templates') ? food_site_starter_templates() : []);
    foreach ($templates as $key => $label) {
        $type = $key === 'special' ? 'food_special' : 'page';
        $screen = $key === 'special' ? '/wp-admin/post-new.php?post_type=food_special' : bagged_assistant_screen('new-page', 'title');
        $post_type = get_post_type_object($type);
        if (!$post_type || !current_user_can($post_type->cap->create_posts)) continue;
        $catalog->add("new.$key", "Create $label draft", 'draft', 'New draft', null, 'WordPress · Add New', $screen,
            static function (string $value) use ($key, $type): bool {
                $plain = in_array($key, ['page', 'special'], true);
                $pattern = $plain ? null : WP_Block_Patterns_Registry::get_instance()->get_registered("food-site/$key");
                if (!$plain && !$pattern) return false;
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
    if ($pages && ($primary || !wp_get_nav_menus(['number' => 1]))) {
        $catalog->add('nav.add', 'Add a published page to primary navigation', 'choice', 'New link', 'pages', $editor,
            bagged_assistant_screen('navigation', 'navigation'), static function (string $value) use ($primary): bool {
                $selected = (int) (get_nav_menu_locations()['primary'] ?? 0);
                if ($selected !== $primary) return false;
                if ($selected) return bagged_assistant_add_menu_page($selected, (int) $value);
                if (wp_get_nav_menus(['number' => 1])) return false;
                $menu = wp_create_nav_menu('Primary navigation');
                if (!$menu || is_wp_error($menu)) return false;
                if (bagged_assistant_add_menu_page($menu, (int) $value) && bagged_assistant_assign_menu($menu)) return true;
                wp_delete_nav_menu($menu);
                return false;
            });
    }
    if ($primary) bagged_assistant_add_menu_item_fields($catalog, $primary);
}

function bagged_assistant_menu_items(int $menu): array {
    return wp_get_nav_menu_items($menu, ['post_status' => 'any']) ?: [];
}

function bagged_assistant_assign_menu(int $menu): bool {
    if ($menu && !is_nav_menu($menu)) return false;
    set_theme_mod('nav_menu_locations', ['primary' => $menu] + get_nav_menu_locations());
    return (int) (get_nav_menu_locations()['primary'] ?? 0) === $menu;
}

function bagged_assistant_add_menu_page(int $menu, int $page): bool {
    if (!is_nav_menu($menu) || get_post_type($page) !== 'page' || get_post_status($page) !== 'publish' || !current_user_can('edit_post', $page)) {
        return false;
    }
    foreach (bagged_assistant_menu_items($menu) as $item) {
        if ($item->type === 'post_type' && $item->object === 'page' && (int) $item->object_id === $page) return false;
    }
    $result = wp_update_nav_menu_item($menu, 0, [
        'menu-item-type' => 'post_type', 'menu-item-object' => 'page', 'menu-item-object-id' => $page, 'menu-item-status' => 'publish',
    ]);
    return is_int($result) && $result > 0;
}

function bagged_assistant_add_menu_item_fields(Bagged_Assistant_Fields $catalog, int $menu, string $prefix = ''): void {
    $editor = 'WordPress · Navigation';
    foreach (bagged_assistant_menu_items($menu) as $item) {
        $id = (int) $item->ID;
        $screen = bagged_assistant_screen('navigation', 'navigation', $id);
        $current = $item->title ?: 'Untitled link';
        $label = $prefix . $current;
        $catalog->add("nav.$id.label", "Navigation link $label label", 'text', $current, null, $editor, $screen,
            static fn (string $value): bool => bagged_assistant_update_post($id, ['post_title' => $value]));
        $catalog->add("nav.$id.position", "Navigation link $label position", 'position', (string) $item->menu_order, null, $editor, $screen,
            static function (string $value) use ($id, $menu): bool {
                $ordered = array_map(static fn ($entry): int => (int) $entry->ID, bagged_assistant_menu_items($menu));
                if (!in_array($id, $ordered, true) || (int) $value > count($ordered)) return false;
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
                static function (string $value) use ($id): bool {
                    $url = str_starts_with($value, '/') ? home_url($value) : $value;
                    return update_post_meta($id, '_menu_item_url', $url) || get_post_meta($id, '_menu_item_url', true) === $url;
                });
        }
    }
}

function bagged_assistant_link_fields(string $value): ?array {
    $parts = preg_split('/\r?\n/', $value);
    if (count($parts) !== 2) return null;
    $title = sanitize_text_field(trim($parts[0]));
    $url = bagged_assistant_url(trim($parts[1]));
    if ($title === '' || strlen($title) > 120 || !$url) return null;
    return [$title, str_starts_with($url, '/') ? home_url($url) : $url];
}

function bagged_assistant_add_menu_link(int $menu, string $value): bool {
    $link = bagged_assistant_link_fields($value);
    if (!$link || !is_nav_menu($menu)) return false;
    [$title, $url] = $link;
    foreach (bagged_assistant_menu_items($menu) as $item) {
        if ($item->type === 'custom' && $item->title === $title && $item->url === $url) return false;
    }
    $result = wp_update_nav_menu_item($menu, 0, wp_slash([
        'menu-item-type' => 'custom', 'menu-item-title' => $title, 'menu-item-url' => $url, 'menu-item-status' => 'publish',
    ]));
    return is_int($result) && $result > 0;
}

function bagged_assistant_menu_parents(array $items): array {
    $parents = [];
    foreach ($items as $item) $parents[(int) $item->ID] = (int) $item->menu_item_parent;
    return $parents;
}

function bagged_assistant_can_reparent(array $parents, int $id, int $parent): bool {
    if (!array_key_exists($id, $parents)) return false;
    $seen = [$id => true];
    for ($ancestor = $parent; $ancestor; $ancestor = $parents[$ancestor]) {
        if (isset($seen[$ancestor]) || !array_key_exists($ancestor, $parents)) return false;
        $seen[$ancestor] = true;
    }
    return true;
}

function bagged_assistant_set_item_parent(int $id, int $parent): bool {
    return update_post_meta($id, '_menu_item_menu_item_parent', (string) $parent)
        || get_post_meta($id, '_menu_item_menu_item_parent', true) === (string) $parent;
}

function bagged_assistant_remove_menu_item(int $menu, int $id): bool {
    $parents = bagged_assistant_menu_parents(bagged_assistant_menu_items($menu));
    if (!current_user_can('delete_post', $id) || !isset($parents[$id])) return false;
    $updated = [];
    foreach ($parents as $item => $parent) {
        if ($parent !== $id) continue;
        if (!current_user_can('edit_post', $item) || !bagged_assistant_set_item_parent($item, $parents[$id])) {
            foreach ($updated as $previous) bagged_assistant_set_item_parent($previous, $id);
            return false;
        }
        $updated[] = $item;
    }
    if (wp_delete_post($id, true)) return true;
    foreach ($updated as $previous) bagged_assistant_set_item_parent($previous, $id);
    return false;
}

function bagged_assistant_add_menu_management(Bagged_Assistant_Fields $catalog, array $pages): void {
    if (!current_user_can('edit_theme_options')) return;
    $editor = 'WordPress · Navigation';
    $primary = (int) (get_nav_menu_locations()['primary'] ?? 0);
    $menus = wp_get_nav_menus(['number' => 59]);
    $labels = [0 => 'No header menu'];
    $parents = [0 => 'Top level'];
    $menu_items = [];
    foreach ($menus as $menu) {
        $menu_id = (int) $menu->term_id;
        $labels[$menu_id] = $menu->name;
        $items = bagged_assistant_menu_items($menu_id);
        $menu_items[$menu_id] = $items;
        foreach ($items as $item) $parents[$item->ID] = $menu->name . ' · ' . ($item->title ?: 'Untitled link');
    }
    $catalog->options('menus', $labels);
    $catalog->options('menuparents', $parents);
    $catalog->options('removelink', ['remove' => 'Remove link from menu']);
    $catalog->add('nav.create', 'Create a navigation menu (value is the menu name)', 'text', 'New menu', null, $editor,
        '/wp-admin/nav-menus.php?action=edit&menu=0', static function (string $name): bool {
            $menu = wp_create_nav_menu($name);
            return is_int($menu) && $menu > 0;
        }, static fn (string $name): bool => strlen($name) <= 120 && !get_term_by('name', $name, 'nav_menu'));
    $catalog->add('nav.assign', 'Assign the Primary navigation header menu', 'choice', $labels[$primary] ?? 'Current header menu', 'menus',
        $editor, '/wp-admin/nav-menus.php?action=locations&bagged_focus=primary-location',
        static fn (string $id): bool => bagged_assistant_assign_menu((int) $id));
    foreach ($menus as $menu) {
        $menu_id = (int) $menu->term_id;
        $screen = '/wp-admin/nav-menus.php?menu=' . $menu_id . '&bagged_focus=navigation';
        if ($pages) {
            $catalog->add("navmenu.$menu_id.add-page", "Add a published page to the {$menu->name} menu", 'choice', 'New page link', 'pages',
                $editor, $screen, static fn (string $value): bool => bagged_assistant_add_menu_page($menu_id, (int) $value));
        }
        $catalog->add("navmenu.$menu_id.add-link", "Add a custom link to the {$menu->name} menu (label, then URL on its own line)",
            'copy', 'New custom link', null, $editor, $screen, static fn (string $value): bool => bagged_assistant_add_menu_link($menu_id, $value),
            static fn (string $value): bool => bagged_assistant_link_fields($value) !== null);
        if ($menu_id !== $primary) bagged_assistant_add_menu_item_fields($catalog, $menu_id, $menu->name . ' · ');
        $menu_parents = bagged_assistant_menu_parents($menu_items[$menu_id]);
        foreach ($menu_items[$menu_id] as $item) {
            $id = (int) $item->ID;
            $label = $parents[$id];
            $item_screen = bagged_assistant_screen('navigation', 'navigation', $id);
            $catalog->add("nav.$id.parent", "Navigation link $label parent", 'choice', $parents[$menu_parents[$id]] ?? 'Top level', 'menuparents',
                $editor, $item_screen, static function (string $value) use ($menu_id, $id): bool {
                    $current = bagged_assistant_menu_parents(bagged_assistant_menu_items($menu_id));
                    return current_user_can('edit_post', $id) && bagged_assistant_can_reparent($current, $id, (int) $value)
                        && bagged_assistant_set_item_parent($id, (int) $value);
                }, static fn (string $value): bool => bagged_assistant_can_reparent($menu_parents, $id, (int) $value));
            if (current_user_can('delete_post', $id)) {
                $catalog->add("nav.$id.remove", "Remove navigation link $label", 'choice', 'In menu', 'removelink', $editor, $item_screen,
                    static fn (): bool => bagged_assistant_remove_menu_item($menu_id, $id));
            }
        }
    }
}

function bagged_assistant_can_set_slug(WP_Post $post, string $slug): bool {
    return strlen($slug) <= 200 && sanitize_title($slug) === $slug &&
        wp_unique_post_slug($slug, $post->ID, $post->post_status, $post->post_type, $post->post_parent) === $slug;
}

function bagged_assistant_duplicate(WP_Post $post, string $title): bool {
    $post_type = get_post_type_object($post->post_type);
    if (!$post_type || !current_user_can($post_type->cap->create_posts) || !current_user_can('edit_post', $post->ID) ||
        get_post_meta($post->ID, '_elementor_edit_mode', true)) return false;
    $existing = get_posts(['post_type' => $post->post_type, 'post_status' => 'any', 'title' => $title, 'numberposts' => 1]);
    if ($existing) return false;
    $meta = [];
    foreach (['_thumbnail_id', '_wp_page_template'] as $key) {
        if (metadata_exists('post', $post->ID, $key)) $meta[$key] = get_post_meta($post->ID, $key, true);
    }
    $copy = wp_insert_post(wp_slash([
        'post_type' => $post->post_type, 'post_title' => $title, 'post_status' => 'draft',
        'post_parent' => $post->post_parent, 'post_content' => $post->post_content, 'post_excerpt' => $post->post_excerpt,
        'meta_input' => $meta,
    ]), true);
    return is_int($copy) && $copy > 0;
}

function bagged_assistant_add_lifecycle(Bagged_Assistant_Fields $catalog, array $active_posts, array $trash_matches): void {
    $catalog->options('trash', ['trash' => 'Move to Trash']);
    $catalog->options('restore', ['restore' => 'Restore from Trash']);
    foreach (['page', 'food_special'] as $type) {
        $list = '/wp-admin/edit.php?post_type=' . $type . '&post_status=trash';
        $named = array_filter($trash_matches, static fn (WP_Post $post): bool => $post->post_type === $type);
        foreach ($named + array_column(bagged_workspace_posts($type, ['trash']), null, 'ID') as $post) {
            $id = (int) $post->ID;
            if (!current_user_can('delete_post', $id)) continue;
            $label = ($post->post_title ?: 'Untitled') . ($type === 'page' ? ' page' : ' Special');
            $catalog->add("post.$id.restore", "Restore $label from Trash", 'choice', 'In Trash', 'restore', 'WordPress · Trash', $list,
                static fn (): bool => current_user_can('delete_post', $id) && (bool) wp_untrash_post($id));
        }
    }
    foreach ($active_posts as $post) {
        $id = (int) $post->ID;
        if (!current_user_can('edit_post', $id)) continue;
        $label = ($post->post_title ?: 'Untitled') . ($post->post_type === 'page' ? ' page' : ' Special');
        $screen = bagged_assistant_screen('post', 'content', $id);
        $editor = 'WordPress · Page settings';
        $catalog->add("post.$id.slug", "$label · URL slug", 'text', $post->post_name, null, $editor, bagged_assistant_screen('post', 'slug', $id),
            static function (string $value) use ($id): bool {
                $current = get_post($id);
                return $current && $current->post_status !== 'trash' && bagged_assistant_can_set_slug($current, $value)
                    && bagged_assistant_update_post($id, ['post_name' => $value]) && get_post_field('post_name', $id) === $value;
            }, static fn (string $value): bool => bagged_assistant_can_set_slug($post, $value));
        if (EMPTY_TRASH_DAYS && current_user_can('delete_post', $id)) {
            $catalog->add("post.$id.trash", "Move $label to Trash", 'choice', $post->post_status, 'trash', $editor, $screen,
                static fn (): bool => current_user_can('delete_post', $id) && (bool) wp_trash_post($id));
        }
        $type = get_post_type_object($post->post_type);
        if ($type && current_user_can($type->cap->create_posts) && !get_post_meta($id, '_elementor_edit_mode', true)) {
            $catalog->add("post.$id.duplicate", "Duplicate $label as a new draft (value is the new title)", 'draft', 'New draft', null,
                $editor, $screen, static function (string $value) use ($id): bool {
                    $current = get_post($id);
                    return $current && $current->post_status !== 'trash' && bagged_assistant_duplicate($current, $value);
                });
        }
    }
}

function bagged_assistant_can_edit_page_attributes(int $id): bool {
    $page = get_post($id);
    return $page && $page->post_type === 'page' && in_array($page->post_status, ['publish', 'draft', 'pending'], true)
        && current_user_can('edit_post', $id);
}

function bagged_assistant_page_parent_candidate(int $id, int $parent): bool {
    if (!$parent) return true;
    return $parent !== $id && get_post_type($parent) === 'page' && get_post_status($parent) === 'publish'
        && current_user_can('edit_post', $parent);
}

function bagged_assistant_check_page_parent_batch(array $checked): void {
    $parents = [];
    foreach ($checked as $field => $value) {
        if (preg_match('/^post\.([1-9][0-9]*)\.parent$/D', $field, $parts)) $parents[(int) $parts[1]] = (int) $value;
    }
    $lookup = static fn (int $id): int => $parents[$id] ?? (int) wp_get_post_parent_id($id);
    foreach ($parents as $id => $parent) {
        if ($parent && wp_find_hierarchy_loop($lookup, $id, $parent)) {
            throw new InvalidArgumentException('That page hierarchy would create a cycle. Choose a different parent.');
        }
    }
}

function bagged_assistant_add_page_attributes(Bagged_Assistant_Fields $catalog, WP_Post $post, array $pages): void {
    $id = $post->ID;
    $title = ($post->post_title ?: 'Untitled') . ' page';
    $current = $post->post_parent ? ($pages[$post->post_parent] ?? 'Current parent page') : 'No parent (top level)';
    $catalog->add("post.$id.parent", "$title · Parent page", 'choice', $current, 'pageparents', 'WordPress · Page settings',
        "/wp-admin/post.php?post=$id&action=edit&bagged_focus=parent", static function (string $value) use ($id): bool {
            $parent = (int) $value;
            return bagged_assistant_can_edit_page_attributes($id) && bagged_assistant_page_parent_candidate($id, $parent)
                && (!$parent || !wp_find_hierarchy_loop('wp_get_post_parent_id', $id, $parent))
                && bagged_assistant_update_post($id, ['post_parent' => $parent]) && (int) wp_get_post_parent_id($id) === $parent;
        }, static fn (string $value): bool => bagged_assistant_page_parent_candidate($id, (int) $value));
    $catalog->add("post.$id.order", "$title · Page order (whole number, lower appears first)", 'text', (string) $post->menu_order,
        null, 'WordPress · Pages Quick Edit', "/wp-admin/edit.php?post_type=page&bagged_focus=page-order&bagged_post=$id",
        static fn (string $value): bool => bagged_assistant_can_edit_page_attributes($id)
            && bagged_assistant_update_post($id, ['menu_order' => (int) $value]) && (int) get_post_field('menu_order', $id) === (int) $value,
        static fn (string $value): bool => filter_var($value, FILTER_VALIDATE_INT, ['options' => [
            'min_range' => -2147483648,
            'max_range' => 2147483647,
        ]]) !== false);
}

function bagged_assistant_names_post(string $query, WP_Post $post): bool {
    $title = trim(preg_replace('/\s+/u', ' ', wp_specialchars_decode(wp_strip_all_tags($post->post_title), ENT_QUOTES)) ?? '');
    $query = preg_replace('/\s+/u', ' ', $query) ?? '';
    return $title !== '' && preg_match('~(?<![\p{L}\p{N}])' . preg_quote($title, '~') . '(?![\p{L}\p{N}])~iu', $query) === 1;
}

function bagged_assistant_can_change_publication(?WP_Post $post, string $status): bool {
    if (!$post || !in_array($post->post_type, ['page', 'food_special'], true) || $post->post_password !== '' ||
        !in_array($post->post_status, ['draft', 'pending', 'publish', 'private', 'future'], true)
        || !current_user_can('edit_post', $post->ID)) return false;
    $type = get_post_type_object($post->post_type);
    return $type && (in_array($status, ['draft', 'pending'], true) ||
        (in_array($status, ['publish', 'private', 'future'], true) && current_user_can($type->cap->publish_posts)));
}

function bagged_assistant_schedule_dates(string $value): ?array {
    if (!preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/D', $value)) return null;
    $date = DateTimeImmutable::createFromFormat('!Y-m-d H:i', $value, wp_timezone());
    if (!$date || $date->format('Y-m-d H:i') !== $value || $date->getTimestamp() < time() + MINUTE_IN_SECONDS) return null;
    return ['post_date' => $date->format('Y-m-d H:i:s'), 'post_date_gmt' => gmdate('Y-m-d H:i:s', $date->getTimestamp()), 'edit_date' => true];
}

function bagged_assistant_write_publication(int $id, string $status, ?array $dates = null): bool {
    $post = get_post($id);
    if (!bagged_assistant_can_change_publication($post, $status) || ($status === 'future' && !$dates)) return false;
    if ($status === 'publish') {
        $now = current_datetime();
        $gmt = gmdate('Y-m-d H:i:s', $now->getTimestamp());
        if ($post->post_status === 'future' || $post->post_date_gmt > $gmt) {
            $dates = ['post_date' => $now->format('Y-m-d H:i:s'), 'post_date_gmt' => $gmt, 'edit_date' => true];
        }
    }
    if (!bagged_assistant_update_post($id, ['post_status' => $status] + ($dates ?? []))) return false;
    $saved = get_post($id);
    return $saved && $saved->post_status === $status && (!$dates ||
        ($saved->post_date === $dates['post_date'] && $saved->post_date_gmt === $dates['post_date_gmt']));
}

function bagged_assistant_check_publication_batch(array $ids): void {
    $actions = [];
    foreach ($ids as $id) {
        if (!preg_match('/^post\.([1-9][0-9]*)\.(status|schedule|trash)$/D', $id, $match)) continue;
        if (isset($actions[$match[1]])) throw new InvalidArgumentException('Choose one publication action for each page or Special.');
        $actions[$match[1]] = true;
    }
}

function bagged_assistant_add_publication(Bagged_Assistant_Fields $catalog, WP_Post $post): void {
    $id = $post->ID;
    if (!current_user_can('edit_post', $id)) return;
    $title = ($post->post_title ?: 'Untitled') . ($post->post_type === 'food_special' ? ' Special' : ' page');
    $editor = 'WordPress · Block editor';
    $screen = bagged_assistant_screen('post', 'status', $id);
    if ($post->post_password !== '') {
        $catalog->add("post.$id.visibility", "$title · Manage password protection directly in WordPress", 'guide', '', null, $editor, $screen);
        return;
    }
    $can_publish = bagged_assistant_can_change_publication($post, 'publish');
    if (!$can_publish) {
        $catalog->options('review-status', ['draft' => 'Draft', 'pending' => 'Pending review']);
    }
    $catalog->add("post.$id.status", "$title · Publication status", 'choice', $post->post_status, $can_publish ? 'status' : 'review-status',
        $editor, $screen, static fn (string $value): bool => bagged_assistant_write_publication($id, $value),
        static fn (string $value): bool => bagged_assistant_can_change_publication($post, $value));
    if (!$can_publish) return;
    $zone = wp_timezone_string();
    $scheduled = $post->post_status === 'future' ? substr($post->post_date, 0, 16) : 'Not scheduled';
    $catalog->add("post.$id.schedule", "$title · Schedule publication (YYYY-MM-DD HH:MM, $zone)", 'text', $scheduled, null,
        $editor, bagged_assistant_screen('post', 'date', $id),
        static fn (string $value): bool => bagged_assistant_write_publication($id, 'future', bagged_assistant_schedule_dates($value)),
        static fn (string $value): bool => bagged_assistant_schedule_dates($value) !== null);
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
    bagged_assistant_add_publication($catalog, $post);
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
        return;
    }
    $blocks = parse_blocks($post->post_content);
    if (has_blocks($post->post_content)) {
        bagged_assistant_blocks($catalog, $id, $title, $blocks, $media);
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
    bagged_assistant_add_block_structure($catalog, $post, $title, $blocks);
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
            'heading' => ['title' => [str_contains($classes, 'bagged-eyebrow') ? 'eyebrow'
                : (($settings['header_size'] ?? '') === 'h1' ? 'main heading' : 'heading'), 'text', 'title']],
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

function bagged_assistant_blocks(Bagged_Assistant_Fields $catalog, int $post, string $title, array $blocks, array $media,
    array $ancestry = [], string $section = '', array $editor_ancestry = []): void {
    $editor_index = -1;
    foreach ($blocks as $index => $block) {
        if (bagged_assistant_is_block_space($block)) continue;
        $path = [...$ancestry, $index];
        $editor_path = [...$editor_ancestry, ++$editor_index];
        $name = $block['blockName'];
        $content = $block['innerHTML'];
        $style = preg_split('/\s+/', (string) ($block['attrs']['className'] ?? ''), -1, PREG_SPLIT_NO_EMPTY);
        $fields = match ($name) {
            'core/heading' => ['heading' => ['heading', 'text', $content]],
            'core/paragraph' => in_array('bagged-price', $style, true) ? ['text' => ['price', 'usd', $content]]
                : ['text' => ['paragraph', 'copy', $content]],
            'core/list-item' => $block['innerBlocks'] ? [] : ['text' => ['list item', 'copy', $content]],
            'core/button' => [
                'label' => ['button label', 'text', $content],
                'url' => ['button link', 'url', bagged_assistant_html_attribute($content, 'A', 'href')],
            ],
            default => [],
        };
        if ($name === 'core/image') {
            $markup = bagged_assistant_image_markup($block);
            $current = $media[(int) ($block['attrs']['id'] ?? 0)] ?? 'Current image';
            $alt = bagged_assistant_html_attribute($content, 'IMG', 'alt');
            $photo = Bagged_Assistant_Fields::plain($alt ?: $current, 38);
            if (bagged_assistant_image_can_replace($block, $markup)) {
                $fields['image'] = [$markup ? "replace photo · $photo" : 'add an image from the Media Library', 'image', $markup ? $current : 'No image'];
            }
            if (bagged_assistant_image_can_edit_alt($block, $markup)) {
                $fields['alt'] = ["image alternative text (alt text) · $photo", 'copy', $alt];
            }
        }
        if ($name === 'core/list' && bagged_assistant_list_wrapper($block)) {
            $attrs = $block['attrs'];
            $ordered = !empty($attrs['ordered']);
            $first = Bagged_Assistant_Fields::plain($block['innerBlocks'][0]['innerHTML'], 42);
            $fields['list-mode'] = ["list format (ordered or unordered) · $first", 'text', $ordered ? 'Ordered' : 'Unordered'];
            if ($ordered) {
                $fields['list-style'] = ["ordered list style (decimal, upper-alpha, lower-alpha, upper-roman, lower-roman) · $first", 'text', (string) ($attrs['type'] ?? 'decimal')];
                $fields['list-start'] = ["ordered list start value (whole number or blank for automatic) · $first", 'copy', isset($attrs['start']) ? (string) $attrs['start'] : 'Automatic'];
                $fields['list-reversed'] = ["reverse order of list numbering (yes or no) · $first", 'text', !empty($attrs['reversed']) ? 'Yes' : 'No'];
            }
        }
        $image_caption = $name === 'core/image' ? bagged_assistant_image_caption($block) : null;
        $image_link = $name === 'core/image' ? bagged_assistant_image_link($block) : null;
        $image_link_options = [];
        if ($image_link) {
            $href = $image_link['href'];
            $fields['image-link'] = ["image click link URL · $photo", 'url', $href];
            if ($href !== '') $fields['image-link-remove'] = ["remove image click link · $photo (leave blank)", 'copy', $href];
            if ($href !== '' && ($anchor = bagged_assistant_image_link_options($block))) {
                $image_link_options = [
                    'image-link-new-tab' => ["open image link in a new tab (yes or no) · $photo", 'text', $anchor->get_attribute('target') === '_blank' ? 'Yes' : 'No'],
                    'image-link-rel' => ["image link relation (rel) · $photo", 'copy', (string) $anchor->get_attribute('rel')],
                    'image-link-class' => ["image link CSS class · $photo", 'copy', (string) $anchor->get_attribute('class')],
                ];
                $fields += $image_link_options;
            }
        }
        if ($image_caption) {
            $fields['caption'] = ["image caption · $photo", 'copy', ''];
            if ($image_caption['rich']) {
                $fields['caption-remove'] = ["remove image caption · $photo (leave blank)", 'copy', implode(' ', $image_caption['runs'])];
            }
        }
        $primary = match ($name) {
            'core/heading' => 'heading', 'core/paragraph', 'core/list-item' => 'text', 'core/button' => 'label', 'core/image' => 'caption', default => null,
        };
        $inline = null;
        $heading_levels = $name === 'core/heading' ? bagged_assistant_heading_levels($block) : [];
        if (count($heading_levels) > 1) {
            $levels = implode(', ', array_map(static fn (int $level): string => "H$level", $heading_levels));
            $heading = Bagged_Assistant_Fields::plain($content, 42);
            $fields['level'] = ["heading level ($levels) · $heading", 'text', 'H' . ($block['attrs']['level'] ?? 2)];
        }
        $link = $name === 'core/button' ? bagged_assistant_button_link($block) : null;
        $link_options = [];
        if ($link) {
            $label = Bagged_Assistant_Fields::plain($content, 42);
            $link_options = [
                'link-new-tab' => ['Open button link in a new tab', $link->get_attribute('target') === '_blank'],
                'link-nofollow' => ['Mark button link as nofollow', in_array('nofollow', array_map('strtolower', bagged_assistant_link_relation((string) $link->get_attribute('rel'))), true)],
            ];
            foreach ($link_options as $key => [$description, $enabled]) {
                $fields[$key] = ["$description (yes or no) · $label", 'text', $enabled ? 'Yes' : 'No'];
            }
        }
        if ($primary && isset($fields[$primary])) {
            $inline = $image_caption ?? (empty($block['attrs']['metadata']['bindings']) ? bagged_assistant_block_inline($content, $name) : null);
            if (!$inline || $inline['rich'] && count($inline['runs']) !== 1) {
                $label = $fields[$primary][0];
                unset($fields[$primary]);
                foreach ($inline['runs'] ?? [] as $key => $text) {
                    $run = substr($key, strlen('inline-text-'));
                    $fields[$key] = ["$label text $run · " . Bagged_Assistant_Fields::plain($text, 34), 'text', $text];
                }
            } else {
                $fields[$primary][2] = implode($name === 'core/image' ? ' ' : '', $inline['runs']);
            }
            foreach ($inline['links'] ?? [] as $key => $link) {
                $number = substr($key, strlen('inline-url-'));
                $label = "inline link $number URL" . ($link['text'] === '' ? '' : ' · ' . Bagged_Assistant_Fields::plain($link['text'], 34));
                $fields[$key] = [$label, 'url', $link['href']];
            }
        }
        foreach ($fields as $field => [$label, $type, $value]) {
            $target = implode('.', $path);
            $control = $section ? "$section · $label" : "$label " . ($editor_index + 1);
            $single_run = $field === $primary && !empty($inline['rich']);
            $screen = bagged_assistant_screen('post', 'block', $post, ['block' => implode('.', $editor_path)]);
            if ($screen && $field === 'level') $screen .= '&bagged_control=heading-level';
            if ($screen && isset($link_options[$field])) $screen .= '&bagged_control=button-' . $field;
            if ($screen && $field === 'image') $screen .= '&bagged_control=image-replace';
            if ($screen && $field === 'alt') $screen .= '&bagged_control=image-alt';
            if ($screen && str_starts_with($field, 'list-')) $screen .= '&bagged_control=' . $field;
            if ($screen && str_starts_with($field, 'image-link')) $screen .= '&bagged_control=' . $field;
            if ($screen && $image_caption && ($field === 'caption' || $field === 'caption-remove' || str_starts_with($field, 'inline-'))) {
                $screen .= $field === 'caption-remove' ? '&bagged_control=image-caption-remove' : '&bagged_control=image-caption';
            }
            $validate = match (true) {
                $field === 'level' => static fn (string $value): bool => preg_match('/^H?([1-6])$/iD', $value, $match) && in_array((int) $match[1], $heading_levels, true),
                isset($link_options[$field]) => static fn (string $value): bool => in_array(strtolower($value), ['yes', 'no'], true),
                isset($image_link_options[$field]) => static fn (string $value): bool => bagged_assistant_valid_image_link_option($field, $value),
                $field === 'alt' => static fn (string $value): bool => strlen($value) <= 500 && !preg_match('/[\r\n]/', $value),
                str_starts_with($field, 'list-') => static fn (string $value): bool => bagged_assistant_list_value($field, $value) !== null,
                $field === 'caption-remove' || $field === 'image-link-remove' => static fn (string $value): bool => $value === '',
                $single_run => static fn (string $value): bool => $value !== '' && !str_contains($value, "\n"),
                default => null,
            };
            $catalog->add("block.$post.$target.$field", "$title · $control", $type, $value, $type === 'image' ? 'photos' : null,
                'WordPress · Block editor', $screen,
                static function (string $value) use ($post, $path, $field, $name): bool {
                    $current = get_post($post);
                    if (!$current || !current_user_can('edit_post', $post) || !in_array($current->post_status, ['publish', 'draft', 'pending'], true) ||
                        get_post_meta($post, '_elementor_edit_mode', true) === 'builder') return false;
                    $blocks = parse_blocks($current->post_content);
                    if (!bagged_assistant_block_edit($blocks, $path, $field, $name, $value)) {
                        return false;
                    }
                    return bagged_assistant_update_post($post, ['post_content' => serialize_blocks($blocks)]);
                }, $validate);
        }
        if ($block['innerBlocks']) {
            $named = !$section && in_array('bagged-hero', $style, true) ? 'hero' : $section;
            if (in_array('bagged-menu-item', $style, true)) {
                foreach ($block['innerBlocks'] as $child) {
                    if ($child['blockName'] === 'core/heading') {
                        $named = Bagged_Assistant_Fields::plain($child['innerHTML'], 42);
                        break;
                    }
                }
            }
            bagged_assistant_blocks($catalog, $post, $title, $block['innerBlocks'], $media, $path, $named, $editor_path);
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
    if ($block['blockName'] !== $name) return false;
    if ($name === 'core/list' && str_starts_with($field, 'list-')) {
        return bagged_assistant_edit_list($block, $field, $value);
    }
    if ($block['innerBlocks']) {
        return false;
    }
    $html = $block['innerHTML'];
    if ($field === 'level' && $name === 'core/heading') {
        if (!preg_match('/^H?([1-6])$/iD', $value, $match)) return false;
        $level = (int) $match[1];
        if (!in_array($level, bagged_assistant_heading_levels($block), true)) return false;
        $old = $block['attrs']['level'] ?? 2;
        $html = preg_replace_callback("~(\A\s*<|</(?=h$old>\s*\z))h$old(?=[\s>])~i",
            static fn (array $tag): string => $tag[1] . 'h' . $level, $html, -1, $replacements);
        if ($replacements !== 2 || $html === null) return false;
        if ($level === 2) unset($block['attrs']['level']);
        else $block['attrs']['level'] = $level;
    } elseif ($name === 'core/button' && in_array($field, ['link-new-tab', 'link-nofollow'], true)) {
        $html = bagged_assistant_button_link_edit($block, $field, $value);
        if ($html === null) return false;
    } elseif ($name === 'core/image' && ($field === 'image-link' || $field === 'image-link-remove')) {
        $html = bagged_assistant_write_image_link($block, $value);
        if ($html === null) return false;
    } elseif ($name === 'core/image' && str_starts_with($field, 'image-link-')) {
        $html = bagged_assistant_image_link_option_edit($block, $field, $value);
        if ($html === null) return false;
    } elseif ($name === 'core/image' && $field === 'image') {
        $html = bagged_assistant_replace_image($block, (int) $value);
        if ($html === null) return false;
    } elseif ($name === 'core/image' && $field === 'alt') {
        if (!bagged_assistant_image_can_edit_alt($block, bagged_assistant_image_markup($block))) return false;
        $processor = new WP_HTML_Tag_Processor($html);
        if (!$processor->next_tag('IMG')) return false;
        $processor->set_attribute('alt', sanitize_text_field($value));
        $html = $processor->get_updated_html();
    } elseif ($field === 'url') {
        $processor = new WP_HTML_Tag_Processor($html);
        if (!$processor->next_tag('A')) return false;
        $processor->set_attribute('href', $value);
        $html = $processor->get_updated_html();
    } else {
        $caption = $name === 'core/image' ? bagged_assistant_image_caption($block) : null;
        if (!$caption && ($name === 'core/image' || !empty($block['attrs']['metadata']['bindings']))) return false;
        $inline = $caption ?? bagged_assistant_block_inline($html, $name);
        if (!$inline) return false;
        if ($caption && ($field === 'caption-remove' && $value === '' || $field === 'caption' && !$caption['rich'])) {
            $html = bagged_assistant_save_image_caption($html, $caption, $value);
            if ($html === null) return false;
        } elseif (str_starts_with($field, 'inline-') || $inline['rich']) {
            if (!str_starts_with($field, 'inline-')) {
                if (count($inline['runs']) !== 1) return false;
                $field = array_key_first($inline['runs']);
            }
            $html = bagged_assistant_block_inline($html, $name, $field, $value)['html'] ?? null;
            if ($html === null) return false;
        } else {
            $text = str_replace("\n", '<br>', esc_html($value));
            $html = preg_replace_callback('~(<(p|li|h[1-6]|a)\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>).*?(</\2>)~is',
                static fn (array $match): string => $match[1] . $text . $match[3], $html, 1, $replacements);
            if (!$replacements || !is_string($html)) return false;
        }
    }
    $block['innerHTML'] = $html;
    $block['innerContent'] = [$html];
    return true;
}

function bagged_workspace_assistant(string $action, mixed $target): void {
    if ($action === 'assistant-fields') {
        $revision = bagged_workspace_change_id();
        $query = $target['query'] ?? '';
        if (!is_string($query) || strlen($query) > 7200 || str_contains($query, "\0")) {
            echo wp_json_encode(['error' => 'The request is too long to find its WordPress fields.']);
            return;
        }
        $catalog = bagged_assistant_catalog($query);
        if (!hash_equals($revision, bagged_workspace_change_id())) {
            echo wp_json_encode(['error' => 'WordPress is still saving. Give it a moment and try again.']);
            return;
        }
        echo wp_json_encode(['data' => [
            'fields' => $catalog->ordered_fields(), 'choices' => (object) $catalog->choices,
            'revision' => $revision,
        ]]);
        return;
    }
    try {
        if (!is_array($target) || !is_string($target['revision'] ?? null) ||
            !hash_equals(bagged_workspace_change_id(), $target['revision']) || !is_array($target['edits'] ?? null)) {
            throw new InvalidArgumentException('WordPress has newer changes. Ask me to review your request again.');
        }
        $edits = $target['edits'];
        if (!$edits || count($edits) > 6) throw new InvalidArgumentException('Choose between one and six changes to apply.');
        $requested = [];
        $selections = [];
        foreach ($edits as $edit) {
            $id = $edit['id'] ?? null;
            if (!is_string($id) || !preg_match('/^[a-z0-9][a-z0-9.:-]{0,89}$/D', $id)) {
                throw new InvalidArgumentException('One of those fields has changed. Ask me to prepare the edits again.');
            }
            $requested[] = $id;
            $value = $edit['value'] ?? null;
            if (is_string($value) && preg_match('/^[1-9][0-9]{0,9}$/D', $value)) $selections[] = (int) $value;
        }
        $catalog = bagged_assistant_catalog('', $requested, array_unique($selections));
        if (!hash_equals(bagged_workspace_change_id(), $target['revision'])) {
            throw new InvalidArgumentException('WordPress changed while checking the review. Ask me to prepare it again.');
        }
        echo wp_json_encode(['data' => $catalog->edit($edits)]);
    } catch (InvalidArgumentException $error) {
        echo wp_json_encode(['error' => $error->getMessage()]);
    }
}
