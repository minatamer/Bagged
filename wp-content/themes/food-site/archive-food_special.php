<?php get_header(); $scratch = food_site_is_scratch(); ?>
<section class="site-width listing">
    <header class="page-intro"<?php echo food_site_inspect_attrs(['kind' => 'specials']); ?>>
        <p class="eyebrow"><?php echo $scratch ? esc_html__('Latest updates', 'food-site') : esc_html__('From the counter', 'food-site'); ?></p>
        <h1><?php esc_html_e('Specials', 'food-site'); ?></h1>
        <p><?php echo $scratch
            ? esc_html__('Recent announcements and specials.', 'food-site')
            : esc_html__('Seasonal bakes, weekend ideas and small notes from the bakery.', 'food-site'); ?></p>
    </header>
    <?php if (have_posts()) { ?>
        <div class="special-grid">
            <?php while (have_posts()) {
                the_post(); ?>
                <article class="special-card">
                    <?php if (has_post_thumbnail()) { ?>
                        <div class="special-photo"<?php echo food_site_inspect_post_attrs('featured-image'); ?>><?php the_post_thumbnail('large'); ?></div>
                    <?php } ?>
                    <div class="card-copy">
                        <time datetime="<?php echo esc_attr(get_the_date(DATE_W3C)); ?>"<?php echo food_site_inspect_post_attrs('date'); ?>><?php echo esc_html(get_the_date()); ?></time>
                        <h2><a href="<?php the_permalink(); ?>"<?php echo food_site_inspect_post_attrs('title'); ?>><?php the_title(); ?></a></h2>
                        <div<?php echo food_site_inspect_post_attrs(has_excerpt() ? 'excerpt' : 'content'); ?>><?php the_excerpt(); ?></div>
                    </div>
                </article>
            <?php } ?>
        </div>
        <?php the_posts_pagination(); ?>
    <?php } elseif ($scratch) { ?>
        <p><?php esc_html_e('No specials have been published yet.', 'food-site'); ?></p>
    <?php } else { ?>
        <p><?php esc_html_e('There are no seasonal specials right now. The regular menu is always here.', 'food-site'); ?></p>
        <a class="site-button" href="<?php echo esc_url(home_url('/menu/')); ?>"><?php esc_html_e('View menu', 'food-site'); ?></a>
    <?php } ?>
</section>
<?php get_footer(); ?>
