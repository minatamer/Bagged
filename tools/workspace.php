<?php

require_once '/wordpress/wp-load.php';
wp_set_current_user(1);

function bagged_workspace_version(bool $include_undo = false): array {
    global $wpdb;

    // Draft content and native autosave revisions are recoverable. Editor locks,
    // empty auto-drafts, caches and pending Customizer experiments are not edits.
    $content = "p.post_status <> 'auto-draft' AND p.post_type <> 'customize_changeset'
        AND (p.post_type <> 'revision' OR p.post_name LIKE '%-autosave-v%')";
    $queries = [
        "SELECT p.ID, p.post_author, p.post_date, p.post_title, p.post_content, p.post_excerpt,
            p.post_status, p.post_name, p.post_parent, p.post_password, p.post_type, p.menu_order,
            p.comment_status, p.ping_status, p.post_mime_type FROM {$wpdb->posts} p WHERE $content ORDER BY p.ID",
        "SELECT m.post_id, m.meta_key, m.meta_value FROM {$wpdb->postmeta} m
            JOIN {$wpdb->posts} p ON p.ID = m.post_id WHERE $content AND m.meta_key NOT IN ('_edit_lock', '_edit_last')
            AND (m.meta_key NOT LIKE '_elementor_%' OR m.meta_key IN
            ('_elementor_data', '_elementor_page_settings', '_elementor_edit_mode', '_elementor_template_type', '_elementor_conditions'))
            ORDER BY m.post_id, m.meta_key, m.meta_id",
        "SELECT term_id, name, slug, term_group FROM {$wpdb->terms} ORDER BY term_id",
        "SELECT term_taxonomy_id, term_id, taxonomy, description, parent FROM {$wpdb->term_taxonomy} ORDER BY term_taxonomy_id",
        "SELECT object_id, term_taxonomy_id, term_order FROM {$wpdb->term_relationships} ORDER BY object_id, term_taxonomy_id",
        "SELECT term_id, meta_key, meta_value FROM {$wpdb->termmeta} ORDER BY term_id, meta_key, meta_id",
        'options' => "SELECT option_name, option_value FROM {$wpdb->options} WHERE option_name LIKE 'theme_mods_%'
            OR option_name LIKE 'widget_%' OR option_name IN
            ('blogname','blogdescription','site_icon','show_on_front','page_on_front','page_for_posts',
            'sidebars_widgets','nav_menu_options','posts_per_page','posts_per_rss','rss_use_excerpt',
            'permalink_structure','category_base','tag_base','admin_email','timezone_string','gmt_offset',
            'date_format','time_format','start_of_week','WPLANG','blog_public','template','stylesheet',
            'active_plugins','default_category','default_post_format','default_comment_status','default_ping_status',
            'thumbnail_size_w','thumbnail_size_h','thumbnail_crop','medium_size_w','medium_size_h',
            'large_size_w','large_size_h','uploads_use_yearmonth_folders','wp_page_for_privacy_policy') ORDER BY option_name",
    ];

    $hash = hash_init('sha256');
    $other = hash_init('sha256');
    $replacements = $include_undo ? bagged_workspace_undo_urls() : [];
    foreach ($queries as $index => $query) {
        $rows = $wpdb->get_results($query, ARRAY_N);
        if ($wpdb->last_error || !is_array($rows)) throw new RuntimeException('Could not read the current WordPress version.');
        if ($index === 'options') $rows = bagged_workspace_fingerprint_options($rows);
        $encoded = wp_json_encode($rows, JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR);
        hash_update($hash, $encoded);
        if ($include_undo) {
            // Restoring a copy changes Playground's scoped URLs without changing the edit.
            foreach ($rows as &$row) {
                foreach ($row as &$value) {
                    if (is_string($value)) $value = strtr($value, $replacements);
                }
                unset($value);
            }
            unset($row);
            if ($index === 0) $posts = $rows;
            elseif ($index === 1) $meta = $rows;
            else hash_update($other, wp_json_encode($rows, JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR));
        }
    }
    $version = ['changeId' => hash_final($hash)];
    if ($include_undo) $version['undoState'] = bagged_workspace_undo_state($posts, $meta, hash_final($other));
    return $version;
}

