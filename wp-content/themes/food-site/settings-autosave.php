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

function food_site_has_scoped_settings(): bool {
    return defined('BAGGED_WORKSPACE_ORIGIN') && food_site_is_demo_workspace();
}

function food_site_general_settings_fields(): array {
    // The native Save button also handles site language and a derived offset for fixed timezones.
    return [...food_site_autosave_fields('general'), 'WPLANG', 'gmt_offset'];
}

function food_site_settings_has_fixed_timezone(): bool {
    $timezone = $_POST['timezone_string'] ?? null;
    return is_string($timezone) && preg_match('/^UTC[+-]/', $timezone);
}

add_action('admin_head-options-general.php', static function (): void {
    if (food_site_has_scoped_settings()) {
        echo '<style>form[action="options.php"] .form-table tr:has(:is(#siteurl,#home,#new_admin_email,#users_can_register,#default_role)){display:none}</style>';
    }
});

add_action('load-options.php', static function (): void {
    if (!food_site_has_scoped_settings()) {
        return;
    }
    $group = sanitize_text_field($_POST['option_page'] ?? '');
    if (sanitize_text_field($_POST['action'] ?? '') === 'update' && $group !== '' && $group !== 'options' &&
        empty($_GET['adminhash']) && empty($_GET['dismiss'])) {
        return;
    }
    // Core's legacy All Settings editor accepts raw option names outside the Settings API groups.
    wp_safe_redirect(admin_url('options-general.php'));
    exit;
});

add_filter('register_setting_args', static function (array $args, array $defaults, string $group, string $name): array {
    if ($group === 'general' && !empty($args['show_in_rest']) && food_site_has_scoped_settings() &&
        !in_array($name, food_site_general_settings_fields(), true)) {
        $args['show_in_rest'] = false;
    }
    return $args;
}, 10, 4);

// Let options.php run its usual nonce, permissions, normalization and option hooks.
// A background save updates only the fields actually edited.
add_filter('allowed_options', static function (array $allowed): array {
    // Match the group normalization in options.php so alternate spellings cannot select another allowlist.
    $group = sanitize_text_field($_POST['option_page'] ?? '');
    if ($group === 'general' && food_site_has_scoped_settings()) {
        // Core sets omitted options to null, so only send it the fields present in this form.
        $submitted = array_keys($_POST);
        if (food_site_settings_has_fixed_timezone()) {
            $submitted[] = 'gmt_offset';
        } else {
            $submitted = array_diff($submitted, ['gmt_offset']);
        }
        $allowed['general'] = array_values(array_intersect($allowed['general'] ?? [], food_site_general_settings_fields(), $submitted));
    }
    if (!isset($_POST['bagged_autosave_fields']) || !food_site_is_demo_workspace()) {
        return $allowed;
    }
    $requested = $_POST['bagged_autosave_fields'];
    $fields = is_string($requested) ? explode(',', wp_unslash($requested)) : [];
    $supported = array_intersect($allowed[$group] ?? [], food_site_autosave_fields($group));
    if (!$fields || array_diff($fields, $supported)) {
        wp_send_json_error(null, 400);
    }
    if (in_array('timezone_string', $fields, true) && food_site_settings_has_fixed_timezone()) {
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
    if (!food_site_has_scoped_settings()) {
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
