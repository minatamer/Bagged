<?php

defined('ABSPATH') || exit;

function food_site_bakery_campaigns(): array {
    return [
        'spring-collection' => ['Spring at the Bakery', 'The first bright bakes of spring', 'Lemon, orange and golden pastry for slow mornings and the first picnics of the year.', 'citrus-morning-bun', 'From the spring counter', [
            ['Citrus Morning Bun', 'A spiral of buttery dough rolled in orange sugar.'], ['Pear & Almond', 'Flaky pastry with ripe pear and toasted almonds.'], ['Filter Coffee', 'A warm cup for the walk around the block.'],
        ], 'On the counter', 'Come early for the best choice of pastries. Bring a box home for the first sunny weekend.'],
        'summer-specials' => ['Summer at the Bakery', 'Take the good stuff outside', 'Cold coffee, rosemary focaccia and easy lunches to take to the park.', 'iced-latte', 'Pack a picnic', [
            ['Iced Latte', 'Espresso and cold milk over ice.'], ['Tomato Focaccia Sandwich', 'Juicy tomato on pillowy house focaccia.'], ['Rosemary Focaccia', 'Olive oil, rosemary and a little flaky salt.'],
        ], 'For a sunny afternoon', 'Pick up lunch and something cold to drink. Focaccia is baked in batches and may sell out.'],
        'fall-collection' => ['Autumn at the Bakery', 'A taste of the fall harvest', 'Orchard pears, deeply browned crusts and the first cups of coffee you want to hold with both hands.', 'pear-and-almond', 'From the autumn counter', [
            ['Pear & Almond', 'A buttery pastry folded around ripe pear and finished with toasted almonds.'], ['Seeded Loaf', 'A nutty, slow-fermented loaf with a seed-crusted top.'], ['Soup of the Day', 'Ask what’s simmering and take a thick slice of sourdough alongside.'],
        ], 'Make a morning of it', 'Stop in for a warm pastry, or take a loaf home for supper. The counter changes as each batch comes out of the oven.'],
        'winter-new-year' => ['Winter at the Bakery', 'Start the year warm', 'A pot of coffee, a flaky croissant and a sturdy loaf for the coldest mornings.', 'filter-coffee', 'Cold-weather favorites', [
            ['Filter Coffee', 'Freshly brewed and ready when the doors open.'], ['Butter Croissant', 'Golden layers and a soft, buttery middle.'], ['Country Sourdough', 'A loaf built for thick toast and bowls of soup.'],
        ], 'Make time for breakfast', 'Check our opening hours before visiting around New Year’s. The first pastry trays go out in the morning.'],
        'christmas' => ['Christmas at the Bakery', 'Gather around the table', 'A box of pastries for Christmas morning and slow-fermented bread for the dishes everyone brings.', 'pear-danish', 'Bring something to share', [
            ['Pear Danish', 'Flaky pastry and tender pear for the breakfast table.'], ['Country Sourdough', 'Crackling crust and a gently tangy crumb for cheese boards and leftovers.'], ['Butter Croissants', 'Rewarm briefly and pass around while the coffee brews.'],
        ], 'Before the holiday', 'Check Visit for opening hours and ask at the counter about collection for larger orders.'],
        'halloween' => ['Halloween at the Bakery', 'Something wickedly delicious', 'Fill a pastry box before the trick-or-treating starts, or take home a loaf to dip into a pot of soup.', 'citrus-morning-bun', 'Treats from the counter', [
            ['Citrus Morning Bun', 'Orange sugar, crisp edges and a soft spiral.'], ['Pear Danish', 'A golden little parcel of orchard pear.'], ['Soup & Sourdough', 'A warm supper to make the walk home worthwhile.'],
        ], 'Stop in before the costumes go on', 'Pastry trays are available while they last. Check opening hours before heading out.'],
        'thanksgiving' => ['Thanksgiving at the Bakery', 'Pull up a chair', 'Bread for the table, focaccia for the kitchen and a pastry box for the morning after.', 'seeded-loaves', 'For the holiday table', [
            ['Seeded Loaf', 'A textured loaf for autumn cheeses and preserves.'], ['Rosemary Focaccia', 'Tear it into pieces and share it while dinner finishes.'], ['Pear & Almond', 'A simple way to make the next morning special.'],
        ], 'Plan your pickup', 'For larger orders, visit the counter ahead of time to talk through quantities and availability.'],
        'black-friday' => ['Black Friday at the Bakery', 'Take a break from the rush', 'Make a stop for good coffee and something warm from the oven before you head back out.', 'butter-croissant', 'The counter favorites', [
            ['Butter Croissant', 'Pick one up warm if you catch the first trays.'], ['Filter Coffee', 'Our house coffee, ready to take with you.'], ['Country Sourdough', 'A loaf for an easy dinner once you’re home.'],
        ], 'Check the specials board', 'See what else is on the counter this week, or ask the team about the day’s availability when you arrive.'],
        'valentines' => ['Valentine’s at the Bakery', 'A good morning for two', 'Share a pair of pastries, a pot of coffee and a quiet start to the day.', 'pear-and-almond', 'Pick a pair', [
            ['Pear & Almond', 'Ripe pear, toasted almonds and crisp pastry.'], ['Butter Croissant', 'Layers to pull apart and share.'], ['Filter Coffee', 'A freshly brewed cup to linger over.'],
        ], 'A seat by the window', 'Drop in during opening hours, or take a pastry box with you if you’re celebrating at home.'],
        'mothers-day' => ['Mother’s Day at the Bakery', 'Bring breakfast to the table', 'A bakery box for the person who taught you to save the good pieces for someone else.', 'pear-danish', 'For the breakfast box', [
            ['Pear Danish', 'A little sweetness, baked until the edges turn golden.'], ['Citrus Morning Bun', 'Orange sugar and crisp, buttery layers.'], ['Country Sourdough', 'Slice thick, toast and serve with butter or jam.'],
        ], 'Come early for the pastry trays', 'Choose your bakes at the counter. For a larger box, ask the team ahead of your visit.'],
        'catering' => ['Catering from the Bakery', 'Feed a table, big or small', 'Put together a bakery spread for a morning meeting, a family lunch or a table full of neighbors.', 'rosemary-focaccia', 'Build your spread', [
            ['Breakfast pastry boxes', 'Mix croissants, citrus buns and seasonal fruit pastries.'], ['Focaccia for sharing', 'Bring rosemary focaccia and sandwiches to a working lunch.'], ['Bread for the table', 'Choose country sourdough and seeded loaves for a group meal.'],
        ], 'Plan your order', 'Tell us the date, headcount, pickup time and any dietary requirements. Come by the counter to discuss what we can bake for your group.'],
        'events' => ['Events at the Bakery', 'Meet us at the counter', 'Small tastings, fresh bakes and a chance to talk about what’s coming out of the oven.', 'country-sourdough', 'What to look out for', [
            ['Saturday tasting table', 'Try a bite of what the team has been working on.'], ['Seasonal counter specials', 'Find limited-run pastries and new flavors as the seasons change.'], ['Bread to take home', 'Ask about the loaves and bring your favorite to the next gathering.'],
        ], 'See what’s coming up', 'Check the Specials page for upcoming tastings and availability. Swing by the counter while we’re open.'],
    ];
}

