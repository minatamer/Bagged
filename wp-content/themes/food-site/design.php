<?php

defined('ABSPATH') || exit;

function food_site_design_controls(): array {
    return [
        'layout' => [__('Homepage layout', 'food-site'), [
            'counter' => __('Counter', 'food-site'),
            'editorial' => __('Editorial', 'food-site'),
            'market' => __('Market', 'food-site'),
            'fullscreen' => __('Full-screen hero', 'food-site'),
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

function food_site_show_site_mark(): bool {
    return (bool) get_theme_mod('bagged_show_site_mark', !food_site_is_scratch());
}

add_filter('body_class', static function (array $classes): array {
    foreach (food_site_design() as $control => $choice) {
        $classes[] = 'bagged-' . $control . '-' . $choice;
    }
    return $classes;
});

add_action('customize_controls_enqueue_scripts', static function (): void {
    $path = '/assets/design.css';
    wp_enqueue_style('food-site-design-controls', get_theme_file_uri($path), [], (string) filemtime(get_theme_file_path($path)));
});

add_action('wp_enqueue_scripts', static function (): void {
    if (!is_customize_preview()) return;
    $style = '/assets/customize-loading.css';
    $script = '/assets/customize-loading.js';
    wp_enqueue_style('food-site-customize-loading', get_theme_file_uri($style), [], (string) filemtime(get_theme_file_path($style)));
    wp_enqueue_script('food-site-customize-loading', get_theme_file_uri($script), ['customize-preview'], (string) filemtime(get_theme_file_path($script)), true);
});

add_action('wp_body_open', static function (): void {
    if (!is_customize_preview()) return;
    ?>
    <div class="bagged-preview-refresh">
        <p class="bagged-preview-refresh__card" role="status">
            <span class="bagged-preview-refresh__spinner" aria-hidden="true"></span>
            <span class="bagged-preview-refresh__label" data-message="<?php esc_attr_e('Updating your preview…', 'food-site'); ?>"></span>
        </p>
    </div>
    <?php
});

add_action('customize_register', static function (WP_Customize_Manager $customizer): void {
    $description = esc_html__('Choose a layout, palette, font pairing, and navigation style.', 'food-site');
    $description .= ' ' . (defined('BAGGED_WORKSPACE_ORIGIN') && food_site_is_demo_workspace()
        ? esc_html__('Changes save automatically in this copy.', 'food-site')
        : esc_html__('Publish to keep the design in your copy.', 'food-site'));
    if (food_site_is_scratch() && (get_option('show_on_front') !== 'page'
        || get_post_status((int) get_option('page_on_front')) !== 'publish')) {
        $description .= '<br><br>' . sprintf(
            /* translators: %s: Link to create a WordPress page. */
            esc_html__('Your site has no published homepage yet. Try a layout on the blank preview. To see your content in it, %s, publish it, then choose it as the homepage under Reading settings.', 'food-site'),
            '<a href="' . esc_url(admin_url('post-new.php?post_type=page')) . '">' . esc_html__('create a page', 'food-site') . '</a>'
        );
    }
    $customizer->add_section('bagged_storefront', [
        'title' => __('Storefront design', 'food-site'),
        'description' => $description,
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
        $control = [
            'section' => 'bagged_storefront',
            'label' => $label,
            'type' => 'select',
            'choices' => $choices,
        ];
        if ($key !== 'layout') {
            $customizer->add_control($setting, $control);
            continue;
        }

        $control['type'] = 'radio';
        $customizer->add_control(new class ($customizer, $setting, $control) extends WP_Customize_Control {
            protected function render_content() {
                $descriptions = [
                    'counter' => __('Split headline and photo', 'food-site'),
                    'editorial' => __('Centered headline, wide photo', 'food-site'),
                    'market' => __('Framed card and inset photo', 'food-site'),
                    'fullscreen' => __('Homepage photo with navigation over it', 'food-site'),
                ];
                $name = '_customize-radio-' . $this->id;
                ?>
                <fieldset class="bagged-layout-options">
                    <legend class="customize-control-title"><?php echo esc_html($this->label); ?></legend>
                    <?php foreach ($this->choices as $value => $label) {
                        $id = $name . '-' . $value;
                        ?>
                        <label class="bagged-layout-card bagged-layout-card--<?php echo esc_attr($value); ?>">
                            <input type="radio" name="<?php echo esc_attr($name); ?>" value="<?php echo esc_attr($value); ?>"
                                aria-labelledby="<?php echo esc_attr($id . '-title'); ?>"
                                aria-describedby="<?php echo esc_attr($id . '-description'); ?>"
                                <?php $this->link(); checked($this->value(), $value); ?>>
                            <span class="bagged-layout-thumb" aria-hidden="true"><span></span><span></span></span>
                            <span class="bagged-layout-caption">
                                <strong id="<?php echo esc_attr($id . '-title'); ?>"><?php echo esc_html($label); ?></strong>
                                <small id="<?php echo esc_attr($id . '-description'); ?>"><?php echo esc_html($descriptions[$value]); ?></small>
                            </span>
                        </label>
                    <?php } ?>
                </fieldset>
                <?php
            }
        });
    }
});
