<?php if (has_custom_logo()) {
    the_custom_logo();
} else { ?>
    <a class="site-label" href="<?php echo esc_url(home_url('/')); ?>"<?php echo food_site_inspect_attrs(['kind' => 'identity', 'field' => 'title']); ?>>
        <?php if (!food_site_is_scratch()) { ?><span class="site-mark" aria-hidden="true"></span><?php } ?>
        <?php bloginfo('name'); ?>
    </a>
<?php } ?>
