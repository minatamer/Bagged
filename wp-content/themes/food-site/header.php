<!doctype html>
<html class="bagged-scrollbars" <?php language_attributes(); ?>>
<head>
    <meta charset="<?php bloginfo('charset'); ?>">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <?php if (!has_site_icon()) { ?>
        <link rel="icon" type="image/png" sizes="96x96" href="<?php echo esc_url(get_theme_file_uri('assets/favicon.png')); ?>">
    <?php } ?>
    <?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<div id="bagged-cloth-breeze" aria-hidden="true"></div>
<button class="skip-link" type="button" data-scroll-to="content" aria-controls="content"><?php esc_html_e('Skip to content', 'food-site'); ?></button>
<header class="site-header"<?php echo food_site_inspect_attrs(['kind' => 'design', 'field' => 'header']); ?>>
    <div class="site-width header-row">
        <?php get_template_part('parts/site-brand'); ?>
        <?php if (has_nav_menu('primary')) { ?>
            <?php $compact = food_site_design()['header'] === 'compact'; ?>
            <?php if ($compact) { ?>
                <details class="site-nav-disclosure">
                <summary<?php echo food_site_inspect_attrs(['kind' => 'navigation']); ?>><?php esc_html_e('Site menu', 'food-site'); ?></summary>
            <?php } ?>
            <nav aria-label="<?php esc_attr_e('Main navigation', 'food-site'); ?>">
                <?php wp_nav_menu(['theme_location' => 'primary', 'container' => false, 'menu_class' => 'site-nav', 'fallback_cb' => false]); ?>
            </nav>
            <?php if ($compact) { ?>
                </details>
            <?php } ?>
        <?php } ?>
    </div>
</header>
<main id="content" tabindex="-1">
