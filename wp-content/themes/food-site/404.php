<?php get_header(); ?>
<section class="site-width page-intro not-found">
    <p class="eyebrow"><?php esc_html_e('Page missing', 'food-site'); ?></p>
    <h1><?php esc_html_e('This page is off the menu.', 'food-site'); ?></h1>
    <p><?php esc_html_e('Find the regular menu, get the example opening hours, or start again at the bakery.', 'food-site'); ?></p>
    <div class="action-row">
        <a class="site-button" href="<?php echo esc_url(home_url('/menu/')); ?>"><?php esc_html_e('View menu', 'food-site'); ?></a>
        <a class="site-button secondary" href="<?php echo esc_url(home_url('/visit/')); ?>"><?php esc_html_e('Plan a visit', 'food-site'); ?></a>
        <a href="<?php echo esc_url(home_url('/')); ?>"><?php esc_html_e('Back to Home', 'food-site'); ?></a>
    </div>
</section>
<?php get_footer(); ?>
