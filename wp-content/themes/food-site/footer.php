</main>
<footer class="site-footer">
    <div class="site-width footer-row">
        <div>
            <?php get_template_part('parts/site-brand'); ?>
            <?php if (get_bloginfo('description')) { ?>
                <p<?php echo food_site_inspect_attrs(['kind' => 'identity', 'field' => 'tagline']); ?>><?php bloginfo('description'); ?></p>
            <?php } ?>
        </div>
        <?php if (has_nav_menu('primary')) { ?>
            <nav aria-label="<?php esc_attr_e('Footer navigation', 'food-site'); ?>">
                <?php wp_nav_menu(['theme_location' => 'primary', 'container' => false, 'menu_class' => 'site-nav', 'fallback_cb' => false, 'menu_id' => 'footer-navigation']); ?>
            </nav>
        <?php } ?>
    </div>
</footer>
<?php wp_footer(); ?>
</body>
</html>
