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
        <?php $reference_menu = food_site_reference_preview() ? food_site_reference_menu_id('header') : 0; ?>
        <?php if ($reference_menu || has_nav_menu('primary')) { ?>
            <?php $compact = food_site_design()['header'] === 'compact'; ?>
            <?php $imported_navigation = $reference_menu || food_site_primary_is_imported_header(); ?>
            <?php $reference_mobile = $imported_navigation && !$compact; ?>
            <?php if ($compact || $reference_mobile) { ?>
                <details class="site-nav-disclosure<?php echo $reference_mobile ? ' site-nav-disclosure-responsive' : ''; ?>">
                <summary><?php esc_html_e('Site menu', 'food-site'); ?></summary>
            <?php } ?>
            <nav aria-label="<?php esc_attr_e('Main navigation', 'food-site'); ?>">
                <?php wp_nav_menu(['theme_location' => 'primary', 'container' => false,
                    'menu_class' => $imported_navigation ? 'site-nav site-nav-reference' : 'site-nav',
                    'fallback_cb' => false, 'menu' => $reference_menu, 'bagged_reference_menu' => (bool) $reference_menu,
                    'walker' => $imported_navigation ? new Food_Site_Reference_Nav_Walker() : '']); ?>
            </nav>
            <?php if ($compact || $reference_mobile) { ?>
                </details>
            <?php } ?>
        <?php } ?>
    </div>
</header>
<main id="content" tabindex="-1">
