<?php

defined('ABSPATH') || exit;

function bagged_project_open(ZipArchive $zip): array {
    $names = [];
    $total = 0;
    if ($zip->numFiles > 1800) throw new RuntimeException('The archive contains too many files.');
    for ($index = 0; $index < $zip->numFiles; $index++) {
        $entry = $zip->statIndex($index);
        if (!$entry) throw new RuntimeException('An archive entry cannot be read.');
        $name = $entry['name'];
        if (isset($names[$name]) || preg_match('/[[:cntrl:]]/', $name) ||
            !preg_match('~^(?:content\.xml|project\.json|restore\.php|README\.txt|food-site(?:-core)?\.zip|uploads/(?:[^/\\\\.][^/\\\\]*/)*[^/\\\\.][^/\\\\]*)$~D', $name)) {
            throw new RuntimeException('The archive contains an unexpected or duplicate path.');
        }
        $total += $entry['size'];
        if ($total > 56 * 1024 * 1024) throw new RuntimeException('The expanded archive exceeds 56 MiB.');
        $names[$name] = $entry['size'];
    }
    if (($names['project.json'] ?? 0) < 1 || $names['project.json'] > 1024 * 1024 ||
        ($names['content.xml'] ?? 0) < 1 || $names['content.xml'] > 8 * 1024 * 1024) {
        throw new RuntimeException('The project manifest or WordPress export is missing or too large.');
    }
    $manifest = json_decode((string) $zip->getFromName('project.json'), true, 24, JSON_THROW_ON_ERROR);
    if (($manifest['format'] ?? null) !== 'bagged-wordpress-project' || ($manifest['version'] ?? null) !== 1 ||
        !is_bool($manifest['includeDrafts'] ?? null) || !is_array($manifest['posts'] ?? null) ||
        !is_array($manifest['settings'] ?? null) || !is_array($manifest['files'] ?? null) ||
        !is_array($manifest['media'] ?? null) || !is_string($manifest['wordPress'] ?? null) ||
        !is_string($manifest['elementor'] ?? null) || !is_string($manifest['source'] ?? null) ||
        !preg_match('~^https?://[^/?#]+(?:/[^?#]*)?/$~D', $manifest['source'])) {
        throw new RuntimeException('This project format is unsupported.');
    }
    if (array_key_exists('showSiteMark', $manifest['settings']) && !is_bool($manifest['settings']['showSiteMark'])) {
        throw new RuntimeException('The default brand mark setting must be a Boolean.');
    }
    $required = array_merge(['content.xml', 'restore.php', 'food-site.zip', 'food-site-core.zip'], array_keys($manifest['media']));
    if (array_diff_key($names, ['project.json' => true, 'README.txt' => true], $manifest['files']) ||
        array_diff($required, array_keys($manifest['files'])) ||
        array_diff(array_keys($manifest['files']), $required)) {
        throw new RuntimeException('The archive contents do not match the project manifest.');
    }
    foreach ($manifest['files'] as $name => $checksum) {
        if (!isset($names[$name]) || !is_string($checksum) || !preg_match('/^[a-f0-9]{64}$/D', $checksum)) {
            throw new RuntimeException('A project file is missing or has an invalid checksum.');
        }
        $stream = $zip->getStream($name);
        if (!$stream) throw new RuntimeException('A project file cannot be opened.');
        $context = hash_init('sha256');
        hash_update_stream($context, $stream);
        fclose($stream);
        if (!hash_equals($checksum, hash_final($context))) throw new RuntimeException('A project file is damaged. Download the project again.');
    }
    $urls = [];
    foreach ($manifest['media'] as $name => $url) {
        $key = is_string($url) ? rawurldecode($url) : '';
        if (!str_starts_with($name, 'uploads/') || !$key || !str_starts_with($url, $manifest['source']) || isset($urls[$key])) {
            throw new RuntimeException('An image mapping is invalid.');
        }
        $urls[$key] = $name;
    }
    return [$manifest, $urls];
}

