<?php

$sample = file_get_contents('/wordpress/wp-config-sample.php');
if ($sample === false) throw new RuntimeException('The bundled WordPress configuration is unavailable.');
$config = preg_replace_callback('/put your unique phrase here/', static fn (): string => bin2hex(random_bytes(32)), $sample, -1, $salts);
$include = "require_once ABSPATH . 'wp-settings.php';";
$bootstrap = <<<'PHP'
// Playground's archive importer can rebuild wp-content. Recreate only the bundled drop-in when absent.
if (!is_file(ABSPATH . 'wp-content/db.php')) {
    copy('/bagged-runtime/restore-sqlite.php', ABSPATH . 'wp-content/db.php');
}
PHP;
$config = str_replace($include, $bootstrap . "\n" . $include, $config, $replaced);
if ($salts !== 8 || $replaced !== 1 || file_put_contents('/wordpress/wp-config.php', $config) === false) {
    throw new RuntimeException('Could not prepare the bundled WordPress configuration.');
}
