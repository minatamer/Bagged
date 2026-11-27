<?php

defined('ABSPATH') || exit;

function food_site_enqueue_editor_tours(array $shortcuts, array $dependencies = []): void {
    if (!$shortcuts || !defined('BAGGED_WORKSPACE_ORIGIN') || !food_site_is_demo_workspace()) {
        return;
    }
    $handle = 'food-site-editor-tours';
    foreach (['js', 'css'] as $extension) {
        $asset = '/assets/editor-tours.' . $extension;
        $uri = get_theme_file_uri($asset);
        $version = (string) filemtime(get_theme_file_path($asset));
        if ($extension === 'js') {
            wp_enqueue_script($handle, $uri, $dependencies, $version, true);
        } else {
            wp_enqueue_style($handle, $uri, [], $version);
        }
    }
    wp_add_inline_script($handle, 'window.baggedEditorTourScope = ' . wp_json_encode([
        'origin' => BAGGED_WORKSPACE_ORIGIN,
        'shortcuts' => $shortcuts,
    ], JSON_HEX_TAG) . ';', 'before');
}

function food_site_editor_tour_fixture(?WP_Post $post): string {
    if (!$post || $post->post_type !== 'page' || food_site_is_scratch()) {
        return '';
    }
    return match (get_post_meta($post->ID, '_bagged_fixture_key', true)) {
        'page-home' => 'home', 'page-menu' => 'menu', 'page-visit' => 'visit', 'page-about' => 'about',
        default => '',
    };
}

add_action('admin_enqueue_scripts', static function (string $hook): void {
    $screen = get_current_screen();
    if (!$screen) {
        return;
    }
    $focus = food_site_inspect_admin_query('bagged_focus');
    $shortcuts = match ($hook) {
        'options-general.php' => current_user_can('manage_options') ? ['settings'] : [],
        'options-reading.php' => current_user_can('manage_options') ? ['reading'] : [],
        'nav-menus.php' => current_user_can('edit_theme_options') ? ['navigation'] : [],
        'upload.php' => current_user_can('upload_files') ? ['media'] : [],
        'post-new.php' => $screen->post_type === 'page' && current_user_can('edit_pages') ? ['new-page'] : [],
        'edit.php' => match ($screen->post_type) {
            'page' => $focus === 'homepage-setup' && current_user_can('manage_options') ? ['reading']
                : (current_user_can('edit_pages') ? ['pages'] : []),
            'food_special' => current_user_can('edit_posts') ? ['specials'] : [],
            default => [],
        },
        'post.php' => in_array(food_site_inspect_admin_query('action'), ['', 'edit'], true) &&
            food_site_editor_tour_fixture(food_site_inspect_admin_post()) === 'about' ? ['about'] : [],
        default => [],
    };
    if ($screen->base === 'appearance_page_bagged-restaurant-starter' &&
        current_user_can('edit_theme_options') && current_user_can('edit_pages')) {
        $shortcuts = [food_site_inspect_admin_query('section') === 'seasonal' ? 'seasonal-templates' : 'restaurant-kit'];
    }
    food_site_enqueue_editor_tours($shortcuts, $screen->is_block_editor() ? ['wp-data'] : []);
});

add_action('customize_controls_enqueue_scripts', static function (): void {
    if (!current_user_can('customize')) {
        return;
    }
    $section = $_GET['autofocus']['section'] ?? '';
    $shortcut = match ($section) {
        'title_tagline' => 'branding',
        'bagged_storefront' => 'design',
        default => '',
    };
    if ($shortcut) {
        food_site_enqueue_editor_tours([$shortcut], ['customize-controls']);
    }
});

add_action('elementor/editor/after_enqueue_scripts', static function (): void {
    if (food_site_inspect_admin_query('action') !== 'elementor') {
        return;
    }
    $shortcut = food_site_editor_tour_fixture(food_site_inspect_admin_post());
    if (in_array($shortcut, ['home', 'menu', 'visit'], true)) {
        food_site_enqueue_editor_tours([$shortcut], ['food-site-elementor-customer-preview']);
    }
}, 20);
