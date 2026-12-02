<?php

defined('ABSPATH') || exit;

function food_site_inspect_admin_query(string $key): string {
    return isset($_GET[$key]) && is_string($_GET[$key]) ? wp_unslash($_GET[$key]) : '';
}

function food_site_inspect_admin_post(array $types = ['page', 'post', 'food_special'], string $key = 'post'): ?WP_Post {
    $id = food_site_inspect_admin_query($key);
    if (!preg_match('/\A[1-9][0-9]{0,9}\z/', $id)) {
        return null;
    }
    $post = get_post((int) $id);
    return $post && in_array($post->post_type, $types, true) && current_user_can('edit_post', $post->ID)
        ? $post : null;
}

add_action('pre_get_posts', static function (WP_Query $query): void {
    if (!is_admin() || !$query->is_main_query() || get_current_screen()?->id !== 'edit-page' ||
        !food_site_is_demo_workspace() || food_site_inspect_admin_query('bagged_focus') !== 'page-order') return;
    $page = food_site_inspect_admin_post(['page'], 'bagged_post');
    if ($page) $query->set('post__in', [$page->ID]);
});

// The demo uses Bagged's assistant. Keep Elementor's Angie installer from mounting.
add_filter('pre_option_elementor_angie_guide_auto_shown', static function ($value) {
    return food_site_is_demo_workspace() ? 'yes' : $value;
});
add_filter('elementor/editor/v2/packages', static function (array $packages): array {
    return food_site_is_demo_workspace()
        ? array_values(array_diff($packages, ['editor-widget-creation'])) : $packages;
}, 20);

add_filter('elementor/editor-one/menu/excluded_level4_slugs', static function (array $slugs): array {
    return food_site_is_embedded_workspace() ? [...$slugs, 'elementor-connect-account'] : $slugs;
});

add_filter('elementor/editor-one/sidebar/config', static function (array $config): array {
    if (food_site_is_embedded_workspace()) {
        $config['isMinimal'] = true;
    }
    return $config;
});

add_filter('elementor/finder/categories', static function (array $categories): array {
    if (food_site_is_embedded_workspace()) {
        unset($categories['site']['items']['apps']);
    }
    return $categories;
}, 20);

