<?php

defined('ABSPATH') || exit;

function bagged_assistant_block_patterns(): array {
    return [
        'section-visit-details' => 'Location and hours section',
        'section-photo-story' => 'Photo and story section',
        'section-call-to-action' => 'Next step section',
    ];
}

function bagged_assistant_block_inline(string $html, string $name, string $field = '', string $value = ''): ?array {
    $processor = new WP_HTML_Tag_Processor($html);
    $tag = match ($name) {
        'core/paragraph' => 'P', 'core/list-item' => 'LI', 'core/button' => 'A', 'core/heading' => null, 'core/image' => 'FIGCAPTION',
        default => '',
    };
    if ($tag === '' || !$processor->next_tag($tag)) return null;
    $wrapper = $processor->get_tag();
    if ($name === 'core/heading' && !preg_match('/^H[1-6]$/D', $wrapper ?? '')) return null;
    $runs = [];
    $links = [];
    $active_link = '';
    $rich = false;
    $changed = false;
    $inline_tags = ['A', 'B', 'BR', 'CODE', 'DEL', 'EM', 'I', 'INS', 'KBD', 'MARK', 'S', 'SPAN', 'STRONG', 'SUB', 'SUP'];
    while ($processor->next_token()) {
        if ($processor->get_token_type() === '#text') {
            $text = $processor->get_modifiable_text();
            if (trim($text) === '') continue;
            $key = 'inline-text-' . (count($runs) + 1);
            $runs[$key] = trim($text);
            if ($active_link !== '') $links[$active_link]['text'] .= $text;
            if ($key === $field && $value !== '' && !str_contains($value, "\n")) {
                $leading = substr($text, 0, strlen($text) - strlen(ltrim($text)));
                $trailing = substr($text, strlen(rtrim($text)));
                $changed = $processor->set_modifiable_text($leading . $value . $trailing);
            }
            continue;
        }
        $tag = $processor->get_tag();
        $closing = $processor->is_tag_closer();
        if ($tag === $wrapper && $closing) {
            return ['rich' => $rich, 'runs' => $runs, 'links' => $links, 'html' => $changed ? $processor->get_updated_html() : null];
        }
        if (!in_array($tag, $inline_tags, true)) return null;
        if ($name === 'core/image' && $tag === 'BR') continue;
        $rich = true;
        if ($tag !== 'A') continue;
        if ($closing) {
            $active_link = '';
        } else {
            if ($active_link !== '' || $wrapper === 'A') return null;
            $active_link = 'inline-url-' . (count($links) + 1);
            $links[$active_link] = ['href' => (string) $processor->get_attribute('href'), 'text' => ''];
            if ($active_link === $field) $changed = $processor->set_attribute('href', $value);
        }
    }
    return null;
}

function bagged_assistant_heading_levels(array $block): array {
    $attrs = $block['attrs'];
    $levels = [1, 2, 3, 4, 5, 6];
    $current = $attrs['level'] ?? 2;
    $html = $block['innerHTML'];
    if ($block['innerBlocks'] || !empty($attrs['metadata']['bindings']) || !in_array($current, $levels, true) ||
        !preg_match("~\A\s*<h$current(?=[\s>])~i", $html) || !preg_match("~</h$current>\s*\z~i", $html) ||
        !bagged_assistant_block_inline($html, 'core/heading')) return [];
    if (!array_key_exists('levelOptions', $attrs)) return $levels;
    return is_array($attrs['levelOptions']) ? array_values(array_filter($levels,
        static fn (int $level): bool => in_array($level, $attrs['levelOptions'], true))) : [];
}

function bagged_assistant_image_caption(array $block): ?array {
    $attrs = $block['attrs'];
    $bindings = $attrs['metadata']['bindings'] ?? [];
    if (!empty($attrs['isDecorative']) || isset($bindings['caption']) || isset($bindings['__default'])) return null;
    $html = $block['innerHTML'];
    $figure = new WP_HTML_Tag_Processor($html);
    if (!$figure->next_tag() || $figure->get_tag() !== 'FIGURE' || !$figure->has_class('wp-block-image') ||
        !preg_match('~</figure>\s*\z~i', $html) || !$figure->next_tag('IMG') ||
        !(string) $figure->get_attribute('src') || $figure->get_attribute('role') === 'none') return null;
    if (!$figure->next_tag('FIGCAPTION')) return ['rich' => false, 'runs' => [], 'links' => [], 'exists' => false];
    $caption = bagged_assistant_block_inline($html, 'core/image');
    return $caption ? $caption + ['exists' => true] : null;
}

