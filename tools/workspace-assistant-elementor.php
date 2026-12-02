<?php

defined('ABSPATH') || exit;

function bagged_assistant_elementor_types(): array {
    return ['container' => 'Container', 'heading' => 'Heading', 'text-editor' => 'Text Editor', 'image' => 'Image', 'button' => 'Button'];
}

function bagged_assistant_elementor_kind(array $element): string {
    $kind = ($element['elType'] ?? '') === 'widget' ? ($element['widgetType'] ?? '') : ($element['elType'] ?? '');
    return is_string($kind) ? $kind : '';
}

function bagged_assistant_elementor_node(string $type, bool $nested = false): ?array {
    $manager = \Elementor\Plugin::$instance;
    if ($type === 'container' ? !$manager->elements_manager->get_element_types($type) : !$manager->widgets_manager->get_widget_types($type)) {
        return null;
    }
    $node = ['elType' => $type === 'container' ? 'container' : 'widget', 'elements' => []];
    if ($type === 'container') {
        return $node + ['isInner' => $nested, 'settings' => ['content_width' => 'full', 'flex_direction' => 'column']];
    }
    return $node + ['widgetType' => $type, 'settings' => match ($type) {
        'heading' => ['title' => 'New heading', 'header_size' => 'h2'],
        'text-editor' => ['editor' => '<p>Add your text here.</p>'],
        'image' => ['image' => ['id' => 0, 'url' => '']],
        'button' => ['text' => 'Learn more'],
    }];
}

function bagged_assistant_elementor_ids(array $nodes): array {
    $ids = [];
    foreach ($nodes as $node) {
        if (is_string($node['id'] ?? null)) $ids[$node['id']] = true;
        $ids += bagged_assistant_elementor_ids($node['elements'] ?? []);
    }
    return $ids;
}

function bagged_assistant_elementor_copy(array $node, array &$ids): array {
    do { $id = \Elementor\Utils::generate_random_string(); } while (isset($ids[$id]));
    $ids[$id] = true;
    $node['id'] = $id;
    unset($node['settings']['_element_id'], $node['settings']['css_id']);
    foreach ($node['elements'] ?? [] as $index => $child) {
        $node['elements'][$index] = bagged_assistant_elementor_copy($child, $ids);
    }
    return $node;
}

function bagged_assistant_elementor_can_duplicate(array $node): bool {
    if (!isset(bagged_assistant_elementor_types()[bagged_assistant_elementor_kind($node)])) return false;
    foreach ($node['elements'] ?? [] as $child) {
        if (!bagged_assistant_elementor_can_duplicate($child)) return false;
    }
    return true;
}

function bagged_assistant_elementor_update_node(array &$nodes, string $id, callable $edit): bool {
    foreach ($nodes as $index => &$node) {
        if (($node['id'] ?? '') === $id) return $edit($nodes, $index);
        if (!empty($node['elements']) && bagged_assistant_elementor_update_node($node['elements'], $id, $edit)) return true;
    }
    return false;
}

function bagged_assistant_elementor_can_create_page(): bool {
    $page = get_post_type_object('page');
    return did_action('elementor/loaded') && $page && current_user_can($page->cap->create_posts)
        && \Elementor\User::is_current_user_can_edit_post_type('page');
}

function bagged_assistant_elementor_page(int $id): ?\Elementor\Core\DocumentTypes\Page {
    if (get_post_type($id) !== 'page' || !current_user_can('edit_post', $id)
        || !in_array(get_post_status($id), ['draft', 'pending', 'publish'], true)) return null;
    $document = \Elementor\Plugin::$instance->documents->get($id);
    return $document instanceof \Elementor\Core\DocumentTypes\Page && $document->is_editable_with_elementor() ? $document : null;
}

function bagged_assistant_elementor_available_title(string $title): bool {
    return !get_posts(['post_type' => 'page', 'post_status' => 'any', 'title' => $title, 'numberposts' => 1]);
}

function bagged_assistant_elementor_write_draft(string $title, int $source = 0): bool {
    if (!bagged_assistant_elementor_can_create_page() || !bagged_assistant_elementor_available_title($title)) return false;
    $documents = \Elementor\Plugin::$instance->documents;
    $post = ['post_type' => 'page', 'post_title' => $title, 'post_status' => 'draft'];
    $meta = [\Elementor\Core\Base\Document::TYPE_META_KEY => \Elementor\Core\DocumentTypes\Page::get_type()];
    $nodes = [];
    if ($source > 0) {
        $document = bagged_assistant_elementor_page($source);
        if (!$document) return false;
        $original = get_post($source);
        $post += ['post_parent' => $original->post_parent, 'post_excerpt' => $original->post_excerpt];
        $nodes = $document->get_elements_data();
        foreach ([\Elementor\Core\Base\Document::PAGE_META_KEY, '_wp_page_template', '_thumbnail_id'] as $key) {
            if (metadata_exists('post', $source, $key)) $meta[$key] = get_post_meta($source, $key, true);
        }
    }
    $id = wp_insert_post(wp_slash($post + ['meta_input' => $meta]), true);
    if (!is_int($id) || $id <= 0) return false;
    $saved = false;
    try {
        $copy = $documents->get($id, false);
        if (!$copy instanceof \Elementor\Core\DocumentTypes\Page || $copy->get_main_id() !== $id) return false;
        $copy->set_is_built_with_elementor(true);
        $saved = $copy->save(['elements' => $nodes]) && $copy->is_built_with_elementor() && get_post_status($id) === 'draft'
            && metadata_exists('post', $id, \Elementor\Core\Base\Document::ELEMENTOR_DATA_META_KEY)
            && $copy->get_elements_data() === $nodes;
        return $saved;
    } finally {
        // Incompatible widget data must not leave an incomplete duplicate in Pages.
        if (!$saved) wp_delete_post($id, true);
    }
}

