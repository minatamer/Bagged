<?php

defined('ABSPATH') || exit;

function bagged_reference_list(mixed $value, int $limit): array {
    if (!is_array($value) || !array_is_list($value) || count($value) > $limit) {
        throw new InvalidArgumentException('This part of the reviewed import exceeds the supported size.');
    }
    return $value;
}

function bagged_reference_text(mixed $value, int $limit, bool $required = false): string {
    if (!is_string($value) || strlen($value) > $limit * 4) {
        throw new InvalidArgumentException('A reviewed text value is too long or invalid.');
    }
    $value = trim(sanitize_textarea_field($value));
    if (($required && $value === '') || wp_html_excerpt($value, $limit, '') !== $value) {
        throw new InvalidArgumentException('A reviewed text value is missing or too long.');
    }
    return $value;
}

function bagged_reference_id(mixed $value): string {
    if (!is_string($value) || !preg_match('/\A[a-zA-Z0-9][a-zA-Z0-9._:-]{0,149}\z/', $value)) {
        throw new InvalidArgumentException('An imported page is missing a valid source identifier.');
    }
    return $value;
}

function bagged_reference_link(array $source): array {
    $id = isset($source['pageId']) ? bagged_reference_id($source['pageId']) : '';
    $url = $source['url'] ?? '';
    if (!is_string($url) || strlen($url) > 2048 || preg_match('/[\x00-\x20\x7f\\\\]/', $url)) {
        throw new InvalidArgumentException('An imported link contains an invalid address.');
    }
    if ($url !== '') {
        $parts = wp_parse_url($url);
        if (($parts['scheme'] ?? '') !== 'https' || empty($parts['host']) || isset($parts['user']) || isset($parts['pass'])) {
            throw new InvalidArgumentException('An imported link must use an approved HTTPS address.');
        }
        $url = esc_url_raw($url, ['https']);
        if ($url === '') throw new InvalidArgumentException('An imported link contains an invalid address.');
    }
    return ['pageId' => $id, 'url' => $url];
}