function bagged_workspace_fingerprint_options(array $rows): array {
    // Opening the Customizer initializes an empty instance for these core widgets.
    // An assigned widget or actual widget settings still belong in the checkpoint.
    $core_widgets = ['widget_categories' => 'categories-1', 'widget_rss' => 'rss-1', 'widget_text' => 'text-1'];
    $placeholder = serialize([1 => [], '_multiwidget' => 1]);
    $sidebars = array_column($rows, 1, 0)['sidebars_widgets'] ?? '';
    foreach ($rows as &$row) {
        if (str_starts_with($row[0], 'theme_mods_')) {
            $mods = maybe_unserialize($row[1]);
            if (is_array($mods) && array_key_exists('custom_css_post_id', $mods)) {
                // Rendering calls wp_get_custom_css_post() and caches the lookup here.
                // The edited CSS itself is already tracked as a custom_css post.
                unset($mods['custom_css_post_id']);
                $row[1] = serialize($mods);
            }
        }
        if ($row[1] === $placeholder && isset($core_widgets[$row[0]]) &&
            !str_contains($sidebars, serialize($core_widgets[$row[0]]))) {
            $row[1] = serialize([]);
        }
    }
    return $rows;
}

function bagged_workspace_change_id(): string {
    return bagged_workspace_version()['changeId'];
}

function bagged_workspace_undo_urls(): array {
    $home = home_url('/');
    $paths = [$home => "\0bagged-home/"];
    if (preg_match('~^/scope:[^/]+/~', wp_parse_url($home, PHP_URL_PATH) ?? '', $scope)) {
        $paths[$scope[0]] = "\0bagged-scope/";
    }
    $replacements = $paths;
    foreach ($paths as $path => $canonical) {
        foreach (['"', "'", '?', '#'] as $ending) {
            $replacements[rtrim($path, '/') . $ending] = rtrim($canonical, '/') . $ending;
        }
    }
    foreach ($replacements as $path => $canonical) {
        $replacements[str_replace('/', '\\/', $path)] = str_replace('/', '\\/', $canonical);
    }
    return $replacements;
}

function bagged_workspace_undo_state(array $posts, array $meta, string $other): array {
    $digest = static fn (array $rows): string => hash('sha256', wp_json_encode($rows, JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR));
    $by_id = array_column($posts, null, 0);
    $meta_by_post = [];
    foreach ($meta as $entry) $meta_by_post[$entry[0]][] = $entry;
    $documents = $drafts = [];
    foreach ($meta_by_post as $id => $entries) {
        $values = array_column($entries, 2, 1);
        if (empty($values['_elementor_data'])) continue;
        $post = $by_id[$id];
        [, , , $title, $body, $excerpt, $status, , $parent, , $type] = $post;
        $content = $digest([
            $title, $body, $excerpt, $values['_elementor_data'],
            $values['_elementor_page_settings'] ?? '', ($values['_wp_page_template'] ?? '') ?: 'default',
        ]);
        if (in_array($status, ['publish', 'private'], true)) {
            $documents[$id] = $content;
        } elseif ($type === 'revision' && in_array($by_id[$parent][6] ?? '', ['publish', 'private'], true)) {
            // The fingerprint query includes only native autosave revisions.
            $drafts[$id] = ['parent' => (string) $parent, 'content' => $content, 'revision' => $digest([$post, $entries])];
        }
    }
    return [
        'base' => $digest([
            array_values(array_filter($posts, static fn (array $row): bool => !isset($drafts[$row[0]]))),
            array_values(array_filter($meta, static fn (array $row): bool => !isset($drafts[$row[0]]) &&
                // Elementor writes the default template when the first autosave omits a template.
                !(isset($documents[$row[0]]) && $row[1] === '_wp_page_template' && $row[2] === 'default'))),
            $other,
        ]),
        'documents' => (object) $documents,
        'drafts' => (object) $drafts,
    ];
}