add_action('elementor/admin_top_bar/before_enqueue_scripts', static function (): void {
    if (!food_site_is_embedded_workspace()) {
        return;
    }
    // Keep the native page actions and Finder in Elementor's legacy admin header.
    wp_add_inline_style('elementor-admin-top-bar', '
        .e-admin-top-bar__secondary-area .e-admin-top-bar__bar-button:has(
            :is(.eicon-upgrade-crown, .eicon-integration, .eicon-user-circle-o)
        ) { display: none; }
    ');
});

add_action('current_screen', static function (WP_Screen $screen): void {
    if (!in_array($screen->base, ['upload', 'media'], true) || !food_site_is_demo_workspace() ||
        !class_exists(\Elementor\Plugin::class, false)) return;

    $ai = \Elementor\Plugin::$instance?->modules_manager?->get_modules('ai');
    if ($ai) {
        remove_action('wp_enqueue_media', [$ai, 'enqueue_ai_media_library']);
        remove_action('admin_head', [$ai, 'enqueue_ai_media_library_upload_screen']);
    }
    add_action('admin_enqueue_scripts', static function (): void {
        wp_dequeue_script('media-hints');
    }, 100);

    // Mark only this optimizer notice as viewed for this request.
    add_filter('get_user_metadata', static function ($value, int $id, string $key, bool $single) {
        if ($value !== null || !$single || $key !== 'elementor_admin_notices') return $value;
        $notices = maybe_unserialize(get_user_meta($id)[$key][0] ?? '');
        $notices = is_array($notices) ? $notices : [];
        $notices['plugin_image_optimization'] = ['is_viewed' => true];
        return [$notices];
    }, 10, 4);
});

function food_site_enqueue_workspace_dialogs(): void {
    if (!defined('BAGGED_WORKSPACE_ORIGIN') || !food_site_is_demo_workspace() ||
        wp_script_is('food-site-workspace-dialogs', 'enqueued')) return;

    $script = '/assets/workspace-dialogs.js';
    wp_enqueue_script('food-site-workspace-dialogs', get_theme_file_uri($script), [],
        (string) filemtime(get_theme_file_path($script)), true);
    wp_add_inline_script('food-site-workspace-dialogs',
        'window.baggedWorkspaceDialogOrigin = ' . wp_json_encode(BAGGED_WORKSPACE_ORIGIN, JSON_HEX_TAG) . ';', 'before');
}

add_action('admin_enqueue_scripts', 'food_site_enqueue_workspace_dialogs');
add_action('customize_controls_enqueue_scripts', 'food_site_enqueue_workspace_dialogs');
add_action('elementor/editor/after_enqueue_scripts', 'food_site_enqueue_workspace_dialogs');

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
    $edit_post = $hook === 'post.php' && in_array($action, ['', 'edit'], true);
    if ($edit_post && in_array($target, ['media-alt', 'media-title', 'media-caption', 'media-description'], true)) {
        $attachment = food_site_inspect_admin_post(['attachment']);
        if ($attachment && ($target !== 'media-alt' || wp_attachment_is_image($attachment->ID))) food_site_inspect_admin_enqueue();
    } elseif ($edit_post && ($post = food_site_inspect_admin_post())) {
        $path = food_site_inspect_admin_query('bagged_block');
        $is_block = $target === 'block' && preg_match('/\A[0-9]{1,4}(?:\.[0-9]{1,4}){0,15}\z/', $path);
        $page_field = $post->post_type === 'page' && in_array($target, ['parent', 'template'], true);
        if ($workspace || $is_block || $page_field || in_array($target, ['title', 'content', 'featured-image', 'excerpt', 'date', 'status', 'slug'], true)) {
            food_site_inspect_admin_enqueue($block_editor ? ['wp-data'] : []);
        }
    } elseif ($hook === 'post-new.php' && $screen) {
        $type = get_post_type_object($screen->post_type);
        if (($workspace || $target === 'title' && $screen->post_type === 'page') && $type && current_user_can($type->cap->create_posts)) {
            food_site_inspect_admin_enqueue($block_editor ? ['wp-data'] : []);
        }
    } elseif (in_array($hook, ['options-general.php', 'options-reading.php', 'options-media.php'], true) && current_user_can('manage_options')) {
        $save = food_site_enqueue_settings_autosave($hook);
        $targets = match ($hook) {
            'options-general.php' => ['title', 'tagline', 'site-title', 'site-tagline', 'date-format', 'time-format', 'week-start', 'timezone'],
            'options-reading.php' => ['homepage', 'posts-per-page', 'feed-items', 'feed-content'],
            'options-media.php' => ['thumbnail-width', 'thumbnail-height', 'thumbnail-crop', 'medium-width', 'medium-height',
                'large-width', 'large-height', 'upload-folders'],
        };
        if ($save || in_array($target, $targets, true)) {
            food_site_inspect_admin_enqueue($save);
        }
    } elseif ($hook === 'nav-menus.php' && current_user_can('edit_theme_options')) {
        $save = food_site_enqueue_settings_autosave($hook);
        if ($save || in_array($target, ['navigation', 'menus', 'primary-location', 'header-links', 'header-location', 'header-create'], true)) {
            food_site_inspect_admin_enqueue($save);
        }
    } elseif ($hook === 'edit.php' && $target === 'page-order' && $screen?->id === 'edit-page' &&
        food_site_is_demo_workspace() && food_site_inspect_admin_post(['page'], 'bagged_post')) {
        food_site_inspect_admin_enqueue(['inline-edit-post']);
    } elseif ($hook === 'edit.php' && (
        $target === 'specials' && $screen?->post_type === 'food_special' && current_user_can('edit_posts')
        || $target === 'homepage-setup' && $screen?->post_type === 'page' && current_user_can('manage_options')
    )) {
        food_site_inspect_admin_enqueue();
    }
});

add_action('customize_controls_enqueue_scripts', static function (): void {
    $targets = ['title', 'tagline', 'logo', 'site-title', 'site-tagline', 'site-logo', 'site-icon', 'layout', 'palette', 'fonts', 'type', 'header'];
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
    $focus = food_site_inspect_admin_query('bagged_focus');
    $style = $focus === 'elementor-style' && preg_match('/\A(?:(?:align|width|space|height|object-fit|object-position|flex_(?:direction|justify_content|align_items)|_?(?:margin|padding)|typography_(?:font_size|line_height|letter_spacing|word_spacing))(?:_(?:tablet|mobile))?|title_color|header_size|text_color|button_text_color|opacity|typography_(?:font_family|font_weight|font_style|text_transform|text_decoration))\z/',
        food_site_inspect_admin_query('bagged_control'));
    $has_target = preg_match('/\A[0-9a-f]{3,32}\z/i', $widget) && (in_array($focus, $targets, true) || $style);
    $dependencies = ['elementor-editor'];
    if ($workspace && defined('BAGGED_WORKSPACE_ORIGIN')) {
        $preview = '/assets/elementor-customer-preview.js';
        wp_enqueue_script('food-site-elementor-customer-preview', get_theme_file_uri($preview), $dependencies,
            (string) filemtime(get_theme_file_path($preview)), true);
        $dependencies[] = 'food-site-elementor-customer-preview';
    }
    if ($has_target || $workspace) {
        food_site_inspect_admin_enqueue($dependencies);
    }
    if ($workspace) {
        wp_add_inline_script('food-site-inspect-admin', 'window.baggedElementorWorkspace = true;', 'before');
    }
});

add_filter('elementor/document/config', static function (array $config, int $post_id): array {
    if (!defined('BAGGED_WORKSPACE_ORIGIN') || !food_site_is_demo_workspace()) return $config;
    $post = get_post($post_id);
    if ($post && in_array($post->post_type, ['page', 'post', 'food_special'], true) && current_user_can('edit_post', $post_id)) {
        $config['baggedCustomerPreview'] = food_site_workspace_preview_url($post);
    }
    return $config;
}, 10, 2);
