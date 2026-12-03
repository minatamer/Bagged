<?php

defined('ABSPATH') || exit;

function food_site_inspect_context(): ?array {
    static $resolved = false;
    static $context = null;
    if ($resolved) return $context;
    $resolved = true;

    $token = $_GET['bagged_inspect'] ?? null;
    $origin = $_GET['bagged_parent'] ?? null;
    if (is_admin() || !is_string($token) || !is_string($origin)
        || !preg_match('/\A[0-9a-f]{32}\z/', $token)
        || strlen($origin) > 260
        || !preg_match('~\Ahttps?://(?:[a-z0-9.-]+|\[::1\])(?::[1-9][0-9]{0,4})?\z~', $origin)
        || !current_user_can('edit_posts')) {
        return null;
    }

    $parts = wp_parse_url($origin);
    if (!$parts || empty($parts['host'])
        || ($parts['scheme'] === 'http' && !in_array($parts['host'], ['localhost', '127.0.0.1', '[::1]'], true))) {
        return null;
    }
    return $context = ['token' => $token, 'origin' => $origin];
}

function food_site_inspect_attrs(array $target): string {
    if (!food_site_inspect_context()) return '';
    return ' data-bagged-target="' . esc_attr(wp_json_encode($target)) . '"';
}

add_action('wp_enqueue_scripts', static function (): void {
    if (!food_site_inspect_context()) return;
    $style = '/assets/inspect-preview.css';
    $script = '/assets/inspect-preview.js';
    wp_enqueue_style('food-site-inspect', get_theme_file_uri($style), [], (string) filemtime(get_theme_file_path($style)));
    wp_enqueue_script('food-site-inspect', get_theme_file_uri($script), [], (string) filemtime(get_theme_file_path($script)), [
        'in_footer' => true,
        'strategy' => 'defer',
    ]);
});

add_action('wp_head', static function (): void {
    $inspection = food_site_inspect_context();
    if (!$inspection) return;
    printf(
        '<meta name="bagged-inspect-token" content="%s"><meta name="bagged-inspect-parent" content="%s">' . "\n",
        esc_attr($inspection['token']),
        esc_attr($inspection['origin'])
    );
});

function food_site_inspect_mark_blocks(array $blocks, string $prefix = ''): array {
    $position = 0;
    foreach ($blocks as &$block) {
        if ($block['blockName'] === null && trim($block['innerHTML']) === '') continue;
        $path = $prefix . $position++;
        if ($block['blockName'] === null) continue;
        $block['attrs']['_baggedInspectPath'] = $path;
        if ($block['innerBlocks']) {
            $block['innerBlocks'] = food_site_inspect_mark_blocks($block['innerBlocks'], $path . '.');
        }
    }
    return $blocks;
}

// Give each real block an index path before WordPress renders its nested blocks.
// These temporary attributes are removed before rendering and are never saved.
add_filter('the_content', static function (string $content): string {
    if (!food_site_inspect_context() || !in_the_loop() || !is_main_query()
        || !has_blocks($content) || !current_user_can('edit_post', get_the_ID())) {
        return $content;
    }
    return serialize_blocks(food_site_inspect_mark_blocks(parse_blocks($content)));
}, 7);

add_filter('render_block_data', static function (array $block): array {
    if (!food_site_inspect_context() || !isset($block['attrs']['_baggedInspectPath'])) return $block;
    $path = $block['attrs']['_baggedInspectPath'];
    unset($block['attrs']['_baggedInspectPath']);
    if (!is_string($path) || strlen($path) > 160 || !preg_match('/\A\d+(?:\.\d+){0,15}\z/', $path)) return $block;
    $post = (int) get_the_ID();
    if ($post < 1 || !current_user_can('edit_post', $post)) return $block;
    if (food_site_is_reference_title_block($block)) {
        $block['_baggedInspectTarget'] = ['kind' => 'post', 'id' => $post, 'field' => 'title'];
        return $block;
    }
    $block['_baggedInspectTarget'] = [
        'kind' => 'post',
        'id' => $post,
        'field' => match ($block['blockName'] ?? null) {
            'core/image', 'core/cover', 'core/gallery', 'core/media-text' => 'image',
            'core/button' => 'button',
            'core/navigation-link' => 'link',
            'core/post-featured-image' => 'featured-image',
            'core/post-excerpt' => 'excerpt',
            'core/post-date' => 'date',
            default => 'content',
        },
        'block' => $path,
    ];
    return $block;
}, 5);

add_filter('render_block', static function (string $html, array $block): string {
    if (!food_site_inspect_context() || !isset($block['_baggedInspectTarget'])) return $html;
    $tags = new WP_HTML_Tag_Processor($html);
    if ($tags->next_tag() && !$tags->get_attribute('data-bagged-target')) {
        $tags->set_attribute('data-bagged-target', wp_json_encode($block['_baggedInspectTarget']));
    }
    return $tags->get_updated_html();
}, 10, 2);
