<?php

require_once '/wordpress/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/admin.php';
wp_set_current_user(1);

final class Bagged_Workspace_Error extends RuntimeException {}

function bagged_workspace_page(string $key, bool $required = true): int {
    $ids = get_posts([
        'post_type' => 'page',
        'post_status' => ['publish', 'draft', 'private'],
        'meta_key' => '_bagged_fixture_key',
        'meta_value' => 'page-' . $key,
        'fields' => 'ids',
        'numberposts' => 1,
    ]);
    if (!$ids && $required) {
        throw new Bagged_Workspace_Error('Open Pages to restore the missing starter page.');
    }
    return $ids ? (int) $ids[0] : 0;
}

function bagged_workspace_document(int $id) {
    $document = \Elementor\Plugin::$instance->documents->get($id);
    if (!$document || !$document->is_built_with_elementor()) {
        throw new Bagged_Workspace_Error('Open this page in Elementor to restore its editable layout.');
    }
    return $document;
}

function bagged_workspace_is_front_page(int $id): bool {
    return $id > 0 && get_option('show_on_front') === 'page'
        && (int) get_option('page_on_front') === $id;
}

function bagged_workspace_has_class(array $node, string $class): bool {
    $settings = $node['settings'] ?? [];
    $classes = ($settings['_css_classes'] ?? '') . ' ' . ($settings['css_classes'] ?? '');
    return in_array($class, preg_split('/\s+/', trim($classes)), true);
}

function bagged_workspace_visit(array &$nodes, callable $visit): bool {
    foreach ($nodes as &$node) {
        if ($visit($node) || (isset($node['elements']) && bagged_workspace_visit($node['elements'], $visit))) {
            return true;
        }
    }
    return false;
}

function bagged_workspace_menu(array $nodes): array {
    $items = [];
    bagged_workspace_visit($nodes, static function (array &$row) use (&$items): bool {
        if (!bagged_workspace_has_class($row, 'bagged-menu-item')) {
            return false;
        }
        $name = $price = $id = '';
        bagged_workspace_visit($row['elements'], static function (array &$widget) use (&$name, &$price, &$id): bool {
            if (($widget['widgetType'] ?? '') === 'heading' && $name === '') {
                $name = wp_strip_all_tags($widget['settings']['title'] ?? '');
            }
            if (bagged_workspace_has_class($widget, 'bagged-price') && $id === '') {
                $id = $widget['id'] ?? '';
                $price = wp_strip_all_tags($widget['settings']['editor'] ?? '');
            }
            return $name !== '' && $id !== '';
        });
        if ($name !== '' && $id !== '') {
            $items[] = ['id' => $id, 'label' => $name, 'price' => trim($price)];
        }
        return count($items) >= 120;
    });
    return $items;
}

function bagged_workspace_relative_url(string $url): string {
    $base = (string) wp_parse_url(home_url('/'), PHP_URL_PATH);
    $parts = wp_parse_url($url);
    $path = $parts['path'] ?? '';
    $relative = '/' . ltrim(str_starts_with($path, $base) ? substr($path, strlen($base)) : $path, '/');
    return isset($parts['query']) ? $relative . '?' . $parts['query'] : $relative;
}

function bagged_workspace_path(int $id): string {
    return bagged_workspace_relative_url((string) get_permalink($id));
}

function bagged_workspace_preview_pages(string $starter): array {
    $choices = [['label' => __('Home', 'food-site'), 'path' => '/']];
    $seen = ['/' => true];
    $published = get_posts([
        'post_type' => 'page',
        'post_status' => 'publish',
        'numberposts' => 120,
        'orderby' => 'menu_order title',
        'order' => 'ASC',
    ]);
    foreach ($published as $page) {
        if ($page->ID === 2 && $page->post_name === __('sample-page') &&
            $page->post_title === __('Sample Page') && $page->post_modified === $page->post_date) {
            continue;
        }
        $path = bagged_workspace_path($page->ID);
        if (isset($seen[$path])) {
            continue;
        }
        $title = wp_specialchars_decode(trim($page->post_title), ENT_QUOTES);
        $choices[] = ['label' => $title !== '' ? $title : __('Untitled page', 'food-site'), 'path' => $path];
        $seen[$path] = true;
    }
    $specials = $starter === 'bakery' ? get_post_type_archive_link('food_special') : false;
    if ($specials) {
        $path = bagged_workspace_relative_url($specials);
        if (!isset($seen[$path])) {
            $choices[] = ['label' => __('Specials', 'food-site'), 'path' => $path];
        }
    }
    return $choices;
}