function food_site_bakery_block(string $name, string $tag, string $content, string $class = '', array $attributes = []): string {
    if ($class !== '') $attributes['className'] = $class;
    $comment = $attributes ? ' ' . wp_json_encode($attributes) : '';
    $default_class = match ($name) { 'group' => 'wp-block-group', 'heading' => 'wp-block-heading', default => '' };
    $classes = trim($default_class . ' ' . $class);
    $html_class = $classes !== '' ? ' class="' . esc_attr($classes) . '"' : '';
    return "<!-- wp:$name$comment -->\n<$tag$html_class>$content</$tag>\n<!-- /wp:$name -->\n";
}

function food_site_bakery_season_menu(array $season): string {
    $group = static fn (string $class, string $content): string =>
        food_site_bakery_block('group', 'div', $content, $class, ['layout' => ['type' => 'default']]);
    $menu = '';
    foreach (['bakery' => 'From the oven', 'drinks' => 'Coffee & drinks'] as $key => $label) {
        $items = food_site_bakery_block('heading', 'h2', esc_html($label));
        foreach ($season[$key] as [$name, $price, $description]) {
            $items .= $group('seasonal-menu-item',
                food_site_bakery_block('heading', 'h3', esc_html($name), '', ['level' => 3])
                . food_site_bakery_block('paragraph', 'p', esc_html($price), 'seasonal-menu-price')
                . food_site_bakery_block('paragraph', 'p', esc_html($description)));
        }
        $menu .= $group('seasonal-menu-section', $items);
    }
    return $group('seasonal-menu', $menu);
}

