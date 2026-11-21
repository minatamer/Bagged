<?php

/**
 * Reviewed Elementor Free layouts. Every heading, image, menu field and
 * action becomes an individual native widget that the editor can select.
 */

function bagged_bakery_documents(array $bakery, array $media): array {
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
    $photo = static fn (string $key): array => $widget('image', [
        'image' => ['id' => $media[$key], 'url' => wp_get_attachment_url($media[$key])],
        'image_size' => 'full',
    ], 'bagged-photo');

    $home = [
        $group('bagged-section bagged-hero', [
            $group('bagged-hero-copy', [
                $eyebrow('Bread, pastries & coffee'),
                $heading($bakery['hero']['headline'], 'h1'),
                $text($bakery['hero']['subheading'], 'bagged-lead'),
                $group('bagged-action-row', [
                    $action('View menu', '/menu/'), $action('Plan a visit', '/visit/', true),
                ]),
            ]),
            $photo($bakery['hero']['photo']),
        ]),
        $group('bagged-section bagged-stack', [
            $heading('Bakery favourites'),
            $group('bagged-card-grid', [
                $group('bagged-card', [
                    $heading('Country Sourdough', 'h3'),
                    $text('A boldly baked sourdough with a crisp crust and a soft, open crumb.'),
                ]),
                $group('bagged-card', [
                    $heading('Citrus Morning Bun', 'h3'),
                    $text('Flaky layers wound around orange zest and sugar.'),
                ]),
                $group('bagged-card', [
                    $heading('Rosemary Focaccia', 'h3'),
                    $text('A thick, soft slice with olive oil, rosemary and flaky salt.'),
                ]),
            ]),
            $action('See the full menu', '/menu/', true),
        ]),
        $group('bagged-section bagged-stack bagged-callout', [
            $eyebrow('Small batches'),
            $heading('Something seasonal at the counter.'),
            $text('See the latest bakery specials and weekend notes.'),
            $action('See specials', '/specials/'),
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
    $menu = [$group('bagged-section bagged-intro', [
        $eyebrow('At the counter'),
        $heading('Menu', 'h1'),
        $text('Bread by the loaf, pastries for the walk home, and something for lunch. Prices are examples in USD.', 'bagged-lead'),
        $rich('<p>' . implode(' ', $links) . '</p>', 'bagged-jump-links'),
    ])];
    foreach ($bakery['menu'] as $category) {
        $rows = [$heading($category['title'])];
        foreach ($category['items'] as [$name, $price, $description]) {
            $item = [$heading($name, 'h3')];
            if ($price !== '') {
                $item[] = $text($price, 'bagged-price');
            }
            $item[] = $text($description, 'bagged-description');
            $rows[] = $group('bagged-menu-item', $item);
        }
        $menu[] = $group('bagged-section bagged-stack bagged-menu-group', $rows, $category['id']);
    }

    $hours = [];
    foreach ($bakery['visit']['hours'] as [$days, $time]) {
        $hours[] = '<p><strong>' . esc_html($days) . '</strong><br>' . esc_html($time) . '</p>';
    }
    $address = implode('<br>', array_map('esc_html', $bakery['visit']['address']));
    $visit = [
        $group('bagged-section bagged-intro', [
            $eyebrow('Location & hours'),
            $heading('Visit the bakery', 'h1'),
            $text('Get to know the counter. The address and hours below are fictional examples.', 'bagged-lead'),
        ]),
        $group('bagged-section bagged-stack bagged-card-grid bagged-visit-grid', [
            $group('bagged-card', [$heading('Example location', 'h2'), $rich('<p>' . $address . '</p>')]),
            $group('bagged-card', [$heading('Example hours', 'h2'), $rich(implode('', $hours))]),
        ]),
        $group('bagged-section bagged-stack', [
            $heading('From the oven to the counter'),
            $text('The idea is simple: slow-fermented bread, seasonal pastries and a few easy lunch staples. Choose at the counter and take a loaf or a bag of pastries home.'),
            $action('View menu', '/menu/'),
        ]),
    ];
    return ['page-home' => $home, 'page-menu' => $menu, 'page-visit' => $visit];
}