function bagged_assistant_save_image_caption(string $html, array $caption, string $value): ?string {
    if (!$caption['exists'] && $value === '') return $html;
    $pattern = $caption['exists']
        ? '~(<figcaption\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>)[\s\S]*?</figcaption>(?=\s*</figure>\s*\z)~i'
        : '~(?=</figure>\s*\z)~i';
    $updated = preg_replace_callback($pattern, static function (array $match) use ($value): string {
        if ($value === '') return '';
        return ($match[1] ?? '<figcaption class="wp-element-caption">') . str_replace("\n", '<br>', esc_html($value)) . '</figcaption>';
    }, $html, 1, $replacements);
    return $replacements ? $updated : null;
}

function bagged_assistant_image_markup(array $block): ?array {
    if ($block['innerBlocks']) return null;

    // Match the image and its optional direct link, leaving any caption links outside the edit.
    $attributes = '[\s/](?:[^<>"\']|"[^"]*"|\'[^\']*\')*';
    $pattern = "~\\A(?<figure>\\s*<figure(?:$attributes)?>\\s*)(?<anchor><a(?:$attributes)?>\\s*)?"
        . "(?<image><img$attributes>)(?(anchor)\\s*</a>)(?=\\s*(?:<figcaption\\b|</figure>))~i";
    $html = $block['innerHTML'];
    if (!preg_match('~</figure>\\s*\\z~i', $html) || !preg_match($pattern, $html, $parts, PREG_UNMATCHED_AS_NULL)) return null;
    $processor = new WP_HTML_Tag_Processor($parts[0]);
    if (!$processor->next_tag('FIGURE') || !$processor->has_class('wp-block-image')) return null;
    $href = '';
    if ($parts['anchor'] !== null) {
        if (!$processor->next_tag('A') || !is_string($href = $processor->get_attribute('href')) || $href === '') return null;
    }
    if (!$processor->next_tag('IMG') || !$processor->get_attribute('src')) return null;
    return ['prefix_length' => strlen($parts[0]), 'figure' => $parts['figure'],
        'image' => $parts['image'], 'src' => (string) $processor->get_attribute('src'), 'href' => $href,
        'decorative' => !empty($block['attrs']['isDecorative']) || $processor->get_attribute('role') === 'none'];
}

function bagged_assistant_image_link(array $block): ?array {
    $bindings = $block['attrs']['metadata']['bindings'] ?? [];
    if (isset($bindings['url']) || isset($bindings['href']) || isset($bindings['__default'])) return null;
    $markup = bagged_assistant_image_markup($block);
    return $markup && !$markup['decorative'] ? $markup : null;
}

function bagged_assistant_image_link_options(array $block): ?WP_HTML_Tag_Processor {
    $bindings = $block['attrs']['metadata']['bindings'] ?? [];
    if (isset($bindings['linkTarget']) || isset($bindings['rel']) || isset($bindings['linkClass'])) return null;
    $image = bagged_assistant_image_link($block);
    if (!$image || $image['href'] === '') return null;
    $link = new WP_HTML_Tag_Processor($block['innerHTML']);
    return $link->next_tag('A') ? $link : null;
}

function bagged_assistant_valid_image_link_option(string $field, string $value): bool {
    return match ($field) {
        'image-link-new-tab' => in_array(strtolower($value), ['yes', 'no'], true),
        'image-link-rel' => strlen($value) <= 250 && ($value === '' ||
            preg_match('/\A[a-z0-9-]+(?:[ \t]+[a-z0-9-]+)*\z/i', $value) &&
            !preg_match('/(?:^|[ \t])opener(?:[ \t]|$)/i', $value)),
        'image-link-class' => strlen($value) <= 250 && !preg_match('/[\x00-\x1f\x7f<>]/', $value),
        default => false,
    };
}

function bagged_assistant_image_placeholder(array $block): bool {
    $attrs = $block['attrs'];
    $html = trim($block['innerHTML']);
    // Earlier Home patterns serialized the empty editor slot as an inert figure.
    $empty = $html === '' || preg_match('~\A<figure class="wp-block-image">\s*<img alt=""\s*/?>\s*</figure>\z~i', $html);
    return !$block['innerBlocks'] && $empty &&
        !array_diff(array_keys($attrs), ['align', 'anchor', 'className', 'linkDestination', 'sizeSlug', 'isDecorative', 'lightbox']) &&
        is_string($attrs['anchor'] ?? '') && is_string($attrs['className'] ?? '');
}

