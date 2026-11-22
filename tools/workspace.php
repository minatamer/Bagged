<?php

require_once '/wordpress/wp-load.php';
wp_set_current_user(1);

function bagged_workspace_relative_url(string $url): string {
    $base = (string) wp_parse_url(home_url('/'), PHP_URL_PATH);
    $parts = wp_parse_url($url);
    $path = $parts['path'] ?? '';
    $relative = '/' . ltrim(str_starts_with($path, $base) ? substr($path, strlen($base)) : $path, '/');
    return isset($parts['query']) ? $relative . '?' . $parts['query'] : $relative;
}

function bagged_workspace_posts(string $type, array $statuses): array {
    return get_posts([
        'post_type' => $type,
        'post_status' => $statuses,
        'numberposts' => 120,
        'orderby' => 'menu_order title',
        'order' => 'ASC',
    ]);
}

function bagged_workspace_preview_url(WP_Post $post): ?string {
    if ($post->post_status === 'publish') {
        $url = get_permalink($post);
    } else {
        if (!current_user_can('edit_post', $post->ID)) {
            return null;
        }
        // Address the actual draft, even when its slug is empty or has since been reused.
        $query = $post->post_type === 'page' ? ['page_id' => $post->ID]
            : ['post_type' => $post->post_type, 'p' => $post->ID];
        $url = get_preview_post_link($post, [], add_query_arg($query, home_url('/')));
    }
    return $url ? bagged_workspace_relative_url($url) : null;
}

function bagged_workspace_state(): array {
    $starter = get_option('bagged_starter') === 'scratch' ? 'scratch' : 'bakery';
    $front_id = get_option('show_on_front') === 'page' ? (int) get_option('page_on_front') : 0;
    $home = ['label' => __('Home', 'food-site'), 'path' => '/', 'draft' => false];
    if ($front_id && get_post_status($front_id) === 'publish') {
        $home['id'] = $front_id;
    }

    $pages = [];
    $preview = [$home];
    $seen = ['/' => true];
    $published = bagged_workspace_posts('page', ['publish']);
    $drafts = bagged_workspace_posts('page', ['draft', 'pending']);
    $fixtures = ['page-home' => 'home', 'page-menu' => 'menu', 'page-about' => 'about', 'page-visit' => 'visit'];

    $append = static function (WP_Post $post) use (&$preview, &$seen): void {
        $path = bagged_workspace_preview_url($post);
        if (!$path || isset($seen[$path])) {
            return;
        }
        $title = wp_specialchars_decode(trim($post->post_title), ENT_QUOTES);
        $preview[] = [
            'id' => (int) $post->ID,
            'label' => $title !== '' ? $title : __('Untitled', 'food-site'),
            'path' => $path,
            'draft' => $post->post_status !== 'publish',
        ];
        $seen[$path] = true;
    };

    foreach ($published as $page) {
        $fixture = get_post_meta($page->ID, '_bagged_fixture_key', true);
        $key = is_string($fixture) ? ($fixtures[$fixture] ?? null) : null;
        if ($key && ($key !== 'home' || (int) $page->ID === $front_id)) {
            $pages[$key] = ['id' => (int) $page->ID, 'path' => bagged_workspace_preview_url($page) ?? '/'];
        }
        if ((int) $page->ID === 2 && $page->post_name === __('sample-page') &&
            $page->post_title === __('Sample Page') && $page->post_modified === $page->post_date) {
            continue;
        }
        $append($page);
    }

    if (is_post_type_viewable('food_special')) {
        $specials = bagged_workspace_posts('food_special', ['publish']);
        $draft_specials = bagged_workspace_posts('food_special', ['draft', 'pending']);
        if (($starter === 'bakery' || $specials || $draft_specials) && ($archive = get_post_type_archive_link('food_special'))) {
            $path = bagged_workspace_relative_url($archive);
            if (!isset($seen[$path])) {
                $preview[] = ['label' => __('Specials', 'food-site'), 'path' => $path, 'draft' => false];
                $seen[$path] = true;
            }
        }
        foreach ($specials as $special) {
            $append($special);
        }
        $drafts = array_merge($drafts, $draft_specials);
    }
    foreach ($drafts as $draft) {
        if ((int) $draft->ID === 3 && $draft->post_type === 'page' && $draft->post_status === 'draft' &&
            $draft->post_name === __('privacy-policy') && $draft->post_title === __('Privacy Policy') &&
            $draft->post_modified === $draft->post_date) {
            continue;
        }
        $append($draft);
    }

    return [
        'starter' => $starter,
        'name' => wp_specialchars_decode(get_bloginfo('name', 'raw'), ENT_QUOTES),
        'pages' => (object) $pages,
        'previewPages' => $preview,
    ];
}

