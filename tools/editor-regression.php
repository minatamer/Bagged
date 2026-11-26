<?php

// Runs only inside the disposable WordPress runtime created by verify-editor.mjs.
require_once '/wordpress/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/admin.php';
wp_set_current_user(1);

function regression_result(mixed $value): mixed {
    if (is_wp_error($value)) {
        throw new RuntimeException($value->get_error_message());
    }
    return $value;
}

function regression_fixture(string $key, string $type = 'page'): int {
    $ids = get_posts(['post_type' => $type, 'post_status' => 'any', 'fields' => 'ids',
        'meta_key' => '_bagged_fixture_key', 'meta_value' => $key, 'numberposts' => 1]);
    if (!$ids) throw new RuntimeException('Missing fixture: ' . $key);
    return (int) $ids[0];
}

function regression_widget(array &$nodes, string $original, string $replacement): bool {
    foreach ($nodes as &$node) {
        foreach (['title', 'editor'] as $setting) {
            $value = $node['settings'][$setting] ?? null;
            if (is_string($value) && str_contains($value, $original)) {
                $node['settings'][$setting] = str_replace($original, $replacement, $value);
                return true;
            }
        }
        if (!empty($node['elements']) && regression_widget($node['elements'], $original, $replacement)) return true;
    }
    return false;
}

function regression_elementor(string $key, string $original, string $replacement): void {
    $id = regression_fixture($key);
    $data = json_decode(get_post_meta($id, '_elementor_data', true), true, 64, JSON_THROW_ON_ERROR);
    if (!regression_widget($data, $original, $replacement)) throw new RuntimeException('Missing Elementor widget: ' . $original);
    $document = \Elementor\Plugin::instance()->documents->get($id);
    if (!$document || !$document->save(['elements' => $data])) throw new RuntimeException('Elementor did not save the updated document.');
}

