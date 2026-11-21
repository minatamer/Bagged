<?php
get_header();
while (have_posts()) {
    the_post();
    $built = did_action('elementor/loaded')
        && \Elementor\Plugin::$instance->documents->get(get_the_ID())?->is_built_with_elementor();
    if (!$built) {
        $class = get_post_meta(get_the_ID(), '_bagged_fixture_key', true) === 'page-about' ? 'site-width prose story-page' : 'site-width prose';
        printf('<article class="%s">', esc_attr($class));
        the_title('<h1>', '</h1>');
    }
    the_content();
    if (!$built) {
        echo '</article>';
    }
}
get_footer();
