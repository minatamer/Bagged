<!doctype html>
<html <?php language_attributes(); ?>>
<head>
    <meta charset="<?php bloginfo('charset'); ?>">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<button class="skip-link" type="button" data-scroll-to="content" aria-controls="content"><?php esc_html_e('Skip to content', 'food-site'); ?></button>
<header class="site-header">
    <div class="site-width header-row">
        <?php get_template_part('parts/site-brand'); ?>
        <?php if (has_nav_menu('primary')) { ?>
            <nav aria-label="<?php esc_attr_e('Main navigation', 'food-site'); ?>">
                <?php wp_nav_menu(['theme_location' => 'primary', 'container' => false, 'menu_class' => 'site-nav', 'fallback_cb' => false]); ?>
            </nav>
        <?php } ?>
    </div>
</header>
<main id="content" tabindex="-1">
