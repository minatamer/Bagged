<?php

require_once '/wordpress/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/admin.php';
wp_set_current_user(1);

$site = json_decode(file_get_contents('/bagged-fixtures/site.json'), true, 512, JSON_THROW_ON_ERROR);
$restore = defined('BAGGED_RESTORE_FIXTURES') && BAGGED_RESTORE_FIXTURES;
$initial = !get_option('bagged_fixture_site');
$ids = [];

function bagged_seed_check(mixed $result): mixed {
    if (is_wp_error($result)) {
        throw new RuntimeException($result->get_error_message());
    }
    return $result;
}

function bagged_find_fixture(string $type, string $key): ?int {
    $matches = get_posts([
        'post_type' => $type,
        'post_status' => ['publish', 'inherit', 'draft', 'pending', 'private', 'future', 'trash'],
        'meta_key' => '_bagged_fixture_key',
        'meta_value' => $key,
        'fields' => 'ids',
        'numberposts' => 2,
    ]);
    if (count($matches) > 1) {
        throw new RuntimeException('Duplicate fixture key: ' . $key);
    }
    return $matches ? (int) $matches[0] : null;
}

function bagged_check_slug(string $type, string $slug, ?int $owned): void {
    $taken = get_page_by_path($slug, OBJECT, $type);
    if ($taken && (int) $taken->ID !== $owned) {
        throw new RuntimeException('A different record already uses the slug ' . $slug);
    }
}

function bagged_has_legacy_navigation(array $items, array $ids): bool {
    $legacy = [
        'page-home' => 'Home', 'page-menu' => 'Menu', 'specials' => 'Specials', 'page-visit' => 'Visit',
    ];
    if (count($items) !== count($legacy)) {
        return false;
    }

    foreach (array_keys($legacy) as $index => $key) {
        $item = $items[$index];
        if (get_post_meta($item->ID, '_bagged_menu_key', true) !== $key
            || $item->title !== $legacy[$key] || (int) $item->menu_item_parent !== 0
            || $item->attr_title !== '' || $item->description !== '' || $item->target !== ''
            || $item->xfn !== '' || array_filter($item->classes)) {
            return false;
        }
        if ($key === 'specials') {
            if ($item->type !== 'post_type_archive' || $item->object !== 'food_special') {
                return false;
            }
        } elseif ($item->type !== 'post_type' || $item->object !== 'page' || (int) $item->object_id !== $ids[$key]) {
            return false;
        }
    }
    return true;
}

foreach ($site['pages'] as $page) {
    $key = $page['key'];
    $id = bagged_find_fixture('page', $key);
    if ($key === 'page-about' && !$id && !$initial && get_page_by_path($page['slug'], OBJECT, 'page')) {
        // An existing site may already have its own About page.
        continue;
    }
    $ids[$key] = $id;
    bagged_check_slug('page', $page['slug'], $id);
}

foreach ($site['pages'] as $page) {
    if (!array_key_exists($page['key'], $ids)) {
        continue;
    }
    $id = $ids[$page['key']];
    if (!$id || $restore) {
        $record = [
            'post_title' => $page['title'],
            'post_name' => $page['slug'],
            'post_type' => 'page',
            'post_status' => 'publish',
        ];
        if ($id) {
            $record['ID'] = $id;
        }
        $record['meta_input'] = ['_bagged_fixture_key' => $page['key']];
        $saved = bagged_seed_check(wp_insert_post($record, true));
        if (!$saved) {
            throw new RuntimeException('Could not save fixture ' . $page['key']);
        }
        $ids[$page['key']] = $saved;
    }
}

if ($initial || $restore) {
    update_option('blogname', $site['title']);
    update_option('blogdescription', $site['description']);
    update_option('timezone_string', $site['timezone']);
    update_option('blog_public', 0);
    update_option('elementor_allow_tracking', 'no');
    update_option('elementor_onboarded', true);
    update_option('permalink_structure', '/%postname%/');
    update_option('show_on_front', 'page');
    update_option('page_on_front', $ids[$site['frontPage']]);
    flush_rewrite_rules(false);
}

$menu = (int) get_option('bagged_fixture_menu');
$locations = get_theme_mod('nav_menu_locations', []);
$menu_items = $menu ? (wp_get_nav_menu_items($menu) ?: []) : [];
$upgrade_menu = !$initial && !$restore && !get_option('bagged_fixture_story_nav_checked')
    && isset($ids['page-about']) && $menu && (int) ($locations['primary'] ?? 0) === $menu
    && bagged_has_legacy_navigation($menu_items, $ids);
