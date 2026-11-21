<?php

defined('ABSPATH') || exit;

add_action('after_setup_theme', static function (): void {
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('custom-logo', ['height' => 52, 'flex-width' => true]);
    add_theme_support('html5', ['style', 'script', 'gallery', 'caption']);
    register_nav_menus(['primary' => __('Primary navigation', 'food-site')]);
});

add_action('wp_enqueue_scripts', static function (): void {
    $path = '/assets/bakery.css';
    wp_enqueue_style('food-site', get_theme_file_uri($path), [], (string) filemtime(get_theme_file_path($path)));
});

add_filter('elementor/frontend/print_google_fonts', '__return_false');

add_action('wp_head', static function (): void {
    if (is_singular('food_special') && has_excerpt()) {
        $description = get_the_excerpt();
    } elseif (is_front_page()) {
        $description = get_bloginfo('description');
    } elseif (is_post_type_archive('food_special')) {
        $description = __('Recent seasonal bakes and notes from the Bakery counter.', 'food-site');
    } else {
        return;
    }
    printf('<meta name="description" content="%s">' . "\n", esc_attr(wp_strip_all_tags($description)));
});
