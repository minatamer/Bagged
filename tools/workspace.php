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

try {
    $raw = file_get_contents('php://input', false, null, 0, 4097);
    if (strlen($raw) > 4096) {
        echo wp_json_encode(['error' => 'This request contains too much information.']);
        return;
    }
    $input = json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
    if (($input['action'] ?? null) !== 'state') {
        echo wp_json_encode(['error' => 'Choose a supported workspace action.']);
        return;
    }
    echo wp_json_encode(['data' => bagged_workspace_state()]);
} catch (Throwable $error) {
    error_log('[Bagged workspace] ' . $error->getMessage());
    echo wp_json_encode(['error' => 'WordPress could not read this copy. Try again.']);
}