function bagged_assistant_image_can_replace(array $block, ?array $markup): bool {
    $bindings = (array) ($block['attrs']['metadata']['bindings'] ?? []);
    if (array_intersect(['url', 'id', 'alt', 'href', '__default'], array_keys($bindings))) return false;
    return $markup ? !$markup['decorative'] || $markup['href'] === '' : bagged_assistant_image_placeholder($block);
}

function bagged_assistant_image_can_edit_alt(array $block, ?array $markup): bool {
    $bindings = $block['attrs']['metadata']['bindings'] ?? [];
    return $markup && !$markup['decorative'] && !isset($bindings['alt']) && !isset($bindings['__default']);
}

function bagged_assistant_image_rendition(int $id, string $size, string $full): array {
    $names = apply_filters('image_size_names_choose', ['thumbnail' => 'Thumbnail', 'medium' => 'Medium', 'large' => 'Large', 'full' => 'Full size']);
    $default = get_option('image_default_size', 'large');
    if (!isset($names[$default])) $default = 'large';
    foreach (array_unique([$size, $default]) as $name) {
        if ($name === 'full') return ['full', $full];
        $image = $name !== '' ? wp_get_attachment_image_src($id, $name) : false;
        if ($image && $image[3]) return [$name, $image[0]];
    }
    return ['full', $full];
}

function bagged_assistant_replace_image(array &$block, int $id): ?string {
    $markup = bagged_assistant_image_markup($block);
    if (!bagged_assistant_image_can_replace($block, $markup) || get_post_type($id) !== 'attachment' ||
        get_post_status($id) === 'trash' || !wp_attachment_is_image($id) || !current_user_can('edit_post', $id)) return null;
    $full = wp_get_attachment_url($id);
    if (!$full) return null;

    $attrs = &$block['attrs'];
    $old_size = is_string($attrs['sizeSlug'] ?? null) ? $attrs['sizeSlug'] : '';
    [$size, $url] = bagged_assistant_image_rendition($id, $old_size, $full);
    $decorative = $markup['decorative'] ?? !empty($attrs['isDecorative']);
    $alt = $decorative ? '' : (string) get_post_meta($id, '_wp_attachment_image_alt', true);
    $destination = $decorative ? 'none' : ($attrs['linkDestination'] ?? match (true) {
        !empty($markup['href']) => 'custom',
        default => match (get_option('image_default_link_type')) {
            'file', 'media' => 'media', 'post', 'attachment' => 'attachment', default => 'none',
        },
    });
    $href = match ($destination) {
        'media' => $full, 'attachment' => get_attachment_link($id), default => '',
    };
    $attrs['id'] = $id;
    $attrs['sizeSlug'] = $size;
    $attrs['linkDestination'] = $destination;
    if ($decorative) $attrs['isDecorative'] = true;

    if (!$markup) {
        $align = $attrs['align'] ?? '';
        $alignment = in_array($align, ['none', 'left', 'center', 'right', 'wide', 'full'], true) ? " align$align" : '';
        $class = 'wp-block-image' . $alignment . " size-$size" . (empty($attrs['className']) ? '' : ' ' . $attrs['className']);
        $anchor = empty($attrs['anchor']) ? '' : ' id="' . esc_attr($attrs['anchor']) . '"';
        $image = '<img src="' . esc_url($url) . '" alt="' . esc_attr($alt) . '" class="wp-image-' . $id . '"' . ($decorative ? ' role="none"' : '') . '/>';
        if ($href) $image = '<a href="' . esc_url($href) . '">' . $image . '</a>';
        $caption = $decorative ? '' : wp_kses_post((string) get_post_field('post_excerpt', $id, 'raw'));
        if (trim($caption) !== '') $image .= '<figcaption class="wp-element-caption">' . str_replace("\n", '<br>', $caption) . '</figcaption>';
        return '<figure' . $anchor . ' class="' . esc_attr($class) . '">' . $image . '</figure>';
    }

    $html = $block['innerHTML'];
    if ($href && $markup['href'] === '') {
        $html = $markup['figure'] . '<a href="' . esc_url($href) . '">' . $markup['image'] . '</a>' . substr($html, $markup['prefix_length']);
    }
    $processor = new WP_HTML_Tag_Processor($html);
    $processor->next_tag('FIGURE');
    if ($old_size !== '') $processor->remove_class('size-' . $old_size);
    $processor->add_class('size-' . $size);
    if ($href && $processor->next_tag('A')) $processor->set_attribute('href', $href);
    if (!$processor->next_tag('IMG')) return null;
    foreach ($processor->class_list() as $class) {
        if (preg_match('/^wp-image-\d+$/D', $class)) $processor->remove_class($class);
    }
    $processor->add_class('wp-image-' . $id);
    foreach (['srcset', 'sizes', 'width', 'height'] as $attribute) $processor->remove_attribute($attribute);
    $processor->set_attribute('src', $url);
    $processor->set_attribute('alt', $alt);
    if ($decorative) $processor->set_attribute('role', 'none');
    return $processor->get_updated_html();
}

