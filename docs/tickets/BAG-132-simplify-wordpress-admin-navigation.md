# BAG-132 Simplify the WordPress demo menu

Bagged uses WordPress Pages for the site and the separate Specials content type for announcements. Standard blog Posts and comment moderation are outside the demo. The demo uses packaged plugins and a single temporary editor. Keep Elementor, Media, Pages, Specials, Appearance, Tools, and Settings available for managing the site and importing or exporting content.

## Plan

1. Hide unused WordPress admin sections and the matching toolbar shortcuts in both starters. Make the toolbar’s New shortcut open a page.
2. Remove the Dashboard widgets that point visitors back to blog posts or comments.
3. Verify the native menu and common editing links in the in-app browser. Keep this a navigation change, leaving content, permissions, and native URLs intact.

## File-level commit plan

`BAG-132 Simplify the WordPress demo menu` owns the demo scope helper and admin navigation hooks in `wp-content/themes/food-site/functions.php`, the helper reuse in `wp-content/themes/food-site/inspect-admin.php`, the admin navigation note in `docs/LOCAL_WORKFLOW.md` and the ticket, index and commit-plan rows.

## Verification

- In the Codex in-app browser, inspected the native menu in a restored Bakery copy and a fresh Scratch copy. Posts, Comments, Plugins, Users and Updates were absent. The toolbar’s New link pointed to a new Page and the Dashboard omitted the blog and comment widgets.
- On the Bakery copy, verified the separate Specials list, the Tools import and export links, and the Site Identity controls. The native Pages list showed Edit with Elementor for Home, Menu and Visit. About used the block editor.
- All 23 focused checks passed.