function bagged_reference_image(array $source): array {
    $width = $source['width'] ?? 1200;
    $height = $source['height'] ?? 800;
    $id = $source['attachmentId'] ?? 0;
    if (!is_int($width) || $width < 1 || $width > 12000 || !is_int($height) || $height < 1 || $height > 12000 ||
        !is_int($id) || $id < 0) {
        throw new InvalidArgumentException('An imported image has invalid slot dimensions or a media reference.');
    }
    if ($id) {
        $file = realpath((string) get_attached_file($id, true));
        $uploads = realpath(wp_get_upload_dir()['basedir']);
        $address = wp_get_attachment_url($id);
        if (get_post_type($id) !== 'attachment' || get_post_status($id) === 'trash' || !current_user_can('edit_post', $id) ||
            !in_array(get_post_mime_type($id), ['image/jpeg', 'image/png', 'image/webp'], true) || !$file || !$uploads ||
            !is_file($file) || !str_starts_with($file, rtrim($uploads, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR) || !$address ||
            wp_parse_url($address, PHP_URL_HOST) !== wp_parse_url(home_url(), PHP_URL_HOST)) {
            throw new InvalidArgumentException('An imported image must reference approved media in this WordPress copy.');
        }
    }
    return ['id' => $id, 'width' => $width, 'height' => $height,
        'alt' => bagged_reference_text($source['alt'] ?? '', 200),
        'caption' => bagged_reference_text($source['caption'] ?? '', 200),
        'reason' => bagged_reference_text($source['reason'] ?? '', 160)];
}

function bagged_reference_product_fields(array $source): array {
    $price = $source['price'] ?? '';
    if (is_int($price) || is_float($price)) {
        if (!is_finite($price) || $price < 0) throw new InvalidArgumentException('An imported product price is invalid.');
        $price = (string) $price;
    }
    $currency = bagged_reference_text($source['currency'] ?? '', 3);
    if ($currency !== '' && !preg_match('/\A[A-Z]{3}\z/', $currency)) {
        throw new InvalidArgumentException('An imported product currency is invalid.');
    }
    $price = bagged_reference_text($price, 72);
    if ($currency === 'EGP') $price = preg_replace('/\bLE\h*(?=\p{Nd})/iu', '', $price) ?? $price;
    if ($price !== '' && $currency !== '') {
        $price = trim(preg_replace('/\b' . $currency . '\b\h*/i', '', $price) ?? $price);
        if ($price !== '') $price .= ' ' . $currency;
    }
    return ['name' => bagged_reference_text($source['name'] ?? $source['label'] ?? '', 160, true), 'price' => $price];
}

function bagged_reference_variant_label(string $name): bool {
    return !preg_match('/\A(?:default (?:title|variant)|https?:\/\/.*|gid:\/\/.*|(?:sku|(?:variant[ _-]+)?id)[\s:#_-]+\S+|'
        . '(?:(?:variant|option)[\s:#_-]+)?(?:\d{7,}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})|'
        . '(?:variant|option)[\s:#_-]+\d+)\z/i', $name);
}

function bagged_reference_stock_label(string $text): bool {
    return (bool) preg_match('/\A(?:sold[\h_-]*out|(?:in|out[\h_-]+of)[\h_-]*stock|(?:stock[\h_-]*)?unavailable|'
        . 'availability[\h_-]*unconfirmed|pre[\h_-]*order|back[\h_-]*order)[.!]?\z/iu', $text);
}

function bagged_reference_product(mixed $source): array {
    if (!is_array($source) || (isset($source['image']) && !is_array($source['image']))) {
        throw new InvalidArgumentException('A reviewed catalog card is invalid.');
    }
    $fields = bagged_reference_product_fields($source);
    $variants = [];
    foreach (bagged_reference_list($source['variants'] ?? [], 32) as $variant) {
        if (!is_array($variant)) throw new InvalidArgumentException('A reviewed product option is invalid.');
        $option = bagged_reference_product_fields($variant + ['currency' => $source['currency'] ?? '']);
        if (bagged_reference_variant_label($option['name']) && !bagged_reference_stock_label($option['name']) &&
            !bagged_reference_same_title($option['name'], $fields['name'])) $variants[] = $option;
    }
    return $fields + bagged_reference_link($source) +
        ['image' => isset($source['image']) ? bagged_reference_image($source['image']) : null,
            'description' => bagged_reference_text($source['description'] ?? '', 1500), 'variants' => $variants];
}

function bagged_reference_section(mixed $section): array {
    if (!is_array($section)) throw new InvalidArgumentException('An imported page section is invalid.');
    $type = $section['type'] ?? '';
    $text = static fn (): string => bagged_reference_text($section['text'] ?? '', $type === 'text' ? 10000 : 220, true);
    $safe = ['type' => $type] + match ($type) {
        'heading' => ['text' => $text(), 'level' => in_array($section['level'] ?? null, [2, 3, 4, 5, 6], true) ? $section['level'] : 2],
        'text' => ['text' => $text()],
        'image' => bagged_reference_image($section),
        'link' => ['text' => $text()] + bagged_reference_link($section),
        'products' => ['items' => array_map('bagged_reference_product', bagged_reference_list($section['items'] ?? [], 50))],
        default => throw new InvalidArgumentException('An imported section uses an unsupported WordPress layout.'),
    };
    if ($type === 'image' && ($section['cover'] ?? false) === true) $safe['cover'] = true;
    $layout = $section['layout'] ?? '';
    $supports_layout = match ($layout) {
        'split', 'grid' => in_array($type, ['heading', 'text', 'image', 'link'], true),
        'gallery' => $type === 'image',
        'hero' => in_array($type, ['heading', 'text', 'link'], true),
        default => false,
    };
    if ($layout === 'grid' && (!is_string($section['layoutCard'] ?? null) || !preg_match('/\A[a-z0-9_-]{1,64}\z/D', $section['layoutCard']))) {
        $supports_layout = false;
    }
    if ($supports_layout && is_string($section['layoutGroup'] ?? null) && preg_match('/\A[a-z0-9_-]{1,64}\z/D', $section['layoutGroup'])) {
        $safe += ['layout' => $layout, 'layoutGroup' => $section['layoutGroup']];
        if ($layout === 'grid') $safe['layoutCard'] = $section['layoutCard'];
    }
    return $safe;
}

function bagged_reference_menu(mixed $links, int &$remaining, int $depth = 0): array {
    $links = bagged_reference_list($links, 60);
    if ($links && $depth > 3) throw new InvalidArgumentException('The imported menu nests too many levels.');
    $result = [];
    foreach ($links as $item) {
        if (--$remaining < 0 || !is_array($item)) throw new InvalidArgumentException('An imported menu is too large or invalid.');
        $result[] = ['label' => bagged_reference_text($item['label'] ?? '', 120, true)] + bagged_reference_link($item) +
            ['children' => bagged_reference_menu($item['children'] ?? [], $remaining, $depth + 1)];
    }
    return $result;
}

function bagged_reference_identity(mixed $source): array {
    if (!is_array($source)) throw new InvalidArgumentException('The reviewed site identity is invalid.');

    $identity = [];
    if (array_key_exists('title', $source)) $identity['title'] = sanitize_text_field(bagged_reference_text($source['title'], 160, true));
    if (array_key_exists('tagline', $source)) $identity['tagline'] = sanitize_text_field(bagged_reference_text($source['tagline'], 200));
    if (array_key_exists('logo', $source)) {
        if (!is_array($source['logo'])) throw new InvalidArgumentException('The reviewed storefront logo is invalid.');
        $identity['logo'] = bagged_reference_image($source['logo'] + ['width' => 150, 'height' => 52]);
    }
    return $identity;
}

function bagged_reference_manifest(mixed $input): array {
    if (!is_array($input)) throw new InvalidArgumentException('The reviewed website import is missing.');
    $pages = [];
    foreach (bagged_reference_list($input['pages'] ?? null, 48) as $page) {
        if (!is_array($page)) throw new InvalidArgumentException('A reviewed page is invalid.');
        $id = bagged_reference_id($page['id'] ?? null);
        if (isset($pages[$id])) throw new InvalidArgumentException('The reviewed import contains duplicate page identifiers.');
        $pages[$id] = ['title' => bagged_reference_text($page['title'] ?? '', 160, true),
            'sections' => array_map('bagged_reference_section', bagged_reference_list($page['sections'] ?? [], 90))];
    }
    if (!$pages) throw new InvalidArgumentException('Select at least one page to import.');
    if (isset($input['navigation']) && !is_array($input['navigation'])) throw new InvalidArgumentException('The reviewed navigation is invalid.');
    $remaining = 100;
    $navigation = [
        'header' => bagged_reference_menu($input['navigation']['header'] ?? [], $remaining),
        'footer' => bagged_reference_menu($input['navigation']['footer'] ?? [], $remaining),
    ];
    $manifest = compact('pages', 'navigation');
    if (array_key_exists('identity', $input) && ($identity = bagged_reference_identity($input['identity']))) {
        $manifest['identity'] = $identity;
    }
    return $manifest;
}

function bagged_reference_block(string $name, string $html, array $attributes = []): string {
    return '<!-- wp:' . $name . ($attributes ? ' ' . serialize_block_attributes($attributes) : '') . " -->\n" .
        $html . "\n<!-- /wp:$name -->\n\n";
}

function bagged_reference_paragraph(string $text, string $class = ''): string {
    $attributes = $class === '' ? [] : ['className' => $class];
    $class_attribute = $class === '' ? '' : ' class="' . esc_attr($class) . '"';
    return bagged_reference_block('paragraph', '<p' . $class_attribute . '>' . str_replace("\n", '<br>', esc_html($text)) . '</p>', $attributes);
}

function bagged_reference_heading(string $text, int $level, string $url = ''): string {
    $label = esc_html($text);
    if ($url !== '') $label = '<a href="' . esc_url($url) . '">' . $label . '</a>';
    return bagged_reference_block('heading', "<h$level class=\"wp-block-heading\">$label</h$level>",
        $level === 2 ? [] : ['level' => $level]);
}

function bagged_reference_photo(array $image): string {
    if (!$image['id']) {
        $label = $image['caption'] ?: ($image['alt'] ?: 'Photo needed');
        $dimensions = $image['width'] . ' × ' . $image['height'] . ' px';
        $caption = $label . ' · Suggested dimensions ' . $dimensions . '.';
        if ($image['reason']) $caption .= ' ' . $image['reason'];
        $ratio = $image['width'] . '/' . $image['height'];
        $placeholder = set_url_scheme(get_theme_file_uri('/assets/reference-photo-placeholder.png'), wp_parse_url(home_url(), PHP_URL_SCHEME));
        return bagged_reference_block('image', '<figure class="wp-block-image size-full is-resized"><img src="' .
            esc_url($placeholder) . '" alt="" style="aspect-ratio:' . $ratio . ';object-fit:cover;width:100%;height:auto"/>' .
            '<figcaption class="wp-element-caption">' . esc_html($caption) . '</figcaption></figure>',
            ['aspectRatio' => $ratio, 'scale' => 'cover', 'width' => '100%', 'sizeSlug' => 'full', 'linkDestination' => 'none']);
    }
    $id = $image['id'];
    $alt = $image['alt'] ?: (string) get_post_meta($id, '_wp_attachment_image_alt', true);
    $caption = $image['caption'] ? '<figcaption class="wp-element-caption">' . esc_html($image['caption']) . '</figcaption>' : '';
    return bagged_reference_block('image', '<figure class="wp-block-image size-full"><img src="' .
        esc_url(wp_get_attachment_url($id)) . '" alt="' . esc_attr($alt) . '" class="wp-image-' . $id . '"/>' . $caption . '</figure>',
        ['id' => $id, 'sizeSlug' => 'full', 'linkDestination' => 'none']);
}

function bagged_reference_photo_replacements(array $images, string $label): string {
    $class = 'bagged-reference-photo-replacements';
    return bagged_reference_block('details', '<details class="wp-block-details ' . $class . '"><summary>' . esc_html($label) .
        '</summary>' . implode('', array_map('bagged_reference_photo', $images)) . '</details>', ['className' => $class]);
}

function bagged_reference_url(array $link, array $posts): string {
    if ($link['pageId'] === '') return $link['url'];
    if (!isset($posts[$link['pageId']])) return '';
    return (string) food_site_workspace_preview_url(get_post($posts[$link['pageId']]));
}

function bagged_reference_button(string $text, string $url): string {
    if ($url === '') return bagged_reference_paragraph($text);
    return bagged_reference_block('buttons', '<div class="wp-block-buttons">' .
        bagged_reference_block('button', '<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="' .
            esc_url($url) . '">' . esc_html($text) . '</a></div>') . '</div>');
}

function bagged_reference_same_title(string $first, string $second): bool {
    $normalize = static function (string $title): string {
        $title = html_entity_decode($title, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $title = preg_replace('/[\x{200B}\x{200E}\x{200F}\x{202A}-\x{202E}\x{2060}\x{2066}-\x{2069}\x{FEFF}]/u', '', $title) ?? $title;
        $title = str_replace(["\u{2018}", "\u{2019}"], "'", $title);
        return trim(preg_replace('/\s+/u', ' ', $title) ?? $title);
    };
    return strcasecmp($normalize($first), $normalize($second)) === 0;
}

function bagged_reference_fixed_price(string $price): ?string {
    if (!preg_match('/\A(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d+))?(?:\h+([A-Z]{3}))?\z/', $price, $parts)) return null;
    $whole = ltrim(str_replace(',', '', $parts[1]), '0');
    return ($whole === '' ? '0' : $whole) . '.' . rtrim($parts[2] ?? '', '0') . ' ' . ($parts[3] ?? '');
}

function bagged_reference_product_options(array $item, array $body_text = []): string {
    $base_price = bagged_reference_fixed_price($item['price']);
    $labels = [];
    foreach ($item['variants'] as $variant) {
        $show_price = $variant['price'] !== '' &&
            ($base_price === null || bagged_reference_fixed_price($variant['price']) !== $base_price);
        $label = $variant['name'] . ($show_price ? ' · ' . $variant['price'] : '');
        if (!isset($body_text[$label])) $labels[$label] = true;
    }
    if (!$labels) return '';
    $items = array_map(static fn ($label): string =>
        bagged_reference_block('list-item', '<li>' . esc_html((string) $label) . '</li>'), array_keys($labels));
    $class = 'bagged-reference-product-options';
    return bagged_reference_block('list', '<ul class="wp-block-list ' . $class . '">' . implode('', $items) . '</ul>',
        ['className' => $class]);
}

function bagged_reference_catalog(array $items, array $posts, string $page_id, string $page_title, array $body_text): string {
    $cards = '';
    foreach ($items as $item) {
        $is_current_product = $item['pageId'] === $page_id;
        $photo = $item['image'];
        $content = !empty($photo['id']) ? bagged_reference_photo($photo) : '';
        if (!$is_current_product || !bagged_reference_same_title($item['name'], $page_title)) {
            $url = $is_current_product ? '' : bagged_reference_url($item, $posts);
            $content .= bagged_reference_heading($item['name'], 3, $url);
        }
        $price = $item['price'];
        if ($price !== '' && (!$is_current_product || !isset($body_text[$price]))) {
            $content .= bagged_reference_paragraph($price, 'bagged-reference-product-price');
        }
        $description = $item['description'];
        if ($is_current_product && $description !== '' && !isset($body_text[$description])) $content .= bagged_reference_paragraph($description);
        $content .= bagged_reference_product_options($item, $is_current_product ? $body_text : []);
        if ($photo && !$photo['id']) $content .= bagged_reference_photo_replacements([$photo], 'Replace photo');
        if ($content === '') continue;
        $class_name = $is_current_product ? 'bagged-pattern-card' : 'bagged-pattern-card bagged-reference-product-card';
        $cards .= bagged_reference_block('group', '<div class="wp-block-group ' . $class_name . '">' . $content . '</div>',
            ['className' => $class_name, 'layout' => ['type' => 'default']]);
    }
    if (count($items) <= 1) return $cards;
    return bagged_reference_block('group', '<div class="wp-block-group bagged-reference-catalog">' . $cards . '</div>',
        ['className' => 'bagged-reference-catalog', 'layout' => ['type' => 'grid', 'columnCount' => 3]]);
}

function bagged_reference_leaf(array $section, array $posts, string $page_id, string $page_title, array $body_text): string {
    if (!empty($section['pageTitle'])) return "<!-- wp:post-title {\"level\":1,\"className\":\"bagged-reference-title\"} /-->\n\n";

    return match ($section['type']) {
            'heading' => bagged_reference_heading($section['text'], $section['level']),
            'text' => bagged_reference_paragraph($section['text']),
            'image' => !empty($section['cover']) && !$section['id']
                ? bagged_reference_photo_replacements([$section], 'Replace cover photo') : bagged_reference_photo($section),
            'link' => bagged_reference_button($section['text'], bagged_reference_url($section, $posts)),
            'products' => bagged_reference_catalog($section['items'], $posts, $page_id, $page_title, $body_text),
    };
}

function bagged_reference_columns(array $items): string {
    $columns = '';
    foreach ($items as $content) {
        $columns .= bagged_reference_block('column', '<div class="wp-block-column">' . $content . '</div>');
    }
    return bagged_reference_block('columns', '<div class="wp-block-columns">' . $columns . '</div>');
}

function bagged_reference_grid(array $parts, array $ids): string {
    $cards = [];
    $previous = '';
    foreach ($parts as $index => $content) {
        $id = $ids[$index];
        if ($id !== $previous) $cards[] = [];
        $cards[array_key_last($cards)][] = $content;
        $previous = $id;
    }
    if (count($cards) < 2 || count($cards) > 4 || max(array_map('count', $cards)) > 5) return implode('', $parts);
    $blocks = array_map(static fn (array $card): string => bagged_reference_block('group',
        '<div class="wp-block-group bagged-pattern-card">' . implode('', $card) . '</div>',
        ['className' => 'bagged-pattern-card', 'layout' => ['type' => 'default']]), $cards);
    return bagged_reference_block('group', '<div class="wp-block-group bagged-reference-card-grid">' . implode('', $blocks) . '</div>',
        ['className' => 'bagged-reference-card-grid', 'layout' => ['type' => 'grid', 'columnCount' => count($cards)]]);
}

function bagged_reference_gallery(array $photos): string {
    $columns = min(count($photos), 3);
    return bagged_reference_block('gallery',
        '<figure class="wp-block-gallery has-nested-images columns-' . $columns . ' bagged-reference-gallery">' .
            implode('', $photos) . '</figure>',
        ['columns' => $columns, 'imageCrop' => false, 'linkTo' => 'none', 'className' => 'bagged-reference-gallery']);
}

function bagged_reference_product_detail(array &$sections, string $title, string $page_id): string {
    $product = null;
    foreach ($sections as $index => $section) {
        if (count($section['items'] ?? []) === 1 && $section['items'][0]['pageId'] === $page_id) {
            $product = $section['items'][0];
            unset($sections[$index]);
            break;
        }
    }
    if (!$product) return '';

    $images = $product['image'] ? [$product['image']] : [];
    $description = $product['description'];
    $price = $product['price'];
    $fixed_price = bagged_reference_fixed_price($price);
    foreach ($sections as $index => $section) {
        if ($section['type'] === 'image' && str_starts_with($section['layoutGroup'] ?? '', $page_id . '-product-gallery-')) {
            $images[] = $section;
        } elseif ($section['type'] === 'text') {
            $text = $section['text'];
            if (bagged_reference_stock_label($text) || $text === $price ||
                ($fixed_price !== null && bagged_reference_fixed_price($text) === $fixed_price) || $text === $description) {
                unset($sections[$index]);
                continue;
            }
            if ($description !== '' || isset($section['layout'])) continue;
            $description = $text;
        } elseif ($section['type'] !== 'heading' ||
            (!bagged_reference_same_title($section['text'], $title) && !bagged_reference_stock_label($section['text']))) {
            continue;
        }
        unset($sections[$index]);
    }

    $title_block = "<!-- wp:post-title {\"level\":1,\"className\":\"bagged-reference-title\"} /-->\n\n";
    $summary = $title_block . ($price === '' ? '' : bagged_reference_paragraph($price, 'bagged-reference-product-price')) .
        bagged_reference_product_options($product) . ($description === '' ? '' : bagged_reference_paragraph($description));
    $summary = bagged_reference_block('group', '<div class="wp-block-group bagged-reference-product-summary">' . $summary . '</div>',
        ['className' => 'bagged-reference-product-summary', 'layout' => ['type' => 'default']]);

    $ready = array_values(array_filter($images, static fn (array $image): bool => $image['id'] !== 0));
    $missing = array_values(array_filter($images, static fn (array $image): bool => $image['id'] === 0));
    $lead = $ready ? array_shift($ready) : array_shift($missing);
    $hero = $lead ? 'bagged-reference-product-hero has-product-photo' : 'bagged-reference-product-hero';
    $content = bagged_reference_block('group', '<div class="wp-block-group ' . $hero . '">' . $summary .
        ($lead ? bagged_reference_photo($lead) : '') . '</div>', ['className' => $hero, 'layout' => ['type' => 'default']]);
    if ($ready) {
        $gallery = bagged_reference_gallery(array_map('bagged_reference_photo', $ready));
        $class = 'bagged-reference-product-gallery';
        $content .= bagged_reference_block('group', '<div class="wp-block-group ' . $class . '">' . $gallery . '</div>',
            ['className' => $class, 'layout' => ['type' => 'default']]);
    }
    if ($missing) {
        $label = count($missing) === 1 ? '1 photo to replace' : count($missing) . ' photos to replace';
        $content .= bagged_reference_photo_replacements($missing, $label);
    }
    return $content;
}

function bagged_reference_content(array $sections, array $posts, string $title, string $page_id): string {
    $markup = bagged_reference_product_detail($sections, $title, $page_id);
    $has_title_block = false;
    $first_heading = true;
    foreach ($sections as $index => $section) {
        if ($section['type'] !== 'heading') continue;
        if (bagged_reference_same_title($section['text'], $title)) {
            if (!$has_title_block && $first_heading) {
                $sections[$index]['pageTitle'] = true;
                $has_title_block = true;
            } else unset($sections[$index]);
        }
        $first_heading = false;
    }
    $sections = array_values($sections);
    $text_sections = array_filter($sections, static fn (array $section): bool => $section['type'] === 'text');
    $body_text = array_fill_keys(array_column($text_sections, 'text'), true);
    for ($index = 0, $length = count($sections); $index < $length;) {
        $section = $sections[$index++];
        $layout = $section['layout'] ?? '';
        $parts = [bagged_reference_leaf($section, $posts, $page_id, $title, $body_text)];
        $types = [$section['type']];
        $card_ids = [$section['layoutCard'] ?? ''];
        $limit = match ($layout) { 'grid' => 20, 'gallery' => 12, default => 5 };
        while ($layout !== '' && count($parts) < $limit && $index < $length && ($sections[$index]['layout'] ?? '') === $layout &&
            $sections[$index]['layoutGroup'] === $section['layoutGroup']) {
            $types[] = $sections[$index]['type'];
            $card_ids[] = $sections[$index]['layoutCard'] ?? '';
            $parts[] = bagged_reference_leaf($sections[$index++], $posts, $page_id, $title, $body_text);
        }
        $last = count($parts) - 1;
        if ($layout === 'split' && $last >= 1 && $types[$last] === 'image' && !in_array('image', array_slice($types, 0, $last), true)) {
            $markup .= bagged_reference_columns([implode('', array_slice($parts, 0, $last)), $parts[$last]]);
        } elseif ($layout === 'split' && $last >= 1 && $types[0] === 'image' && !in_array('image', array_slice($types, 1), true)) {
            $markup .= bagged_reference_columns([$parts[0], implode('', array_slice($parts, 1))]);
        } elseif ($layout === 'gallery' && $last >= 1) {
            $markup .= bagged_reference_gallery($parts);
        } elseif ($layout === 'grid') {
            $markup .= bagged_reference_grid($parts, $card_ids);
        } elseif ($layout === 'hero' && $types[0] === 'heading') {
            $markup .= bagged_reference_block('group', '<div class="wp-block-group bagged-pattern-card">' . implode('', $parts) . '</div>',
                ['className' => 'bagged-pattern-card', 'layout' => ['type' => 'default']]);
        } else {
            $markup .= implode('', $parts);
        }
    }
    return $markup;
}

function bagged_reference_create_menu_items(int $menu, array $entries, array $posts, array &$skipped, int $parent = 0): void {
    foreach ($entries as $entry) {
        $page = $posts[$entry['pageId']] ?? null;
        $url = $entry['pageId'] === '' ? $entry['url'] : '';
        if (!$page && !$url) {
            if ($entry['pageId'] !== '' || !$entry['children']) $skipped[] = $entry['label'];
            if (!$entry['children']) continue;
            $url = '#';
        }
        $fields = ['menu-item-title' => $entry['label'], 'menu-item-parent-id' => $parent, 'menu-item-status' => 'publish'];
        $target = $page ? ['menu-item-type' => 'post_type', 'menu-item-object' => 'page', 'menu-item-object-id' => $page] :
            ['menu-item-type' => 'custom', 'menu-item-url' => $url];
        $item = wp_update_nav_menu_item($menu, 0, wp_slash($fields + $target));
        if (is_wp_error($item) || !$item) throw new RuntimeException('WordPress could not prepare the imported navigation.');
        bagged_reference_create_menu_items($menu, $entry['children'], $posts, $skipped, (int) $item);
    }
}

function bagged_reference_read_input(array $input): mixed {
    if (!isset($input['manifestFile'])) return $input['content'] ?? null;
    $path = $input['manifestFile'];
    if (isset($input['content']) || !is_string($path) || !preg_match('~\A/tmp/bagged-reference-import-[a-f0-9]{32}\.json\z~', $path) ||
        is_link($path) || !is_file($path)) {
        throw new InvalidArgumentException('The staged import manifest is unavailable.');
    }
    $raw = file_get_contents($path, false, null, 0, 524289);
    if ($raw === false || strlen($raw) > 524288) throw new InvalidArgumentException('The staged import manifest is too large or unavailable.');
    try {
        return json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
    } catch (JsonException $error) {
        throw new InvalidArgumentException('The staged import manifest is invalid.');
    }
}

function bagged_reference_write_identity(array $identity, array &$undo): array {
    $receipt = [];
    foreach (['title' => 'blogname', 'tagline' => 'blogdescription'] as $field => $option) {
        if (!array_key_exists($field, $identity)) continue;
        $before = get_option($option);
        $value = $identity[$field];
        if ($before !== $value) {
            $undo[] = static fn (): bool => update_option($option, $before) || get_option($option) === $before;
            update_option($option, $value);
            if (get_option($option) !== sanitize_option($option, $value)) throw new RuntimeException('WordPress could not save the imported site identity.');
        }
        $receipt[$field] = $value;
    }
    if (!isset($identity['logo'])) return $receipt;

    $logo = $identity['logo'];
    $id = $logo['id'];
    $receipt['logo'] = ['status' => $id ? 'attached' : 'missing', 'width' => $logo['width'], 'height' => $logo['height'],
        'editPath' => '/wp-admin/customize.php?autofocus%5Bcontrol%5D=custom_logo&bagged_focus=logo'];
    if (!$id) {
        $receipt['logo']['reason'] = $logo['reason'] ?: 'Upload a logo you have permission to use.';
        return $receipt;
    }

    $key = '_wp_attachment_image_alt';
    if ($logo['alt'] !== '' && get_post_meta($id, $key, true) === '') {
        $had_alt = metadata_exists('post', $id, $key);
        $undo[] = static fn (): bool => $had_alt
            ? update_post_meta($id, $key, '') || get_post_meta($id, $key, true) === ''
            : delete_post_meta($id, $key) || !metadata_exists('post', $id, $key);
        update_post_meta($id, $key, wp_slash($logo['alt']));
        if (get_post_meta($id, $key, true) !== $logo['alt']) throw new RuntimeException('WordPress could not save the logo description.');
    }
    $before = get_theme_mods()['custom_logo'] ?? null;
    if ((int) $before !== $id) {
        $undo[] = static function () use ($before): bool {
            if ($before === null) remove_theme_mod('custom_logo');
            else set_theme_mod('custom_logo', $before);
            return (get_theme_mods()['custom_logo'] ?? null) === $before;
        };
        set_theme_mod('custom_logo', $id);
        if ((int) get_theme_mod('custom_logo') !== $id) throw new RuntimeException('WordPress could not set the imported storefront logo.');
    }
    $receipt['logo']['attachmentId'] = $id;
    return $receipt;
}

function bagged_reference_write(mixed $input): array {
    if (!is_array($input) || get_option('bagged_starter') !== 'scratch' || !current_user_can('edit_pages')) {
        throw new InvalidArgumentException('Prepare a blank WordPress copy before importing the reviewed website.');
    }
    $revision = $input['revision'] ?? null;
    if (!is_string($revision) || !hash_equals(bagged_workspace_change_id(), $revision)) {
        throw new InvalidArgumentException('WordPress changed during preparation. Review the website again before importing.');
    }
    $manifest = bagged_reference_manifest(bagged_reference_read_input($input));
    if (array_filter($manifest['navigation']) && !current_user_can('edit_theme_options')) {
        throw new InvalidArgumentException('WordPress cannot create menus in this copy.');
    }
    $identity = $manifest['identity'] ?? [];
    if (((isset($identity['title']) || isset($identity['tagline'])) && !current_user_can('manage_options')) ||
        (!empty($identity['logo']['id']) && !current_user_can('customize'))) {
        throw new InvalidArgumentException('WordPress cannot change the site identity in this copy.');
    }
    $fingerprint = hash('sha256', wp_json_encode($manifest));
    $key = '_bagged_reference_import';
    $prior = get_option($key);
    if (is_array($prior) && ($prior['fingerprint'] ?? '') === $fingerprint && isset($prior['receipt'])) {
        foreach ($prior['receipt']['draftIds'] as $id) {
            if (get_post_status($id) !== 'draft') throw new InvalidArgumentException('An imported draft changed. Review this copy before retrying.');
        }
        foreach ($prior['receipt']['menus'] as $id) {
            if (!wp_get_nav_menu_object($id)) throw new InvalidArgumentException('An imported menu changed. Review this copy before retrying.');
        }
        return $prior['receipt'];
    }
    if ($prior !== false || !add_option($key, ['fingerprint' => $fingerprint], '', false)) {
        throw new InvalidArgumentException('This copy already contains a different or incomplete website import. Prepare a fresh copy.');
    }

    $posts = [];
    $menus = [];
    $skippedNavigation = [];
    $undo_identity = [];
    try {
        foreach ($manifest['pages'] as $id => $page) {
            $post = wp_insert_post(wp_slash(['post_type' => 'page', 'post_status' => 'draft', 'post_title' => $page['title']]), true);
            if (is_wp_error($post) || !$post) throw new RuntimeException('WordPress could not prepare an imported page.');
            $posts[$id] = (int) $post;
        }
        foreach ($manifest['pages'] as $id => $page) {
            $post = wp_update_post(wp_slash(['ID' => $posts[$id],
                'post_content' => bagged_reference_content($page['sections'], $posts, $page['title'], (string) $id)]), true);
            if (is_wp_error($post) || !$post) throw new RuntimeException('WordPress could not save an imported draft.');
        }
        foreach ($manifest['navigation'] as $location => $entries) {
            if (!$entries) continue;
            $menu = wp_create_nav_menu('Imported ' . $location . ' · ' . substr($fingerprint, 0, 8));
            if (is_wp_error($menu) || !$menu) throw new RuntimeException('WordPress could not create an imported menu.');
            $menus[$location] = (int) $menu;
            $skipped = [];
            bagged_reference_create_menu_items((int) $menu, $entries, $posts, $skipped);
            if ($skipped) $skippedNavigation[$location] = $skipped;
        }
        $imported_identity = bagged_reference_write_identity($identity, $undo_identity);
        $receipt = ['saved' => array_map('strval', array_keys($posts)), 'draftIds' => array_values($posts), 'pages' => (object) $posts,
            'menus' => (object) $menus, 'skippedNavigation' => (object) $skippedNavigation];
        if ($imported_identity) $receipt['identity'] = $imported_identity;
        if (!update_option($key, compact('fingerprint', 'receipt'), false)) throw new RuntimeException('WordPress could not record the import results.');
        return $receipt;
    } catch (Throwable $error) {
        $cleared = true;
        foreach (array_reverse($undo_identity) as $undo) {
            try {
                if (!$undo()) $cleared = false;
            } catch (Throwable $rollback_error) {
                $cleared = false;
                error_log('[Bagged reference import rollback] ' . $rollback_error->getMessage());
            }
        }
        foreach ($menus as $id) {
            if (wp_delete_nav_menu($id) !== true) $cleared = false;
        }
        foreach (array_reverse($posts) as $id) {
            if (!wp_delete_post($id, true)) $cleared = false;
        }
        if ($cleared) delete_option($key);
        error_log('[Bagged reference import] ' . $error->getMessage());
        throw new InvalidArgumentException('WordPress could not prepare the reviewed website. Retry with a fresh copy.');
    }
}