function bagged_assistant_write_image_link(array &$block, string $value): ?string {
    $image = bagged_assistant_image_link($block);
    if (!$image || $value === '' && $image['href'] === '') return null;
    $attrs = &$block['attrs'];
    $html = $block['innerHTML'];
    if ($value === '') {
        $attrs['linkDestination'] = 'none';
        $settings = wp_get_global_settings(['lightbox'], ['block_name' => 'core/image']);
        if (!empty($settings['enabled']) && !empty($settings['allowEditing'])) $attrs['lightbox'] = ['enabled' => false];
        else unset($attrs['lightbox']);
        return $image['figure'] . $image['image'] . substr($html, $image['prefix_length']);
    }

    $id = (int) ($attrs['id'] ?? 0);
    $media = ($id ? wp_get_attachment_url($id) : false) ?: $image['src'];
    $attachment = $id ? get_attachment_link($id) : false;
    $attrs['linkDestination'] = match ($value) {
        $media => 'media', $attachment => 'attachment', default => 'custom',
    };
    $attrs['lightbox'] = ['enabled' => false];
    if ($image['href'] !== '') {
        $processor = new WP_HTML_Tag_Processor($html);
        $processor->next_tag('A');
        $processor->set_attribute('href', $value);
        return $processor->get_updated_html();
    }
    return $image['figure'] . '<a href="' . esc_attr($value) . '">' . $image['image'] . '</a>'
        . substr($html, $image['prefix_length']);
}

function bagged_assistant_button_link(array $block): ?WP_HTML_Tag_Processor {
    $attrs = $block['attrs'];
    $bindings = $attrs['metadata']['bindings'] ?? [];
    if (($attrs['tagName'] ?? 'a') !== 'a' || isset($bindings['url']) ||
        isset($bindings['rel']) || isset($bindings['linkTarget'])) return null;
    $link = new WP_HTML_Tag_Processor($block['innerHTML']);
    if (!$link->next_tag(['tag_name' => 'A', 'class_name' => 'wp-block-button__link'])) return null;
    $href = $link->get_attribute('href');
    return is_string($href) && trim($href) !== '' ? $link : null;
}

function bagged_assistant_link_relation(string $value): array {
    return preg_split('/[ \t\n\f\r]+/', $value, -1, PREG_SPLIT_NO_EMPTY);
}

function bagged_assistant_set_link_relation(WP_HTML_Tag_Processor $link, array $relation): void {
    if ($relation) $link->set_attribute('rel', implode(' ', $relation));
    else $link->remove_attribute('rel');
}

function bagged_assistant_toggle_link_option(WP_HTML_Tag_Processor $link, string $token, bool $enabled): void {
    $relation = bagged_assistant_link_relation((string) $link->get_attribute('rel'));
    if ($token === 'noopener' && $enabled) {
        $link->set_attribute('target', '_blank');
        $relation = array_filter($relation, static fn (string $part): bool => strtolower($part) !== 'opener');
    } elseif ($token === 'noopener') {
        $link->remove_attribute('target');
    }
    if ($enabled && !in_array($token, array_map('strtolower', $relation), true)) $relation[] = $token;
    if (!$enabled) $relation = array_filter($relation, static fn (string $part): bool => strtolower($part) !== $token);
    bagged_assistant_set_link_relation($link, $relation);
}

function bagged_assistant_button_link_edit(array $block, string $field, string $value): ?string {
    $link = bagged_assistant_button_link($block);
    if (!$link || !in_array($value = strtolower($value), ['yes', 'no'], true)) return null;
    bagged_assistant_toggle_link_option($link, $field === 'link-new-tab' ? 'noopener' : 'nofollow', $value === 'yes');
    return $link->get_updated_html();
}

