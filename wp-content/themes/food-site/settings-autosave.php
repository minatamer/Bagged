<?php

defined('ABSPATH') || exit;

function food_site_autosave_fields(string $group): array {
    return match ($group) {
        'general' => ['blogname', 'blogdescription', 'site_icon', 'timezone_string', 'date_format', 'time_format', 'start_of_week'],
        'reading' => ['show_on_front', 'page_on_front', 'page_for_posts', 'posts_per_page', 'posts_per_rss', 'rss_use_excerpt'],
        'media' => ['thumbnail_size_w', 'thumbnail_size_h', 'thumbnail_crop', 'medium_size_w', 'medium_size_h',
            'large_size_w', 'large_size_h', 'uploads_use_yearmonth_folders'],
        default => [],
    };
}

// Let options.php run its usual nonce, permissions, normalization and option hooks.
// A background save updates only the fields actually edited.
add_filter('allowed_options', static function (array $allowed): array {
    if (!isset($_POST['bagged_autosave_fields']) || !food_site_is_demo_workspace()) {
        return $allowed;
    }
    $group = isset($_POST['option_page']) && is_string($_POST['option_page']) ? wp_unslash($_POST['option_page']) : '';
    $requested = $_POST['bagged_autosave_fields'];
    $fields = is_string($requested) ? explode(',', wp_unslash($requested)) : [];
    $supported = array_intersect($allowed[$group] ?? [], food_site_autosave_fields($group));
    if (!$fields || array_diff($fields, $supported)) {
        wp_send_json_error(null, 400);
    }
    if (in_array('timezone_string', $fields, true) && isset($_POST['timezone_string']) &&
        is_string($_POST['timezone_string']) && preg_match('/^UTC[+-]/', $_POST['timezone_string'])) {
        $fields[] = 'gmt_offset';
    }
    $allowed[$group] = array_values(array_unique($fields));

    add_filter('wp_redirect', static function (string $location): string {
        if (!str_contains($location, 'settings-updated=true')) {
            return $location;
        }
        foreach (get_settings_errors() as $error) {
            if ($error['type'] === 'error') {
                delete_transient('settings_errors');
                wp_send_json_error(null, 400);
            }
        }
        delete_transient('settings_errors');
        wp_send_json_success();
    });
    return $allowed;
});

function food_site_enqueue_settings_autosave(string $screen): array {
    if (!defined('BAGGED_WORKSPACE_ORIGIN') || !food_site_is_demo_workspace()) {
        return [];
    }
    $group = match ($screen) {
        'options-general.php' => 'general',
        'options-reading.php' => 'reading',
        'options-media.php' => 'media',
        default => '',
    };
    $dependencies = $screen === 'customize.php' ? ['customize-controls'] : ($screen === 'nav-menus.php' ? ['nav-menu'] : []);
    $asset = '/assets/settings-autosave.js';
    $handle = 'food-site-settings-autosave';
    wp_enqueue_script($handle, get_theme_file_uri($asset), $dependencies, (string) filemtime(get_theme_file_path($asset)), true);
    wp_add_inline_script($handle, 'window.baggedAutosaveFields = ' . wp_json_encode(food_site_autosave_fields($group)) . ';', 'before');
    return [$handle];
}
