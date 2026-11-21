<?php

require_once '/wordpress/wp-load.php';
wp_set_current_user(1);

if (get_option('bagged_starter') === 'scratch') {
    return;
}
if (get_option('bagged_starter') || get_option('bagged_fixture_site')) {
    throw new RuntimeException('Scratch setup requires a new WordPress copy.');
}

// Remove only the records created by wp_install_defaults on a brand-new site.
$samples = [
    [1, 'post', sanitize_title(_x('hello-world', 'Default post slug'))],
    [2, 'page', __('sample-page')],
    [3, 'page', __('privacy-policy')],
];
foreach ($samples as [$id, $type, $slug]) {
    $post = get_post($id);
    if ($post && $post->post_type === $type && $post->post_name === $slug && !wp_delete_post($id, true)) {
        throw new RuntimeException('Could not remove a default WordPress record.');
    }
}

update_option('blogname', 'Your business');
update_option('blogdescription', '');
update_option('blog_public', 0);
update_option('elementor_allow_tracking', 'no');
update_option('elementor_onboarded', true);
update_option('permalink_structure', '/%postname%/');
update_option('show_on_front', 'posts');
flush_rewrite_rules(false);
update_option('bagged_starter', 'scratch');
