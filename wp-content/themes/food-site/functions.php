<?php

defined('ABSPATH') || exit;

require_once __DIR__ . '/design.php';
require_once __DIR__ . '/restaurant-starter.php';
require_once __DIR__ . '/inspect-preview.php';
require_once __DIR__ . '/settings-autosave.php';
require_once __DIR__ . '/inspect-admin.php';
require_once __DIR__ . '/editor-tours.php';
require_once __DIR__ . '/portfolio-preview.php';

function food_site_inspect_post_attrs(string $field): string {
    return food_site_inspect_attrs(['kind' => 'post', 'id' => get_the_ID(), 'field' => $field]);
}

add_filter('get_custom_logo', static function (string $html): string {
    if (!food_site_inspect_context()) {
        return $html;
    }
    $tag = new WP_HTML_Tag_Processor($html);
    if ($tag->next_tag(['class_name' => 'custom-logo-link'])) {
        $tag->set_attribute('data-bagged-target', wp_json_encode(['kind' => 'identity', 'field' => 'logo']));
    }
    return $tag->get_updated_html();
});

add_filter('nav_menu_link_attributes', static function (array $attributes, WP_Post $item, stdClass $args): array {
    if (($args->theme_location ?? '') === 'primary' && food_site_inspect_context()) {
        $attributes['data-bagged-target'] = wp_json_encode(['kind' => 'navigation', 'id' => $item->ID]);
    }
    if (!empty($args->bagged_reference_menu) && food_site_reference_preview() && $item->type === 'post_type') {
        $post = get_post((int) $item->object_id);
        $destination = $post ? food_site_reference_preview_url($post) : null;
        if ($destination) $attributes['href'] = $destination;
    }
    return $attributes;
}, 10, 3);

function food_site_visible_primary_menu_items(array $items, stdClass $args): array {
    if (($args->theme_location ?? '') !== 'primary' || is_admin()) {
        return $items;
    }

    $children = [];
    $hidden = [];
    $show_editable = !empty($args->bagged_reference_menu) && food_site_reference_preview();
    foreach ($items as $item) {
        $id = (int) $item->ID;
        $post_id = (int) $item->object_id;
        $children[(int) $item->menu_item_parent][] = $id;
        if ($item->type === 'post_type' && in_array($item->object, ['page', 'food_special'], true) &&
            in_array(get_post_status($post_id), ['draft', 'pending', 'private', 'future'], true) &&
            (!$show_editable || !current_user_can('edit_post', $post_id))) {
            $hidden[$id] = true;
        }
    }

    $visit = array_keys($hidden);
    while ($visit) {
        foreach ($children[array_pop($visit)] ?? [] as $child) {
            if (!isset($hidden[$child])) {
                $hidden[$child] = true;
                $visit[] = $child;
            }
        }
    }
    $visible = array_filter($items, static fn (WP_Post $item): bool => !isset($hidden[(int) $item->ID]));
    if ($show_editable || ($args->walker ?? null) instanceof Food_Site_Reference_Nav_Walker) {
        $args->bagged_reference_group_ids = array_fill_keys(array_column($visible, 'menu_item_parent'), true);
    }
    return $visible;
}
add_filter('wp_nav_menu_objects', 'food_site_visible_primary_menu_items', 10, 2);

final class Food_Site_Reference_Nav_Walker extends Walker_Nav_Menu {
    public function end_el(&$output, $data_object, $depth = 0, $args = null) {
        if (isset($args->bagged_reference_group_ids[$data_object->ID])) $output .= '</details>';
        parent::end_el($output, $data_object, $depth, $args);
    }
}

add_filter('walker_nav_menu_start_el', static function (string $markup, WP_Post $item, int $depth, stdClass $args): string {
    if (!isset($args->bagged_reference_group_ids[$item->ID])) return $markup;

    $label_only = $item->type === 'custom' && $item->url === '#';
    if ($args->walker instanceof Food_Site_Reference_Nav_Walker) {
        if ($label_only) return '<details class="bagged-reference-submenu"><summary>' . esc_html($item->title) . '</summary>';

        /* translators: %s: the label of the parent navigation link. */
        $label = sprintf(__('Links under %s', 'food-site'), wp_strip_all_tags($item->title));
        return $markup . '<details class="bagged-reference-submenu"><summary class="bagged-reference-submenu-toggle" aria-label="' .
            esc_attr($label) . '"></summary>';
    }

    return $label_only ? '<span class="bagged-reference-menu-label"' .
        food_site_inspect_attrs(['kind' => 'navigation', 'id' => $item->ID]) . '>' . esc_html($item->title) . '</span>' : $markup;
}, 10, 4);

function food_site_is_scratch(): bool {
    return get_option('bagged_starter') === 'scratch';
}