function bagged_workspace_inspect(array $target): ?string {
    $field = $target['field'] ?? '';
    $id = $target['id'] ?? 0;
    $kind = $target['kind'] ?? '';

    if ($kind === 'post') {
        if (!is_int($id) || $id < 1 || !current_user_can('edit_post', $id) || !get_post($id)) {
            return null;
        }
        $query = ['post' => $id, 'action' => 'edit'];
        $widget = $target['widget'] ?? null;
        $block = $target['block'] ?? null;
        if (is_string($widget) && preg_match('/^[0-9a-f]{3,32}$/iD', $widget)
            && did_action('elementor/loaded')
            && \Elementor\Plugin::$instance->documents->get($id)?->is_built_with_elementor()) {
            $query['action'] = 'elementor';
            $query['bagged_widget'] = $widget;
            $query['bagged_focus'] = in_array($field, ['title', 'content', 'image', 'price', 'link', 'button'], true)
                ? $field : 'content';
        } elseif (is_string($block) && preg_match('/^\d{1,4}(?:\.\d{1,4}){0,15}$/D', $block)) {
            $query['bagged_focus'] = 'block';
            $query['bagged_block'] = $block;
        } else {
            $query['bagged_focus'] = in_array($field, ['title', 'content', 'featured-image', 'excerpt', 'date'], true)
                ? $field : 'content';
        }
        return '/wp-admin/post.php?' . http_build_query($query, '', '&', PHP_QUERY_RFC3986);
    }

    if ($kind === 'navigation' && current_user_can('edit_theme_options')) {
        $query = ['bagged_focus' => 'navigation'];
        if (is_int($id) && $id > 0 && get_post_type($id) === 'nav_menu_item') {
            $menus = wp_get_object_terms($id, 'nav_menu', ['fields' => 'ids']);
            if (is_array($menus) && $menus) {
                $query += ['menu' => $menus[0], 'bagged_menu_item' => $id];
            }
        }
        return '/wp-admin/nav-menus.php?' . http_build_query($query, '', '&', PHP_QUERY_RFC3986);
    }

    if ($kind === 'identity' && current_user_can('customize') && in_array($field, ['title', 'tagline', 'logo'], true)) {
        $control = ['title' => 'blogname', 'tagline' => 'blogdescription', 'logo' => 'custom_logo'][$field];
        return '/wp-admin/customize.php?autofocus%5Bcontrol%5D=' . rawurlencode($control) . '&bagged_focus=' . $field;
    }
    if ($kind === 'design' && current_user_can('customize') && in_array($field, ['layout', 'palette', 'fonts', 'header'], true)) {
        $control = 'bagged_storefront_design[' . ($field === 'fonts' ? 'type' : $field) . ']';
        return '/wp-admin/customize.php?autofocus%5Bcontrol%5D=' . rawurlencode($control) . '&bagged_focus=' . $field;
    }
    if ($kind === 'settings' && $field === 'homepage' && current_user_can('manage_options')) {
        return '/wp-admin/options-reading.php?bagged_focus=homepage';
    }
    if ($kind === 'new-page' && current_user_can('edit_pages')) {
        return '/wp-admin/post-new.php?post_type=page&bagged_focus=title';
    }
    if ($kind === 'specials' && current_user_can('edit_posts')) {
        return '/wp-admin/edit.php?post_type=food_special&bagged_focus=specials';
    }
    return null;
}

try {
    $raw = file_get_contents('php://input', false, null, 0, 4097);
    if (strlen($raw) > 4096) {
        echo wp_json_encode(['error' => 'This request contains too much information.']);
        return;
    }
    $input = json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
    if (($input['action'] ?? null) === 'inspect' && is_array($input['target'] ?? null)) {
        $screen = bagged_workspace_inspect($input['target']);
        echo wp_json_encode($screen ? ['data' => ['screen' => $screen]] :
            ['error' => 'This area could not be matched to a WordPress control.']);
        return;
    }
    if (($input['action'] ?? null) !== 'state') {
        echo wp_json_encode(['error' => 'Choose a supported workspace action.']);
        return;
    }
    echo wp_json_encode(['data' => bagged_workspace_state()]);
} catch (Throwable $error) {
    error_log('[Bagged workspace] ' . $error->getMessage());
    echo wp_json_encode(['error' => 'WordPress could not read this copy. Try again.']);
}
