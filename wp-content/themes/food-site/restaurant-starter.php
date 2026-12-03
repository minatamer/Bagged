<?php

defined('ABSPATH') || exit;

require_once __DIR__ . '/campaigns.php';

function food_site_starter_templates(): array {
    return [
        'home' => __('Home', 'food-site'),
        'menu' => __('Menu', 'food-site'),
        'about' => __('About', 'food-site'),
        'visit' => __('Visit', 'food-site'),
        'catering' => __('Catering', 'food-site'),
        'events' => __('Events', 'food-site'),
    ] + array_map(static fn (array $campaign): string => $campaign[0], food_site_campaigns());
}

function food_site_starter_existing_page(string $key, string $title): ?WP_Post {
    if ($key === 'home') {
        $front_page_id = (int) get_option('page_on_front');
        $front_page = $front_page_id ? get_post($front_page_id) : null;
        if ($front_page && $front_page->post_type === 'page') {
            return $front_page;
        }
    }

    $pages = [
        'post_type' => 'page',
        'post_status' => ['publish', 'draft', 'pending', 'future', 'private', 'trash'],
        'posts_per_page' => 1,
        'no_found_rows' => true,
    ];
    $owned = get_posts($pages + ['meta_query' => [
        'relation' => 'OR',
        ['key' => '_bagged_starter_pattern', 'value' => $key],
        ['key' => '_bagged_fixture_key', 'value' => 'page-' . $key],
    ]]);
    return $owned[0] ?? get_page_by_path($key, OBJECT, ['page'])
        ?? (get_posts($pages + ['title' => $title])[0] ?? null);
}

function food_site_starter_selection(string $mode, array $requested, bool $seasonal = false): array {
    $keys = array_keys($seasonal ? food_site_campaigns() : food_site_starter_templates());
    if ($mode === 'core' && !$seasonal) {
        return array_slice($keys, 0, 4);
    }
    if ($mode !== 'selected') {
        return [];
    }
    return array_values(array_filter($keys, static fn (string $key): bool => in_array($key, $requested, true)));
}

function food_site_starter_publishes_here(): bool {
    return defined('BAGGED_WORKSPACE_ORIGIN') && food_site_is_demo_workspace() && current_user_can('publish_pages');
}

function food_site_starter_can_add_draft(WP_Post $post, string $key): bool {
    return $post->post_status === 'draft' && get_post_meta($post->ID, '_bagged_starter_pattern', true) === $key
        && current_user_can('edit_post', $post->ID);
}

function food_site_starter_prepare(array $keys, bool $publish = false): array {
    $templates = food_site_starter_templates();
    $patterns = WP_Block_Patterns_Registry::get_instance();
    $result = $publish ? ['added' => 0, 'existing' => 0, 'failed' => 0] : ['created' => 0, 'existing' => 0, 'failed' => 0];

    foreach ($keys as $key) {
        $title = $templates[$key];
        $pattern = $patterns->get_registered('food-site/' . $key);
        $existing = food_site_starter_existing_page($key, $title);
        if ($existing) {
            if (!$publish || !food_site_starter_can_add_draft($existing, $key)) {
                ++$result['existing'];
                continue;
            }
            $changes = ['ID' => $existing->ID, 'post_status' => 'publish'];
            $campaign = food_site_campaigns()[$key] ?? null;
            if ($campaign && !empty($pattern['content']) &&
                trim($existing->post_content) === trim(food_site_campaign_content($key, $campaign))) {
                $changes['post_content'] = $pattern['content'];
            }
            $updated = wp_update_post(wp_slash($changes), true);
            ++$result[is_wp_error($updated) || !$updated ? 'failed' : 'added'];
            continue;
        }

        if (empty($pattern['content'])) {
            ++$result['failed'];
            continue;
        }

        $post_id = wp_insert_post(wp_slash([
            'post_type' => 'page',
            'post_status' => $publish ? 'publish' : 'draft',
            'post_title' => $title,
            'post_content' => $pattern['content'],
            'meta_input' => ['_bagged_starter_pattern' => $key],
        ]), true);
        ++$result[is_wp_error($post_id) || !$post_id ? 'failed' : ($publish ? 'added' : 'created')];
    }

    return $result;
}

function food_site_starter_url(bool $seasonal = false): string {
    $url = admin_url('themes.php?page=bagged-restaurant-starter');
    return $seasonal ? add_query_arg('section', 'seasonal', $url) : $url;
}

