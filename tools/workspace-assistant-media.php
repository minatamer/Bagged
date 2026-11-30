<?php

defined('ABSPATH') || exit;

function bagged_assistant_media_candidates(string $query, array $requested): array {
    if ($requested) {
        $posts = [];
        foreach ($requested as $field) {
            if (!preg_match('/^media\.([1-9][0-9]{0,9})\.(?:alt|title|caption|description)$/D', $field, $match)) continue;
            $id = (int) $match[1];
            $posts[$id] ??= get_post($id);
        }
        return $posts;
    }

    if (!preg_match('/\b(?:alt|alternative[\s-]+text|caption|attachment|media library|media details)\b/i', $query) &&
        !(preg_match('/\b(?:title|rename|description|describe)\b/i', $query) && preg_match('/\b(?:photo|image|media)\b/i', $query))) {
        return [];
    }
    $arguments = ['post_type' => 'attachment', 'post_status' => 'inherit'];
    $recent = get_posts($arguments + ['numberposts' => 8, 'orderby' => ['date' => 'DESC', 'ID' => 'DESC']]);
    return array_slice(bagged_assistant_find_titled_posts($query, $arguments) + array_column($recent, null, 'ID'), 0, 28, true);
}

function bagged_assistant_find_titled_posts(string $query, array $arguments): array {
    $arguments += ['numberposts' => 8, 'orderby' => ['date' => 'DESC', 'ID' => 'DESC']];
    $posts = [];
    $collect = static function (array $options) use ($arguments, &$posts): void {
        foreach (get_posts($options + $arguments) as $post) $posts[$post->ID] = $post;
    };

    preg_match_all('/["“]([^"”]{2,120})["”]/u', $query, $quoted);
    foreach (array_slice($quoted[1] ?? [], 0, 4) as $title) $collect(['title' => $title]);
    $lower = function_exists('mb_strtolower') ? mb_strtolower($query, 'UTF-8') : strtolower($query);
    preg_match_all('/[\p{L}\p{N}]{3,}/u', $lower, $words);
    $terms = array_unique(array_diff($words[0] ?? [], [
        'for', 'the', 'from', 'with', 'this', 'change', 'update', 'give', 'make', 'set', 'edit', 'rename', 'clear',
        'media', 'library', 'details', 'attachment', 'image', 'photo', 'alt', 'alternative', 'text', 'title', 'caption',
        'description', 'describe', 'called', 'named', 'choose', 'assign', 'replace', 'use', 'logo', 'icon',
        'add', 'page', 'homepage', 'navigation', 'link', 'featured',
    ]));
    foreach (array_slice($terms, 0, 6) as $term) $collect(['s' => $term, 'search_columns' => ['post_title']]);
    return array_slice($posts, 0, 28, true);
}

function bagged_assistant_image_choices(string $query, array $selections): array {
    $arguments = ['post_type' => 'attachment', 'post_status' => 'inherit', 'post_mime_type' => 'image'];
    $photos = [];
    foreach ($selections as $id) {
        $photo = get_post($id);
        if ($photo && $photo->post_type === 'attachment' && $photo->post_status === 'inherit' && wp_attachment_is_image($id)) {
            $photos[$id] = $photo;
        }
    }
    if (preg_match('/\b(?:media|attachment|logo|icon|photo(?:graph)?|image|picture|featured)\b/i', $query)) {
        $photos += bagged_assistant_find_titled_posts($query, $arguments);
    }
    $photos += array_column(get_posts($arguments + ['numberposts' => 45]), null, 'ID');
    $media = [0 => 'No image'];
    $icons = [0 => 'No site icon'];
    foreach ($photos as $id => $photo) {
        if (!current_user_can('edit_post', $id)) continue;
        $media[$id] = $photo->post_title ?: wp_basename(get_attached_file($id) ?: 'Image');
        $size = wp_get_attachment_metadata($id);
        $width = (int) ($size['width'] ?? 0);
        if ($width >= 512 && $width === (int) ($size['height'] ?? 0)) {
            $icons[$id] = $media[$id];
        }
    }
    return [$media, $icons];
}

function bagged_assistant_add_media_metadata(Bagged_Assistant_Fields $catalog, string $query, array $requested): void {
    $editor = 'WordPress · Media Library';
    foreach (bagged_assistant_media_candidates($query, $requested) as $id => $attachment) {
        if (!$attachment || $attachment->post_type !== 'attachment' || $attachment->post_status !== 'inherit' ||
            !current_user_can('edit_post', $id)) continue;
        $file = wp_basename(get_attached_file($id, true) ?: '');
        $name = $attachment->post_title ?: $file ?: 'Untitled attachment';
        if ($file && $file !== $name && pathinfo($file, PATHINFO_FILENAME) !== $name) $name .= " ($file)";
        $screen = "/wp-admin/post.php?post=$id&action=edit&bagged_focus=media-";
        $is_image = wp_attachment_is_image($id);

        if ($is_image) {
            $meta = '_wp_attachment_image_alt';
            $catalog->add("media.$id.alt", "Media $name · alternative text (alt text)", 'copy', (string) get_post_meta($id, $meta, true),
                null, $editor, $screen . 'alt', static function (string $value) use ($id, $meta): bool {
                    if (!current_user_can('edit_post', $id)) return false;
                    update_post_meta($id, $meta, wp_slash($value));
                    return (string) get_post_meta($id, $meta, true) === $value;
                }, static fn (string $value): bool => strlen($value) <= 500 && !preg_match('/[\r\n]/', $value));
        }

        foreach (['title' => 'post_title', 'caption' => 'post_excerpt', 'description' => 'post_content'] as $field => $property) {
            $label = $field === 'caption' && !$is_image ? 'short description' : $field;
            $catalog->add("media.$id.$field", "Media $name · $label", $field === 'title' ? 'text' : 'copy', $attachment->$property,
                null, $editor, $screen . $field, static fn (string $value): bool => current_user_can('edit_post', $id)
                    && bagged_assistant_update_post($id, [$property => $value]) && get_post_field($property, $id, 'raw') === $value);
        }
    }
}

