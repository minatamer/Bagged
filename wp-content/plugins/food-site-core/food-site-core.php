<?php
/**
 * Plugin Name: Food Site Core
 * Description: Adds the Specials publishing workflow to the Food Site theme.
 * Version: 0.1.0
 * Requires PHP: 8.3
 * Text Domain: food-site-core
 */

defined('ABSPATH') || exit;

function bagged_register_specials(): void {
    register_post_type('food_special', [
        'labels' => [
            'name' => __('Specials', 'food-site-core'),
            'singular_name' => __('Special', 'food-site-core'),
            'add_new_item' => __('Add New Special', 'food-site-core'),
            'edit_item' => __('Edit Special', 'food-site-core'),
            'search_items' => __('Search Specials', 'food-site-core'),
            'not_found' => __('No specials found.', 'food-site-core'),
        ],
        'public' => true,
        'show_in_rest' => true,
        'has_archive' => 'specials',
        'rewrite' => ['slug' => 'specials', 'with_front' => false],
        'menu_icon' => 'dashicons-carrot',
        'supports' => ['title', 'editor', 'excerpt', 'thumbnail', 'revisions'],
    ]);
}
add_action('init', 'bagged_register_specials');

register_activation_hook(__FILE__, static function (): void {
    bagged_register_specials();
    flush_rewrite_rules(false);
});
