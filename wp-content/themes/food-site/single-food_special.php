<?php get_header(); ?>
<?php while (have_posts()) {
    the_post(); ?>
    <article class="site-width special-detail">
        <div class="page-intro">
            <a class="eyebrow" href="<?php echo esc_url(get_post_type_archive_link('food_special')); ?>"><?php esc_html_e('All specials', 'food-site'); ?></a>
            <?php the_title('<h1' . food_site_inspect_post_attrs('title') . '>', '</h1>'); ?>
            <time datetime="<?php echo esc_attr(get_the_date(DATE_W3C)); ?>"<?php echo food_site_inspect_post_attrs('date'); ?>><?php echo esc_html(get_the_date()); ?></time>
            <?php if (has_excerpt()) { ?>
                <div<?php echo food_site_inspect_post_attrs('excerpt'); ?>><?php the_excerpt(); ?></div>
            <?php } ?>
        </div>
        <?php if (has_post_thumbnail()) { ?>
            <div class="special-photo detail-photo"<?php echo food_site_inspect_post_attrs('featured-image'); ?>><?php the_post_thumbnail('large'); ?></div>
        <?php } ?>
        <div class="prose">
            <?php the_content(); ?>
            <div class="action-row">
                <a class="site-button" href="<?php echo esc_url(home_url('/menu/')); ?>"><?php esc_html_e('View menu', 'food-site'); ?></a>
                <a class="site-button secondary" href="<?php echo esc_url(home_url('/visit/')); ?>"><?php esc_html_e('Plan a visit', 'food-site'); ?></a>
            </div>
        </div>
    </article>
<?php } ?>
<?php get_footer(); ?>