if ($initial || $restore || $upgrade_menu) {
    if (!$menu || !wp_get_nav_menu_object($menu)) {
        $menu = bagged_seed_check(wp_create_nav_menu('Bakery navigation'));
        update_option('bagged_fixture_menu', $menu);
    }
    $existing_items = array_filter($menu_items,
        static fn (WP_Post $item): bool => (bool) get_post_meta($item->ID, '_bagged_menu_key', true));
    $item_ids = [];
    foreach ($existing_items as $item) {
        $item_ids[get_post_meta($item->ID, '_bagged_menu_key', true)] = $item->ID;
    }
    foreach ($site['navigation'] as $index => $entry) {
        if (isset($entry['page']) && !isset($ids[$entry['page']])) {
            continue;
        }
        $key = $entry['page'] ?? 'specials';
        if ($upgrade_menu && $key !== 'page-about') {
            continue;
        }
        $values = [
            'menu-item-title' => $entry['title'],
            'menu-item-position' => $index + 1,
            'menu-item-status' => 'publish',
        ];
        if (isset($entry['page'])) {
            $values += [
                'menu-item-type' => 'post_type',
                'menu-item-object' => 'page',
                'menu-item-object-id' => $ids[$entry['page']],
            ];
        } else {
            $values += [
                'menu-item-type' => 'post_type_archive',
                'menu-item-object' => 'food_special',
            ];
        }
        $item = bagged_seed_check(wp_update_nav_menu_item($menu, $item_ids[$key] ?? 0, $values));
        update_post_meta($item, '_bagged_menu_key', $key);
    }
    $locations['primary'] = (int) $menu;
    set_theme_mod('nav_menu_locations', $locations);
}
if (isset($ids['page-about'])) {
    update_option('bagged_fixture_story_nav_checked', true);
}

require_once '/bagged-layouts/bakery.php';
$bakery = json_decode(file_get_contents('/bagged-fixtures/bakery.json'), true, 512, JSON_THROW_ON_ERROR);
$tokens = json_decode(file_get_contents('/bagged-design/tokens.json'), true, 512, JSON_THROW_ON_ERROR);
$season = null;
if ($initial && defined('BAGGED_BAKERY_MONTH')) {
    $seasons = json_decode(file_get_contents('/bagged-fixtures/bakery-seasons.json'), true, 512, JSON_THROW_ON_ERROR);
    foreach ($seasons as $key => $collection) {
        if (in_array((int) BAGGED_BAKERY_MONTH, $collection['months'], true)) {
            $season = $collection + ['photo' => 'seasonal-' . $key];
            $bakery['media'][$season['photo']] = [$season['title'], $season['alt']];
            break;
        }
    }
}
$specials = [];
foreach ($bakery['specials'] as $special) {
    $specials[$special['key']] = bagged_find_fixture('food_special', $special['key']);
    bagged_check_slug('food_special', $special['slug'], $specials[$special['key']]);
}

$media = [];
foreach ($bakery['media'] as $key => [$title, $description]) {
    $id = bagged_find_fixture('attachment', 'media-' . $key);
    if (!$id) {
        $file = wp_upload_bits($key . '.jpg', null, file_get_contents('/bagged-fixtures/media/' . $key . '.jpg'));
        if ($file['error']) {
            throw new RuntimeException($file['error']);
        }
        $id = bagged_seed_check(wp_insert_attachment([
            'post_mime_type' => 'image/jpeg',
            'post_title' => $title,
            'post_status' => 'inherit',
            'meta_input' => ['_bagged_fixture_key' => 'media-' . $key],
        ], $file['file'], 0, true));
        wp_update_attachment_metadata($id, wp_generate_attachment_metadata($id, $file['file']));
        update_post_meta($id, '_wp_attachment_image_alt', $description);
    }
    $media[$key] = $id;
}