function bagged_project_wxr_records(string $xml, array $manifest): array {
    $document = new DOMDocument();
    if (str_contains($xml, '<!DOCTYPE') || !$document->loadXML($xml, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING)) {
        throw new RuntimeException('The bundled WordPress export is invalid.');
    }
    $xpath = new DOMXPath($document);
    if ($xpath->query('//*[local-name()="comment" or local-name()="author" or local-name()="creator"]')->length) {
        throw new RuntimeException('The WordPress project must omit comments and accounts.');
    }
    $source = $xpath->evaluate('string(/rss/channel/*[local-name()="base_blog_url"])');
    if (trailingslashit($source) !== $manifest['source']) throw new RuntimeException('The source website does not match the manifest.');
    $records = [];
    foreach ($xpath->query('/rss/channel/item') as $item) {
        $field = static fn (string $key): string => $xpath->evaluate('string(./*[local-name()="' . $key . '"])', $item);
        $id = (int) $field('post_id');
        $type = $field('post_type');
        $status = $field('status');
        $allowed = $type === 'attachment' ? ['inherit'] : ($manifest['includeDrafts'] ? ['publish', 'draft', 'pending'] : ['publish']);
        if ($id < 1 || isset($records[$id]) || ($manifest['posts'][$id] ?? null) !== $type ||
            !in_array($type, ['attachment', 'post', 'page', 'food_special', 'nav_menu_item', 'elementor_library'], true) ||
            !in_array($status, $allowed, true) || $field('post_password') !== '') {
            throw new RuntimeException('A WordPress content item is outside the project scope.');
        }
        if ($type === 'nav_menu_item') {
            foreach ($xpath->query('./*[local-name()="postmeta"]/*[local-name()="meta_key"]', $item) as $key) {
                if (!preg_match('/^_menu_item_(?:type|object|object_id|menu_item_parent|url|target|classes|xfn)$/D', $key->textContent)) {
                    throw new RuntimeException('Unexpected metadata in a project navigation item.');
                }
            }
        }
        $records[$id] = ['type' => $type, 'status' => $status, 'attachmentUrl' => $field('attachment_url')];
    }
    if (!$records || count($records) !== count($manifest['posts']) || count($records) > 1300) {
        throw new RuntimeException('The WordPress content does not match the project manifest.');
    }
    if (array_key_exists('referenceImport', $manifest['settings'])) {
        $reference = $manifest['settings']['referenceImport'];
        if (!$manifest['includeDrafts'] || !is_array($reference) || !is_array($reference['pages'] ?? null) ||
            !is_array($reference['menus'] ?? null) || count($reference['pages']) > 48 || count($reference['menus']) > 2) {
            throw new RuntimeException('The imported draft settings are outside the project scope.');
        }
        $seen_pages = [];
        foreach ($reference['pages'] as $key => $id) {
            if (!preg_match('/\A[a-zA-Z0-9][a-zA-Z0-9._:-]{0,149}\z/', (string) $key) || !is_int($id) || isset($seen_pages[$id]) ||
                ($records[$id]['type'] ?? null) !== 'page') {
                throw new RuntimeException('An imported draft page is outside the project scope.');
            }
            $seen_pages[$id] = true;
        }
        $seen_menus = [];
        $menu_terms = [];
        foreach ($xpath->query('/rss/channel/*[local-name()="term"][*[local-name()="term_taxonomy"]="nav_menu"]/*[local-name()="term_slug"]') as $term) {
            $menu_terms[$term->textContent] = true;
        }
        foreach ($reference['menus'] as $role => $slug) {
            if (!in_array($role, ['header', 'footer'], true) || !is_string($slug) || isset($seen_menus[$slug]) || !isset($menu_terms[$slug])) {
                throw new RuntimeException('An imported draft menu is outside the project scope.');
            }
            $seen_menus[$slug] = true;
        }
    }
    return $records;
}

