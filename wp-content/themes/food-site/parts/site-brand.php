<?php if (has_custom_logo()) {
    the_custom_logo();
} else { ?>
    <a class="site-label" href="<?php echo esc_url(home_url('/')); ?>">
        <span class="site-mark" aria-hidden="true"></span>
        <?php bloginfo('name'); ?>
    </a>
<?php } ?>
