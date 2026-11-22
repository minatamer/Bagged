<?php
get_header();
while (have_posts()) {
    the_post();
    $built = did_action('elementor/loaded')
        && \Elementor\Plugin::$instance->documents->get(get_the_ID())?->is_built_with_elementor();
    if (!$built) {
        $markup = new WP_HTML_Tag_Processor(get_post_field('post_content', get_the_ID()));
        $block_home = $markup->next_tag(['class_name' => 'bagged-block-home']);
        $class = match (true) {
            $block_home => 'site-width block-home-page',
            get_post_meta(get_the_ID(), '_bagged_fixture_key', true) === 'page-about' => 'site-width prose story-page',
            default => 'site-width prose',
        };
        printf('<article class="%s"%s>', esc_attr($class), food_site_inspect_post_attrs('content'));
        if (!$block_home) {
            the_title('<h1' . food_site_inspect_post_attrs('title') . '>', '</h1>');
        }
    }
    the_content();
    if (!$built) {
        echo '</article>';
    }
}
get_footer();
