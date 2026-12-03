<?php

defined('ABSPATH') || exit;
require_once __DIR__ . '/workspace-handoff.php';

function bagged_project_source_posts(bool $include_drafts, array $settings, array $excluded_menus = []): array {
    $statuses = $include_drafts ? ['publish', 'draft', 'pending'] : ['publish'];
    $posts = get_posts([
        'post_type' => ['page', 'post', 'food_special', 'nav_menu_item', 'elementor_library'],
        'post_status' => $statuses, 'has_password' => false, 'numberposts' => 1001, 'orderby' => 'ID', 'order' => 'ASC',
    ]);
    if (count($posts) > 1000) throw new RangeException('The project supports up to 1,000 content items.');
    $items = [];
    $references = [];
    $media_ids = array_fill_keys([$settings['logo'], $settings['icon']], true);
    $excluded_items = $excluded_menus ? get_objects_in_term($excluded_menus, 'nav_menu') : [];
    if (is_wp_error($excluded_items)) throw new RuntimeException('WordPress could not read the project menus.');
    $excluded_items = array_fill_keys($excluded_items, true);
    foreach ($posts as $post) {
        $items[$post->ID] = $post->post_type;
        $media_ids[get_post_thumbnail_id($post->ID)] = true;
        $references[] = $post->post_content;
        $references[] = (string) get_post_meta($post->ID, '_elementor_data', true);
        $references[] = wp_json_encode(get_post_meta($post->ID, '_elementor_page_settings', true));
    }
    $menu_children = [];
    $preview_root = trailingslashit(home_url()) . '?';
    foreach ($posts as $post) {
        if ($post->post_type !== 'nav_menu_item') continue;
        $parent = (int) get_post_meta($post->ID, '_menu_item_menu_item_parent', true);
        if ($parent) $menu_children[$parent][] = $post->ID;
        $type = get_post_meta($post->ID, '_menu_item_type', true);
        $linked_post = match ($type) {
            'post_type' => (int) get_post_meta($post->ID, '_menu_item_object_id', true),
            'custom' => bagged_project_source_preview_id(get_post_meta($post->ID, '_menu_item_url', true), $preview_root),
            default => 0,
        };
        if (isset($excluded_items[$post->ID]) || $post->post_status !== 'publish' ||
            (($type === 'post_type' || $linked_post) && !isset($items[$linked_post]))) unset($items[$post->ID]);
    }
    // WordPress Importer promotes an item to the root when its parent was omitted from the archive.
    $excluded_parents = array_filter(array_keys($menu_children), static fn (int $parent): bool => ($items[$parent] ?? null) !== 'nav_menu_item');
    while ($excluded_parents) {
        foreach ($menu_children[array_pop($excluded_parents)] ?? [] as $child) {
            if (isset($items[$child])) {
                unset($items[$child]);
                $excluded_parents[] = $child;
            }
        }
    }
    $references = rawurldecode(str_replace('\\/', '/', implode("\n", $references)));
    $attachments = get_posts(['post_type' => 'attachment', 'post_status' => 'inherit', 'numberposts' => 301]);
    if (count($attachments) > 300) throw new RangeException('The project supports up to 300 media library items.');
    foreach ($attachments as $attachment) {
        $id = $attachment->ID;
        $url = wp_get_attachment_url($id);
        $stem = $url ? preg_replace('/\.[^.\/]+$/', '', rawurldecode($url)) : '';
        if (!isset($media_ids[$id]) && !isset($items[$attachment->post_parent]) &&
            ($stem === '' || !str_contains($references, $stem)) &&
            !preg_match('/(?:wp-image-|attachment_)' . $id . '\b/', $references)) continue;
        if (!in_array(get_post_mime_type($id), ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'], true)) {
            throw new RangeException('The WordPress project currently supports JPEG, PNG, GIF, WebP and AVIF image attachments.');
        }
        if (!$url || !is_file((string) get_attached_file($id, true))) {
            throw new RangeException('A referenced image is missing from this copy. Reconnect it before exporting.');
        }
        $items[$id] = 'attachment';
    }
    return $items;
}

function bagged_project_source_settings(): array {
    $options = [];
    foreach (['blogname', 'blogdescription', 'timezone_string', 'gmt_offset', 'date_format', 'time_format', 'start_of_week',
        'thumbnail_size_w', 'thumbnail_size_h', 'thumbnail_crop', 'medium_size_w', 'medium_size_h', 'large_size_w', 'large_size_h',
        'uploads_use_yearmonth_folders', 'permalink_structure'] as $name) {
        $options[$name] = get_option($name);
    }
    $menu = wp_get_nav_menu_object(get_nav_menu_locations()['primary'] ?? 0);
    return [
        'options' => $options,
        'homepage' => get_option('show_on_front') === 'page' ? (int) get_option('page_on_front') : 0,
        'postsPage' => (int) get_option('page_for_posts'),
        'logo' => (int) get_theme_mod('custom_logo'),
        'icon' => (int) get_option('site_icon'),
        'showSiteMark' => food_site_show_site_mark(),
        'kit' => (int) get_option('elementor_active_kit'),
        'primaryMenu' => $menu ? $menu->slug : '',
        'design' => food_site_design(),
    ];
}

function bagged_project_reference_menus(array $receipt): array {
    $roles = (array) ($receipt['menus'] ?? []);
    $menus = [];
    foreach (['header', 'footer'] as $role) {
        $id = (int) ($roles[$role] ?? 0);
        $menu = $id ? wp_get_nav_menu_object($id) : false;
        if ($menu) $menus[$role] = $menu;
    }
    return $menus;
}

function bagged_project_source_preview_id(mixed $url, string $preview_root): int {
    if (!is_string($url) || !str_starts_with($url, $preview_root)) return 0;
    parse_str(substr($url, strlen($preview_root)), $query);
    return ($query['preview'] ?? '') === 'true' && is_string($query['page_id'] ?? null) && ctype_digit($query['page_id'])
        ? (int) $query['page_id'] : 0;
}

function bagged_project_export_wxr(array $posts, array $excluded_menus, bool $reference_project): string {
    $xml = bagged_handoff_wxr($posts);
    if (!$reference_project || strlen($xml) > 8 * 1024 * 1024) return $xml;

    $document = new DOMDocument();
    if (!$document->loadXML($xml, LIBXML_NONET)) throw new RuntimeException('WordPress did not generate a valid project export.');
    $xpath = new DOMXPath($document);
    foreach ($xpath->query('/rss/channel/*[local-name()="term"][*[local-name()="term_taxonomy"]="nav_menu"]') as $term) {
        $id = (int) $xpath->evaluate('string(*[local-name()="term_id"])', $term);
        if (in_array($id, $excluded_menus, true)) $term->parentNode->removeChild($term);
    }
    $preview_root = trailingslashit(home_url()) . '?';
    foreach ($xpath->query('/rss/channel/item/*[local-name()="encoded" and namespace-uri()="http://purl.org/rss/1.0/modules/content/"]') as $content) {
        $tags = new WP_HTML_Tag_Processor($content->textContent);
        while ($tags->next_tag('A')) {
            $id = bagged_project_source_preview_id($tags->get_attribute('href'), $preview_root);
            if ($id && ($posts[$id] ?? null) !== 'page') $tags->remove_attribute('href');
        }
        $updated = $tags->get_updated_html();
        if ($updated !== $content->textContent) $content->textContent = $updated;
    }
    return $document->saveXML();
}

function bagged_project_add_dependency(ZipArchive $project, string $root, string $slug, array &$temporary): string {
    $archive = tempnam(sys_get_temp_dir(), 'bagged-dependency-');
    if (!$archive) throw new RuntimeException('Could not prepare the theme and plugin packages.');
    $temporary[] = $archive;
    $zip = new ZipArchive();
    if ($zip->open($archive, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) throw new RuntimeException('Could not prepare an installation ZIP.');
    $root = realpath($root);
    if ($root === false) throw new RuntimeException('A packaged WordPress dependency is missing.');
    $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS));
    $files = [];
    foreach ($iterator as $entry) {
        $relative = str_replace(DIRECTORY_SEPARATOR, '/', substr($entry->getPathname(), strlen($root) + 1));
        if ($entry->isLink() || !preg_match('~^(?:[a-z0-9_-]+/)*[a-z0-9_-]+\.(?:php|css|js|woff2|txt|png|svg)$~iD', $relative)) continue;
        $files[$relative] = $entry->getPathname();
    }
    ksort($files);
    $total = 0;
    if (!$files || count($files) > 200) throw new RuntimeException('The installed dependency differs from the Bagged package.');
    foreach ($files as $relative => $path) {
        $total += filesize($path);
        if ($total > 8 * 1024 * 1024 || !$zip->addFile($path, $slug . '/' . $relative)) throw new RuntimeException('Could not package the installed dependency.');
    }
    if (!$zip->close() || !$project->addFile($archive, $slug . '.zip')) throw new RuntimeException('Could not attach the installation ZIP.');
    return hash_file('sha256', $archive);
}