function bagged_assistant_media_thumbnail(string $file, array $metadata): ?string {
    $thumbnail = $metadata['sizes']['thumbnail'] ?? null;
    if (!is_array($thumbnail) || !is_string($thumbnail['file'] ?? null) ||
        wp_basename($thumbnail['file']) !== $thumbnail['file'] ||
        max((int) ($thumbnail['width'] ?? 0), (int) ($thumbnail['height'] ?? 0)) > 256) {
        return null;
    }
    $path = dirname($file) . '/' . $thumbnail['file'];
    if (!is_file($path) || is_link($path) || !($size = filesize($path)) || $size > 32768) return null;
    $mime = wp_get_image_mime($path);
    if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) return null;
    $bytes = file_get_contents($path, false, null, 0, 32769);
    return is_string($bytes) && strlen($bytes) === $size ? 'data:' . $mime . ';base64,' . base64_encode($bytes) : null;
}

function bagged_assistant_upload_image($target): array {
    if (!current_user_can('upload_files')) {
        throw new InvalidArgumentException('This WordPress user cannot upload media.');
    }
    if (!is_array($target)) throw new InvalidArgumentException('Choose the image again.');
    $archive = $target['archive'] ?? null;
    $name = $target['name'] ?? null;
    $revision = $target['revision'] ?? null;
    if (!is_string($archive) || !preg_match('/^bagged-assistant-media-[0-9a-f]{32}$/D', $archive) ||
        !is_string($name) || strlen($name) > 180 || preg_match('~[/\\\\\x00-\x1f]~', $name)) {
        throw new InvalidArgumentException('The upload did not include a valid image. Choose it again.');
    }
    if (!is_string($revision) || !preg_match('/^[a-f0-9]{64}$/D', $revision)) {
        throw new InvalidArgumentException('This upload review has expired. Review the selected image again.');
    }
    require_once ABSPATH . 'wp-admin/includes/file.php';
    require_once ABSPATH . 'wp-admin/includes/image.php';

    $path = '/tmp/' . $archive;
    if (!is_file($path) || is_link($path)) throw new InvalidArgumentException('Choose the image again.');
    $size = filesize($path);
    $native_limit = wp_max_upload_size();
    $byte_limit = $native_limit > 0 ? min(4 * 1024 * 1024, $native_limit) : 4 * 1024 * 1024;
    if (!$size || $size > $byte_limit) {
        throw new InvalidArgumentException('The image exceeds this WordPress copy’s upload limit. Choose a smaller image.');
    }
    $name = sanitize_file_name($name);
    $type = wp_check_filetype($name);
    $image = wp_getimagesize($path);
    if (!in_array($type['type'], ['image/jpeg', 'image/png', 'image/webp'], true) ||
        !$image || ($image['mime'] ?? null) !== $type['type'] || wp_get_image_mime($path) !== $type['type']) {
        throw new InvalidArgumentException('The file must be a real JPG, PNG or WebP image with a matching extension.');
    }
    [$width, $height] = $image;
    if (!$width || !$height || $width > 8192 || $height > 8192 || $width * $height > 8000000) {
        throw new InvalidArgumentException('Choose an image up to 8 megapixels and 8,192 pixels on its longest side.');
    }
    if (!hash_equals(bagged_workspace_change_id(), $revision)) {
        throw new InvalidArgumentException('The site changed after this upload was reviewed. Review the image again.');
    }

    $staged_file = [
        'name' => $name, 'type' => $type['type'], 'tmp_name' => $path, 'error' => UPLOAD_ERR_OK, 'size' => $size,
    ];
    $upload = wp_handle_sideload($staged_file, ['test_form' => false]);
    if (isset($upload['error'])) throw new InvalidArgumentException('WordPress could not accept this image. Check its format and size.');

    $id = 0;
    try {
        $title = sanitize_text_field(pathinfo(wp_basename($name), PATHINFO_FILENAME));
        $attachment = wp_insert_attachment([
            'post_title' => $title ?: 'Uploaded image', 'post_mime_type' => $upload['type'],
            'post_status' => 'inherit', 'guid' => $upload['url'],
        ], $upload['file'], 0, true);
        if (is_wp_error($attachment) || !$attachment) throw new RuntimeException('Attachment insert failed.');
        $id = (int) $attachment;
        wp_update_attachment_metadata($id, wp_generate_attachment_metadata($id, $upload['file']));
        $metadata = wp_get_attachment_metadata($id);
        $file = get_attached_file($id);
        $mime = get_post_mime_type($id);
        if (!$file || !is_file($file) || $mime !== $type['type'] || !is_array($metadata) ||
            empty($metadata['width']) || empty($metadata['height'])) {
            throw new RuntimeException('Attachment readback failed.');
        }
        return ['saved' => ["media.$id"], 'failed' => null, 'media' => [
            'id' => $id, 'title' => get_the_title($id), 'mime' => $mime,
            'width' => (int) $metadata['width'], 'height' => (int) $metadata['height'],
            'thumbnail' => bagged_assistant_media_thumbnail($file, $metadata),
        ]];
    } catch (Throwable $error) {
        if ($id) wp_delete_attachment($id, true);
        wp_delete_file($upload['file']);
        throw $error;
    }
}