function bagged_workspace_checkpoint_files(): iterable {
    $root = rtrim(WP_CONTENT_DIR, '/');
    // Pinned packages and generated assets are re-created by the release.
    $excluded = ['themes/food-site', 'plugins/food-site-core', 'plugins/elementor',
        'cache', 'upgrade', 'uploads/elementor/css', 'uploads/elementor/google-fonts'];
    $files = new RecursiveCallbackFilterIterator(new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS),
        static function (SplFileInfo $file) use ($root, $excluded): bool {
            $relative = substr($file->getPathname(), strlen($root) + 1);
            return !$file->isLink() && !in_array($relative, $excluded, true);
        });
    foreach (new RecursiveIteratorIterator($files) as $file) {
        if ($file->isFile()) {
            $path = $file->getPathname();
            // The archive can reopen in Playground's standard runtime, which supplies its own driver.
            if ($path === $root . '/db.php' && is_file('/bagged-runtime/restore-sqlite.php') &&
                hash_file('sha256', $path) === hash_file('sha256', '/bagged-runtime/restore-sqlite.php')) continue;
            yield 'wp-content/' . substr($path, strlen($root) + 1) => $path;
        }
    }
}

function bagged_workspace_archive(): void {
    $path = tempnam(sys_get_temp_dir(), 'bagged-');
    if ($path === false) throw new RuntimeException('Could not create a browser checkpoint.');
    try {
        $zip = new ZipArchive();
        if ($zip->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) throw new RuntimeException('Could not open the checkpoint.');
        foreach (bagged_workspace_checkpoint_files() as $name => $file) {
            if (!$zip->addFile($file, $name)) {
                throw new RuntimeException('Could not add a WordPress file to the checkpoint.');
            }
        }
        $zip->addFromString('playground-export.json', wp_json_encode(['formatVersion' => 2, 'siteUrl' => home_url('/')]));
        if (!$zip->close()) throw new RuntimeException('Could not finish the checkpoint.');
        if (filesize($path) > 50 * 1024 * 1024) {
            http_response_code(413);
            return;
        }
        header('Content-Type: application/zip');
        readfile($path);
    } finally {
        unlink($path);
    }
}

function bagged_workspace_relative_url(string $url): string {
    $base = (string) wp_parse_url(home_url('/'), PHP_URL_PATH);
    $parts = wp_parse_url($url);
    $path = $parts['path'] ?? '';
    $relative = '/' . ltrim(str_starts_with($path, $base) ? substr($path, strlen($base)) : $path, '/');
    return isset($parts['query']) ? $relative . '?' . $parts['query'] : $relative;
}

function bagged_workspace_posts(string $type, array $statuses): array {
    return get_posts([
        'post_type' => $type,
        'post_status' => $statuses,
        'numberposts' => 120,
        'orderby' => 'menu_order title',
        'order' => 'ASC',
    ]);
}

function bagged_workspace_preview_url(WP_Post $post): ?string {
    $url = food_site_workspace_preview_url($post);
    return $url ? bagged_workspace_relative_url($url) : null;
}

function bagged_workspace_uses_elementor(int $id): bool {
    $document = did_action('elementor/loaded') ? \Elementor\Plugin::$instance->documents->get($id) : null;
    return $document && $document->is_built_with_elementor();
}