function bagged_assistant_image_link_option_edit(array $block, string $field, string $value): ?string {
    $link = bagged_assistant_image_link_options($block);
    if (!$link || !bagged_assistant_valid_image_link_option($field, $value)) return null;
    if ($field === 'image-link-new-tab') {
        bagged_assistant_toggle_link_option($link, 'noopener', strtolower($value) === 'yes');
    } elseif ($field === 'image-link-rel') {
        $relation = bagged_assistant_link_relation($value);
        if ($link->get_attribute('target') === '_blank' && !in_array('noopener', array_map('strtolower', $relation), true)) {
            $relation[] = 'noopener';
        }
        bagged_assistant_set_link_relation($link, $relation);
    } elseif ($value === '') {
        $link->remove_attribute('class');
    } else {
        $link->set_attribute('class', $value);
    }
    return $link->get_updated_html();
}

function bagged_assistant_block_actions(): array {
    return ['move-up' => 'Move one block earlier', 'move-down' => 'Move one block later',
        'duplicate' => 'Duplicate block', 'remove' => 'Remove block'];
}

function bagged_assistant_list_wrapper(array $block): ?WP_HTML_Tag_Processor {
    $attrs = $block['attrs'];
    $chunks = $block['innerContent'];
    if (!$block['innerBlocks'] || !is_bool($attrs['ordered'] ?? false) || !empty($attrs['metadata']['bindings']) || !empty($attrs['values']) ||
        array_filter($block['innerBlocks'], static fn (array $child): bool => $child['blockName'] !== 'core/list-item')) return null;
    $tag = !empty($attrs['ordered']) ? 'ol' : 'ul';
    $opening = $chunks[0] ?? '';
    $closing = $chunks[count($chunks) - 1] ?? '';
    $attributes = '(?:[^<>"\']|"[^"]*"|\'[^\']*\')*';
    if (!preg_match("~\\A\\s*<$tag(?:\\s+$attributes)?>\\s*\\z~i", $opening) ||
        !preg_match("~\\A\\s*</$tag>\\s*\\z~i", $closing)) return null;
    $inside = array_slice($chunks, 1, -1);
    if (count(array_keys($inside, null, true)) !== count($block['innerBlocks']) ||
        array_filter($inside, static fn ($chunk): bool => is_string($chunk) && trim($chunk) !== '')) return null;
    $wrapper = new WP_HTML_Tag_Processor($opening);
    return $wrapper->next_tag() && $wrapper->has_class('wp-block-list') && $wrapper->get_attribute('type') === null ? $wrapper : null;
}

function bagged_assistant_list_value(string $field, string $value): string|int|bool|null {
    $value = strtolower($value);
    return match ($field) {
        'list-mode' => match ($value) { 'ordered' => true, 'unordered' => false, default => null },
        'list-style' => in_array($value, ['decimal', 'upper-alpha', 'lower-alpha', 'upper-roman', 'lower-roman'], true) ? $value : null,
        'list-start' => $value === '' ? '' : filter_var($value, FILTER_VALIDATE_INT, [
            'flags' => FILTER_NULL_ON_FAILURE, 'options' => ['min_range' => -2147483648, 'max_range' => 2147483647],
        ]),
        'list-reversed' => match ($value) { 'yes' => true, 'no' => false, default => null },
        default => null,
    };
}

function bagged_assistant_list_marker(WP_HTML_Tag_Processor $wrapper, string $type): void {
    $style = (string) $wrapper->get_attribute('style');
    // Split declarations while leaving quoted semicolons and comments intact.
    $parts = preg_split('~"(?:[^"\\\\]|\\\\.)*"(*SKIP)(*F)|\'(?:[^\'\\\\]|\\\\.)*\'(*SKIP)(*F)|/\*.*?\*/(*SKIP)(*F)|;~s', $style);
    $rest = array_filter($parts, static fn (string $declaration): bool => !preg_match('/^\s*list-style-type\s*:/i', $declaration));
    if ($type !== 'decimal') $rest[] = 'list-style-type:' . $type;
    $updated = trim(implode(';', $rest), ';');
    if ($updated !== '') $wrapper->set_attribute('style', $updated);
    else $wrapper->remove_attribute('style');
}