function bagged_assistant_elementor_lifecycle(Bagged_Assistant_Fields $catalog, array $posts): void {
    if (!bagged_assistant_elementor_can_create_page()) return;
    $catalog->add('new.elementor-page', 'Create a blank Elementor page draft (value is the title)', 'draft', 'New draft', null,
        'Elementor', '/wp-admin/post-new.php?post_type=page', static fn (string $title): bool => bagged_assistant_elementor_write_draft($title),
        'bagged_assistant_elementor_available_title');
    foreach ($posts as $post) {
        if ($post->post_type !== 'page' || !bagged_assistant_elementor_page($post->ID)) continue;
        $label = Bagged_Assistant_Fields::plain($post->post_title ?: 'Untitled Elementor page', 65);
        $id = $post->ID;
        $catalog->add("elementor.$id.duplicate-page", "Duplicate $label as a new Elementor page draft (value is the new title)", 'draft', 'New draft', null,
            'Elementor', '/wp-admin/post.php?post=' . $id . '&action=elementor',
            static fn (string $title): bool => bagged_assistant_elementor_write_draft($title, $id), 'bagged_assistant_elementor_available_title');
    }
}

function bagged_assistant_elementor_save(int $post, callable $change): bool {
    if (!current_user_can('edit_post', $post) || !in_array(get_post_status($post), ['draft', 'pending', 'publish'], true)) return false;
    $document = \Elementor\Plugin::$instance->documents->get($post);
    if (!$document?->is_editable_with_elementor()) return false;
    $nodes = $document->get_elements_data();
    return $change($nodes) && $document->save(['elements' => $nodes]);
}

function bagged_assistant_elementor_insert(int $post, string $target, string $type): bool {
    if (!isset(bagged_assistant_elementor_types()[$type]) || ($target === '' && $type !== 'container')) return false;
    $node = bagged_assistant_elementor_node($type, $target !== '');
    if (!$node) return false;
    return bagged_assistant_elementor_save($post, static function (array &$nodes) use ($target, $node): bool {
        $ids = bagged_assistant_elementor_ids($nodes);
        $node = bagged_assistant_elementor_copy($node, $ids);
        if ($target === '') {
            $nodes[] = $node;
            return true;
        }
        return bagged_assistant_elementor_update_node($nodes, $target, static function (array &$siblings, int $index) use ($node): bool {
            if (bagged_assistant_elementor_kind($siblings[$index]) !== 'container') return false;
            $siblings[$index]['elements'][] = $node;
            return true;
        });
    });
}

function bagged_assistant_elementor_structure(int $post, string $target, string $kind, string $action, int $position = 0): bool {
    return bagged_assistant_elementor_save($post, static function (array &$nodes) use ($target, $kind, $action, $position): bool {
        $ids = $action === 'duplicate' ? bagged_assistant_elementor_ids($nodes) : [];
        return bagged_assistant_elementor_update_node($nodes, $target, static function (array &$siblings, int $index) use ($kind, $action, $position, &$ids): bool {
            $node = $siblings[$index];
            if (bagged_assistant_elementor_kind($node) !== $kind) return false;
            if ($action === 'duplicate') {
                if (!bagged_assistant_elementor_can_duplicate($node)) return false;
                array_splice($siblings, $index + 1, 0, [bagged_assistant_elementor_copy($node, $ids)]);
            } elseif ($action === 'remove') {
                array_splice($siblings, $index, 1);
            } else {
                if ($position < 1 || $position > count($siblings)) return false;
                array_splice($siblings, $index, 1);
                array_splice($siblings, $position - 1, 0, [$node]);
            }
            return true;
        });
    });
}

function bagged_assistant_elementor_move_index(array $nodes, array &$index, string $parent = '', string $trail = '', bool $supported = true): void {
    $types = bagged_assistant_elementor_types();
    foreach ($nodes as $offset => $node) {
        $id = $node['id'] ?? '';
        $kind = bagged_assistant_elementor_kind($node);
        $path = $trail . ($offset + 1);
        $valid = is_string($id) && preg_match('/^[0-9a-f]{3,32}$/D', $id);
        $eligible = $supported && $valid && isset($types[$kind]) && ($kind === 'container' || $parent !== '');
        if ($valid) $index[$id] = array_key_exists($id, $index) ? null : compact('id', 'kind', 'path', 'parent', 'eligible');
        if (!empty($node['elements'])) {
            bagged_assistant_elementor_move_index($node['elements'], $index, (string) $id, "$path.", $eligible && $kind === 'container');
        }
    }
}

function bagged_assistant_elementor_move_allowed(array $source, ?array $destination): bool {
    if (!$source['eligible'] || !$destination || !$destination['eligible'] || $source['parent'] === $destination['id']) return false;
    if ($destination['id'] === '') return $source['kind'] === 'container';
    return $destination['kind'] === 'container' && $source['id'] !== $destination['id']
        && !str_starts_with($destination['path'], $source['path'] . '.');
}