function bagged_workspace_project_handoff(bool $include_drafts = false): void {
    if (!current_user_can('export')) {
        http_response_code(403);
        return;
    }
    $path = tempnam(sys_get_temp_dir(), 'bagged-project-');
    if (!$path) throw new RuntimeException('Could not prepare the WordPress project.');
    $temporary = [$path];
    $zip = null;
    $opened = false;
    try {
        if (get_stylesheet() !== 'food-site' || get_template() !== 'food-site' ||
            !defined('ELEMENTOR_VERSION') || !function_exists('food_site_design') || !post_type_exists('food_special')) {
            throw new RangeException('Activate the Bagged theme, Food Site Core and Elementor before exporting an editable project.');
        }
        $settings = bagged_project_source_settings();
        $project = get_option('_bagged_reference_import');
        $receipt = is_array($project) && is_array($project['receipt'] ?? null) ? $project['receipt'] : [];
        $menus = bagged_project_reference_menus($receipt);
        $excluded_menus = $include_drafts ? [] : array_values(array_diff(
            array_map(static fn (WP_Term $menu): int => (int) $menu->term_id, $menus), get_nav_menu_locations()
        ));
        $posts = bagged_project_source_posts($include_drafts, $settings, $excluded_menus);
        if (!array_intersect(['post', 'page', 'food_special'], $posts)) throw new RangeException('Publish a page or include drafts before exporting a WordPress project.');
        if ($include_drafts && $receipt) {
            $pages = array_filter((array) ($receipt['pages'] ?? []), static fn ($id): bool => ($posts[(int) $id] ?? null) === 'page');
            if ($pages || $menus) $settings['referenceImport'] = ['pages' => (object) $pages,
                'menus' => (object) array_map(static fn (WP_Term $menu): string => $menu->slug, $menus)];
        }
        $xml = bagged_project_export_wxr($posts, $excluded_menus, (bool) $receipt);
        if (strlen($xml) > 8 * 1024 * 1024) throw new RangeException('WordPress content exceeds the 8 MiB export limit.');
        $zip = new ZipArchive();
        if ($zip->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) throw new RuntimeException('Could not open the project ZIP.');
        $opened = true;
        $files = ['content.xml' => hash('sha256', $xml)];
        $media = bagged_handoff_media($zip, $posts);
        if (count($media) > 1794) throw new RangeException('The project includes too many image variants.');
        $media_urls = array_fill_keys(array_map('rawurldecode', array_values($media)), true);
        foreach ($posts as $id => $type) {
            if ($type === 'attachment' && !isset($media_urls[rawurldecode((string) wp_get_attachment_url($id))])) {
                throw new RangeException('A referenced image is outside the project’s uploads folder.');
            }
        }
        $root = wp_get_upload_dir()['basedir'];
        foreach ($media as $name => $url) {
            $files[$name] = hash_file('sha256', $root . '/' . substr($name, 8));
        }
        $files['food-site.zip'] = bagged_project_add_dependency($zip, get_template_directory(), 'food-site', $temporary);
        $files['food-site-core.zip'] = bagged_project_add_dependency($zip, WP_PLUGIN_DIR . '/food-site-core', 'food-site-core', $temporary);
        $restore = file_get_contents(__DIR__ . '/workspace-project-restore.php');
        if ($restore === false) throw new RuntimeException('The WordPress restore tool is missing.');
        $files['restore.php'] = hash('sha256', $restore);
        $manifest = wp_json_encode([
            'format' => 'bagged-wordpress-project', 'version' => 1, 'source' => trailingslashit(home_url()),
            'wordPress' => get_bloginfo('version'), 'elementor' => ELEMENTOR_VERSION,
            'includeDrafts' => $include_drafts, 'posts' => (object) $posts, 'settings' => $settings,
            'media' => (object) $media, 'files' => $files,
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        $readme = "Bagged editable WordPress project (format 1)\n\n"
            . "Use a fresh, backed-up staging WordPress site with PHP 8.3+, the ZIP extension and WP-CLI.\n"
            . "Install and activate food-site.zip and food-site-core.zip from this package. Install and activate\n"
            . "matching Elementor Free and WordPress Importer 0.9.7 from WordPress.org. See project.json for\n"
            . "the source versions. Extract restore.php on your computer outside the public web root.\n\n"
            . "From the destination WordPress directory, run the following with your administrator login:\n"
            . "wp eval-file /private/path/restore.php /private/path/bagged-wordpress-project.zip --user=ADMIN_LOGIN\n\n"
            . "Only restore an archive you exported or received from a trusted source. Keep it private.\n"
            . "Review the imported pages, menus, layout and images before pointing a public domain at staging.\n"
            . (isset($settings['referenceImport']) ? "Your imported draft menus are available under Appearance > Menus. Review and assign them before publishing.\n" : '')
            . "If the import fails partway, restore the staging backup before retrying.\n"
            . "Elementor Pro, external services and downloads other than supported images are outside this format.\n";
        if (!$zip->addFromString('content.xml', $xml) || !$zip->addFromString('project.json', $manifest) ||
            !$zip->addFromString('restore.php', $restore) || !$zip->addFromString('README.txt', $readme)) {
            throw new RuntimeException('The project ZIP could not be completed.');
        }
        $closed = $zip->close();
        $opened = false;
        if (!$closed) throw new RuntimeException('The project ZIP could not be completed.');
        header_remove('Content-Description');
        header('Content-Type: application/zip');
        header('Content-Disposition: attachment; filename="bagged-wordpress-project.zip"');
        readfile($path);
    } catch (RangeException $error) {
        header_remove('Content-Disposition');
        header('Content-Type: application/json');
        http_response_code(413);
        echo wp_json_encode(['error' => $error->getMessage()]);
    } finally {
        if ($opened) $zip->close();
        foreach ($temporary as $file) unlink($file);
    }
}
