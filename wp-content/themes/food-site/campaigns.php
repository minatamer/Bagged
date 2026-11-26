<?php

defined('ABSPATH') || exit;

function food_site_campaigns(): array {
    return [
        'valentines' => ['Valentine’s dinner', 'Make it a date', 'Plan your Valentine’s service', 'Add the evening’s menu, dates and seating times.', 'Set the mood', 'Describe the dishes, pairings or dessert you’re offering for two.'],
        'mothers-day' => ['Mother’s Day brunch', 'A table for Mum', 'Plan brunch together', 'Add your brunch hours, group sizes and any dietary options.', 'From the brunch menu', 'Share a few dishes and any family-style options guests can expect.'],
        'spring-collection' => ['Spring collection', 'Fresh from the spring market', 'When to visit', 'Add the dates, service hours and any patio opening details.', 'What’s in season', 'Introduce a few spring ingredients and the dishes or drinks they inspire.'],
        'summer-specials' => ['Summer specials', 'Summer on the menu', 'Find your summer table', 'Add your patio hours, summer dates and wet-weather plan.', 'In season', 'Feature your cold drinks, seasonal produce or a summer sharing plate.'],
        'fall-collection' => ['Fall collection', 'A taste of the fall harvest', 'When to find the fall menu', 'Add your service dates, hours and availability for limited batches.', 'From the harvest', 'Feature seasonal produce, warm drinks or a favorite bake for cooler days.'],
        'halloween' => ['Halloween special', 'Something wickedly delicious', 'Join the Halloween service', 'Add the event time, age guidance and any costume details.', 'On the spooky menu', 'Share the limited-run dishes and drinks guests can order.'],
        'thanksgiving' => ['Thanksgiving menu', 'Pull up a chair', 'Plan your Thanksgiving meal', 'Add your service date, collection times or booking cutoff.', 'What’s on the table', 'List the meal options, sides and dietary information.'],
        'black-friday' => ['Black Friday offer', 'A little extra at the counter', 'Find the offer details', 'State the offer window, availability and any terms in plain language.', 'The offer', 'Add the qualifying items and exact USD prices once they’re confirmed.'],
        'christmas' => ['Christmas menu', 'Gather around the table', 'Plan your Christmas visit', 'Add your holiday hours, seating times and collection deadlines.', 'A festive menu', 'Introduce your seasonal dishes, desserts and any group options.'],
        'winter-new-year' => ['Winter and New Year special', 'A warm start to the year', 'Plan a winter visit', 'Add winter opening hours and any New Year’s seating or event times.', 'Good things for cold nights', 'Describe your winter menu, celebratory dishes or drinks.'],
    ];
}

function food_site_campaign_content(string $key, array $campaign): string {
    [, $headline, $details, $when, $menu, $offer] = array_map('esc_html', $campaign);
    $class = 'bagged-campaign bagged-campaign--' . $key;
    return '<!-- wp:group {"className":"' . $class . '"} -->' .
        '<div class="wp-block-group ' . $class . '">' .
        '<!-- wp:heading --><h2 class="wp-block-heading">' . $headline . '</h2><!-- /wp:heading -->' .
        '<!-- wp:paragraph --><p>' . $offer . '</p><!-- /wp:paragraph -->' .
        '<!-- wp:heading {"level":3} --><h3 class="wp-block-heading">' . $menu . '</h3><!-- /wp:heading -->' .
        '<!-- wp:list --><ul class="wp-block-list"><!-- wp:list-item --><li>Add a featured dish or offer.</li><!-- /wp:list-item -->' .
        '<!-- wp:list-item --><li>Add an option for guests with dietary needs.</li><!-- /wp:list-item --></ul><!-- /wp:list -->' .
        '<!-- wp:heading {"level":3} --><h3 class="wp-block-heading">' . $details . '</h3><!-- /wp:heading -->' .
        '<!-- wp:paragraph --><p>' . $when . '</p><!-- /wp:paragraph -->' .
        '<!-- wp:paragraph --><p>Add the contact or reservation details guests should use.</p><!-- /wp:paragraph -->' .
        '</div><!-- /wp:group -->';
}

add_action('init', static function (): void {
    register_block_pattern_category('bagged-seasons', ['label' => __('Restaurant campaigns', 'food-site')]);
    foreach (food_site_campaigns() as $key => $campaign) {
        register_block_pattern('food-site/' . $key, [
            'title' => $campaign[0], 'categories' => ['bagged-seasons'],
            'content' => food_site_campaign_content($key, $campaign),
        ]);
    }
});

add_action('enqueue_block_assets', static function (): void {
    $path = '/assets/campaigns.css';
    wp_enqueue_style('food-site-campaigns', get_theme_file_uri($path), [], (string) filemtime(get_theme_file_path($path)));
});