function bagged_assistant_elementor_move(int $post, string $id, string $kind, string $destination): bool {
    return bagged_assistant_elementor_save($post, static function (array &$nodes) use ($post, $id, $kind, $destination): bool {
        $index = ['' => ['id' => '', 'eligible' => true]];
        bagged_assistant_elementor_move_index($nodes, $index);
        $source = $index[$id] ?? null;
        if (!$source || $source['kind'] !== $kind || !bagged_assistant_elementor_move_allowed($source, $index[$destination] ?? null)) return false;
        $moving = null;
        if (!bagged_assistant_elementor_update_node($nodes, $id, static function (array &$siblings, int $offset) use (&$moving): bool {
            $moving = array_splice($siblings, $offset, 1)[0];
            return true;
        })) return false;
        if ($kind === 'container') $moving['isInner'] = $destination !== '';
        if ($destination === '') {
            $nodes[] = $moving;
        } elseif (!bagged_assistant_elementor_update_node($nodes, $destination, static function (array &$siblings, int $offset) use ($moving): bool {
            $siblings[$offset]['elements'][] = $moving;
            return true;
        })) {
            return false;
        }
        // Elementor can drop elements that its active widget or child registry no longer supports.
        $document = \Elementor\Plugin::$instance->documents->get($post);
        return $document->get_elements_raw_data($nodes) === $nodes;
    });
}

function bagged_assistant_elementor_style_controls(string $kind): array {
    $align = ['Alignment (left, center, or right)', 'logical-align', true];
    $controls = match ($kind) {
        'heading' => [
            'align' => $align, 'title_color' => ['Text color (hex, e.g. #284731)', 'color', false],
            'header_size' => ['Heading HTML tag (h1–h6, div, span, or p)', 'heading-tag', false],
        ],
        'text-editor' => ['align' => $align, 'text_color' => ['Text color (hex, e.g. #284731)', 'color', false]],
        'image' => [
            'align' => $align, 'width' => ['Image Width (e.g. 80% or 320px)', 'width', true],
            'space' => ['Image Max Width (e.g. 80% or 320px)', 'width', true],
            'height' => ['Image Height (e.g. 240px or 35vh)', 'image-height', true],
            'object-fit' => ['Image Object Fit (fill, cover, contain, scale down, or default)', 'image-fit', true],
            'object-position' => ['Image Object Position (e.g. top center or bottom left)', 'image-position', true],
            'opacity' => ['Image Normal Opacity (10%–100% or 0.10–1)', 'image-opacity', false],
        ],
        'button' => ['align' => ['Alignment (left, center, or right)', 'align', true], 'button_text_color' => ['Text color (hex, e.g. #284731)', 'color', false]],
        'container' => [
            'flex_direction' => ['Layout direction (row, column, row-reverse, or column-reverse)', 'direction', true],
            'flex_justify_content' => ['Justify Content (start, center, end, space-between, space-around, or space-evenly)', 'justify-content', true],
            'flex_align_items' => ['Align Items (start, center, end, or stretch)', 'align-items', true],
        ],
        default => [],
    };
    if (!$controls) return [];
    if (in_array($kind, ['heading', 'text-editor', 'button'], true)) {
        $controls += [
            'typography_font_family' => ['Local Typography Family (font name or default)', 'typography-family', false],
            'typography_font_size' => ['Local Typography Font Size (px, em, rem, or vw)', 'typography-size', true],
            'typography_font_weight' => ['Local Typography Font Weight (100–900, normal, or bold)', 'typography-weight', false],
            'typography_text_transform' => ['Local Typography Transform (uppercase, lowercase, capitalize, none, or default)', 'typography-transform', false],
            'typography_font_style' => ['Local Typography Style (normal, italic, oblique, or default)', 'typography-style', false],
            'typography_text_decoration' => ['Local Typography Decoration (underline, overline, line-through, none, or default)', 'typography-decoration', false],
            'typography_line_height' => ['Local Typography Line Height (px, em, rem, lh, or rlh)', 'typography-line', true],
            'typography_letter_spacing' => ['Local Typography Letter Spacing (px, em, or rem)', 'typography-spacing', true],
            'typography_word_spacing' => ['Local Typography Word Spacing (px, em, or rem)', 'typography-word-spacing', true],
        ];
    }
    $prefix = $kind === 'container' ? '' : '_';
    return $controls + [
        $prefix . 'margin' => ['Margin (1–4 px or % values, top/right/bottom/left)', 'margin', true],
        $prefix . 'padding' => ['Padding (1–4 px or % values, top/right/bottom/left)', 'padding', true],
    ];
}

function bagged_assistant_elementor_spacing(string $value, bool $allow_negative): ?array {
    $tokens = preg_split('/\s+/', trim($value), 5, PREG_SPLIT_NO_EMPTY);
    if (!$tokens || count($tokens) > 4) return null;
    $values = [];
    $unit = '';
    foreach ($tokens as $token) {
        if (!preg_match('/^(-?(?:0|[1-9]\d{0,2}))(px|%)?$/D', $token, $match)) return null;
        $size = (int) $match[1];
        $suffix = $match[2] ?? '';
        if ((!$allow_negative && $size < 0) || (!$suffix && $size) ||
            ($suffix && $unit && $suffix !== $unit) || abs($size) > ($suffix === '%' ? 100 : 500)) return null;
        $unit = $suffix ?: $unit;
        $values[] = (string) $size;
    }
    $top = $values[0];
    $right = $values[1] ?? $top;
    $bottom = $values[2] ?? $top;
    $left = $values[3] ?? $right;
    return ['unit' => $unit ?: 'px', 'top' => $top, 'right' => $right, 'bottom' => $bottom, 'left' => $left,
        'isLinked' => $top === $right && $top === $bottom && $top === $left];
}