function food_site_bakery_campaign_content(string $key, array $campaign): string {
    [$kicker, $heading, $intro, $media, $menu_title, $items, $visit_title, $visit] = $campaign;
    $group = static fn (string $class, string $content): string => food_site_bakery_block('group', 'div', $content, $class, ['layout' => ['type' => 'default']]);
    $title = static fn (int $level, string $name): string => food_site_bakery_block('heading', "h$level", esc_html($name), '', $level === 2 ? [] : ['level' => $level]);
    $paragraph = static fn (string $copy, string $class = ''): string => food_site_bakery_block('paragraph', 'p', esc_html($copy), $class);
    $link = static function (string $slug, string $label): string {
        $page = get_page_by_path($slug);
        return $page?->post_status === 'publish' ? '<a href="' . esc_url(get_permalink($page)) . '">' . esc_html($label) . '</a>' : '';
    };
    $photo = '';
    $attachments = get_posts(['post_type' => 'attachment', 'post_status' => 'inherit', 'posts_per_page' => 1,
        'fields' => 'ids', 'meta_key' => '_bagged_fixture_key', 'meta_value' => 'media-' . $media]);
    $image = (int) ($attachments[0] ?? 0);
    if ($image && ($src = wp_get_attachment_image_url($image, 'large'))) {
        $alt = get_post_meta($image, '_wp_attachment_image_alt', true);
        $photo = '<!-- wp:image ' . wp_json_encode(['id' => $image, 'sizeSlug' => 'large', 'linkDestination' => 'none']) . ' -->' .
            '<figure class="wp-block-image size-large"><img src="' . esc_url($src) . '" alt="' . esc_attr($alt) . '" class="wp-image-' . $image . '"/></figure><!-- /wp:image -->';
    }
    $hero = $group('bagged-campaign-intro', $paragraph($kicker, 'bagged-campaign-kicker') . $title(1, $heading) . $paragraph($intro));
    $cards = '';
    foreach ($items as [$name, $copy]) $cards .= $group('bagged-campaign-item', $title(3, $name) . $paragraph($copy));
    $menu = $group('bagged-campaign-menu', $title(2, $menu_title) . $group('bagged-campaign-items', $cards));
    $actions = array_filter([$link('menu', 'Explore the Bakery menu'), $link('visit', 'Plan a visit')]);
    $footer = $title(2, $visit_title) . $paragraph($visit);
    if ($actions) $footer .= food_site_bakery_block('paragraph', 'p', implode(' ', $actions), 'bagged-campaign-links');
    $layout = in_array($key, ['spring-collection', 'summer-specials', 'fall-collection', 'winter-new-year', 'catering'], true) ? 'collection' : 'event';

    return $group("bagged-campaign bagged-campaign--$key bagged-campaign-bakery bagged-campaign-bakery--$layout",
        $group('bagged-campaign-hero' . ($photo === '' ? ' bagged-campaign-hero--text' : ''), $hero . $photo)
        . $menu . $group('bagged-campaign-visit', $footer));
}
