<?php

function bagged_workspace_restore_database(array $target): array {
    $token = $target['archive'] ?? '';
    $expected = $target['expected'] ?? '';
    $desired = $target['desired'] ?? '';
    if (!is_string($token) || !preg_match('/\A[a-f0-9]{32}\z/', $token) ||
        !is_string($expected) || !preg_match('/\A[a-f0-9]{64}\z/', $expected) ||
        !is_string($desired) || !preg_match('/\A[a-f0-9]{64}\z/', $desired)) {
        throw new InvalidArgumentException('Invalid database restore request.');
    }
    $content = rtrim(WP_CONTENT_DIR, '/') . '/';
    if (!class_exists('SQLite3') || !defined('FQDB') || !str_starts_with(FQDB, $content . 'database/')) {
        return ['restored' => false];
    }
    if (is_file(FQDB . '-wal') || is_file(FQDB . '-journal')) return ['restored' => false];
    if (bagged_workspace_change_id() !== $expected) return ['restored' => false, 'changed' => true];

    $database = 'wp-content/' . substr(FQDB, strlen($content));
    $zip = new ZipArchive();
    if ($zip->open('/tmp/bagged-undo-' . $token . '.zip', ZipArchive::RDONLY) !== true) return ['restored' => false];
    $source_path = $backup_path = null;
    $source = $destination = $backup = null;
    try {
        $metadata = json_decode($zip->getFromName('playground-export.json', 8192) ?: '', true);
        if (($metadata['formatVersion'] ?? null) !== 2 || ($metadata['siteUrl'] ?? null) !== home_url('/')) {
            return ['restored' => false];
        }
        $entry = $zip->statName($database);
        if (!$entry || $entry['size'] < 100 || $entry['size'] > 32 * 1024 * 1024 ||
            !bagged_workspace_same_checkpoint_files($zip, $database)) return ['restored' => false];

        $source_path = tempnam('/tmp', 'bagged-prev-');
        $backup_path = tempnam('/tmp', 'bagged-current-');
        $bytes = $zip->getFromIndex($entry['index'], $entry['size']);
        if (!$source_path || !$backup_path || !is_string($bytes) || strlen($bytes) !== $entry['size'] ||
            hash('crc32b', $bytes) !== sprintf('%08x', $entry['crc']) ||
            file_put_contents($source_path, $bytes) !== $entry['size']) throw new RuntimeException('Could not prepare SQLite restore.');
        unset($bytes);
        $source = new SQLite3($source_path, SQLITE3_OPEN_READONLY);
        $destination = new SQLite3(FQDB, SQLITE3_OPEN_READWRITE);
        $backup = new SQLite3($backup_path);
        foreach ([$source, $destination, $backup] as $connection) $connection->enableExceptions(true);
        if ($source->querySingle('PRAGMA quick_check') !== 'ok' || !$destination->backup($backup)) {
            return ['restored' => false];
        }
        if (bagged_workspace_change_id() !== $expected) return ['restored' => false, 'changed' => true];
        $include_state = ($target['includeState'] ?? false) === true;
        // A fresh request is needed if the restored settings change what WordPress bootstraps.
        $bootstrap_options = ['active_plugins', 'template', 'stylesheet', 'permalink_structure', 'category_base', 'tag_base', 'WPLANG'];
        $before_bootstrap = $include_state ? array_map('get_option', $bootstrap_options) : [];
        if (!$source->backup($destination)) return ['restored' => false];
        try {
            if (bagged_workspace_change_id() === $desired) {
                // The new request should rebuild generated files from the restored Elementor settings.
                wp_cache_flush();
                if (did_action('elementor/loaded')) \Elementor\Plugin::$instance->files_manager->clear_cache();
                $result = ['restored' => true];
                if ($include_state && $before_bootstrap === array_map('get_option', $bootstrap_options)) {
                    $result['state'] = bagged_workspace_state_for_view($target['reopenPost'] ?? null);
                    $result['state']['changeId'] = $desired;
                }
                if (bagged_workspace_change_id() === $desired) return $result;
            }
        } catch (Throwable $error) {
            error_log('[Bagged Undo] Could not verify restored database: ' . $error->getMessage());
        }
        if (!$backup->backup($destination) || bagged_workspace_change_id() !== $expected) {
            throw new RuntimeException('Could not roll back the database restore.');
        }
        return ['restored' => false];
    } finally {
        foreach ([$source, $destination, $backup] as $connection) $connection?->close();
        foreach ([$source_path, $backup_path] as $path) if ($path && is_file($path)) unlink($path);
        $zip->close();
    }
}

function bagged_workspace_same_checkpoint_files(ZipArchive $zip, string $database): bool {
    $files = iterator_to_array(bagged_workspace_checkpoint_files());
    unset($files[$database]);
    if ($zip->numFiles !== count($files) + 2) return false;
    foreach ($files as $name => $path) {
        $entry = $zip->statName($name);
        if (!$entry || $entry['size'] !== filesize($path) || sprintf('%08x', $entry['crc']) !== hash_file('crc32b', $path)) {
            return false;
        }
    }
    return true;
}