function bagged_workspace_state(): array {
    $starter = get_option('bagged_starter') === 'scratch' ? 'scratch' : 'bakery';
    $front_id = get_option('show_on_front') === 'page' ? (int) get_option('page_on_front') : 0;
    $front = $front_id ? get_post($front_id) : null;
    $home = ['label' => __('Home', 'food-site'), 'path' => '/', 'draft' => false, 'type' => 'page'];
    if ($front && $front->post_status === 'publish') {
        $home['id'] = $front_id;
        $home['title'] = wp_specialchars_decode(trim($front->post_title), ENT_QUOTES);
    }

    $pages = [];
    $preview = [$home];
    $seen = ['/' => true];
    $published = bagged_workspace_posts('page', ['publish']);
    $drafts = bagged_workspace_posts('page', ['draft', 'pending']);
    $fixtures = ['page-home' => 'home', 'page-menu' => 'menu', 'page-about' => 'about', 'page-visit' => 'visit'];
    $fixturePage = static fn (WP_Post $post): array => [
        'id' => (int) $post->ID,
        'path' => bagged_workspace_preview_url($post) ?? '/',
        'editor' => bagged_workspace_uses_elementor($post->ID) ? 'elementor' : 'block',
    ];

    $append = static function (WP_Post $post) use (&$preview, &$seen): void {
        $path = bagged_workspace_preview_url($post);
        if (!$path || isset($seen[$path])) {
            return;
        }
        $title = wp_specialchars_decode(trim($post->post_title), ENT_QUOTES);
        $preview[] = [
            'id' => (int) $post->ID,
            'label' => $title !== '' ? $title : __('Untitled', 'food-site'),
            'path' => $path,
            'draft' => $post->post_status !== 'publish',
            'type' => $post->post_type,
        ];
        $seen[$path] = true;
    };

    foreach ($published as $page) {
        $fixture = get_post_meta($page->ID, '_bagged_fixture_key', true);
        $key = is_string($fixture) ? ($fixtures[$fixture] ?? null) : null;
        if ($key) {
            $pages[$key] = $fixturePage($page);
        }
        if ((int) $page->ID === 2 && $page->post_name === __('sample-page') &&
            $page->post_title === __('Sample Page') && $page->post_modified === $page->post_date) {
            continue;
        }
        $append($page);
    }

    if (is_post_type_viewable('food_special')) {
        $specials = bagged_workspace_posts('food_special', ['publish']);
        $draft_specials = bagged_workspace_posts('food_special', ['draft', 'pending']);
        if (($starter === 'bakery' || $specials || $draft_specials) && ($archive = get_post_type_archive_link('food_special'))) {
            $path = bagged_workspace_relative_url($archive);
            if (!isset($seen[$path])) {
                $preview[] = ['label' => __('Specials', 'food-site'), 'path' => $path, 'draft' => false];
                $seen[$path] = true;
            }
        }
        foreach ($specials as $special) {
            $append($special);
        }
        $drafts = array_merge($drafts, $draft_specials);
    }
    foreach ($drafts as $draft) {
        if ($starter === 'bakery' && $draft->post_type === 'page') {
            $fixture = get_post_meta($draft->ID, '_bagged_fixture_key', true);
            $key = is_string($fixture) ? ($fixtures[$fixture] ?? null) : null;
            if ($key && !isset($pages[$key])) {
                $pages[$key] = $fixturePage($draft);
            }
        }
        if ((int) $draft->ID === 3 && $draft->post_type === 'page' && $draft->post_status === 'draft' &&
            $draft->post_name === __('privacy-policy') && $draft->post_title === __('Privacy Policy') &&
            $draft->post_modified === $draft->post_date) {
            continue;
        }
        $append($draft);
    }

    return [
        'starter' => $starter,
        'siteOrigin' => trailingslashit(home_url('/')),
        'name' => wp_specialchars_decode(get_bloginfo('name', 'raw'), ENT_QUOTES),
        'hasLogo' => has_custom_logo(),
        'hasPrimaryMenu' => has_nav_menu('primary'),
        'pages' => (object) $pages,
        'previewPages' => $preview,
        'setupScreens' => array_map('bagged_workspace_relative_url', food_site_workspace_setup_links()),
    ];
}