function bagged_assistant_edit_list(array &$block, string $field, string $value): bool {
    $wrapper = bagged_assistant_list_wrapper($block);
    $value = bagged_assistant_list_value($field, $value);
    $attrs = &$block['attrs'];
    if (!$wrapper || $value === null || ($field !== 'list-mode' && empty($attrs['ordered']))) return false;
    $old_tag = !empty($attrs['ordered']) ? 'ol' : 'ul';
    if ($field === 'list-mode') {
        if ($value) $attrs['ordered'] = true;
        else unset($attrs['ordered']);
    } elseif ($field === 'list-style') {
        $attrs['type'] = $value;
    } elseif ($field === 'list-start') {
        if ($value === '') {
            unset($attrs['start']);
            $wrapper->remove_attribute('start');
        } else {
            $attrs['start'] = $value;
            $wrapper->set_attribute('start', (string) $value);
        }
    } elseif ($field === 'list-reversed') {
        if ($value) {
            $attrs['reversed'] = true;
            $wrapper->set_attribute('reversed', '');
        } else {
            unset($attrs['reversed']);
            $wrapper->remove_attribute('reversed');
        }
    }
    if ($field === 'list-mode' || $field === 'list-style') {
        $type = $attrs['type'] ?? 'decimal';
        $type = !empty($attrs['ordered']) && is_string($type) && bagged_assistant_list_value('list-style', $type) ? $type : 'decimal';
        bagged_assistant_list_marker($wrapper, $type);
    }
    $open = $wrapper->get_updated_html();
    $chunks = &$block['innerContent'];
    $last = count($chunks) - 1;
    $new_tag = !empty($attrs['ordered']) ? 'ol' : 'ul';
    if ($old_tag !== $new_tag) {
        $open = preg_replace("~(\\A\\s*<)$old_tag(?=[\\s>])~i", '${1}' . $new_tag, $open);
        $chunks[$last] = preg_replace("~(\\A\\s*</)$old_tag(?=>)~i", '${1}' . $new_tag, $chunks[$last]);
    }
    $chunks[0] = $open;
    $block['innerHTML'] = implode('', array_filter($chunks, 'is_string'));
    return true;
}

function bagged_assistant_check_list_batch(array $edits): void {
    foreach (array_keys($edits) as $id) {
        if (preg_match('/^(block\.\d+\.[0-9.]+)\.list-(?:style|start|reversed)$/D', $id, $match) &&
            strtolower($edits[$match[1] . '.list-mode'] ?? '') === 'unordered') {
            throw new InvalidArgumentException('Choose either a bulleted list or settings for an ordered list.');
        }
    }
}

function bagged_assistant_check_block_batch(array $ids): void {
    $post_edits = [];
    $structure = [];
    $captions = [];
    $image_links = [];
    foreach ($ids as $id) {
        if (!preg_match('/^(post|block|widget)\.(\d+)\.(.+)$/D', $id, $match)) continue;
        [, $kind, $post, $field] = $match;
        // Publication status does not change block paths and is applied after the content write.
        if ($kind === 'post' && $field === 'status') continue;
        $post_edits[$post] = ($post_edits[$post] ?? 0) + 1;
        if ($kind === 'post' && str_starts_with($field, 'blocks.') ||
            $kind === 'block' && str_ends_with($field, '.structure')) {
            $structure[$post] = true;
        }
        if ($kind === 'block' && preg_match('/^([0-9.]+)\.(caption(?:-remove)?|inline-(?:text|url)-[0-9]+)$/D', $field, $caption)) {
            $captions["$post.$caption[1]"][] = $caption[2];
        }
        if ($kind === 'block' && preg_match('/^([0-9.]+)\.(image-link(?:-remove|-new-tab|-rel|-class)?)$/D', $field, $image)) {
            $image_links["$post.$image[1]"][] = $image[2];
        }
    }
    foreach (array_keys($structure) as $post) {
        if ($post_edits[$post] > 1) {
            throw new InvalidArgumentException('Apply the block structure change on its own, then review the other edits for that page.');
        }
    }
    foreach ($captions as $changes) {
        if (count($changes) > 1 && in_array('caption-remove', $changes, true)) {
            throw new InvalidArgumentException('Choose whether to remove or edit this image caption.');
        }
    }
    foreach ($image_links as $changes) {
        if (count($changes) > 1 && in_array('image-link-remove', $changes, true)) {
            throw new InvalidArgumentException('Choose whether to change or remove this image link.');
        }
    }
}