function bagged_project_fetch_image(ZipArchive $zip, array $urls, string $url, array $post): array|WP_Error {
    $name = $urls[rawurldecode($url)] ?? null;
    if (!$name) return new WP_Error('bagged_missing_image', 'The attachment is missing from the project ZIP.');
    $bytes = $zip->getFromName($name);
    $filename = sanitize_file_name(wp_basename($name));
    $image = $bytes === false ? false : @getimagesizefromstring($bytes);
    $filetype = wp_check_filetype($filename);
    if (!$image || $image[0] * $image[1] > 40000000 || ($filetype['type'] ?? null) !== ($image['mime'] ?? null) ||
        !in_array($image['mime'], ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'], true)) {
        return new WP_Error('bagged_invalid_image', 'The attachment is not a supported image.');
    }
    $upload = wp_upload_bits($filename, null, $bytes, $post['upload_date'] ?? null);
    return $upload['error'] ? new WP_Error('bagged_image_write', $upload['error']) : $upload;
}

function bagged_project_options(array $settings, bool $before_media): void {
    $text = ['blogname', 'blogdescription', 'timezone_string', 'date_format', 'time_format'];
    $flags = ['thumbnail_crop', 'uploads_use_yearmonth_folders'];
    $media = ['thumbnail_size_w', 'thumbnail_size_h', 'thumbnail_crop', 'medium_size_w', 'medium_size_h',
        'large_size_w', 'large_size_h', 'uploads_use_yearmonth_folders'];
    foreach (($settings['options'] ?? []) as $name => $value) {
        if ($before_media && in_array($name, $media, true) && is_numeric($value)) {
            $maximum = in_array($name, $flags, true) ? 1 : 8192;
            update_option($name, max(0, min($maximum, (int) $value)));
        }
        if (!$before_media && in_array($name, $text, true) && is_string($value)) update_option($name, sanitize_text_field($value));
        if (!$before_media && $name === 'gmt_offset' && is_numeric($value)) update_option($name, max(-14, min(14, (float) $value)));
        if (!$before_media && $name === 'start_of_week' && is_numeric($value)) update_option($name, max(0, min(6, (int) $value)));
    }
}

function bagged_project_map_values(mixed $value, array $posts, array $urls): mixed {
    if (is_string($value)) return strtr($value, $urls);
    if (!is_array($value)) return $value;
    if (isset($value['id'], $value['url']) && is_numeric($value['id']) && is_string($value['url']) &&
        isset($posts[(int) $value['id']]) && ($value['url'] === '' || strtr($value['url'], $urls) !== $value['url'])) {
        $value['id'] = $posts[(int) $value['id']];
    }
    foreach ($value as &$child) $child = bagged_project_map_values($child, $posts, $urls);
    return $value;
}

function bagged_project_map_blocks(array $blocks, array $media): array {
    $image_blocks = ['core/image' => 'id', 'core/cover' => 'id', 'core/media-text' => 'mediaId'];
    foreach ($blocks as &$block) {
        $key = $image_blocks[$block['blockName'] ?? ''] ?? null;
        if ($key && isset($media[(int) ($block['attrs'][$key] ?? 0)])) {
            $block['attrs'][$key] = $media[(int) $block['attrs'][$key]];
        }
        foreach ($block['innerContent'] as &$html) {
            if (!is_string($html)) continue;
            $html = preg_replace_callback('/\bwp-image-([0-9]+)\b/',
                static fn ($match) => 'wp-image-' . ($media[(int) $match[1]] ?? $match[1]), $html);
        }
        $block['innerBlocks'] = bagged_project_map_blocks($block['innerBlocks'], $media);
    }
    return $blocks;
}

function bagged_project_map_preview_link(string $url, string $source, array $posts): string {
    $root = $source . '?';
    if (!str_starts_with($url, $root)) return $url;
    parse_str(substr($url, strlen($root)), $query);
    if (($query['preview'] ?? '') !== 'true' || !is_string($query['page_id'] ?? null) || !ctype_digit($query['page_id'])) return $url;

    $id = $posts[(int) $query['page_id']] ?? 0;
    $post = $id ? get_post($id) : null;
    return $post?->post_type === 'page' ? (food_site_workspace_preview_url($post) ?? '') : '';
}

function bagged_project_map_preview_links(string $html, string $source, array $posts): string {
    if (!str_contains($html, $source . '?')) return $html;

    $tags = new WP_HTML_Tag_Processor($html);
    while ($tags->next_tag('A')) {
        $url = $tags->get_attribute('href');
        if (!is_string($url)) continue;
        $destination = bagged_project_map_preview_link($url, $source, $posts);
        if ($destination === $url) continue;
        if ($destination === '') $tags->remove_attribute('href');
        else $tags->set_attribute('href', $destination);
    }
    return $tags->get_updated_html();
}

function bagged_project_restore_reference(array $reference, array $posts, string $digest): void {
    $pages = [];
    $draft_ids = [];
    foreach ($reference['pages'] as $key => $old_id) {
        $id = (int) $posts[$old_id];
        $pages[$key] = $id;
        if (in_array(get_post_status($id), ['draft', 'pending'], true)) $draft_ids[] = $id;
    }
    $menus = [];
    foreach ($reference['menus'] as $role => $slug) {
        $menu = get_term_by('slug', $slug, 'nav_menu');
        if (!$menu) throw new RuntimeException('An imported draft menu could not be restored.');
        $menus[$role] = (int) $menu->term_id;
    }
    $receipt = ['saved' => array_map('strval', array_keys($pages)), 'draftIds' => $draft_ids, 'pages' => (object) $pages,
        'menus' => (object) $menus, 'skippedNavigation' => (object) []];
    if (!add_option('_bagged_reference_import', ['fingerprint' => $digest, 'receipt' => $receipt], '', false)) {
        throw new RuntimeException('WordPress could not restore the imported draft settings.');
    }
}

function bagged_project_reconnect(array $manifest, array $records, array $posts, array $urls): void {
    $settings = $manifest['settings'];
    $media = [];
    $restored_ids = [];
    foreach ($records as $old => $record) {
        $new = (int) ($posts[$old] ?? 0);
        $post = $new ? get_post($new) : null;
        if (!$post || isset($restored_ids[$new]) || $post->post_type !== $record['type'] || $post->post_status !== $record['status']) {
            throw new RuntimeException('A WordPress item failed to restore. Restore the staging backup before retrying.');
        }
        $restored_ids[$new] = true;
        if ($record['type'] !== 'attachment') continue;
        $media[$old] = $new;
        $from = $record['attachmentUrl'];
        $to = wp_get_attachment_url($new);
        if (!$to) throw new RuntimeException('WordPress could not reconnect an image.');
        $urls[$from] = $to;
        $urls[rawurldecode($from)] = $to;
    }
    $urls[rtrim($manifest['source'], '/')] = rtrim(home_url('/'), '/');
    // The media map encodes path segments while saved blocks and widgets may use raw Unicode.
    foreach ($manifest['media'] as $source_url) {
        $raw = rawurldecode($source_url);
        $destination = strtr($raw, $urls);
        $urls[$source_url] = $destination;
        $urls[$raw] = $destination;
    }
    foreach ($posts as $new) {
        $post = get_post($new);
        if ($post && $post->post_type === 'nav_menu_item') {
            $url = get_post_meta($new, '_menu_item_url', true);
            if (is_string($url) && $url !== '') {
                $mapped = bagged_project_map_preview_link($url, $manifest['source'], $posts);
                update_post_meta($new, '_menu_item_url', wp_slash(strtr($mapped, $urls)));
            }
        }
        if (!$post || !in_array($post->post_type, ['page', 'post', 'food_special', 'elementor_library'], true)) continue;
        $html = bagged_project_map_preview_links($post->post_content, $manifest['source'], $posts);
        if (has_blocks($html)) $html = serialize_blocks(bagged_project_map_blocks(parse_blocks($html), $media));
        $html = strtr($html, $urls);
        if ($html !== $post->post_content && is_wp_error(wp_update_post(wp_slash(['ID' => $new, 'post_content' => $html]), true))) {
            throw new RuntimeException('WordPress could not reconnect the page content.');
        }
        foreach (['_elementor_data', '_elementor_page_settings'] as $meta_key) {
            $value = get_post_meta($new, $meta_key, true);
            if ($value === '' || $value === []) continue;
            if ($meta_key === '_elementor_data') {
                $decoded = json_decode((string) $value, true, 64, JSON_THROW_ON_ERROR);
                $value = wp_json_encode(bagged_project_map_values($decoded, $media, $urls), JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
            } else {
                $value = bagged_project_map_values($value, $media, $urls);
            }
            update_post_meta($new, $meta_key, wp_slash($value));
        }
    }
    bagged_project_options($settings, false);
    $homepage = $posts[(int) ($settings['homepage'] ?? 0)] ?? 0;
    $posts_page = $posts[(int) ($settings['postsPage'] ?? 0)] ?? 0;
    update_option('page_on_front', $homepage);
    update_option('page_for_posts', $posts_page);
    update_option('show_on_front', $homepage ? 'page' : 'posts');
    $kit = $posts[(int) ($settings['kit'] ?? 0)] ?? 0;
    if ($kit) update_option('elementor_active_kit', $kit);
    set_theme_mod('custom_logo', $media[(int) ($settings['logo'] ?? 0)] ?? 0);
    if (isset($settings['showSiteMark'])) set_theme_mod('bagged_show_site_mark', $settings['showSiteMark']);
    update_option('site_icon', $media[(int) ($settings['icon'] ?? 0)] ?? 0);
    $design = [];
    foreach (food_site_design_controls() as $key => $control) {
        $choice = $settings['design'][$key] ?? null;
        if (is_string($choice) && isset($control[1][$choice])) $design[$key] = $choice;
    }
    set_theme_mod('bagged_storefront_design', $design);
    if (!empty($settings['primaryMenu']) && is_string($settings['primaryMenu'])) {
        $menu = wp_get_nav_menu_object($settings['primaryMenu']);
        if (!$menu) throw new RuntimeException('The primary navigation menu could not be restored.');
        set_theme_mod('nav_menu_locations', ['primary' => (int) $menu->term_id]);
    }
    $permalinks = $settings['options']['permalink_structure'] ?? '';
    if (is_string($permalinks) && (strlen($permalinks) < 160) && preg_match('~^[/a-z0-9_%.-]*$~iD', $permalinks)) {
        update_option('permalink_structure', $permalinks);
    }
    flush_rewrite_rules(false);
    \Elementor\Plugin::$instance->files_manager->clear_cache();
}

function bagged_restore_wordpress_project(string $archive): string {
    if (!current_user_can('import') || !current_user_can('manage_options') || !current_user_can('upload_files') ||
        !current_user_can('edit_theme_options')) throw new RuntimeException('Run the restore as a destination WordPress administrator.');
    if (get_stylesheet() !== 'food-site' || !post_type_exists('food_special') || !defined('ELEMENTOR_VERSION')) {
        throw new RuntimeException('Activate the included Food Site theme and plugin, and matching Elementor Free, before restoring.');
    }
    require_once ABSPATH . 'wp-admin/includes/admin.php';
    $importer_path = WP_PLUGIN_DIR . '/wordpress-importer/wordpress-importer.php';
    if (!is_file($importer_path) || get_plugin_data($importer_path, false, false)['Version'] !== '0.9.7') {
        throw new RuntimeException('Install WordPress Importer 0.9.7 before restoring.');
    }
    if (!class_exists('WP_Import')) {
        // WP-CLI can load the active plugin before the import screen sets WP_LOAD_IMPORTERS.
        // Use the pinned importer's library files so its bootstrap is never included twice.
        if (!defined('IMPORT_DEBUG')) define('IMPORT_DEBUG', false);
        require_once ABSPATH . 'wp-admin/includes/class-wp-importer.php';
        $importer_dir = dirname($importer_path);
        require_once $importer_dir . '/compat.php';
        if (!class_exists('WordPress\XML\XMLProcessor')) require_once $importer_dir . '/php-toolkit/load.php';
        foreach (['class-wxr-parser', 'class-wxr-parser-simplexml', 'class-wxr-parser-xml',
            'class-wxr-parser-regex', 'class-wxr-parser-xml-processor'] as $parser) {
            require_once $importer_dir . '/parsers/' . $parser . '.php';
        }
        require_once $importer_dir . '/class-wp-import.php';
    }
    $zip = new ZipArchive();
    if (!is_file($archive) || filesize($archive) > 56 * 1024 * 1024 || $zip->open($archive) !== true) {
        throw new RuntimeException('The project ZIP is missing, too large, or corrupt.');
    }
    $temporary = null;
    try {
        [$manifest, $urls] = bagged_project_open($zip);
        $digest = hash_file('sha256', $archive);
        if (get_option('bagged_project_imported') === $digest) return 'This project was already restored.';
        if (get_option('bagged_project_imported') || get_option('bagged_project_restore_in_progress')) {
            throw new RuntimeException('Use a fresh staging copy or restore its backup before retrying.');
        }
        if (ELEMENTOR_VERSION !== $manifest['elementor'] || version_compare(get_bloginfo('version'), $manifest['wordPress'], '<')) {
            throw new RuntimeException('Use the source WordPress version or newer and the exact source Elementor version from project.json.');
        }
        $existing = get_posts(['post_type' => ['page', 'post', 'food_special', 'attachment', 'nav_menu_item'],
            'post_status' => ['publish', 'private', 'draft', 'pending', 'future', 'inherit', 'trash'],
            'numberposts' => 100, 'fields' => 'ids']);
        foreach ($existing as $id) {
            $post = get_post($id);
            $sample = ['hello-world' => ['post', 'publish'], 'sample-page' => ['page', 'publish'], 'privacy-policy' => ['page', 'draft']][$post->post_name] ?? null;
            if ((int) $id > 3 || $post->post_modified !== $post->post_date || $sample !== [$post->post_type, $post->post_status]) {
                throw new RuntimeException('A fresh staging WordPress site is required to avoid merging or overwriting existing pages.');
            }
        }
        if (wp_get_nav_menus() || get_option('_bagged_reference_import')) {
            throw new RuntimeException('A fresh staging WordPress site without existing menus or imported drafts is required.');
        }
        $xml = (string) $zip->getFromName('content.xml');
        $records = bagged_project_wxr_records($xml, $manifest);
        foreach ($records as $record) {
            if ($record['type'] === 'attachment' && !isset($urls[rawurldecode($record['attachmentUrl'])])) {
                throw new RuntimeException('A referenced image is missing from the bundle.');
            }
        }
        $temporary = wp_tempnam('bagged-project.xml');
        if (!$temporary || file_put_contents($temporary, $xml) === false) throw new RuntimeException('The project could not be prepared for WordPress.');
        if (!add_option('bagged_project_restore_in_progress', $digest, '', false)) throw new RuntimeException('Another project restore is already running.');
        foreach ($existing as $id) {
            if (!wp_delete_post($id, true)) throw new RuntimeException('WordPress could not clear its sample content on staging.');
        }
        bagged_project_options($manifest['settings'], true);
        $no = '__return_false';
        $metadata = static fn ($key) => preg_match('/^(?:_thumbnail_id|_wp_page_template|_wp_attachment_image_alt|_menu_item_(?:type|object|object_id|menu_item_parent|url|target|classes|xfn)|_elementor_(?:data|edit_mode|page_settings|template_type)|_bagged_(?:fixture_key|starter_pattern))$/D', $key) ? $key : false;
        add_filter('import_allow_create_users', $no);
        add_filter('import_term_meta_key', $no);
        add_filter('import_post_meta_key', $metadata);
        // Distinct package items may have the same title, date and type, which the importer uses to match posts.
        add_filter('wp_import_existing_post', '__return_zero');
        $importer = new class($zip, $urls) extends WP_Import {
            public function __construct(private ZipArchive $archive, private array $media_urls) {}
            public function fetch_remote_file($url, $post) {
                return bagged_project_fetch_image($this->archive, $this->media_urls, $url, $post);
            }
            public function process_menu_item($item) {
                $meta = array_column($item['postmeta'] ?? [], 'value', 'key');
                $object = $meta['_menu_item_object'] ?? '';
                if (($meta['_menu_item_type'] ?? '') !== 'post_type_archive' || !post_type_exists($object)) {
                    parent::process_menu_item($item);
                    return;
                }
                // The native importer only handles links, terms and individual posts.
                foreach ($item['postmeta'] as &$entry) {
                    if ($entry['key'] === '_menu_item_type') $entry['value'] = 'custom';
                    if ($entry['key'] === '_menu_item_url') $entry['value'] = get_post_type_archive_link($object) ?: '';
                }
                parent::process_menu_item($item);
                $id = $this->processed_menu_items[(int) $item['post_id']] ?? 0;
                if (!$id) return;
                update_post_meta($id, '_menu_item_type', 'post_type_archive');
                update_post_meta($id, '_menu_item_object', $object);
                update_post_meta($id, '_menu_item_object_id', 0);
            }
        };
        $importer->fetch_attachments = true;
        ob_start();
        try {
            $importer->import($temporary);
        } finally {
            ob_end_clean();
            remove_filter('import_allow_create_users', $no);
            remove_filter('import_term_meta_key', $no);
            remove_filter('import_post_meta_key', $metadata);
            remove_filter('wp_import_existing_post', '__return_zero');
            remove_filter('import_post_meta_key', [$importer, 'is_valid_meta_key']);
            remove_filter('http_request_timeout', [$importer, 'bump_request_timeout']);
        }
        $posts = $importer->processed_posts + $importer->processed_menu_items;
        bagged_project_reconnect($manifest, $records, $posts, $importer->url_remap);
        if (isset($manifest['settings']['referenceImport'])) bagged_project_restore_reference($manifest['settings']['referenceImport'], $posts, $digest);
        update_option('bagged_project_imported', $digest, false);
        delete_option('bagged_project_restore_in_progress');
        return 'Bagged project restored. Review customer pages and native editors before publishing staging.';
    } finally {
        if ($temporary && is_file($temporary)) unlink($temporary);
        $zip->close();
    }
}

if (defined('WP_CLI') && WP_CLI) {
    try {
        if (empty($args[0])) throw new RuntimeException('Pass the path to bagged-wordpress-project.zip.');
        WP_CLI::success(bagged_restore_wordpress_project($args[0]));
    } catch (Throwable $error) {
        WP_CLI::error($error->getMessage());
    }
}