function bagged_assistant_elementor_typography_value(string $format, string $value): mixed {
    $value = trim($value);
    if ($format === 'typography-family') {
        if (strtolower($value) === 'default') return '';
        return preg_match('/\A[\p{L}\p{N}][\p{L}\p{N} _.-]{0,79}\z/u', $value) && isset(\Elementor\Fonts::get_fonts()[$value]) ? $value : null;
    }
    $value = strtolower($value);
    $choices = match ($format) {
        'typography-transform' => ['uppercase', 'lowercase', 'capitalize', 'none', 'default'],
        'typography-style' => ['normal', 'italic', 'oblique', 'default'],
        'typography-decoration' => ['underline', 'overline', 'line-through', 'none', 'default'],
        default => [],
    };
    if ($choices) return in_array($value, $choices, true) ? ($value === 'default' ? '' : $value) : null;
    if ($format === 'typography-weight') return preg_match('/^(?:[1-9]00|normal|bold)$/D', $value) ? $value : null;
    if (!preg_match('/^(-?\d{1,3}(?:\.\d{1,3})?)(px|em|rem|vw|lh|rlh)$/D', $value, $parts)) return null;
    [, $size, $unit] = $parts;
    $size += 0;
    $ranges = match ($format) {
        'typography-size' => ['px' => [1, 200], 'em' => [.01, 20], 'rem' => [.01, 20], 'vw' => [.1, 10]],
        'typography-line' => ['px' => [1, 100], 'em' => [.01, 10], 'rem' => [.01, 10], 'lh' => [.01, 10], 'rlh' => [.01, 10]],
        'typography-spacing' => ['px' => [-5, 10], 'em' => [0, 1], 'rem' => [0, 1]],
        'typography-word-spacing' => ['px' => [0, 50], 'em' => [0, 5], 'rem' => [0, 5]],
        default => [],
    };
    if (!isset($ranges[$unit]) || $size < $ranges[$unit][0] || $size > $ranges[$unit][1]) return null;
    return ['unit' => $unit, 'size' => $size, 'sizes' => []];
}

function bagged_assistant_elementor_style_value(string $kind, string $value): mixed {
    switch ($kind) {
        case 'align': return in_array($value, ['left', 'center', 'right'], true) ? $value : null;
        case 'logical-align': return match ($value) {
            'left' => is_rtl() ? 'end' : 'start',
            'right' => is_rtl() ? 'start' : 'end',
            'center', 'start', 'end' => $value,
            default => null,
        };
        case 'color': return preg_match('/^#[0-9a-f]{6}$/iD', $value) ? strtolower($value) : null;
        case 'heading-tag': return preg_match('/^(?:h[1-6]|div|span|p)$/D', $value) ? $value : null;
        case 'direction': return in_array($value, ['row', 'column', 'row-reverse', 'column-reverse'], true) ? $value : null;
        case 'justify-content':
        case 'align-items':
            $value = str_replace(' ', '-', strtolower($value));
            $value = in_array($value, ['start', 'end'], true) ? 'flex-' . $value : $value;
            $choices = $kind === 'justify-content' ? ['space-between', 'space-around', 'space-evenly'] : ['stretch'];
            return in_array($value, ['flex-start', 'center', 'flex-end', ...$choices], true) ? $value : null;
        case 'margin':
        case 'padding':
            return bagged_assistant_elementor_spacing($value, $kind === 'margin');
        case 'width':
            if (!preg_match('/^([1-9]\d{0,3})(px|%)$/D', $value, $matches)) return null;
            $size = (int) $matches[1];
            return $size <= ($matches[2] === '%' ? 100 : 1000) ? ['size' => $size, 'unit' => $matches[2], 'sizes' => []] : null;
        case 'image-height':
            if (!preg_match('/\A(\d{1,3}(?:\.\d{1,2})?)(px|vh)\z/', $value, $matches)) return null;
            $size = $matches[1] + 0;
            return $size >= 1 && $size <= ($matches[2] === 'vh' ? 100 : 500) ? ['size' => $size, 'unit' => $matches[2], 'sizes' => []] : null;
        case 'image-fit':
            $fit = str_replace(' ', '-', strtolower($value));
            if ($fit === 'default') return '';
            return in_array($fit, ['fill', 'cover', 'contain', 'scale-down'], true) ? $fit : null;
        case 'image-position':
            $position = strtolower($value);
            return preg_match('/\A(?:top|center|bottom) (?:left|center|right)\z/', $position) ? $position : null;
        case 'image-opacity':
            if (preg_match('/\A(\d{2,3})%\z/', $value, $matches)) $size = (int) $matches[1] / 100;
            elseif (preg_match('/\A(?:0(?:\.\d{1,2})?|1(?:\.0{1,2})?)\z/', $value)) $size = $value + 0;
            else return null;
            return $size >= 0.1 && $size <= 1 ? ['size' => $size, 'unit' => 'px', 'sizes' => []] : null;
        case 'typography-size':
        case 'typography-family':
        case 'typography-weight':
        case 'typography-transform':
        case 'typography-style':
        case 'typography-decoration':
        case 'typography-line':
        case 'typography-spacing':
        case 'typography-word-spacing':
            return bagged_assistant_elementor_typography_value($kind, $value);
        default: return null;
    }
}

