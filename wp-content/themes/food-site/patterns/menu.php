<?php
/**
 * Title: Menu page
 * Slug: food-site/menu
 * Description: Editable dish and drink categories with descriptions and example USD prices.
 * Categories: food-site-pages
 * Block Types: core/post-content
 * Post Types: page
 */
?>
<!-- wp:group {"className":"bagged-page-pattern","layout":{"type":"default"}} -->
<div class="wp-block-group bagged-page-pattern">
<!-- wp:paragraph -->
<p>Introduce your menu in a sentence. Replace the example items and USD prices below with your own.</p>
<!-- /wp:paragraph -->

<?php
$bagged_menu_categories = [
    ['Main dishes', [
        ['Roasted market vegetables', 'Seasonal vegetables with white beans and herbed oil.', 'US$12.00', 'Oven-roasted until golden, served over warm white beans with parsley, lemon and olive oil.'],
        ['Second dish', 'Add a short description guests can scan.', 'US$16.00'],
    ]],
    ['Drinks and sides', [['First item', 'Describe your drink or side.', 'US$4.00'], ['Second item', 'Mention size or serving details.', 'US$5.00']]],
];
foreach ($bagged_menu_categories as $bagged_menu_category) {
    require __DIR__ . '/section-menu-category.php';
}
unset($bagged_menu_categories, $bagged_menu_category);
?>
</div>
<!-- /wp:group -->