add_action('admin_menu', static function (): void {
    $screen = add_theme_page(
        __('Restaurant page templates', 'food-site'),
        __('Restaurant page templates', 'food-site'),
        'edit_theme_options',
        'bagged-restaurant-starter',
        'food_site_starter_screen'
    );
    add_action('admin_enqueue_scripts', static function (string $hook) use ($screen): void {
        if ($hook === $screen) {
            $path = '/assets/restaurant-starter.css';
            wp_enqueue_style('food-site-starter', get_theme_file_uri($path), [], (string) filemtime(get_theme_file_path($path)));
        }
    });
});

add_action('admin_post_food_site_prepare_restaurant', static function (): void {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        wp_die(esc_html__('Send the starter form from WordPress.', 'food-site'), '', ['response' => 405]);
    }
    if (!current_user_can('edit_theme_options') || !current_user_can('edit_pages')) {
        wp_die(esc_html__('You do not have permission to prepare restaurant drafts.', 'food-site'), '', ['response' => 403]);
    }
    check_admin_referer('food_site_prepare_restaurant', 'food_site_setup_nonce');

    $mode = isset($_POST['prepare_mode']) && is_string($_POST['prepare_mode']) ? wp_unslash($_POST['prepare_mode']) : '';
    $requested = isset($_POST['restaurant_pages']) && is_array($_POST['restaurant_pages']) ? wp_unslash($_POST['restaurant_pages']) : [];
    $seasonal = ($_POST['starter_section'] ?? '') === 'seasonal';
    $keys = food_site_starter_selection($mode, $requested, $seasonal);
    $result = $keys ? food_site_starter_prepare($keys, food_site_starter_publishes_here()) : ['selection' => 'empty'];
    wp_safe_redirect(add_query_arg($result, food_site_starter_url($seasonal)), 303);
    exit;
});

function food_site_starter_notices(bool $seasonal): void {
    if (($_GET['selection'] ?? null) === 'empty') {
        echo '<div class="notice notice-warning"><p>' . ($seasonal
            ? esc_html__('Select at least one seasonal template.', 'food-site')
            : esc_html__('Select at least one page, or use the four core pages button.', 'food-site')) . '</p></div>';
        return;
    }

    $messages = [
        'added' => ['success', __('Pages added to your demo: %d. Find them under Published pages in Preview.', 'food-site')],
        'created' => ['success', __('Drafts created: %d.', 'food-site')],
        'existing' => ['info', __('Existing pages kept: %d.', 'food-site')],
        'failed' => ['error', __('Drafts that could not be created: %d. Try again to prepare any missing pages.', 'food-site')],
    ];
    foreach ($messages as $key => [$type, $message]) {
        $count = isset($_GET[$key]) && is_string($_GET[$key]) ? (int) $_GET[$key] : 0;
        if ($count > 0 && $count <= count(food_site_starter_templates())) {
            printf('<div class="notice notice-%s"><p>%s</p></div>', esc_attr($type), esc_html(sprintf($message, $count)));
        }
    }
}

function food_site_has_published_pages(): bool {
    return (bool) get_pages(['post_status' => 'publish', 'hierarchical' => false, 'number' => 1]);
}

function food_site_workspace_setup_links(): array {
    $reading = food_site_has_published_pages()
        ? admin_url('options-reading.php?bagged_focus=homepage')
        : admin_url('edit.php?post_type=page&bagged_focus=homepage-setup');

    $primary_id = (int) (get_nav_menu_locations()['primary'] ?? 0);
    if ($primary_id && wp_get_nav_menu_object($primary_id)) {
        $navigation = add_query_arg(['menu' => $primary_id, 'bagged_focus' => 'header-links'], admin_url('nav-menus.php'));
    } elseif (wp_get_nav_menus(['number' => 1])) {
        $navigation = admin_url('nav-menus.php?action=locations&bagged_focus=header-location');
    } else {
        $navigation = admin_url('nav-menus.php?menu=0&bagged_focus=header-create');
    }

    $links = ['reading' => $reading, 'navigation' => $navigation];
    foreach (['header' => 'referenceHeaderMenu', 'footer' => 'referenceFooterMenu'] as $location => $key) {
        $id = food_site_reference_menu_id($location);
        if (!$id) continue;
        $links[$key] = add_query_arg(['menu' => $id, 'bagged_focus' => 'reference-' . $location . '-links'], admin_url('nav-menus.php'));
    }
    $links['navigation'] = $links['referenceHeaderMenu'] ?? $navigation;
    return $links;
}

