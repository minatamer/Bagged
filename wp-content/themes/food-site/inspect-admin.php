<?php

defined('ABSPATH') || exit;

function food_site_inspect_admin_query(string $key): string {
    return isset($_GET[$key]) && is_string($_GET[$key]) ? wp_unslash($_GET[$key]) : '';
}

function food_site_inspect_admin_post(): ?WP_Post {
    $id = food_site_inspect_admin_query('post');
    if (!preg_match('/\A[1-9][0-9]{0,9}\z/', $id)) {
        return null;
    }
    $post = get_post((int) $id);
    return $post && in_array($post->post_type, ['page', 'post', 'food_special'], true) && current_user_can('edit_post', $post->ID)
        ? $post : null;
}

// The demo uses Bagged's assistant. Keep Elementor's Angie installer from mounting.
add_filter('pre_option_elementor_angie_guide_auto_shown', static function ($value) {
    return food_site_is_demo_workspace() ? 'yes' : $value;
});
add_filter('elementor/editor/v2/packages', static function (array $packages): array {
    return food_site_is_demo_workspace()
        ? array_values(array_diff($packages, ['editor-widget-creation'])) : $packages;
}, 20);

function food_site_inspect_admin_enqueue(array $dependencies = []): void {
    $script = '/assets/inspect-admin.js';
    $style = '/assets/inspect-admin.css';
    wp_enqueue_script('food-site-inspect-admin', get_theme_file_uri($script), $dependencies, (string) filemtime(get_theme_file_path($script)), true);
    if (defined('BAGGED_WORKSPACE_ORIGIN') && food_site_is_demo_workspace()) {
        wp_add_inline_script('food-site-inspect-admin', 'window.baggedWorkspaceOrigin = ' . wp_json_encode(BAGGED_WORKSPACE_ORIGIN, JSON_HEX_TAG) . ';', 'before');
    }
    wp_enqueue_style('food-site-inspect-admin', get_theme_file_uri($style), [], (string) filemtime(get_theme_file_path($style)));
}

add_action('admin_enqueue_scripts', static function (string $hook): void {
    $target = food_site_inspect_admin_query('bagged_focus');
    $action = food_site_inspect_admin_query('action');
    $screen = get_current_screen();
    $block_editor = $screen?->is_block_editor();
    $workspace = $block_editor && food_site_is_demo_workspace();
    if ($hook === 'post.php' && in_array($action, ['', 'edit'], true) && food_site_inspect_admin_post()) {
        $path = food_site_inspect_admin_query('bagged_block');
        $is_block = $target === 'block' && preg_match('/\A[0-9]{1,4}(?:\.[0-9]{1,4}){0,15}\z/', $path);
        if ($workspace || $is_block || in_array($target, ['title', 'content', 'featured-image', 'excerpt', 'date'], true)) {
            food_site_inspect_admin_enqueue($block_editor ? ['wp-data'] : []);
        }
    } elseif ($hook === 'post-new.php' && $screen) {
        $type = get_post_type_object($screen->post_type);
        if (($workspace || $target === 'title' && $screen->post_type === 'page') && $type && current_user_can($type->cap->create_posts)) {
            food_site_inspect_admin_enqueue($block_editor ? ['wp-data'] : []);
        }
    } elseif (in_array($hook, ['options-general.php', 'options-reading.php', 'options-media.php'], true) && current_user_can('manage_options')) {
        $save = food_site_enqueue_settings_autosave($hook);
        if ($save || in_array($target, ['title', 'tagline', 'site-title', 'site-tagline', 'homepage'], true)) {
            food_site_inspect_admin_enqueue($save);
        }
    } elseif ($hook === 'nav-menus.php' && current_user_can('edit_theme_options')) {
        $save = food_site_enqueue_settings_autosave($hook);
        if ($save || in_array($target, ['navigation', 'menus', 'primary-location'], true)) {
            food_site_inspect_admin_enqueue($save);
        }
    } elseif ($hook === 'edit.php' && $target === 'specials' && $screen?->post_type === 'food_special' && current_user_can('edit_posts')) {
        food_site_inspect_admin_enqueue();
    }
});

add_action('customize_controls_enqueue_scripts', static function (): void {
    $targets = ['title', 'tagline', 'logo', 'site-title', 'site-tagline', 'site-logo', 'layout', 'palette', 'fonts', 'type', 'header'];
    if (current_user_can('customize')) {
        $save = food_site_enqueue_settings_autosave('customize.php');
        if ($save || in_array(food_site_inspect_admin_query('bagged_focus'), $targets, true)) {
            food_site_inspect_admin_enqueue([...$save, 'customize-controls']);
        }
    }
});

add_action('elementor/editor/after_enqueue_scripts', static function (): void {
    $workspace = food_site_is_demo_workspace();
    if (food_site_inspect_admin_query('action') !== 'elementor' || (!$workspace && !food_site_inspect_admin_post())) return;
    $targets = ['content', 'image', 'title', 'price', 'link', 'button'];
    $widget = food_site_inspect_admin_query('bagged_widget');
    $has_target = preg_match('/\A[0-9a-f]{3,32}\z/i', $widget) && in_array(food_site_inspect_admin_query('bagged_focus'), $targets, true);
    if ($has_target || $workspace) {
        food_site_inspect_admin_enqueue(['elementor-editor']);
    }
    if ($workspace) {
        wp_add_inline_script('food-site-inspect-admin', 'window.baggedElementorWorkspace = true;', 'before');
    }
});