function food_site_is_demo_workspace(): bool {
    return food_site_is_scratch() || (bool) get_option('bagged_fixture_site');
}

function food_site_is_embedded_workspace(): bool {
    return defined('BAGGED_WORKSPACE_ORIGIN') && food_site_is_demo_workspace();
}

function food_site_is_reference_title_block(array $block): bool {
    $classes = $block['attrs']['className'] ?? '';
    return ($block['blockName'] ?? '') === 'core/post-title' && ($block['attrs']['level'] ?? null) === 1 &&
        is_string($classes) && preg_match('/(?:^|\s)bagged-reference-title(?:$|\s)/', $classes) === 1;
}

function food_site_has_reference_title_block(array $blocks): bool {
    foreach ($blocks as $block) {
        if (food_site_is_reference_title_block($block) || food_site_has_reference_title_block($block['innerBlocks'])) return true;
    }
    return false;
}

function food_site_reference_import_receipt(): array {
    if (!food_site_is_embedded_workspace() || !food_site_is_scratch() || !current_user_can('edit_theme_options')) return [];

    $import = get_option('_bagged_reference_import');
    return is_array($import) && is_array($import['receipt'] ?? null) ? $import['receipt'] : [];
}

function food_site_reference_preview(): bool {
    if (is_admin() || !($receipt = food_site_reference_import_receipt())) return false;
    if (($_GET['bagged_reference_preview'] ?? '') === '1') return true;

    $post_id = get_queried_object_id();
    return is_preview() && in_array($post_id, $receipt['draftIds'] ?? [], true) && current_user_can('edit_post', $post_id);
}

function food_site_reference_menu_id(string $location): int {
    $receipt = food_site_reference_import_receipt();
    $menus = (array) ($receipt['menus'] ?? []);
    $menu = (int) ($menus[$location] ?? 0);
    return $menu && wp_get_nav_menu_object($menu) ? $menu : 0;
}

function food_site_primary_is_imported_header(): bool {
    $menus = (array) (get_option('_bagged_reference_import')['receipt']['menus'] ?? []);
    $header = (int) ($menus['header'] ?? 0);
    return $header > 0 && $header === (int) (get_nav_menu_locations()['primary'] ?? 0);
}

function food_site_reference_preview_url(WP_Post $post): ?string {
    $url = food_site_workspace_preview_url($post);
    return $url ? add_query_arg('bagged_reference_preview', '1', $url) : null;
}

function food_site_reference_home_url(): ?string {
    if (!food_site_reference_preview() || !($menu = food_site_reference_menu_id('header'))) return null;

    $imported_pages = food_site_reference_import_receipt()['draftIds'] ?? [];
    foreach (wp_get_nav_menu_items($menu) ?: [] as $item) {
        $id = (int) $item->object_id;
        if ((int) $item->menu_item_parent || $item->type !== 'post_type' || $item->object !== 'page' ||
            strcasecmp(trim($item->title), 'Home') !== 0 || !in_array($id, $imported_pages, true) || !current_user_can('edit_post', $id)) {
            continue;
        }
        $post = get_post($id);
        if ($post) return food_site_reference_preview_url($post);
    }
    return null;
}

add_action('template_redirect', static function (): void {
    if (food_site_reference_preview()) nocache_headers();
}, 0);

function food_site_workspace_preview_url(WP_Post $post): ?string {
    if ($post->post_status === 'publish') {
        return get_permalink($post) ?: null;
    }
    if (!current_user_can('edit_post', $post->ID)) {
        return null;
    }
    // Use the real draft ID even when the slug is empty or has been reused.
    $query = $post->post_type === 'page' ? ['page_id' => $post->ID]
        : ['post_type' => $post->post_type, 'p' => $post->ID];
    return get_preview_post_link($post, [], add_query_arg($query, home_url('/'))) ?: null;
}

add_action('admin_menu', static function (): void {
    if (!food_site_is_demo_workspace()) {
        return;
    }
    foreach (['edit.php', 'edit-comments.php', 'plugins.php', 'users.php'] as $page) {
        remove_menu_page($page);
    }
    remove_submenu_page('index.php', 'update-core.php');
}, 100);

add_action('admin_menu', static function (): void {
    if (!food_site_is_embedded_workspace()) {
        return;
    }
    remove_menu_page('profile.php');
    foreach ([
        'options-general.php' => ['options-connectors.php', 'options-writing.php', 'options-discussion.php',
            'options-permalink.php', 'options-privacy.php'],
        'tools.php' => ['import.php', 'site-health.php', 'export-personal-data.php', 'erase-personal-data.php'],
        'themes.php' => ['theme-editor.php'],
    ] as $parent => $pages) {
        foreach ($pages as $page) {
            remove_submenu_page($parent, $page);
        }
    }
}, 999);

