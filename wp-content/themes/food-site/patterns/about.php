<?php
/**
 * Title: About page
 * Slug: food-site/about
 * Description: A business story with an editable photo and a section for what makes the restaurant distinctive.
 * Categories: food-site-pages
 * Block Types: core/post-content
 * Post Types: page
 */
?>
<!-- wp:group {"className":"bagged-page-pattern","layout":{"type":"default"}} -->
<div class="wp-block-group bagged-page-pattern">
<!-- wp:paragraph -->
<p>Tell visitors who you are, what you make and what made you want to open your doors.</p>
<!-- /wp:paragraph -->

<?php require __DIR__ . '/section-photo-story.php'; ?>

<!-- wp:heading -->
<h2 class="wp-block-heading">What makes us different</h2>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p>Share a detail about your ingredients, your approach to service or a tradition your guests should know about.</p>
<!-- /wp:paragraph -->
</div>
<!-- /wp:group -->
