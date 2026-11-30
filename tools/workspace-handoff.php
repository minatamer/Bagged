<?php

defined('ABSPATH') || exit;

function bagged_handoff_wxr(?array $project_posts = null): string {
    require_once ABSPATH . 'wp-admin/includes/export.php';
    add_filter('wxr_export_skip_postmeta', static function (bool $skip, string $key): bool {
        return $skip || !preg_match('/^(?:_thumbnail_id|_wp_page_template|_wp_attached_file|_wp_attachment_metadata|_wp_attachment_image_alt|_menu_item_(?:type|object|object_id|menu_item_parent|url|target|classes|xfn)|_elementor_(?:data|edit_mode|page_settings|template_type)|_bagged_(?:fixture_key|starter_pattern))$/D', $key);
    }, 10, 2);
    ob_start();
    try {
        export_wp();
        $xml = ob_get_contents();
    } finally {
        ob_end_clean();
    }
    $document = new DOMDocument();
    if (!$document->loadXML($xml, LIBXML_NONET)) {
        throw new RuntimeException('WordPress did not generate a valid content export.');
    }
    if ($project_posts !== null) {
        $xpath = new DOMXPath($document);
        foreach ($xpath->query('/rss/channel/item') as $item) {
            $id = (int) $xpath->evaluate('string(./*[local-name()="post_id"])', $item);
            if (!isset($project_posts[$id])) $item->parentNode->removeChild($item);
        }
        foreach ($xpath->query('//*[local-name()="author" or local-name()="comment" or local-name()="creator"]') as $node) {
            $node->parentNode->removeChild($node);
        }
    }
    $private = ['author_email', 'post_password', 'comment_author_email', 'comment_author_IP'];
    $remove = [];
    foreach ($document->getElementsByTagName('*') as $node) {
        if (in_array($node->localName, $private, true)) $remove[] = $node;
    }
    foreach ($remove as $node) {
        $node->textContent = '';
    }
    return $document->saveXML();
}

function bagged_handoff_media(ZipArchive $zip, ?array $project_posts = null): array {
    $uploads = wp_get_upload_dir();
    $root = realpath($uploads['basedir']);
    $map = [];
    $seen = [];
    $total = 0;
    $attachments = get_posts(['post_type' => 'attachment', 'post_status' => 'inherit', 'numberposts' => -1]);
    if (count($attachments) > 300) throw new RangeException('The export supports up to 300 media library items.');
    foreach ($attachments as $attachment) {
        if ($project_posts !== null && !isset($project_posts[$attachment->ID])) continue;
        $file = get_attached_file($attachment->ID, true);
        if (!$root || !$file) continue;
        $metadata = wp_get_attachment_metadata($attachment->ID, true) ?: [];
        $variants = array_column($metadata['sizes'] ?? [], 'file');
        if (!empty($metadata['original_image'])) $variants[] = $metadata['original_image'];
        $files = [$file, ...array_map(static fn ($name): string => dirname($file) . '/' . wp_basename($name), $variants)];
        foreach ($files as $path) {
            $real = realpath($path);
            if (!$real || !str_starts_with($real, $root . DIRECTORY_SEPARATOR) || isset($seen[$real]) || !is_file($real)) continue;
            $seen[$real] = true;
            $size = filesize($real);
            $total += $size;
            if ($total > 40 * 1024 * 1024) throw new RangeException('Media in this copy exceeds the 40 MiB export limit.');
            $relative = str_replace(DIRECTORY_SEPARATOR, '/', substr($real, strlen($root) + 1));
            $archive_path = 'uploads/' . $relative;
            if (!$zip->addFile($real, $archive_path)) throw new RuntimeException('A media file could not be added.');
            $map[$archive_path] = trailingslashit($uploads['baseurl']) . implode('/', array_map('rawurlencode', explode('/', $relative)));
        }
    }
    return $map;
}

function bagged_workspace_handoff(): void {
    if (!current_user_can('export')) {
        http_response_code(403);
        return;
    }
    $path = tempnam(sys_get_temp_dir(), 'bagged-content-');
    if (!$path) throw new RuntimeException('Could not prepare the WordPress export.');
    try {
        $xml = bagged_handoff_wxr();
        if (strlen($xml) > 8 * 1024 * 1024) throw new RangeException('WordPress content exceeds the 8 MiB export limit.');
        $zip = new ZipArchive();
        if ($zip->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) throw new RuntimeException('Could not open the export.');
        $media = bagged_handoff_media($zip);
        if (!$zip->addFromString('content.xml', $xml) ||
            !$zip->addFromString('media-map.json', wp_json_encode((object) $media, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)) ||
            !$zip->addFromString('README.txt', "Bagged WordPress content handoff\n\nImport content.xml in WordPress under Tools > Import > WordPress.\nEnable Elementor and the restaurant theme/plugin first if you need their layouts or Specials.\nThe uploads folder contains original media and the existing image variants. Restore those files in your\nWordPress uploads directory through your host, or re-upload the originals through Media.\nThe media map connects files to their former URLs. Use it to rebind existing image links after import.\nReview the homepage and primary menu assignments under Settings and Appearance.\n\nThis content bundle contains no database, passwords, theme files or installed plugins.\n") || !$zip->close()) {
            throw new RuntimeException('The export could not be completed.');
        }
        header_remove('Content-Description');
        header('Content-Type: application/zip');
        header('Content-Disposition: attachment; filename="bagged-wordpress-content.zip"');
        readfile($path);
    } catch (RangeException $error) {
        header_remove('Content-Disposition');
        header('Content-Type: application/json');
        http_response_code(413);
        echo wp_json_encode(['error' => $error->getMessage()]);
    } finally {
        unlink($path);
    }
}