add_action('admin_notices', static function (): void {
    if (!food_site_is_demo_workspace()) return;

    $screen = get_current_screen();
    $task = food_site_inspect_admin_query('bagged_focus');
    $message = '';
    $link = '';
    if ($task === 'homepage-setup' && $screen?->id === 'edit-page' && current_user_can('manage_options')) {
        $drafts = get_posts(['post_type' => 'page', 'post_status' => ['draft', 'pending'], 'numberposts' => 1, 'fields' => 'ids']);
        $message = $drafts
            ? __('Your homepage must be a published page. Open a draft below and publish it, then return to Set your homepage.', 'food-site')
            : __('Your homepage must be a published page. Create and publish a page first, then return to Set your homepage.', 'food-site');
        if (!$drafts) $link = admin_url('post-new.php?post_type=page');
    } elseif ($task === 'homepage' && $screen?->id === 'options-reading' && current_user_can('manage_options')) {
        $message = __('Choose A static page, then select the published page you want visitors to see first.', 'food-site');
    } elseif ($screen?->id === 'nav-menus' && current_user_can('edit_theme_options')) {
        $reference_menu = match ($task) {
            'reference-header-links' => 'header',
            'reference-footer-links' => 'footer',
            default => '',
        };
        $reference_id = $reference_menu ? food_site_reference_menu_id($reference_menu) : 0;
        if ($reference_id && $reference_id === (int) food_site_inspect_admin_query('menu')) {
            printf('<div class="notice notice-info" id="bagged-setup-guidance"><p>%s</p></div>', esc_html__(
                'Edit the names and order of the imported links here. Save Menu updates this menu in your Bagged preview.', 'food-site'
            ));
            return;
        }
        $message = match ($task) {
            'header-links' => __('This menu supplies the links in your website header. Add published pages, edit their labels, or drag them into the order you want.', 'food-site'),
            'header-location' => __('Choose the menu that should appear in your website header under Primary navigation. You can then edit its links.', 'food-site'),
            'header-create' => __('Name and create a menu for your header. Assign it to Primary navigation, then add and arrange links.', 'food-site'),
            default => '',
        };
        if ($message && !food_site_has_published_pages()) {
            $message .= ' ' . __('Publish a page to add it as a link. You can also add Custom Links after creating a menu.', 'food-site');
            $link = admin_url('post-new.php?post_type=page');
        }
    }
    if (!$message) return;

    printf('<div class="notice notice-info" id="bagged-setup-guidance"><p>%s</p>', esc_html($message));
    if ($link) printf('<p><a href="%s">%s</a></p>', esc_url($link), esc_html__('Create a page', 'food-site'));
    echo '</div>';
});

