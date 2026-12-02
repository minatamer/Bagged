<?php

defined('ABSPATH') || exit;

function food_site_watermark_enabled(): bool {
    return defined('BAGGED_WATERMARK_ENABLED') && BAGGED_WATERMARK_ENABLED === true;
}

function food_site_show_watermark(): bool {
    return food_site_watermark_enabled() && !is_admin() && !is_feed() && !food_site_portfolio_context();
}

function food_site_portfolio_origin(): ?string {
    if (!defined('BAGGED_WORKSPACE_ORIGIN') || !food_site_is_demo_workspace()) return null;
    $origin = BAGGED_WORKSPACE_ORIGIN;
    return preg_match('~\Ahttps://[a-z0-9.-]+(?::[0-9]+)?\z~i', $origin)
        || preg_match('~\Ahttp://(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]+)?\z~i', $origin) ? $origin : null;
}

function food_site_portfolio_public_post(?WP_Post $post): bool {
    if (!$post || !in_array($post->post_type, ['page', 'food_special'], true)
        || $post->post_status !== 'publish' || $post->post_password !== '') return false;

    // Match the workspace picker for WordPress's unedited installation scaffold.
    return !((int) $post->ID === 2 && $post->post_type === 'page' && $post->post_name === __('sample-page')
        && $post->post_title === __('Sample Page') && $post->post_modified === $post->post_date);
}

function food_site_portfolio_context(): ?array {
    $token = $_GET['bagged_portfolio'] ?? null;
    $route = $_GET['bagged_portfolio_route'] ?? null;
    $origin = food_site_portfolio_origin();
    if (!$origin || !is_string($token) || !preg_match('/\A[a-f0-9]{32}\z/', $token)
        || !is_string($route) || is_admin() || is_preview() || is_feed() || is_404()) return null;

    if (is_singular(['page', 'food_special']) && food_site_portfolio_public_post(get_post(get_queried_object_id()))) {
        if ($route !== 'post-' . get_queried_object_id()) return null;
    } elseif (!is_post_type_archive('food_special') || $route !== 'specials' || is_paged()) {
        return null;
    }
    return ['token' => $token, 'route' => $route, 'origin' => $origin];
}

add_action('pre_get_posts', static function (WP_Query $query): void {
    if (!is_admin() && $query->is_main_query() && $query->is_post_type_archive('food_special')
        && ($_GET['bagged_portfolio_route'] ?? null) === 'specials'
        && is_string($_GET['bagged_portfolio'] ?? null) && preg_match('/\A[a-f0-9]{32}\z/', $_GET['bagged_portfolio'])
        && food_site_portfolio_origin()) {
        $query->set('post_status', 'publish');
        $query->set('has_password', false);
    }
});

add_action('template_redirect', static function (): void {
    $context = food_site_portfolio_context();
    if (!$context) return;
    show_admin_bar(false);
    nocache_headers();
    // Isolate a capture from external media, analytics, document URLs and interactive embeds.
    header("Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src 'self' blob: data:; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors " . $context['origin']);
    header('Referrer-Policy: no-referrer');
});

add_action('wp_enqueue_scripts', static function (): void {
    $context = food_site_portfolio_context();
    if (!$context) return;
    $vendor = '/assets/portfolio-rasterizer.js';
    $script = '/assets/portfolio-preview.js';
    $vendor_version = ($_GET['bagged_portfolio_retry'] ?? null) === '1' ? '1.4.1-' . $context['token'] : '1.4.1';
    wp_enqueue_script('food-site-portfolio-rasterizer', get_theme_file_uri($vendor), [], $vendor_version, true);
    wp_enqueue_script('food-site-portfolio-preview', get_theme_file_uri($script), ['food-site-portfolio-rasterizer'],
        (string) filemtime(get_theme_file_path($script)), true);
    wp_add_inline_script('food-site-portfolio-preview', 'window.baggedPortfolioCapture = '
        . wp_json_encode($context, JSON_HEX_TAG) . ';', 'before');
});

add_filter('wp_get_attachment_image_attributes', static function (array $attributes, WP_Post $attachment): array {
    if (!food_site_portfolio_context()) return $attributes;
    $original = wp_get_attachment_url($attachment->ID);
    if ($original) $attributes['data-bagged-photo-original'] = $original;
    $fixture = get_post_meta($attachment->ID, '_bagged_fixture_key', true);
    if (is_string($fixture) && preg_match('/\Amedia-([a-z0-9-]+)\z/', $fixture, $matches)) {
        $attributes['data-bagged-photo-fixture'] = $matches[1];
    }
    return $attributes;
}, 10, 2);

add_action('wp_enqueue_scripts', static function (): void {
    if (!food_site_show_watermark()) return;
    wp_add_inline_style('food-site', <<<'CSS'
        .bagged-site-watermark {
            position: fixed;
            right: max(.75rem, env(safe-area-inset-right));
            bottom: max(.75rem, env(safe-area-inset-bottom));
            z-index: 900;
            padding: .38em .72em;
            border: 1px solid #a9b3e1;
            border-radius: 2em;
            background: #fff9ee;
            color: #263dad;
            font: 600 .75rem/1.35 system-ui, sans-serif;
            pointer-events: none;
            user-select: none;
        }
        CSS);
}, 20);

add_action('wp_footer', static function (): void {
    if (!food_site_show_watermark()) return;
    echo '<span class="bagged-site-watermark" aria-hidden="true">' . esc_html__('Built with Bagged', 'food-site') . '</span>';
});
