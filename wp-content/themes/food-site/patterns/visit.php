<?php
/**
 * Title: Visit page
 * Slug: food-site/visit
 * Description: A practical visitor page for address, opening hours and arrival guidance.
 * Categories: food-site-pages
 * Block Types: core/post-content
 * Post Types: page
 */
?>
<!-- wp:group {"className":"bagged-page-pattern","layout":{"type":"default"}} -->
<div class="wp-block-group bagged-page-pattern">
<!-- wp:paragraph -->
<p>Give visitors the essentials for planning a trip to your restaurant.</p>
<!-- /wp:paragraph -->

<?php require __DIR__ . '/section-visit-details.php'; ?>

<!-- wp:heading -->
<h2 class="wp-block-heading">Before you arrive</h2>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p>Add the details that help guests prepare, such as parking, step-free access or whether they should book.</p>
<!-- /wp:paragraph -->

<?php require __DIR__ . '/section-call-to-action.php'; ?>
</div>
<!-- /wp:group -->