function bagged_workspace_save($document, array $elements): void {
    if (!$document->save(['settings' => $document->get_settings(), 'elements' => $elements])) {
        throw new Bagged_Workspace_Error('WordPress could not save this change. Try again.');
    }
}

function bagged_workspace_state(): array {
    $starter = get_option('bagged_starter') === 'scratch' ? 'scratch' : 'bakery';
    $pages = [];
    foreach (['home', 'menu', 'about', 'visit'] as $key) {
        $id = bagged_workspace_page($key, false);
        if ($id && get_post_status($id) === 'publish' && ($key !== 'home' || bagged_workspace_is_front_page($id))) {
            $pages[$key] = ['id' => $id, 'path' => bagged_workspace_path($id)];
        }
    }
    $items = [];
    if (isset($pages['menu'])) {
        try {
            $items = bagged_workspace_menu(bagged_workspace_document($pages['menu']['id'])->get_elements_data());
        } catch (Bagged_Workspace_Error) {
            // The remaining WordPress actions can still be used if Menu was rebuilt.
        }
    }
    return [
        'starter' => $starter,
        'name' => wp_specialchars_decode(get_bloginfo('name', 'raw'), ENT_QUOTES),
        'pages' => $pages,
        'items' => $items,
        'design' => food_site_design(),
        'previewPages' => bagged_workspace_preview_pages($starter),
    ];
}

function bagged_workspace_design(array $input): array {
    $choices = $input['design'] ?? null;
    $design = [];
    foreach (food_site_design_controls() as $key => [, $options]) {
        $choice = is_array($choices) ? $choices[$key] ?? null : null;
        if (!is_string($choice) || !isset($options[$choice])) {
            throw new Bagged_Workspace_Error('Choose one of the available design options.');
        }
        $design[$key] = $choice;
    }
    set_theme_mod('bagged_storefront_design', $design);
    $saved = food_site_design();
    if ($saved !== $design) {
        throw new Bagged_Workspace_Error('WordPress could not save this design. Try again.');
    }
    return $saved;
}

function bagged_workspace_price(array $input): array {
    $id = $input['id'] ?? null;
    $price = $input['price'] ?? null;
    if (!is_string($id) || !preg_match('/^[a-z0-9]{5,20}$/D', $id) ||
        !is_string($price) || !preg_match('/^\d{1,5}(?:\.\d{1,2})?$/D', $price)) {
        throw new Bagged_Workspace_Error('Enter a USD amount like 4.75 and select a menu item.');
    }
    $page = bagged_workspace_page('menu');
    $document = bagged_workspace_document($page);
    $elements = $document->get_elements_data();
    $items = array_column(bagged_workspace_menu($elements), null, 'id');
    if (!isset($items[$id])) {
        throw new Bagged_Workspace_Error('That menu item changed in WordPress. Choose another item or reopen the workspace.');
    }
    $formatted = 'US$' . number_format((float) $price, 2, '.', '');
    if (!bagged_workspace_visit($elements, static function (array &$widget) use ($id, $formatted): bool {
        if (($widget['id'] ?? '') !== $id || !bagged_workspace_has_class($widget, 'bagged-price')) {
            return false;
        }
        $widget['settings']['editor'] = '<p>' . esc_html($formatted) . '</p>';
        return true;
    })) {
        throw new Bagged_Workspace_Error('The selected price field could not be found.');
    }
    bagged_workspace_save($document, $elements);
    return ['id' => $id, 'label' => $items[$id]['label'], 'price' => $formatted, 'path' => bagged_workspace_path($page)];
}