function food_site_starter_screen(): void {
    if (!current_user_can('edit_theme_options') || !current_user_can('edit_pages')) {
        wp_die(esc_html__('You do not have permission to prepare restaurant drafts.', 'food-site'), '', ['response' => 403]);
    }

    $seasonal = ($_GET['section'] ?? '') === 'seasonal';
    $publish = food_site_starter_publishes_here();
    $templates = food_site_starter_templates();
    $campaigns = array_intersect_key($templates, food_site_campaigns());
    $collections = array_intersect_key($campaigns, array_flip(['spring-collection', 'summer-specials', 'fall-collection', 'winter-new-year']));
    $groups = $seasonal ? [
        [__('Seasonal collections', 'food-site'), $collections],
        [__('Holidays and events', 'food-site'), array_diff_key($campaigns, $collections)],
    ] : [
        [__('Restaurant pages', 'food-site'), array_diff_key($templates, $campaigns)],
        [__('Seasonal campaigns', 'food-site'), $campaigns],
    ];
    $setup = food_site_workspace_setup_links();
    $steps = [
        [__('Set your site name', 'food-site'), admin_url('options-general.php?bagged_focus=site-title'), __('Update the name shown across your site.', 'food-site')],
        [__('Style your storefront', 'food-site'), admin_url('customize.php?autofocus%5Bsection%5D=bagged_storefront'), __('Choose the layout, palette, type and header appearance.', 'food-site')],
        [__('Edit and publish your pages', 'food-site'), admin_url('edit.php?post_type=page'), __('Open a draft in the block editor and replace its starter content.', 'food-site')],
        [__('Add your photos', 'food-site'), admin_url('upload.php'), __('Upload images to your Media Library or select them from an Image block.', 'food-site')],
        [__('Set your homepage', 'food-site'), $setup['reading'], __('Choose a published page to show at the front of your site.', 'food-site')],
        [__('Edit header links', 'food-site'), $setup['navigation'], __('Add published pages to a menu and assign it to Primary navigation.', 'food-site')],
        [__('View your site', 'food-site'), home_url('/'), __('Use the site link to check published pages. Preview unpublished drafts from the editor.', 'food-site')],
    ];
    ?>
    <div class="wrap food-site-starter">
        <h1><?php echo $seasonal ? esc_html__('Seasonal templates', 'food-site') : esc_html__('Restaurant page templates', 'food-site'); ?></h1>
        <p class="food-site-starter-intro"><?php echo $publish
            ? esc_html__('Choose templates to add to your private demo. Edit them in WordPress or see them under Published pages in Preview.', 'food-site')
            : esc_html__('Choose templates to save as drafts. Edit them in WordPress before publishing.', 'food-site'); ?></p>
        <?php food_site_starter_notices($seasonal); ?>

        <section class="food-site-starter-panel" aria-labelledby="food-site-starter-pages">
            <h2 id="food-site-starter-pages"><?php echo $publish ? esc_html__('Choose pages to add', 'food-site') : esc_html__('Prepare page drafts', 'food-site'); ?></h2>
            <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
                <input type="hidden" name="action" value="food_site_prepare_restaurant">
                <?php if ($seasonal) : ?><input type="hidden" name="starter_section" value="seasonal"><?php endif; ?>
                <?php wp_nonce_field('food_site_prepare_restaurant', 'food_site_setup_nonce'); ?>
                <fieldset>
                    <legend><?php echo $seasonal
                        ? esc_html__('Choose the templates you want to use.', 'food-site')
                        : esc_html__('Choose pages one by one, or prepare Home, Menu, About and Visit together.', 'food-site'); ?></legend>
                    <?php
                    foreach ($groups as [$label, $group_pages]) :
                        echo '<h3>' . esc_html($label) . '</h3>';
                        ?>
                    <div class="food-site-starter-options">
                    <?php foreach ($group_pages as $key => $title) :
                        $existing = food_site_starter_existing_page($key, $title);
                        $add_draft = $publish && $existing && food_site_starter_can_add_draft($existing, $key);
                        $edit_link = $existing ? get_edit_post_link($existing->ID, 'raw') : '';
                        $status = $existing ? get_post_status_object($existing->post_status) : null;
                        ?>
                        <div class="food-site-starter-option">
                            <label>
                                <input type="checkbox" name="restaurant_pages[]" value="<?php echo esc_attr($key); ?>" <?php disabled($existing && !$add_draft); ?>>
                                <?php echo esc_html($title); ?>
                            </label>
                            <?php if ($edit_link) : ?>
                                <a href="<?php echo esc_url($edit_link); ?>" aria-label="<?php echo esc_attr(sprintf(__('Edit existing %s page', 'food-site'), $title)); ?>"><?php echo esc_html($status->label ?? __('Existing page', 'food-site')); ?></a>
                            <?php elseif ($existing) : ?>
                                <span><?php echo esc_html($status->label ?? __('Existing page', 'food-site')); ?></span>
                            <?php endif; ?>
                        </div>
                    <?php endforeach; ?>
                    </div>
                    <?php endforeach; ?>
                </fieldset>
                <div class="food-site-starter-actions">
                    <button type="submit" class="button button-primary" name="prepare_mode" value="selected"><?php echo $publish ? esc_html__('Add selected pages', 'food-site') : esc_html__('Create selected drafts', 'food-site'); ?></button>
                    <?php if (!$seasonal) : ?>
                        <button type="submit" class="button" name="prepare_mode" value="core"><?php echo $publish ? esc_html__('Add the four core pages', 'food-site') : esc_html__('Prepare the four core pages', 'food-site'); ?></button>
                    <?php endif; ?>
                </div>
            </form>
        </section>

        <?php if (!$seasonal) : ?>
        <section class="food-site-starter-panel" aria-labelledby="food-site-starter-next">
            <h2 id="food-site-starter-next"><?php esc_html_e('Make the site yours', 'food-site'); ?></h2>
            <ol class="food-site-starter-steps">
                <?php foreach ($steps as [$name, $url, $detail]) : ?>
                    <li><a href="<?php echo esc_url($url); ?>"><?php echo esc_html($name); ?></a><p><?php echo esc_html($detail); ?></p></li>
                <?php endforeach; ?>
            </ol>
        </section>
        <?php endif; ?>
    </div>
    <?php
}