add_action('admin_bar_menu', static function (WP_Admin_Bar $bar): void {
    if (!food_site_is_demo_workspace()) {
        return;
    }
    foreach (['new-post', 'comments', 'new-user', 'updates'] as $node) {
        $bar->remove_node($node);
    }
    if (($page = $bar->get_node('new-page')) && $bar->get_node('new-content')) {
        $bar->add_node(['id' => 'new-content', 'href' => $page->href]);
    }
}, 100);

add_action('admin_bar_menu', static function (WP_Admin_Bar $bar): void {
    if (food_site_is_embedded_workspace() && $bar->get_node('my-account')) {
        $bar->remove_node('user-info');
        $bar->add_node(['id' => 'my-account', 'href' => false]);
    }
}, 10000); // WordPress registers the account item late.

add_action('wp_dashboard_setup', static function (): void {
    if (!food_site_is_demo_workspace()) {
        return;
    }
    remove_meta_box('dashboard_right_now', 'dashboard', 'normal');
    remove_meta_box('dashboard_activity', 'dashboard', 'normal');
    remove_meta_box('dashboard_quick_press', 'dashboard', 'side');
});

$refresh_elementor_alt_text = static function ($meta_ids, int $post_id, string $key): void {
    if ($key === '_wp_attachment_image_alt' && did_action('elementor/loaded') && get_post_type($post_id) === 'attachment') {
        delete_post_meta_by_key(\Elementor\Core\Base\Document::CACHE_META_KEY);
    }
};
foreach (['added_post_meta', 'updated_post_meta', 'deleted_post_meta'] as $hook) {
    add_action($hook, $refresh_elementor_alt_text, 10, 3);
}

function food_site_elementor_identity_image(int $id): array {
    return ['id' => $id, 'url' => $id ? (wp_get_attachment_image_url($id, 'full') ?: '') : ''];
}

function food_site_sync_elementor_identity(string $option, $before, $after): void {
    if ($option === 'site_icon') {
        $control = 'site_favicon';
        $id = (int) $after;
        $previous_id = (int) $before;
    } elseif (str_starts_with($option, 'theme_mods_') && $option === 'theme_mods_' . get_stylesheet()) {
        $control = 'site_logo';
        $id = (int) ($after['custom_logo'] ?? 0);
        $previous_id = (int) ($before['custom_logo'] ?? 0);
    } else {
        return;
    }
    if (($before !== null && $id === $previous_id) || !did_action('elementor/loaded')) {
        return;
    }
    $kits = \Elementor\Plugin::$instance->kits_manager ?? null;
    if (!$kits || !($kit_id = $kits->get_active_id()) || !$kits->is_kit($kit_id)) {
        return;
    }
    // Use Elementor's own reverse sync, including its guard while the kit is publishing.
    $kits->update_kit_settings_based_on_option($control, food_site_elementor_identity_image($id));
}
add_action('updated_option', 'food_site_sync_elementor_identity', 10, 3);
add_action('added_option', static function (string $option, $value): void {
    food_site_sync_elementor_identity($option, false, $value);
}, 10, 2);
add_action('deleted_option', static function (string $option): void {
    food_site_sync_elementor_identity($option, null, false);
});
add_filter('elementor/document/config', static function (array $config, int $post_id): array {
    $elementor = \Elementor\Plugin::$instance;
    $document = $elementor->documents->get_current();
    if ($post_id !== (int) $elementor->kits_manager->get_active_id() || $document?->is_revision()) {
        return $config;
    }
    // Existing copies can have stale media in the published kit. Keep opening the editor read-only.
    $identity = ['site_logo' => (int) get_theme_mod('custom_logo'), 'site_favicon' => (int) get_option('site_icon')];
    foreach ($identity as $control => $id) {
        $image = food_site_elementor_identity_image($id);
        $config['settings']['controls'][$control]['default'] = $image;
        $config['settings']['settings'][$control] = $image;
    }
    return $config;
}, 10, 2);

add_action('after_setup_theme', static function (): void {
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('custom-logo', ['height' => 52, 'flex-width' => true]);
    add_theme_support('html5', ['style', 'script', 'gallery', 'caption']);
    register_nav_menus(['primary' => __('Primary navigation', 'food-site')]);
});

add_action('init', static function (): void {
    register_block_pattern_category('food-site-pages', ['label' => __('Restaurant pages', 'food-site')]);
    register_block_pattern_category('food-site-sections', ['label' => __('Restaurant sections', 'food-site')]);
}, 9);

function food_site_has_menu(): bool {
    if (!is_page() || !(($page = get_queried_object()) instanceof WP_Post)) {
        return false;
    }
    return get_post_meta($page->ID, '_bagged_fixture_key', true) === 'page-menu'
        || str_contains($page->post_content, 'bagged-menu-item')
        || str_contains((string) get_post_meta($page->ID, '_elementor_data', true), 'bagged-menu-item');
}

