<?php

require_once '/wordpress/wp-load.php';

wp_set_current_user(1);
if (!function_exists('food_site_portfolio_origin') || !food_site_portfolio_origin()) {
    wp_send_json_error(['message' => 'PDF export is available inside Bagged Preview.'], 403);
}

function bagged_portfolio_page(WP_Post $post, string $url, string $label): array {
    return ['key' => 'post-' . $post->ID, 'label' => $label ?: __('Untitled page', 'food-site'), 'url' => $url];
}

// Allow one extra result for the unedited installation sample before checking the eligible-page limit.
$pages = get_posts(['post_type' => ['page', 'food_special'], 'post_status' => 'publish',
    'has_password' => false, 'numberposts' => 122, 'orderby' => 'menu_order title', 'order' => 'ASC']);
$listed = [];
$specials = false;
foreach ($pages as $page) {
    if (!food_site_portfolio_public_post($page)) continue;
    $url = get_permalink($page);
    if (!$url) continue;
    $listed[$page->ID] = bagged_portfolio_page($page, $url, wp_specialchars_decode(trim($page->post_title), ENT_QUOTES));
    $specials = $specials || $page->post_type === 'food_special';
}

$ordered = [];
$front = get_option('show_on_front') === 'page' ? (int) get_option('page_on_front') : 0;
if (isset($listed[$front])) {
    $ordered[$front] = array_replace($listed[$front], ['label' => __('Home', 'food-site'), 'url' => home_url('/')]);
}
$archive = $specials ? get_post_type_archive_link('food_special') : false;
$archive_record = $archive ? ['key' => 'specials', 'label' => __('Specials', 'food-site'), 'url' => $archive] : null;
$menu_id = (int) (get_nav_menu_locations()['primary'] ?? 0);
foreach (wp_get_nav_menu_items($menu_id) ?: [] as $item) {
    $id = (int) $item->object_id;
    if ($item->type === 'post_type' && isset($listed[$id]) && !isset($ordered[$id])) {
        $ordered[$id] = $listed[$id];
    } elseif ($archive_record && untrailingslashit($item->url) === untrailingslashit($archive)) {
        $ordered['specials'] = $archive_record;
    }
}
if ($archive_record && !isset($ordered['specials'])) $ordered['specials'] = $archive_record;
$seen = [];
foreach ($ordered + $listed as $record) $seen[$record['url']] ??= $record;
$limit_exceeded = count($listed) > 120;

wp_send_json_success([
    'name' => wp_specialchars_decode(get_bloginfo('name', 'raw'), ENT_QUOTES),
    'home' => home_url('/'),
    'pages' => $limit_exceeded ? [] : array_values($seen),
    'limitExceeded' => $limit_exceeded,
    'watermark' => food_site_watermark_enabled(),
]);
