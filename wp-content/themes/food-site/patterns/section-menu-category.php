<?php
/**
 * Title: Menu category section
 * Slug: food-site/section-menu-category
 * Description: An editable category and two example dishes priced in USD.
 * Categories: food-site-sections
 */
$category = $bagged_menu_category ?? ['Menu category', [
    ['First dish', 'Describe the ingredients and preparation.', 'US$12.00'],
    ['Second dish', 'Add a short description guests can scan.', 'US$16.00'],
]];
?>
<!-- wp:group {"className":"bagged-pattern-card","layout":{"type":"default"}} -->
<div class="wp-block-group bagged-pattern-card">
<!-- wp:heading -->
<h2 class="wp-block-heading"><?php echo esc_html($category[0]); ?></h2>
<!-- /wp:heading -->

<!-- wp:table {"hasFixedLayout":true} -->
<figure class="wp-block-table"><table class="has-fixed-layout"><thead><tr><th>Item</th><th>Price in USD</th></tr></thead><tbody><?php foreach ($category[1] as [$item, $description, $price]) { ?><tr><td><strong><?php echo esc_html($item); ?></strong><br><?php echo esc_html($description); ?></td><td><?php echo esc_html($price); ?></td></tr><?php } ?></tbody></table></figure>
<!-- /wp:table -->
</div>
<!-- /wp:group -->
