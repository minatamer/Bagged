<?php
get_header();
while (have_posts()) {
    the_post();
    $built = did_action('elementor/loaded')
        && \Elementor\Plugin::$instance->documents->get(get_the_ID())?->is_built_with_elementor();
    if (!$built) {
        echo '<article class="site-width prose">';
        the_title('<h1>', '</h1>');
    }
    the_content();
    if (!$built) {
        echo '</article>';
    }
}
get_footer();