function bagged_assistant_elementor_typography_defaults(string $kind, array $settings): ?array {
    foreach (['__globals__', '__dynamic__'] as $binding) {
        foreach (array_keys((array) ($settings[$binding] ?? [])) as $key) {
            if (str_starts_with((string) $key, 'typography_')) return null;
        }
    }
    if (($settings['typography_typography'] ?? '') === 'custom') return [];
    $plugin = \Elementor\Plugin::$instance;
    $group = $plugin->widgets_manager->get_widget_types($kind)?->get_controls('typography_typography');
    if (!$group) return null;
    $local = ['typography_typography' => 'custom'];
    $global = $group['global']['default'] ?? '';
    if (!$global || !$plugin->kits_manager->is_custom_typography_enabled()) return $local;
    if (!preg_match('~^globals/typography\?id=(primary|secondary|text|accent)$~D', $global, $match)) return null;
    foreach ((array) $plugin->kits_manager->get_current_settings('system_typography') as $row) {
        if (($row['_id'] ?? '') === $match[1]) {
            // Match Elementor's unlink-default workflow by copying the rest of the displayed kit values.
            return $local + array_filter($row, static fn (string $key): bool => str_starts_with($key, 'typography_'), ARRAY_FILTER_USE_KEY);
        }
    }
    return null;
}

function bagged_assistant_elementor_style_available(array $settings, string $control): bool {
    return !isset($settings['__dynamic__'][$control]) && !isset($settings['__globals__'][$control]) &&
        (!str_starts_with($control, 'flex_') || ($settings['container_type'] ?? 'flex') === 'flex');
}

function bagged_assistant_elementor_typography_available(array $settings, string $control): bool {
    if ($control !== 'typography_font_style') return true;
    $variations = (array) apply_filters('elementor/typography/font_variables', []);
    return !array_key_exists((string) ($settings['typography_font_family'] ?? ''), $variations);
}

function bagged_assistant_elementor_image_responsive_value(array $settings, string $key, string $device): mixed {
    $devices = \Elementor\Plugin::$instance->breakpoints->get_active_devices_list();
    $index = array_search($device, $devices, true);
    if ($index === false) return null;
    foreach (array_slice($devices, $index) as $wider) {
        if ($wider === 'widescreen') break; // A min-width rule cannot supply an inherited value to these devices.
        $control = $wider === 'desktop' ? $key : $key . '_' . $wider;
        if (!bagged_assistant_elementor_style_available($settings, $control)) return null;
        $value = $settings[$control] ?? '';
        if (is_array($value) ? ($value['size'] ?? '') !== '' : $value !== '') return $value;
    }
    return null;
}

function bagged_assistant_elementor_image_style_available(array $settings, string $control): bool {
    if (!preg_match('/\A(object-fit|object-position)(?:_(tablet|mobile))?\z/', $control, $parts)) return true;
    $device = $parts[2] ?? 'desktop';
    $height = bagged_assistant_elementor_image_responsive_value($settings, 'height', $device);
    if (!is_array($height)) return false;
    if ($parts[1] === 'object-fit') return true;
    return in_array(bagged_assistant_elementor_image_responsive_value($settings, 'object-fit', $device), ['cover', 'contain', 'scale-down'], true);
}

function bagged_assistant_prepare_elementor_style_edits(array $edits): array {
    $groups = [];
    foreach ($edits as $id => $value) {
        if (!preg_match('/\Aelstyle\.(\d+)\.([0-9a-f]{3,32})\.(object-fit|object-position|typography-font-family|typography-font-style)(?:-(tablet|mobile))?\z/', $id, $parts)) continue;
        $groups[$parts[1]][$parts[2]][$parts[3]][] = [$id, $value, $parts[4] ?? ''];
    }
    $depends_on = [];
    foreach ($groups as $post => $widgets) {
        foreach ($widgets as $widget => $changes) {
            $fit = $changes['object-fit'] ?? [];
            $position = $changes['object-position'] ?? [];
            $family = $changes['typography-font-family'][0] ?? null;
            $style = $changes['typography-font-style'][0] ?? null;
            if (!($fit && $position) && !($family && $style)) continue;

            $nodes = \Elementor\Plugin::$instance->documents->get((int) $post)?->get_elements_data() ?? [];
            $settings = [];
            bagged_assistant_elementor_update_node($nodes, (string) $widget, static function (array &$siblings, int $index) use (&$settings): bool {
                $settings = $siblings[$index]['settings'] ?? [];
                return true;
            });
            if ($family && $style) {
                $settings['typography_font_family'] = bagged_assistant_elementor_style_value('typography-family', $family[1]);
                if (!bagged_assistant_elementor_typography_available($settings, 'typography_font_style')) {
                    throw new InvalidArgumentException('The selected Elementor font hides Font Style. Review the font family or the style separately.');
                }
                $depends_on[$style[0]] = [$family[0] => $family[1]];
            }
            if ($fit && $position) {
                $prerequisites = [];
                foreach ($fit as [$id, $value, $device]) {
                    $settings['object-fit' . ($device === '' ? '' : '_' . $device)] = bagged_assistant_elementor_style_value('image-fit', $value);
                    $prerequisites[$id] = $value;
                }
                foreach ($position as [$id, , $device]) {
                    if (!bagged_assistant_elementor_image_style_available($settings, 'object-position' . ($device === '' ? '' : '_' . $device))) {
                        throw new InvalidArgumentException('The proposed Object Fit hides Object Position for this image on the selected device. Choose Cover, Contain, or Scale Down to adjust the position.');
                    }
                    $depends_on[$id] = $prerequisites;
                }
            }
        }
    }
    $ordered = [];
    foreach ($edits as $id => $value) {
        $ordered += $depends_on[$id] ?? [];
        $ordered[$id] = $value;
    }
    return $ordered;
}