function bagged_workspace_inspect(array $target): ?string {
    $field = $target['field'] ?? '';
    $id = $target['id'] ?? 0;
    $kind = $target['kind'] ?? '';

    if ($kind === 'post') {
        if (!is_int($id) || $id < 1 || !current_user_can('edit_post', $id) || !get_post($id)) {
            return null;
        }
        $query = ['post' => $id, 'action' => 'edit'];
        $widget = $target['widget'] ?? null;
        $block = $target['block'] ?? null;
        if (is_string($widget) && preg_match('/^[0-9a-f]{3,32}$/iD', $widget) && bagged_workspace_uses_elementor($id)) {
            $query['action'] = 'elementor';
            $query['bagged_widget'] = $widget;
            if ($field === 'elementor-style') {
                $control = $target['control'] ?? null;
                if (!is_string($control) || !preg_match('/\A(?:(?:align|width|space|height|object-fit|object-position|flex_(?:direction|justify_content|align_items)|_?(?:margin|padding)|typography_(?:font_size|line_height|letter_spacing|word_spacing))(?:_(?:tablet|mobile))?|title_color|header_size|text_color|button_text_color|opacity|typography_(?:font_family|font_weight|font_style|text_transform|text_decoration))\z/', $control)) {
                    return null;
                }
                $query['bagged_focus'] = $field;
                $query['bagged_control'] = $control;
            } else {
                $query['bagged_focus'] = in_array($field, ['title', 'content', 'image', 'price', 'link', 'button'], true)
                    ? $field : 'content';
            }
        } elseif (is_string($block) && preg_match('/^\d{1,4}(?:\.\d{1,4}){0,15}$/D', $block)) {
            $query['bagged_focus'] = 'block';
            $query['bagged_block'] = $block;
        } else {
            $query['bagged_focus'] = in_array($field, ['title', 'content', 'featured-image', 'excerpt', 'date', 'status', 'slug'], true)
                ? $field : 'content';
        }
        return '/wp-admin/post.php?' . http_build_query($query, '', '&', PHP_QUERY_RFC3986);
    }

    if ($kind === 'navigation' && current_user_can('edit_theme_options')) {
        if (is_int($id) && $id > 0 && get_post_type($id) === 'nav_menu_item') {
            $menus = wp_get_object_terms($id, 'nav_menu', ['fields' => 'ids']);
            if (is_array($menus) && $menus) {
                $query = ['bagged_focus' => 'navigation', 'menu' => $menus[0], 'bagged_menu_item' => $id];
                return '/wp-admin/nav-menus.php?' . http_build_query($query, '', '&', PHP_QUERY_RFC3986);
            }
        }
        return bagged_workspace_relative_url(food_site_workspace_setup_links()['navigation']);
    }

    if ($kind === 'identity' && current_user_can('customize') && in_array($field, ['title', 'tagline', 'logo', 'site-icon'], true)) {
        $control = ['title' => 'blogname', 'tagline' => 'blogdescription', 'logo' => 'custom_logo', 'site-icon' => 'site_icon'][$field];
        return '/wp-admin/customize.php?autofocus%5Bcontrol%5D=' . rawurlencode($control) . '&bagged_focus=' . $field;
    }
    if ($kind === 'design' && current_user_can('customize') && in_array($field, ['layout', 'palette', 'fonts', 'header'], true)) {
        $control = 'bagged_storefront_design[' . ($field === 'fonts' ? 'type' : $field) . ']';
        return '/wp-admin/customize.php?autofocus%5Bcontrol%5D=' . rawurlencode($control) . '&bagged_focus=' . $field;
    }
    if ($kind === 'settings' && $field === 'homepage' && current_user_can('manage_options')) {
        return bagged_workspace_relative_url(food_site_workspace_setup_links()['reading']);
    }
    if ($kind === 'new-page' && current_user_can('edit_pages')) {
        return '/wp-admin/post-new.php?post_type=page&bagged_focus=title';
    }
    if ($kind === 'specials' && current_user_can('edit_posts')) {
        return '/wp-admin/edit.php?post_type=food_special&bagged_focus=specials';
    }
    return null;
}

