<?php

defined('ABSPATH') || exit;

function bagged_migration_text(mixed $value, int $limit): string {
    if (!is_string($value) || strlen($value) > $limit * 4) {
        throw new InvalidArgumentException('A captured value is not valid. Scan the public site again.');
    }
    return wp_html_excerpt(sanitize_text_field($value), $limit, '');
}

function bagged_migration_lines(mixed $values): array {
    if (!is_array($values) || !array_is_list($values) || count($values) > 9) {
        throw new InvalidArgumentException('The captured hours or details are not valid.');
    }
    return array_values(array_filter(array_map(static fn ($value): string => bagged_migration_text($value, 220), $values)));
}

function bagged_migration_blocks(array $lines): string {
    return implode("\n\n", array_map(static fn ($line): string =>
        $line === '' ? '' : '<!-- wp:paragraph --><p>' . esc_html($line) . '</p><!-- /wp:paragraph -->', $lines));
}

function bagged_migration_content(array $target): array {
    $titles = [];
    if (isset($target['home'])) {
        $home = $target['home'];
        if (!is_array($home)) throw new InvalidArgumentException('The captured homepage is not valid.');
        $name = bagged_migration_text($home['name'] ?? '', 100) ?: 'Imported homepage';
        $heading = bagged_migration_text($home['heading'] ?? '', 120);
        $description = bagged_migration_text($home['description'] ?? '', 350);
        $hero = $heading && $heading !== $name
            ? '<!-- wp:heading --><h2 class="wp-block-heading">' . esc_html($heading) . '</h2><!-- /wp:heading -->' : '';
        $titles['home'] = [$name, $hero . bagged_migration_blocks([$description])];
    }
    if (isset($target['menu'])) {
        if (!is_array($target['menu']) || !array_is_list($target['menu']) ||
            !$target['menu'] || count($target['menu']) > 28) throw new InvalidArgumentException('The captured menu is not valid.');
        $rows = '';
        foreach ($target['menu'] as $item) {
            if (!is_array($item)) throw new InvalidArgumentException('A captured menu item is not valid.');
            $name = bagged_migration_text($item['name'] ?? '', 100);
            $price = bagged_migration_text($item['price'] ?? '', 20);
            $detail = bagged_migration_text($item['detail'] ?? '', 180);
            if (!$name || ($price && !preg_match('/^US\$\d{1,5}\.\d{2}$/D', $price))) {
                throw new InvalidArgumentException('A menu item is missing a name or has an unconfirmed USD price.');
            }
            $rows .= '<tr><td>' . esc_html($name) . '</td><td>' . esc_html($detail) . '</td><td>' . esc_html($price) . '</td></tr>';
        }
        $titles['menu'] = ['Imported menu', '<!-- wp:table --><figure class="wp-block-table"><table>' .
            '<thead><tr><th>Item</th><th>Description</th><th>Price</th></tr></thead><tbody>' .
            $rows . '</tbody></table></figure><!-- /wp:table -->'];
    }
    if (isset($target['visit'])) {
        $visit = $target['visit'];
        if (!is_array($visit)) throw new InvalidArgumentException('The captured visit details are not valid.');
        $hours = bagged_migration_lines($visit['hours'] ?? []);
        $details = bagged_migration_lines($visit['details'] ?? []);
        $section = $hours ? '<!-- wp:heading --><h2 class="wp-block-heading">Opening hours</h2><!-- /wp:heading -->' .
            bagged_migration_blocks($hours) : '';
        $titles['visit'] = ['Imported visit information', $section . bagged_migration_blocks($details)];
    }
    if (!$titles) throw new InvalidArgumentException('Select at least one section to import.');
    return $titles;
}

function bagged_workspace_migrate(mixed $input): void {
    try {
        $revision = $input['revision'] ?? null;
        $target = $input['content'] ?? null;
        if (!current_user_can('edit_pages') || !is_array($target) || !is_string($revision) ||
            !hash_equals(bagged_workspace_change_id(), $revision)) {
            throw new InvalidArgumentException('WordPress has changed. Review the capture again before importing.');
        }
        $drafts = bagged_migration_content($target);
        $layout = $target['layout'] ?? '';
        if (!is_string($layout) || ($layout !== '' && (!in_array($layout, ['counter', 'editorial', 'market'], true) ||
            !current_user_can('customize') || !function_exists('food_site_design')))) {
            throw new InvalidArgumentException('The selected storefront layout is unavailable.');
        }
        $saved = [];
        $draftIds = [];
        $failed = null;
        foreach ($drafts as $key => [$title, $content]) {
            $fingerprint = hash('sha256', $key . "\0" . $title . "\0" . $content);
            $existing = get_posts(['post_type' => 'page', 'post_status' => ['publish', 'draft', 'pending'],
                'meta_key' => '_bagged_import_key', 'meta_value' => $fingerprint, 'fields' => 'ids', 'numberposts' => 1]);
            if ($existing) continue;
            $result = wp_insert_post(wp_slash(['post_type' => 'page', 'post_status' => 'draft',
                'post_title' => $title, 'post_content' => $content,
                'meta_input' => ['_bagged_import_key' => $fingerprint]]), true);
            if (!$result || is_wp_error($result)) {
                $failed = $key;
                break;
            }
            $saved[] = $key;
            $draftIds[] = $result;
        }
        if (!$failed && $layout !== '') {
            $design = food_site_design();
            $design['layout'] = $layout;
            set_theme_mod('bagged_storefront_design', $design);
            if (food_site_design()['layout'] !== $layout) $failed = 'layout';
            else $saved[] = 'layout';
        }
        echo wp_json_encode(['data' => compact('saved', 'draftIds', 'failed')]);
    } catch (InvalidArgumentException $error) {
        echo wp_json_encode(['error' => $error->getMessage()]);
    }
}