function bagged_assistant_elementor_style(int $post, string $target, string $kind, string $control, string $format, string $value): bool {
    $normalized = bagged_assistant_elementor_style_value($format, $value);
    if ($normalized === null) return false;
    return bagged_assistant_elementor_save($post, static function (array &$nodes) use ($target, $kind, $control, $normalized): bool {
        return bagged_assistant_elementor_update_node($nodes, $target, static function (array &$siblings, int $index) use ($kind, $control, $normalized): bool {
            $element = &$siblings[$index];
            $settings = $element['settings'] ?? [];
            if (bagged_assistant_elementor_kind($element) !== $kind || !bagged_assistant_elementor_style_available($settings, $control) ||
                ($kind === 'image' && !bagged_assistant_elementor_image_style_available($settings, $control))) {
                return false;
            }
            if (str_starts_with($control, 'typography_')) {
                $local = bagged_assistant_elementor_typography_defaults($kind, $settings);
                if ($local === null) return false;
                $settings = array_replace($settings, $local);
                if (!bagged_assistant_elementor_typography_available($settings, $control)) return false;
                $element['settings'] = $settings;
            }
            if (isset($normalized['isLinked']) && ($element['settings'][$control]['isLinked'] ?? true) === false) {
                $normalized['isLinked'] = false;
            }
            $element['settings'][$control] = $normalized;
            return true;
        });
    });
}

function bagged_assistant_elementor_styles(Bagged_Assistant_Fields $catalog, int $post, array $node, string $kind, string $name): void {
    $id = $node['id'];
    $settings = $node['settings'] ?? [];
    $manager = \Elementor\Plugin::$instance;
    $native = $kind === 'container' ? $manager->elements_manager->get_element_types($kind) : $manager->widgets_manager->get_widget_types($kind);
    if (!$native) return;
    $breakpoints = $manager->breakpoints->get_active_breakpoints();
    $controls = bagged_assistant_elementor_style_controls($kind);
    $typography = isset($controls['typography_font_family']) ? bagged_assistant_elementor_typography_defaults($kind, $settings) : null;
    $effective = array_replace($settings, $typography ?? []);
    foreach ($controls as $key => [$label, $format, $responsive]) {
        $type_control = str_starts_with($key, 'typography_');
        if ($type_control && ($typography === null || !bagged_assistant_elementor_typography_available($effective, $key))) continue;
        $base = $native->get_controls($key);
        if (!$base) continue;
        $devices = $responsive ? ['' => $type_control ? 'Desktop ' : '', '_tablet' => 'Tablet ', '_mobile' => 'Phone '] : ['' => ''];
        foreach ($devices as $suffix => $device) {
            $control = $key . $suffix;
            if (!bagged_assistant_elementor_style_available($settings, $control)) continue;
            if ($kind === 'image' && !bagged_assistant_elementor_image_style_available($settings, $control)) continue;
            // Elementor builds some device-specific controls in the JavaScript editor only.
            if ($suffix !== '' && !isset($breakpoints[substr($suffix, 1)])) continue;
            if ($suffix !== '' && !$native->get_controls($control) && empty($base['is_responsive'])) continue;
            $current = $settings[$control] ?? ($format === 'heading-tag' ? ($base['default'] ?? 'h2') : '');
            if ($type_control) $current = $typography[$control] ?? ($current === '' ? 'Default' : $current);
            if ($kind === 'image' && in_array($key, ['space', 'height', 'object-fit', 'object-position'], true)) {
                $current = bagged_assistant_elementor_image_responsive_value($settings, $key, $suffix === '' ? 'desktop' : substr($suffix, 1))
                    ?? ($key === 'object-position' ? ($base['default'] ?? 'center center') : 'Default');
            }
            if ($format === 'image-opacity') {
                $opacity = $current['size'] ?? '';
                $current = $opacity === '' ? 'Default' : $opacity;
            }
            if (in_array($format, ['margin', 'padding'], true)) {
                $current = is_array($current) ? implode(' ', array_map(static function (string $side) use ($current): string {
                    $value = $current[$side] ?? '';
                    return $value === '' ? 'Default' : $value . ($current['unit'] ?? '');
                }, ['top', 'right', 'bottom', 'left'])) : 'Default';
            } elseif (is_array($current)) {
                $current = ($current['size'] ?? '') . ($current['unit'] ?? '');
            }
            $screen = bagged_assistant_screen('post', 'elementor-style', $post, ['widget' => $id, 'control' => $control]);
            $catalog->add("elstyle.$post.$id." . str_replace('_', '-', ltrim($control, '_')), "$name · $device$label", 'text', (string) $current, null,
                'Elementor', $screen, static fn (string $value): bool => bagged_assistant_elementor_style($post, $id, $kind, $control, $format, $value),
                static fn (string $value): bool => bagged_assistant_elementor_style_value($format, $value) !== null);
        }
    }
}

function bagged_assistant_elementor_link_settings(array $node, string $kind): ?array {
    if (!in_array($kind, ['heading', 'button'], true) || bagged_assistant_elementor_kind($node) !== $kind) return null;
    $settings = $node['settings'] ?? [];
    if (!bagged_assistant_elementor_style_available($settings, 'link')) return null;
    $control = \Elementor\Plugin::$instance->widgets_manager->get_widget_types($kind)?->get_controls('link');
    if (($control['type'] ?? '') !== \Elementor\Controls_Manager::URL) return null;
    $link = $settings['link'] ?? $control['default'] ?? [];
    return is_array($link) && is_string($link['url'] ?? null) && $link['url'] !== '' ? $link : null;
}