add_action('wp_enqueue_scripts', static function (): void {
    $path = '/assets/bakery.css';
    wp_enqueue_style('food-site', get_theme_file_uri($path), [], (string) filemtime(get_theme_file_path($path)));
    $breeze_style = '/assets/cloth-breeze.css';
    wp_enqueue_style('food-site-cloth-breeze', get_theme_file_uri($breeze_style), ['food-site'], (string) filemtime(get_theme_file_path($breeze_style)));
    $scrollbar_style = '/assets/scrollbars.css';
    wp_enqueue_style('food-site-scrollbars', get_theme_file_uri($scrollbar_style), ['food-site'], (string) filemtime(get_theme_file_path($scrollbar_style)));
    $scroll_script = '/assets/section-scroll.js';
    wp_enqueue_script('food-site-section-scroll', get_theme_file_uri($scroll_script), [], (string) filemtime(get_theme_file_path($scroll_script)), [
        'in_footer' => true,
        'strategy' => 'defer',
    ]);
    $motion_style = '/assets/motion.css';
    $motion_script = '/assets/motion.js';
    wp_enqueue_style('food-site-motion', get_theme_file_uri($motion_style), ['food-site'], (string) filemtime(get_theme_file_path($motion_style)));
    $design_style = '/assets/design.css';
    wp_enqueue_style('food-site-design', get_theme_file_uri($design_style), ['food-site-motion'], (string) filemtime(get_theme_file_path($design_style)));
    wp_enqueue_script('food-site-motion', get_theme_file_uri($motion_script), [], (string) filemtime(get_theme_file_path($motion_script)), [
        'in_footer' => true,
        'strategy' => 'defer',
    ]);
    if (food_site_has_menu()) {
        $styles = '/assets/menu.css';
        $script = '/assets/menu.js';
        wp_enqueue_style('food-site-menu', get_theme_file_uri($styles), ['food-site'], (string) filemtime(get_theme_file_path($styles)));
        wp_enqueue_script('food-site-menu', get_theme_file_uri($script), ['food-site-section-scroll'], (string) filemtime(get_theme_file_path($script)), [
            'in_footer' => true,
            'strategy' => 'defer',
        ]);
    }
});

add_filter('elementor/frontend/print_google_fonts', '__return_false');
// Let unstyled widgets use the storefront palette. Elementor still applies explicit widget colors.
add_filter('default_option_elementor_disable_color_schemes', static fn (): string => 'yes');

if (defined('BAGGED_INLINE_FIXTURE_PHOTOS') && BAGGED_INLINE_FIXTURE_PHOTOS) {
    add_action('wp_footer', static function (): void {
        $photos = [];
        $photo_keys = ['country-sourdough', 'pear-and-almond', 'rosemary-focaccia', 'seeded-loaves'];
        if (food_site_has_menu() && is_readable('/bagged-fixtures/bakery.json')) {
            $bakery = json_decode(file_get_contents('/bagged-fixtures/bakery.json'), true);
            $photo_keys = array_keys($bakery['media'] ?? array_fill_keys($photo_keys, null));
        }
        $seasonal_photo = get_option('bagged_seasonal_photo', '');
        if (is_string($seasonal_photo) && preg_match('/\Aseasonal-[a-z]+\z/', $seasonal_photo)) {
            $photo_keys[] = $seasonal_photo;
        }
        foreach ($photo_keys as $key) {
            $path = '/bagged-fixtures/media/preview/' . $key . '.jpg';
            if (is_readable($path)) {
                $bytes = file_get_contents($path, false, null, 0, 90_001);
                if ($bytes !== false && strlen($bytes) <= 90_000) {
                    $photos[$key] = 'data:image/jpeg;base64,' . base64_encode($bytes);
                }
            }
        }
        // The scoped media request can fail in an embedded browser. These are bundled images only.
        if ($photos) {
            printf('<script type="application/json" id="bagged-fixture-photos">%s</script>' . "\n", wp_json_encode($photos));
        }
    });
}

add_action('wp_head', static function (): void {
    if (is_singular('food_special') && has_excerpt()) {
        $description = get_the_excerpt();
    } elseif (is_front_page()) {
        $description = get_bloginfo('description');
    } elseif (is_post_type_archive('food_special')) {
        $description = food_site_is_scratch()
            ? __('Recent announcements and specials.', 'food-site')
            : __('Recent seasonal bakes and notes from the Bakery counter.', 'food-site');
    } else {
        return;
    }
    printf('<meta name="description" content="%s">' . "\n", esc_attr(wp_strip_all_tags($description)));
});
