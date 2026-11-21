<?php get_header(); ?>
<?php if (food_site_is_scratch() && is_front_page() && !have_posts()) { ?>
    <section class="site-width empty-site">
        <p class="eyebrow"><?php esc_html_e('Site preview', 'food-site'); ?></p>
        <h1><?php esc_html_e('Your site starts here.', 'food-site'); ?></h1>
        <p><?php esc_html_e('Publish your first page in WordPress, then choose it as the homepage in Reading settings.', 'food-site'); ?></p>
    </section>
<?php } else { ?>
    <div class="site-width prose">
        <?php
        while (have_posts()) {
            the_post();
            the_title('<h1>', '</h1>');
            the_content();
        } ?>
    </div>
<?php } ?>
<?php get_footer(); ?>