function bagged_assistant_elementor_link_options(Bagged_Assistant_Fields $catalog, int $post, array $node, string $kind, string $label): void {
    $link = bagged_assistant_elementor_link_settings($node, $kind);
    if (!$link) return;
    $id = $node['id'];
    $screen = bagged_assistant_screen('post', 'link', $post, ['widget' => $id]);
    if (!$screen) return;

    foreach (['is_external' => ['link-new-tab', 'Open link in a new window'], 'nofollow' => ['link-nofollow', 'Add nofollow to link']]
        as $option => [$key, $description]) {
        $catalog->add("elementor.$post.$id.$key", "$label · $description (yes or no)", 'text', empty($link[$option]) ? 'No' : 'Yes',
            null, 'Elementor', $screen . '&bagged_control=' . $option, static function (string $value) use ($post, $id, $kind, $option): bool {
                return bagged_assistant_elementor_save($post, static function (array &$nodes) use ($id, $kind, $option, $value): bool {
                    return bagged_assistant_elementor_update_node($nodes, $id, static function (array &$siblings, int $index) use ($kind, $option, $value): bool {
                        $node = &$siblings[$index];
                        $link = bagged_assistant_elementor_link_settings($node, $kind);
                        if (!$link) return false;
                        $link[$option] = strtolower($value) === 'yes' ? 'on' : '';
                        $node['settings']['link'] = $link;
                        return true;
                    });
                });
            }, static fn (string $value): bool => in_array(strtolower($value), ['yes', 'no'], true));
    }
}

function bagged_assistant_elementor_image_caption_choices(array $node): array {
    if (bagged_assistant_elementor_kind($node) !== 'image') return [];
    $settings = $node['settings'] ?? [];
    if (empty($settings['image']['url']) || !bagged_assistant_elementor_style_available($settings, 'image') ||
        !bagged_assistant_elementor_style_available($settings, 'caption_source')) return [];
    $widget = \Elementor\Plugin::$instance->widgets_manager->get_widget_types('image');
    $control = $widget?->get_controls('caption_source');
    if (($control['type'] ?? '') !== \Elementor\Controls_Manager::SELECT) return [];
    // Elementor strips option labels from the frontend control stack used by the bridge.
    $modes = ['none' => __('None', 'elementor'), 'attachment' => __('Attachment Caption', 'elementor'),
        'custom' => __('Custom Caption', 'elementor')];
    return isset($control['options']) ? array_intersect_key($control['options'], $modes) : $modes;
}

function bagged_assistant_elementor_write_image_caption(int $post, string $id, string $mode, ?string $caption = null): bool {
    return bagged_assistant_elementor_save($post, static function (array &$nodes) use ($id, $mode, $caption): bool {
        return bagged_assistant_elementor_update_node($nodes, $id, static function (array &$siblings, int $index) use ($mode, $caption): bool {
            $node = &$siblings[$index];
            if (!isset(bagged_assistant_elementor_image_caption_choices($node)[$mode])) return false;
            if ($caption !== null) {
                if (!bagged_assistant_elementor_style_available($node['settings'], 'caption')) return false;
                $node['settings']['caption'] = $caption;
            }
            $node['settings']['caption_source'] = $mode;
            return true;
        });
    });
}

function bagged_assistant_elementor_image_captions(Bagged_Assistant_Fields $catalog, int $post, array $node, string $label): void {
    $modes = bagged_assistant_elementor_image_caption_choices($node);
    if (!$modes) return;
    $id = $node['id'];
    $screen = bagged_assistant_screen('post', 'image', $post, ['widget' => $id]);
    if (!$screen) return;
    $key = "elementor.$post.$id";
    $setting = $node['settings'];
    $mode = is_string($setting['caption_source'] ?? null) ? $setting['caption_source'] : 'none';
    $mode_screen = $screen . '&bagged_control=caption_source';
    $catalog->options('imagecaptions', $modes);
    $catalog->add("$key.caption-source", "$label · Image Caption source", 'choice', $modes[$mode] ?? 'None', 'imagecaptions',
        'Elementor', $mode_screen, static fn (string $value): bool => bagged_assistant_elementor_write_image_caption($post, $id, $value));
    $widget = \Elementor\Plugin::$instance->widgets_manager->get_widget_types('image');
    $caption_control = $widget->get_controls('caption');
    if (isset($modes['custom']) && ($caption_control['type'] ?? '') === \Elementor\Controls_Manager::TEXT &&
        bagged_assistant_elementor_style_available($setting, 'caption')) {
        $caption_screen = $mode === 'custom' ? $screen . '&bagged_control=caption' : $mode_screen;
        $catalog->add("$key.custom-caption", "$label · Set custom image caption text", 'text',
            $mode === 'custom' ? (string) ($setting['caption'] ?? '') : 'Custom caption is off', null, 'Elementor', $caption_screen,
            static fn (string $value): bool => bagged_assistant_elementor_write_image_caption($post, $id, 'custom', $value));
    }
}

function bagged_assistant_check_elementor_caption_batch(array $edits): void {
    foreach (array_keys($edits) as $id) {
        if (!preg_match('/^elementor\.(\d+)\.([0-9a-f]{3,32})\.(caption-source|custom-caption)$/D', $id, $match)) continue;
        [, $post, $widget, $field] = $match;
        if ($field === 'caption-source' && isset($edits["elementor.$post.$widget.custom-caption"])) {
            throw new InvalidArgumentException('Choose a caption source or set custom caption text for an image in this review.');
        }
        if (($edits["widget.$post.$widget.image"] ?? '') === '0') {
            throw new InvalidArgumentException('Keep the image selected to change its caption.');
        }
    }
}

