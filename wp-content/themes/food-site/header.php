<!doctype html>
<html <?php language_attributes(); ?>>
<head>
    <meta charset="<?php bloginfo('charset'); ?>">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="skip-link" href="#content"><?php esc_html_e('Skip to content', 'food-site'); ?></a>
<header class="site-header">
    <div class="site-width header-row">
        <?php if (has_custom_logo()) { the_custom_logo(); } else { ?>
            <a class="site-label" href="<?php echo esc_url(home_url('/')); ?>"><?php bloginfo('name'); ?></a>
        <?php } ?>
        <?php if (has_nav_menu('primary')) { ?>
            <nav aria-label="<?php esc_attr_e('Main navigation', 'food-site'); ?>">
                <?php wp_nav_menu(['theme_location' => 'primary', 'container' => false, 'menu_class' => 'site-nav', 'fallback_cb' => false]); ?>
            </nav>
        <?php } ?>
    </div>
</header>
<main id="content" tabindex="-1">
