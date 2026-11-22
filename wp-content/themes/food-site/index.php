<?php get_header(); ?>
<?php if (food_site_is_scratch() && is_front_page() && !have_posts()) { ?>
    <section class="site-width empty-site" aria-labelledby="empty-site-title">
        <div class="empty-site-copy">
            <p class="eyebrow"><?php esc_html_e('Blank site preview', 'food-site'); ?></p>
            <h1 id="empty-site-title"<?php echo food_site_inspect_attrs(['kind' => 'new-page']); ?>><?php esc_html_e('Your first page goes here.', 'food-site'); ?></h1>
            <p<?php echo food_site_inspect_attrs(['kind' => 'settings', 'field' => 'homepage']); ?>><?php esc_html_e('Publish a page in WordPress, then choose it as your homepage in Reading settings.', 'food-site'); ?></p>
        </div>
        <div class="empty-site-art" aria-hidden="true">
            <span class="empty-site-sheet"></span>
        </div>
    </section>
<?php } else { ?>
    <div class="site-width prose">
        <?php
        while (have_posts()) {
            the_post();
            the_title('<h1' . food_site_inspect_post_attrs('title') . '>', '</h1>');
            the_content();
        } ?>
    </div>
<?php } ?>
<?php get_footer(); ?>