function bagged_assistant_elementor_tree(Bagged_Assistant_Fields $catalog, int $post, string $page, array $nodes, array $move_index, array $destinations, string $trail = ''): void {
    $types = bagged_assistant_elementor_types();
    foreach ($nodes as $index => $node) {
        $id = $node['id'] ?? '';
        $kind = bagged_assistant_elementor_kind($node);
        $children = $node['elements'] ?? [];
        $position = $index + 1;
        $settings = $node['settings'] ?? [];
        $name = $types[$kind] ?? ucfirst($kind);
        $detail = $settings['_title'] ?? match ($kind) {
            'heading' => $settings['title'] ?? '',
            'button' => $settings['text'] ?? '',
            'text-editor' => $settings['editor'] ?? '',
            'image' => !empty($settings['image']['id']) ? get_the_title((int) $settings['image']['id']) : '',
            'container' => $children[0]['settings']['title'] ?? '',
            default => '',
        };
        $label = "$page · $name $trail$position" . (is_string($detail) && $detail !== '' ? ' · ' . Bagged_Assistant_Fields::plain($detail, 38) : '');
        if (isset($types[$kind]) && is_string($id) && preg_match('/^[0-9a-f]{3,32}$/D', $id)) {
            $screen = bagged_assistant_screen('post', 'content', $post, ['widget' => $id]);
            if (!$screen) continue;
            $key = "elementor.$post.$id";
            if ($kind === 'container') {
                $catalog->add("$key.add-widget", "$label · Add an element (heading, text-editor, image, button, or container)", 'text', 'New element', null,
                    'Elementor', $screen, static fn (string $value): bool => bagged_assistant_elementor_insert($post, $id, $value),
                    static fn (string $value): bool => isset($types[$value]));
            }
            if (bagged_assistant_elementor_can_duplicate($node)) {
                $catalog->add("$key.duplicate", "$label · Duplicate this element (value: duplicate)", 'text', 'Original element', null,
                    'Elementor', $screen, static fn (): bool => bagged_assistant_elementor_structure($post, $id, $kind, 'duplicate'),
                    static fn (string $value): bool => $value === 'duplicate');
            }
            $removal = $children ? 'Remove this container and everything inside (value: remove)' : 'Remove this element (value: remove)';
            $catalog->add("$key.remove", "$label · $removal", 'text', 'In this page', null, 'Elementor', $screen,
                static fn (): bool => bagged_assistant_elementor_structure($post, $id, $kind, 'remove'),
                static fn (string $value): bool => $value === 'remove');
            if (count($nodes) > 1) {
                $catalog->add("$key.position", "$label · Position within this container or page", 'position', (string) $position, null,
                    'Elementor', $screen, static fn (string $value): bool => bagged_assistant_elementor_structure($post, $id, $kind, 'position', (int) $value),
                    static fn (string $value): bool => (int) $value <= count($nodes));
            }
            if (isset($move_index[$id])) {
                $source = $move_index[$id];
                $allowed = array_filter($destinations, static fn (array $destination): bool => bagged_assistant_elementor_move_allowed($source, $destination));
                if ($allowed) {
                    $parent = $move_index[$source['parent']]['path'] ?? '';
                    $position_label = $parent === '' ? 'Page root' : "Container $parent";
                    $move_label = isset($allowed['Page root']) ? 'Move to a numbered Container or Page root' : 'Move to a numbered Container';
                    $catalog->add("$key.move", "$label · $move_label", 'text', $position_label, null,
                        'Elementor', $screen, static fn (string $value): bool => bagged_assistant_elementor_move($post, $id, $kind, $allowed[$value]['id']),
                        static fn (string $value): bool => isset($allowed[$value]));
                }
            }
            bagged_assistant_elementor_styles($catalog, $post, $node, $kind, $label);
            bagged_assistant_elementor_link_options($catalog, $post, $node, $kind, $label);
            if ($kind === 'image') bagged_assistant_elementor_image_captions($catalog, $post, $node, $label);
        }
        if ($children) bagged_assistant_elementor_tree($catalog, $post, $page, $children, $move_index, $destinations, "$trail$position.");
    }
}

function bagged_assistant_add_elementor(Bagged_Assistant_Fields $catalog, int $post, string $page, array $nodes): void {
    $catalog->add("elementor.$post.add-container", "$page · Add a top-level Elementor container (value: container)", 'text', 'New container', null,
        'Elementor', '/wp-admin/post.php?post=' . $post . '&action=elementor',
        static fn (): bool => bagged_assistant_elementor_insert($post, '', 'container'), static fn (string $value): bool => $value === 'container');
    $move_index = [];
    bagged_assistant_elementor_move_index($nodes, $move_index);
    $destinations = ['Page root' => ['id' => '', 'eligible' => true]];
    foreach ($move_index as $location) {
        if ($location && $location['eligible'] && $location['kind'] === 'container') {
            $destinations['Container ' . $location['path']] = $location;
        }
    }
    bagged_assistant_elementor_tree($catalog, $post, $page, $nodes, $move_index, $destinations);
}

function bagged_assistant_elementor_catalog(Bagged_Assistant_Fields $catalog, array $posts): void {
    if (!did_action('elementor/loaded')) return;
    foreach ($posts as $post) {
        if (!current_user_can('edit_post', $post->ID)) continue;
        $document = \Elementor\Plugin::$instance->documents->get($post->ID);
        if (!$document?->is_editable_with_elementor()) continue;
        $label = Bagged_Assistant_Fields::plain($post->post_title ?: 'Untitled Elementor page', 42);
        bagged_assistant_add_elementor($catalog, $post->ID, $label, $document->get_elements_data());
    }
}
