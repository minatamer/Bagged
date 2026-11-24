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
<!-- wp:group {"className":"bagged-pattern-card bagged-menu-group","layout":{"type":"default"}} -->
<div class="wp-block-group bagged-pattern-card bagged-menu-group">
<!-- wp:heading -->
<h2 class="wp-block-heading"><?php echo esc_html($category[0]); ?></h2>
<!-- /wp:heading -->

<?php foreach ($category[1] as $row) {
    [$item, $description, $price] = $row;
?>
<!-- wp:group {"className":"bagged-menu-item","layout":{"type":"default"}} -->
<div class="wp-block-group bagged-menu-item">
<!-- wp:heading {"level":3} -->
<h3 class="wp-block-heading"><?php echo esc_html($item); ?></h3>
<!-- /wp:heading -->

<!-- wp:paragraph {"className":"bagged-price"} -->
<p class="bagged-price"><?php echo esc_html($price); ?></p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"className":"bagged-description"} -->
<p class="bagged-description"><?php echo esc_html($description); ?></p>
<!-- /wp:paragraph -->

<!-- wp:group {"className":"bagged-menu-details","layout":{"type":"default"}} -->
<div class="wp-block-group bagged-menu-details">
<!-- wp:paragraph {"className":"bagged-menu-description"} -->
<p class="bagged-menu-description"><?php echo esc_html($row[3] ?? ''); ?></p>
<!-- /wp:paragraph -->
</div>
<!-- /wp:group -->
</div>
<!-- /wp:group -->
<?php } ?>
</div>
<!-- /wp:group -->