function bagged_assistant_order_review_edits(array $edits): array {
    $ordered = [];
    $publication = [];
    foreach ($edits as $field => $value) {
        if (preg_match('/^post\.\d+\.status$/D', $field)) {
            $publication[$field] = $value;
            continue;
        }
        if (preg_match('/^(block\.\d+\.[0-9.]+)\.(?:alt|image-link(?:-remove|-new-tab|-rel|-class)?)$/D', $field, $match)) {
            $photo = $match[1] . '.image';
            if (isset($edits[$photo])) $ordered[$photo] = $edits[$photo];
            $relation = $match[1] . '.image-link-rel';
            if (str_ends_with($field, '.image-link-new-tab') && isset($edits[$relation])) $ordered[$relation] = $edits[$relation];
        }
        $ordered[$field] = $value;
    }
    return $ordered + $publication;
}

function bagged_assistant_is_block_space(array $block): bool {
    return $block['blockName'] === null && trim($block['innerHTML']) === '';
}

function bagged_assistant_supported_block(array $block, bool $copy = false, int $depth = 0): bool {
    if ($depth > 15 || !in_array($block['blockName'], [
        'core/group', 'core/columns', 'core/column', 'core/heading', 'core/paragraph', 'core/image',
        'core/list', 'core/list-item', 'core/buttons', 'core/button',
    ], true)) return false;
    $attrs = $block['attrs'];
    if (!empty($attrs['lock']['remove']) || !empty($attrs['lock']['move']) || !empty($attrs['templateLock']) ||
        !empty($attrs['metadata']['bindings'])) return false;
    if ($copy) {
        if (!empty($attrs['anchor'])) return false;
        $html = new WP_HTML_Tag_Processor($block['innerHTML']);
        while ($html->next_tag()) {
            if ($html->get_attribute('id') !== null) return false;
        }
    }
    foreach ($block['innerBlocks'] as $child) {
        if (!bagged_assistant_supported_block($child, $copy, $depth + 1)) return false;
    }
    return true;
}

function bagged_assistant_block_neighbor(array $blocks, int $index, int $direction): ?int {
    for ($other = $index + $direction; isset($blocks[$other]); $other += $direction) {
        if (bagged_assistant_is_block_space($blocks[$other])) continue;
        return bagged_assistant_supported_block($blocks[$other]) ? $other : null;
    }
    return null;
}

function bagged_assistant_block_operation_allowed(array $blocks, int $index, string $operation): bool {
    $block = $blocks[$index] ?? null;
    if (!$block || !bagged_assistant_supported_block($block, $operation === 'duplicate')) return false;
    return match ($operation) {
        'move-up', 'move-down' => bagged_assistant_block_neighbor($blocks, $index, $operation === 'move-up' ? -1 : 1) !== null,
        'duplicate', 'remove' => true,
        default => false,
    };
}

function bagged_assistant_apply_block_operation(array &$blocks, array $path, string $operation, ?array &$chunks = null): bool {
    $index = array_shift($path);
    if (!isset($blocks[$index])) return false;
    if ($path) {
        $parent = &$blocks[$index];
        if (!bagged_assistant_supported_block($parent)) return false;
        return bagged_assistant_apply_block_operation($parent['innerBlocks'], $path, $operation, $parent['innerContent']);
    }
    if (!bagged_assistant_block_operation_allowed($blocks, $index, $operation)) return false;
    if (in_array($operation, ['move-up', 'move-down'], true)) {
        $other = bagged_assistant_block_neighbor($blocks, $index, $operation === 'move-up' ? -1 : 1);
        [$blocks[$index], $blocks[$other]] = [$blocks[$other], $blocks[$index]];
        return true;
    }
    $placeholders = $chunks === null ? [] : array_keys($chunks, null, true);
    if ($chunks !== null && count($placeholders) !== count($blocks)) return false;
    if ($operation === 'duplicate') {
        array_splice($blocks, $index + 1, 0, [$blocks[$index]]);
        if ($chunks !== null) array_splice($chunks, $placeholders[$index] + 1, 0, [null]);
    } else {
        array_splice($blocks, $index, 1);
        if ($chunks !== null) array_splice($chunks, $placeholders[$index], 1);
    }
    // WordPress stores literal wrapper HTML separately from one null marker for each child.
    // Only the markers and child order change, leaving the parent wrapper HTML intact.
    return true;
}