$about_id = $ids['page-about'] ?? null;
if ($about_id && ($restore || (!get_post_meta($about_id, '_bagged_story_seeded', true)
    && get_post_field('post_content', $about_id) === ''))) {
    $about = $bakery['about'];
    $image = $media[$about['photo']];
    $image_url = esc_url(wp_get_attachment_image_url($image, 'large'));
    $alt = esc_attr(get_post_meta($image, '_wp_attachment_image_alt', true));
    $origin = esc_html($about['origin']);
    $craft_title = esc_html($about['craftTitle']);
    $craft = esc_html($about['craft']);
    $visit_url = esc_url(home_url('/visit/'));
    $visit_label = esc_html($about['visitLabel']);
    $story = <<<HTML
<!-- wp:paragraph -->
<p>$origin</p>
<!-- /wp:paragraph -->

<!-- wp:image {"id":$image,"sizeSlug":"large","linkDestination":"none"} -->
<figure class="wp-block-image size-large"><img src="$image_url" alt="$alt" class="wp-image-$image"/></figure>
<!-- /wp:image -->

<!-- wp:heading -->
<h2 class="wp-block-heading">$craft_title</h2>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p>$craft</p>
<!-- /wp:paragraph -->

<!-- wp:buttons -->
<div class="wp-block-buttons"><!-- wp:button -->
<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="$visit_url">$visit_label</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons -->
HTML;
    bagged_seed_check(wp_update_post(wp_slash(['ID' => $about_id, 'post_content' => $story]), true));
    update_post_meta($about_id, '_bagged_story_seeded', true);
}

foreach ($bakery['specials'] as $special) {
    $id = $specials[$special['key']];
    if ($id && !$restore) {
        continue;
    }
    $record = [
        'post_type' => 'food_special',
        'post_title' => $special['title'],
        'post_name' => $special['slug'],
        'post_status' => 'publish',
        'post_date' => $special['date'] . ' 09:00:00',
        'post_excerpt' => $special['excerpt'],
        'post_content' => '<!-- wp:paragraph --><p>' . esc_html($special['body']) . '</p><!-- /wp:paragraph -->',
        'meta_input' => ['_bagged_fixture_key' => $special['key']],
    ];
    if ($id) {
        $record['ID'] = $id;
    }
    $id = bagged_seed_check(wp_insert_post($record, true));
    set_post_thumbnail($id, $media[$special['photo']]);
    $specials[$special['key']] = $id;
}

if ($season) {
    $key = 'special-seasonal-menu';
    $slug = 'seasonal-menu';
    $id = bagged_find_fixture('food_special', $key);
    bagged_check_slug('food_special', $slug, $id);
    if (!$id) {
        $id = bagged_seed_check(wp_insert_post(wp_slash([
            'post_type' => 'food_special',
            'post_title' => $season['title'],
            'post_name' => $slug,
            'post_status' => 'publish',
            'post_excerpt' => $season['intro'],
            'post_content' => food_site_bakery_season_menu($season),
            'meta_input' => ['_bagged_fixture_key' => $key],
        ]), true));
        set_post_thumbnail($id, $media[$season['photo']]);
    }
    $specials[$key] = $id;
    update_option('bagged_seasonal_photo', $season['photo'], false);
}

$elementor = \Elementor\Plugin::$instance;
if ($initial || $restore || !get_option('bagged_fixture_kit')) {
    $kit = $elementor->kits_manager->get_active_kit_for_frontend();
    $colors = [
        ['_id' => 'primary', 'title' => 'Tomato', 'color' => $tokens['action']],
        ['_id' => 'secondary', 'title' => 'Paper', 'color' => $tokens['paper']],
        ['_id' => 'text', 'title' => 'Ink', 'color' => $tokens['ink']],
        ['_id' => 'accent', 'title' => 'Ochre', 'color' => $tokens['ochre']],
    ];
    $kit->save(['settings' => [
        'system_colors' => $colors,
        'system_typography' => [
            ['_id' => 'primary', 'title' => 'Editorial', 'typography_typography' => 'custom', 'typography_font_family' => $tokens['displayFont']],
            ['_id' => 'text', 'title' => 'Body', 'typography_typography' => 'custom', 'typography_font_family' => $tokens['bodyFont']],
        ],
    ]]);
    update_option('bagged_fixture_kit', true);
}

foreach (bagged_bakery_documents($bakery, $media, $season) as $key => $elements) {
    $id = $ids[$key];
    if (!$restore && get_post_meta($id, '_elementor_data', true)) {
        continue;
    }
    $document = $elementor->documents->get($id);
    if (!$document || !$document->save(['elements' => $elements, 'settings' => []])) {
        throw new RuntimeException('Elementor failed to save the layout for ' . $key);
    }
    $document->set_is_built_with_elementor(true);
}

update_option('bagged_fixture_site', true);
echo 'Bagged fixtures: ' . wp_json_encode(['pages' => $ids, 'specials' => $specials, 'media' => $media]) . PHP_EOL;
