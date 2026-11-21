<?php get_header(); $scratch = food_site_is_scratch(); ?>
<section class="site-width page-intro not-found">
    <p class="eyebrow"><?php esc_html_e('Page missing', 'food-site'); ?></p>
    <h1><?php echo $scratch ? esc_html__('Page not found.', 'food-site') : esc_html__('This page is off the menu.', 'food-site'); ?></h1>
    <p><?php echo $scratch
        ? esc_html__('This address may have changed. You can get back to the homepage below.', 'food-site')
        : esc_html__('Find the regular menu, get the example opening hours, or start again at the bakery.', 'food-site'); ?></p>
    <div class="action-row">
        <?php if (!$scratch) { ?>
        <a class="site-button" href="<?php echo esc_url(home_url('/menu/')); ?>"><?php esc_html_e('View menu', 'food-site'); ?></a>
        <a class="site-button secondary" href="<?php echo esc_url(home_url('/visit/')); ?>"><?php esc_html_e('Plan a visit', 'food-site'); ?></a>
        <?php } ?>
        <a href="<?php echo esc_url(home_url('/')); ?>"><?php esc_html_e('Back to Home', 'food-site'); ?></a>
    </div>
</section>
<?php get_footer(); ?>
