<?php

/**
 * Reviewed Elementor Free layouts. Every heading, image, menu field and
 * action becomes an individual native widget that the editor can select.
 */

function bagged_bakery_documents(array $bakery, array $media, ?array $season = null): array {
    $index = 0;
    $next_id = static function () use (&$index): string {
        return str_pad(dechex(++$index), 7, 'a', STR_PAD_LEFT);
    };
    $widget = static fn (string $type, array $settings, string $class): array => [
        'id' => $next_id(), 'elType' => 'widget', 'widgetType' => $type,
        'settings' => $settings + ['_css_classes' => $class], 'elements' => [],
    ];
    $group = static fn (string $class, array $children, string $anchor = ''): array => [
        'id' => $next_id(), 'elType' => 'container', 'isInner' => false,
        'settings' => [
            'content_width' => 'full', 'flex_direction' => 'column',
            'css_classes' => $class, '_element_id' => $anchor,
        ],
        'elements' => $children,
    ];
    $heading = static fn (string $value, string $level = 'h2'): array =>
        $widget('heading', ['title' => $value, 'header_size' => $level], 'bagged-heading');
    $eyebrow = static fn (string $value): array =>
        $widget('heading', ['title' => $value, 'header_size' => 'p'], 'bagged-eyebrow');
    $rich = static fn (string $html, string $class = ''): array =>
        $widget('text-editor', ['editor' => $html], $class);
    $text = static fn (string $value, string $class = ''): array =>
        $rich('<p>' . esc_html($value) . '</p>', $class);
    $action = static fn (string $label, string $path, bool $secondary = false): array =>
        $widget('button', ['text' => $label, 'link' => ['url' => home_url($path)]],
            $secondary ? 'bagged-action secondary' : 'bagged-action');
    $photo = static fn (string $key, string $class = ''): array => $widget('image', [
        'image' => ['id' => $media[$key], 'url' => wp_get_attachment_url($media[$key])],
        'image_size' => 'full',
    ], trim('bagged-photo ' . $class));

    $home = [
        $group('bagged-section bagged-hero', [
            $group('bagged-hero-copy', [
                $eyebrow('From our oven to your table'),
                $heading($bakery['hero']['headline'], 'h1'),
                $text($bakery['hero']['subheading'], 'bagged-lead'),
                $action('Explore the menu', '/menu/'),
            ]),
            $photo($bakery['hero']['photo'], 'bagged-hero-photo'),
        ]),
        $group('bagged-section bagged-stack bagged-favourites', [
            $eyebrow('A few things we do well'),
            $heading('At the counter'),
            $group('bagged-card-grid', array_map(static fn (array $item): array =>
                $group('bagged-card bagged-favourite', [
                    $photo($item[2]), $heading($item[0], 'h3'), $text($item[1]),
                ]), $bakery['favourites'])),
            $action('See the full menu', '/menu/', true),
        ]),
        $group('bagged-section bagged-stack bagged-callout', [
            $group('bagged-callout-copy', [
                $eyebrow('From the test kitchen'),
                $heading($season['title'] ?? 'Here for a little while.'),
                $text($season['intro'] ?? 'A seasonal bake, a new loaf, or something good to bring to the weekend table.'),
            ]),
            $action($season ? 'View the seasonal menu' : 'See the specials', $season ? '/specials/seasonal-menu/' : '/specials/'),
        ]),
        $group('bagged-section bagged-stack', [
            $heading('Stop by the bakery'),
            $text('Check the example hours and see what a trip to the counter would look like.'),
            $action('Plan a visit', '/visit/', true),
        ]),
    ];

    $links = [];
    foreach ($bakery['menu'] as $category) {
        $links[] = sprintf('<a href="#%s">%s</a>', esc_attr($category['id']), esc_html($category['title']));
    }
    $menu = [
        $group('bagged-section bagged-intro bagged-menu-intro', [
            $eyebrow('From the bakery counter'),
            $heading('The Bakery menu', 'h1'),
            $text('A warm loaf, something flaky, and a good cup of coffee. Find what you’re in the mood for.', 'bagged-lead'),
        ]),
        $group('bagged-section bagged-menu-rail', [
            $rich('<nav aria-label="Menu categories">' . implode(' ', $links) . '</nav>', 'bagged-jump-links'),
        ]),
    ];
    foreach ($bakery['menu'] as $category) {
        $category_intro = [$heading($category['title'])];
        if (isset($category['photo'])) {
            $category_intro[] = $photo($category['photo']);
        }
        $rows = [];
        foreach ($category['items'] as $row) {
            [$name, $price, $description] = $row;
            $details = [];
            if (isset($row[3], $media[$row[3]])) {
                $details[] = $photo($row[3]);
            }
            if (!empty($row[4])) {
                $details[] = $text($row[4], 'bagged-menu-description');
            }
            $item = [$heading($name, 'h3')];
            if ($price !== '') {
                $item[] = $text($price, 'bagged-price');
            }
            $item[] = $text($description, 'bagged-description');
            if ($details) {
                $item[] = $group('bagged-menu-details', $details);
            }
            $rows[] = $group('bagged-menu-item', $item);
        }
        $menu[] = $group('bagged-section bagged-stack bagged-menu-group', [
            $group('bagged-menu-category', $category_intro),
            $group('bagged-menu-list', $rows ?: [$text('Nothing on the counter in this category today.')]),
        ], $category['id']);
    }

    $hours = [];
    foreach ($bakery['visit']['hours'] as [$days, $time]) {
        $hours[] = '<p><strong>' . esc_html($days) . '</strong><br>' . esc_html($time) . '</p>';
    }
    $address = implode('<br>', array_map('esc_html', $bakery['visit']['address']));
    $visit = [
        $group('bagged-section bagged-intro', [
            $eyebrow('Location & hours'),
            $heading('Come by the counter.', 'h1'),
            $text('A loaf to take home, a pastry for the walk, or time to sit with a coffee.', 'bagged-lead'),
        ]),
        $group('bagged-section bagged-visit', [
            $photo($bakery['hero']['photo']),
            $group('bagged-card-grid bagged-visit-grid', [
                $group('bagged-card', [$heading('Location', 'h2'), $rich('<p>' . $address . '</p>')]),
                $group('bagged-card', [$heading('Hours', 'h2'), $rich(implode('', $hours))]),
                $text('Sample hours and address for the fictional bakery.', 'bagged-note'),
            ]),
        ]),
        $group('bagged-section bagged-stack', [
            $heading('From the oven to the counter'),
            $text('The idea is simple: slow-fermented bread, seasonal pastries and a few easy lunch staples. Choose at the counter and take a loaf or a bag of pastries home.'),
            $action('View menu', '/menu/'),
        ]),
    ];
    if ($season) {
        $menu[0]['elements'][] = $action('View the seasonal menu', '/specials/seasonal-menu/', true);
    }
    return ['page-home' => $home, 'page-menu' => $menu, 'page-visit' => $visit];
}
