<?php $has_logo = has_custom_logo(); ?>
<div class="site-brand">
    <?php if ($has_logo) { the_custom_logo(); } ?>
    <a class="site-label" href="<?php echo esc_url(home_url('/')); ?>"<?php echo food_site_inspect_attrs(['kind' => 'identity', 'field' => 'title']); ?>>
        <?php if (!$has_logo && food_site_show_site_mark()) { ?><span class="site-mark" aria-hidden="true"></span><?php } ?>
        <?php bloginfo('name'); ?>
    </a>
</div>