function regression_edit(string $key): array {
    $page = (int) get_option('bagged_regression_page');
    $logo = (int) get_option('bagged_regression_media');
    switch ($key) {
        case 'settings':
            update_option('blogname', 'Juniper Kitchen QA');
            update_option('blogdescription', 'A private regression restaurant');
            return ['path' => '/', 'text' => 'Juniper Kitchen QA'];
        case 'media':
            $upload = wp_upload_bits('regression-logo.jpg', null, file_get_contents('/bagged-fixtures/media/country-sourdough.jpg'));
            if ($upload['error']) throw new RuntimeException($upload['error']);
            $media = regression_result(wp_insert_attachment(['post_title' => 'Regression logo', 'post_mime_type' => 'image/jpeg',
                'post_status' => 'inherit'], $upload['file'], 0, true));
            update_post_meta($media, '_wp_attachment_image_alt', 'Regression loaf mark');
            update_post_meta($media, '_wp_attachment_metadata', wp_generate_attachment_metadata($media, $upload['file']));
            update_option('bagged_regression_media', $media);
            return ['path' => '/', 'attachment' => $media];
        case 'branding':
            if (!$logo) throw new RuntimeException('The media step must run first.');
            set_theme_mod('custom_logo', $logo);
            update_option('site_icon', $logo);
            return ['path' => '/', 'text' => 'Juniper Kitchen QA', 'logo' => true];
        case 'new-page':
            $page = regression_result(wp_insert_post(['post_type' => 'page', 'post_name' => 'regression-page', 'post_title' => 'Regression draft',
                'post_content' => '<!-- wp:paragraph --><p>QA only</p><!-- /wp:paragraph -->', 'post_status' => 'draft'], true));
            update_option('bagged_regression_page', $page);
            return ['path' => '/', 'draft' => 'Regression draft'];
        case 'native-autosave':
            require_once ABSPATH . 'wp-admin/includes/post.php';
            regression_result(wp_create_post_autosave(['post_ID' => $page, 'post_title' => 'Unsaved visitor draft',
                'post_content' => 'Native autosave bytes'] + get_post($page, ARRAY_A)));
            $autosave = wp_get_post_autosave($page, 1);
            if (!$autosave || !(str_contains($autosave->post_content, 'Native autosave bytes'))) throw new RuntimeException('WordPress did not write a native autosave.');
            return ['path' => '/', 'draft' => 'Regression draft'];
        case 'restaurant-kit':
            $kit = food_site_starter_prepare(food_site_starter_selection('selected', ['catering', 'christmas']));
            if ($kit['created'] !== 2) throw new RuntimeException('Starter kit did not create both drafts.');
            return ['path' => '/', 'draft' => 'Catering'];
        case 'pages':
            regression_result(wp_update_post(['ID' => $page, 'post_status' => 'publish', 'post_title' => 'Regression page published',
                'post_content' => '<!-- wp:paragraph --><p>Customer regression proof</p><!-- /wp:paragraph -->'], true));
            return ['path' => get_permalink($page), 'text' => 'Customer regression proof'];
        case 'reading':
            update_option('show_on_front', 'page');
            update_option('page_on_front', $page);
            return ['path' => '/', 'text' => 'Customer regression proof'];
        case 'design':
            set_theme_mod('bagged_storefront_design', ['layout' => 'editorial', 'palette' => 'olive', 'type' => 'classic', 'header' => 'compact']);
            return ['path' => '/', 'design' => true];
        case 'navigation':
            $menu = (int) (get_nav_menu_locations()['primary'] ?? 0);
            if (!$menu) $menu = regression_result(wp_create_nav_menu('Regression menu'));
            regression_result(wp_update_nav_menu_item($menu, 0, ['menu-item-type' => 'post_type', 'menu-item-object' => 'page',
                'menu-item-object-id' => $page, 'menu-item-title' => 'QA Catering Link', 'menu-item-status' => 'publish', 'menu-item-position' => 1]));
            set_theme_mod('nav_menu_locations', ['primary' => $menu] + get_nav_menu_locations());
            return ['path' => '/', 'text' => 'QA Catering Link'];
        case 'home':
            regression_elementor('page-home', 'Bread worth getting up for.', 'An updated Bakery headline');
            return ['path' => get_permalink(regression_fixture('page-home')), 'text' => 'An updated Bakery headline'];
        case 'menu':
            regression_elementor('page-menu', 'US$8.50', 'US$9.25');
            return ['path' => get_permalink(regression_fixture('page-menu')), 'text' => 'US$9.25'];
        case 'about':
            $id = regression_fixture('page-about');
            $content = get_post_field('post_content', $id);
            regression_result(wp_update_post(['ID' => $id, 'post_content' => $content . "\n<!-- wp:paragraph --><p>New native About story.</p><!-- /wp:paragraph -->"], true));
            return ['path' => get_permalink($id), 'text' => 'New native About story.'];
        case 'visit':
            regression_elementor('page-visit', 'Come by the counter.', 'Visit the QA Bakery');
            return ['path' => get_permalink(regression_fixture('page-visit')), 'text' => 'Visit the QA Bakery'];
        case 'specials':
            $special = regression_result(wp_insert_post(['post_type' => 'food_special', 'post_title' => 'Fresh QA special',
                'post_content' => '<p>Specials regression proof</p>', 'post_status' => 'publish'], true));
            return ['path' => get_permalink($special), 'text' => 'Fresh QA special'];
        case 'remove-logo':
            remove_theme_mod('custom_logo');
            update_option('site_icon', 0);
            return ['path' => '/', 'text' => 'Juniper Kitchen QA', 'logo' => false];
        default:
            throw new InvalidArgumentException('Unknown editor regression case: ' . $key);
    }
}

$input = json_decode(file_get_contents('php://input'), true, 8, JSON_THROW_ON_ERROR);
echo wp_json_encode(regression_edit($input['key']), JSON_THROW_ON_ERROR);