function bagged_workspace_state_for_view($reopen_post): array {
    $state = bagged_workspace_state();
    if (is_int($reopen_post) && $reopen_post > 0) {
        $post = get_post($reopen_post);
        $state['canReopenPost'] = $post && !in_array($post->post_status, ['trash', 'auto-draft'], true)
            && current_user_can('edit_post', $post->ID);
    }
    return $state;
}

try {
    $raw = file_get_contents('php://input', false, null, 0, 65537);
    if (strlen($raw) > 65536) {
        echo wp_json_encode(['error' => 'This request contains too much information.']);
        return;
    }
    $input = json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
    if (($input['action'] ?? null) === 'handoff') {
        require_once __DIR__ . '/workspace-handoff.php';
        bagged_workspace_handoff();
        return;
    }
    if (($input['action'] ?? null) === 'handoff-project') {
        require_once __DIR__ . '/workspace-project-export.php';
        bagged_workspace_project_handoff(($input['target']['includeDrafts'] ?? null) === true);
        return;
    }
    if (($input['action'] ?? null) === 'migration') {
        require_once __DIR__ . '/workspace-migration.php';
        bagged_workspace_migrate($input['target'] ?? null);
        return;
    }
    if (($input['action'] ?? null) === 'reference-import') {
        require_once __DIR__ . '/workspace-reference-import.php';
        try {
            echo wp_json_encode(['data' => bagged_reference_write($input['target'] ?? null)]);
        } catch (InvalidArgumentException $error) {
            echo wp_json_encode(['error' => $error->getMessage()]);
        }
        return;
    }
    if (in_array($input['action'] ?? null, ['assistant-fields', 'assistant-apply'], true)) {
        require_once __DIR__ . '/workspace-assistant.php';
        bagged_workspace_assistant($input['action'], $input['target'] ?? null);
        return;
    }
    if (($input['action'] ?? null) === 'assistant-upload') {
        require_once __DIR__ . '/workspace-assistant-media.php';
        try {
            echo wp_json_encode(['data' => bagged_assistant_upload_image($input['target'] ?? null)]);
        } catch (InvalidArgumentException $error) {
            echo wp_json_encode(['error' => $error->getMessage()]);
        }
        return;
    }
    if (($input['action'] ?? null) === 'change-id') {
        echo wp_json_encode(['data' => bagged_workspace_version(($input['target']['includeUndo'] ?? false) === true)]);
        return;
    }
    if (($input['action'] ?? null) === 'checkpoint') {
        bagged_workspace_archive();
        return;
    }
    if (($input['action'] ?? null) === 'restore-database') {
        require_once __DIR__ . '/workspace-undo.php';
        echo wp_json_encode(['data' => bagged_workspace_restore_database($input['target'] ?? [])]);
        return;
    }
    if (($input['action'] ?? null) === 'inspect' && is_array($input['target'] ?? null)) {
        $screen = bagged_workspace_inspect($input['target']);
        echo wp_json_encode($screen ? ['data' => ['screen' => $screen]] :
            ['error' => 'This area could not be matched to a WordPress control.']);
        return;
    }
    if (($input['action'] ?? null) !== 'state') {
        echo wp_json_encode(['error' => 'Choose a supported workspace action.']);
        return;
    }
    $state = bagged_workspace_state_for_view($input['target']['reopenPost'] ?? null);
    if (($input['target']['includeChangeId'] ?? false) === true) {
        $state['changeId'] = bagged_workspace_change_id();
    }
    echo wp_json_encode(['data' => $state]);
} catch (Throwable $error) {
    error_log('[Bagged workspace] ' . $error->getMessage());
    echo wp_json_encode(['error' => 'WordPress could not read this copy. Try again.']);
}