function bagged_assistant_write_block_structure(WP_Post $expected, callable $edit): bool {
    $id = (int) $expected->ID;
    $current = get_post($id);
    if (!$current || !current_user_can('edit_post', $id) ||
        !in_array($current->post_status, ['publish', 'draft', 'pending'], true) ||
        $current->post_content !== $expected->post_content || get_post_meta($id, '_elementor_edit_mode', true) === 'builder') {
        return false;
    }
    $blocks = parse_blocks($current->post_content);
    $before = strlen($current->post_content);
    if ($before > 1024 * 1024 || !$edit($blocks)) return false;
    $content = serialize_blocks($blocks);
    return strlen($content) <= min(1024 * 1024, $before + 64 * 1024) && $content !== $current->post_content &&
        bagged_assistant_update_post($id, ['post_content' => $content]) && get_post_field('post_content', $id, 'raw') === $content;
}

function bagged_assistant_append_block_markup(array &$blocks, string $markup): bool {
    $added = array_values(array_filter(parse_blocks($markup), static fn (array $block): bool => !bagged_assistant_is_block_space($block)));
    if (!$added || array_filter($added, static fn (array $block): bool => !bagged_assistant_supported_block($block))) return false;
    $blocks = array_merge($blocks, $added);
    return true;
}

function bagged_assistant_register_block_controls(Bagged_Assistant_Fields $catalog, WP_Post $post, string $title, array $blocks,
    array $path = [], array $editor_path = []): void {
    $id = (int) $post->ID;
    $editor = 'WordPress · Block editor';
    $editor_index = -1;
    foreach ($blocks as $index => $block) {
        if (bagged_assistant_is_block_space($block)) continue;
        ++$editor_index;
        if (!bagged_assistant_supported_block($block)) continue;
        $block_path = [...$path, $index];
        // Gutenberg ignores whitespace-only freeform blocks when it counts controls.
        $control_path = [...$editor_path, $editor_index];
        $key = implode('.', $block_path);
        $kind = ucfirst(str_replace('-', ' ', substr($block['blockName'], 5)));
        $excerpt = Bagged_Assistant_Fields::plain(serialize_block($block), 55);
        $label = "$title · $kind block " . ($editor_index + 1) . ($excerpt ? " · $excerpt" : '');
        $catalog->add("block.$id.$key.structure", "$label · Move, duplicate or remove", 'choice', $excerpt ?: $kind,
            'blockstructure', $editor, bagged_assistant_screen('post', 'block', $id, ['block' => implode('.', $control_path)]),
            static fn (string $action): bool => bagged_assistant_write_block_structure($post,
                static fn (array &$current): bool => bagged_assistant_apply_block_operation($current, $block_path, $action)),
            static fn (string $action): bool => bagged_assistant_block_operation_allowed($blocks, $index, $action));
        if (count($block_path) < 16 && $block['innerBlocks']) {
            bagged_assistant_register_block_controls($catalog, $post, $title, $block['innerBlocks'], $block_path, $control_path);
        }
    }
}

function bagged_assistant_add_block_structure(Bagged_Assistant_Fields $catalog, WP_Post $post, string $title, array $blocks): void {
    $id = (int) $post->ID;
    if (strlen($post->post_content) > 1024 * 1024 || !current_user_can('edit_post', $id)) return;
    $screen = bagged_assistant_screen('post', 'content', $id);
    $editor = 'WordPress · Block editor';
    if (!array_filter($blocks, static fn (array $block): bool => $block['blockName'] === null && !bagged_assistant_is_block_space($block))) {
        $catalog->add("post.$id.blocks.paragraph", "$title · Append a paragraph block (value is the paragraph text)", 'copy',
            'New paragraph at the end', null, $editor, $screen, static fn (string $value): bool => bagged_assistant_write_block_structure($post,
                static fn (array &$current): bool => bagged_assistant_append_block_markup($current,
                    '<!-- wp:paragraph --><p>' . str_replace("\n", '<br>', esc_html($value)) . '</p><!-- /wp:paragraph -->')),
            static fn (string $value): bool => $value !== '');
        $catalog->add("post.$id.blocks.pattern", "$title · Append a Bagged pattern section with editable starter copy", 'choice',
            'New section at the end', 'blockpattern', $editor, $screen, static function (string $value) use ($post): bool {
                $pattern = WP_Block_Patterns_Registry::get_instance()->get_registered('food-site/' . $value);
                return isset($pattern['content']) && bagged_assistant_write_block_structure($post,
                    static fn (array &$current): bool => bagged_assistant_append_block_markup($current, $pattern['content']));
            });
    }
    bagged_assistant_register_block_controls($catalog, $post, $title, $blocks);
}
