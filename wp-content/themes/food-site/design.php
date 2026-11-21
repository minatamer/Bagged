<?php

defined('ABSPATH') || exit;

function food_site_design_controls(): array {
    return [
        'layout' => [__('Homepage layout', 'food-site'), [
            'counter' => __('Counter', 'food-site'),
            'editorial' => __('Editorial', 'food-site'),
            'market' => __('Market', 'food-site'),
        ]],
        'palette' => [__('Color palette', 'food-site'), [
            'tomato' => __('Tomato & cream', 'food-site'),
            'olive' => __('Olive & linen', 'food-site'),
            'ink' => __('Ink & butter', 'food-site'),
        ]],
        'type' => [__('Font pairing', 'food-site'), [
            'editorial' => __('Editorial serif', 'food-site'),
            'modern' => __('Modern sans', 'food-site'),
            'classic' => __('Classic print', 'food-site'),
        ]],
        'header' => [__('Navigation layout', 'food-site'), [
            'inline' => __('Inline', 'food-site'),
            'centered' => __('Centered', 'food-site'),
            'compact' => __('Compact menu', 'food-site'),
        ]],
    ];
}

function food_site_design(): array {
    $saved = get_theme_mod('bagged_storefront_design', []);
    $design = [];
    foreach (food_site_design_controls() as $key => [, $choices]) {
        $choice = $saved[$key] ?? null;
        $design[$key] = is_string($choice) && isset($choices[$choice]) ? $choice : array_key_first($choices);
    }
    return $design;
}

add_filter('body_class', static function (array $classes): array {
    foreach (food_site_design() as $control => $choice) {
        $classes[] = 'bagged-' . $control . '-' . $choice;
    }
    return $classes;
});

add_action('customize_register', static function (WP_Customize_Manager $customizer): void {
    $customizer->add_section('bagged_storefront', [
        'title' => __('Storefront design', 'food-site'),
        'priority' => 25,
    ]);
    foreach (food_site_design_controls() as $key => [$label, $choices]) {
        $setting = "bagged_storefront_design[$key]";
        $default = array_key_first($choices);
        $customizer->add_setting($setting, [
            'default' => $default,
            'sanitize_callback' => static fn ($choice): string =>
                is_string($choice) && isset($choices[$choice]) ? $choice : $default,
        ]);
        $customizer->add_control($setting, [
            'section' => 'bagged_storefront',
            'label' => $label,
            'type' => 'select',
            'choices' => $choices,
        ]);
    }
});