function bagged_workspace_photo(array $input): array {
    $path = '/tmp/bagged-workspace-image';
    $file = $input['name'] ?? null;
    $alt = $input['alt'] ?? null;
    if (!is_string($file) || strlen($file) > 180 || !is_string($alt) || strlen($alt) > 480 ||
        !($alt = sanitize_text_field($alt))) {
        throw new Bagged_Workspace_Error('Choose a photo and enter a short image description.');
    }
    $types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!is_file($path) || filesize($path) > 4 * 1024 * 1024 || filesize($path) === 0) {
        throw new Bagged_Workspace_Error('Choose a JPG, PNG, or WebP photo up to 4 MB.');
    }
    $type = wp_get_image_mime($path);
    $dimensions = @getimagesize($path);
    if (!isset($types[$type]) || !$dimensions || $dimensions[0] * $dimensions[1] > 8_000_000) {
        throw new Bagged_Workspace_Error('Choose a JPG, PNG, or WebP photo up to 8 megapixels.');
    }
    $decoder = wp_get_image_editor($path, ['mime_type' => $type]);
    if (is_wp_error($decoder)) {
        throw new Bagged_Workspace_Error('This photo could not be opened. Try exporting it again as JPG, PNG, or WebP.');
    }
    unset($decoder);
    $uploads = get_posts([
        'post_type' => 'attachment',
        'post_status' => 'inherit',
        'meta_key' => '_bagged_workspace_image',
        'fields' => 'ids',
        'numberposts' => 5,
    ]);
    if (count($uploads) >= 5) {
        throw new Bagged_Workspace_Error('This copy has five workspace photos. Delete a photo from Media before adding another.');
    }
    $page = bagged_workspace_page('home', false);
    if (!bagged_workspace_is_front_page($page) || get_post_status($page) !== 'publish') {
        throw new Bagged_Workspace_Error('Open Pages in WordPress to change the photo on your current homepage.');
    }
    $document = bagged_workspace_document($page);
    $elements = $document->get_elements_data();
    $matchesHero = static fn (array $widget): bool =>
        ($widget['widgetType'] ?? '') === 'image' && bagged_workspace_has_class($widget, 'bagged-hero-photo');
    if (!bagged_workspace_visit($elements, $matchesHero)) {
        throw new Bagged_Workspace_Error('Open Home in Elementor to update the photo in this layout.');
    }
    $imageName = sanitize_file_name(pathinfo($file, PATHINFO_FILENAME)) ?: 'your-photo';
    $id = media_handle_sideload([
        'tmp_name' => $path,
        'name' => $imageName . '.' . $types[$type],
        'type' => $type,
        'error' => UPLOAD_ERR_OK,
        'size' => filesize($path),
    ], $page, $alt);
    if (is_wp_error($id)) {
        throw new Bagged_Workspace_Error('WordPress could not import this image. Try a different file.');
    }
    update_post_meta($id, '_wp_attachment_image_alt', $alt);
    update_post_meta($id, '_bagged_workspace_image', 'yes');
    $url = wp_get_attachment_url($id);
    try {
        if (!$url || !bagged_workspace_visit($elements, static function (array &$widget) use ($matchesHero, $id, $url): bool {
            if (!$matchesHero($widget)) {
                return false;
            }
            $widget['settings']['image'] = ['id' => $id, 'url' => $url];
            return true;
        })) {
            throw new Bagged_Workspace_Error('The Home photo could not be updated.');
        }
        bagged_workspace_save($document, $elements);
    } catch (Throwable $error) {
        wp_delete_attachment($id, true);
        throw $error;
    }
    return ['path' => bagged_workspace_path($page)];
}

function bagged_workspace_page_template(array $input): array {
    $templates = [
        'home' => __('Home', 'food-site'),
        'catering' => __('Catering', 'food-site'),
        'events' => __('Events', 'food-site'),
    ];
    $choice = $input['template'] ?? null;
    if (!is_string($choice) || !isset($templates[$choice])) {
        throw new Bagged_Workspace_Error('Choose a Home, Catering or Events page.');
    }
    if (!current_user_can('edit_pages')) {
        throw new Bagged_Workspace_Error('This WordPress user cannot create pages.');
    }

    $pattern = WP_Block_Patterns_Registry::get_instance()->get_registered('food-site/' . $choice);
    if (empty($pattern['content'])) {
        throw new Bagged_Workspace_Error('This layout is available when the Food Site theme is active.');
    }
    $id = wp_insert_post(wp_slash([
        'post_type' => 'page',
        'post_status' => 'draft',
        'post_title' => $templates[$choice],
        'post_content' => $pattern['content'],
    ]), true);
    if (is_wp_error($id) || !$id) {
        throw new Bagged_Workspace_Error('WordPress could not create the page draft. Try again.');
    }
    return ['id' => (int) $id];
}

try {
    $raw = file_get_contents('php://input', false, null, 0, 4097);
    if (strlen($raw) > 4096) {
        throw new Bagged_Workspace_Error('This edit contains too much information.');
    }
    $input = json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
    $result = match ($input['action'] ?? null) {
        'state' => bagged_workspace_state(),
        'price' => bagged_workspace_price($input),
        'design' => bagged_workspace_design($input),
        'photo' => bagged_workspace_photo($input),
        'page-template' => bagged_workspace_page_template($input),
        default => throw new Bagged_Workspace_Error('Choose a supported workspace action.'),
    };
    echo wp_json_encode(['data' => $result]);
} catch (Bagged_Workspace_Error $error) {
    echo wp_json_encode(['error' => $error->getMessage()]);
} catch (Throwable $error) {
    error_log('[Bagged workspace] ' . $error->getMessage());
    echo wp_json_encode(['error' => 'WordPress could not complete this action. Try again.']);
}
