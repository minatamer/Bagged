<?php
$has_logo = has_custom_logo();
$reference_home = food_site_reference_home_url();
?>
<div class="site-brand">
    <?php if ($has_logo && $reference_home) {
        $logo = new WP_HTML_Tag_Processor(get_custom_logo());
        if ($logo->next_tag(['tag_name' => 'A', 'class_name' => 'custom-logo-link'])) $logo->set_attribute('href', $reference_home);
        echo $logo->get_updated_html();
    } elseif ($has_logo) {
        the_custom_logo();
    } ?>
    <a class="site-label" href="<?php echo esc_url($reference_home ?? home_url('/')); ?>"<?php echo food_site_inspect_attrs(['kind' => 'identity', 'field' => 'title']); ?>>
        <?php if (!$has_logo && food_site_show_site_mark()) { ?><span class="site-mark" aria-hidden="true"></span><?php } ?>
        <?php bloginfo('name'); ?>
    </a>
</div>
