<?php

require_once '/wordpress/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/admin.php';

$plugin = \Simply_Static\Plugin::instance();
if ($plugin->is_export_active()) {
    throw new RuntimeException('An export is already active in the Bakery authoring copy.');
}

$probe = wp_remote_get(home_url('/'), [
    'redirection' => 0,
    'timeout' => 12,
    'headers' => ['Cookie' => 'playground_auto_login_already_happened=1'],
]);
$status = (int) wp_remote_retrieve_response_code($probe);
if ($status !== 200 || str_contains(wp_remote_retrieve_body($probe), 'id="wpadminbar"')) {
    $location = (string) wp_remote_retrieve_header($probe, 'location');
    $path = wp_parse_url($location, PHP_URL_PATH);
    $redirect = $path ? ' (redirect path ' . $path . ')' : '';
    throw new RuntimeException('The anonymous homepage preflight failed with HTTP ' . $status . $redirect . '.');
}

$urls = [home_url('/'), home_url('/menu/'), home_url('/visit/'), home_url('/about/'), get_post_type_archive_link('food_special')];
foreach (get_posts(['post_type' => 'food_special', 'post_status' => 'publish', 'numberposts' => -1]) as $post) {
    $urls[] = get_permalink($post);
}
$settings = $plugin->get_options();
foreach ([
    'delivery_method' => 'local',
    'local_dir' => '/bagged-static',
    'destination_url_type' => 'relative',
    'relative_path' => '/demo/sample/',
    'additional_urls' => implode("\n", $urls),
    'crawlers' => ['home', 'elementor'],
    'generate_404' => true,
    'custom_404_page' => 0,
    'debugging_mode' => true,
] as $key => $value) {
    $settings->set($key, $value);
}
$settings->save();
if (!$plugin->run_static_export()) {
    throw new RuntimeException('Simply Static Free did not start. Check its export log in WordPress.');
}
echo 'Bagged export started.';
