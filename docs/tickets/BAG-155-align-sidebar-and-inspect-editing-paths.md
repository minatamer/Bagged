# BAG-155 — Align sidebar and Inspect editing paths

- **Status** Shared identity, setup routes and Bakery editor switching are implemented. [Remaining manual checks](../validation/BAG-151-155-manual-checklist.md#bag-155-sidebar-inspect-and-shared-edits) · [Editor path audit](../validation/BAG-155-editor-path-audit.md)
- **Depends on** [BAG-150](BAG-150-align-workspace-sidebar-destinations.md) and [BAG-151](BAG-151-guide-workspace-sidebar-in-native-editors.md)

The Scratch owner test exposed confusion between Site Icon and the storefront logo. A native reproduction also exposed stale logo and favicon values in Elementor after an Elementor save followed by a WordPress replacement. Exercise both launch paths and each native control that edits the same saved value, using the actual storefront and the reopened editor as evidence.

## Acceptance

- On both starters, compare site title, tagline, logo, and site icon through WordPress and Elementor Site Identity. Change each in both directions. Include a separate logo and favicon, replacement, removal, revisions with prior stale kit data, and an Elementor tab opened before a WordPress change. Verify intended publish behavior, the current editor value after reopening, header and footer branding, and the WordPress site favicon. Changing an unrelated field in an earlier editor session should preserve a newer saved identity value.
- Check WordPress and Elementor Page Settings for shared post title, publishing status, featured image, and excerpt on a document that offers each control. Check field focus and frontend output. Use the heading widget, page hero, and Media Library as separate controls for a comparison. Verify that a named Bakery shortcut opens the current body editor if the page's editor has changed. Keep the original named fixture separate from the currently assigned homepage.
- Cover empty and draft-only Scratch, a published homepage, first menu, unassigned and assigned menus, and exact menu-item focus. Test compact menu disclosure and individual links with pointer, keyboard, and phone touch. Verify the shared Primary menu in both header and footer. Verify homepage layout on supported starter markup and explain its availability when the selected home page uses a plain layout.
- Exercise each row in the audit on Bakery and Scratch where exposed. Save through one path, read through the other and Preview, refresh, then Undo to the expected earlier value. Verify controls that only navigate leave the saved checkpoint intact. Confirm focus, sidebar selection, pending-edits handling and recovery on desktop and phone. Check Elementor Canvas pages in the editor and customer preview so owners can tell when a page layout hides the global header/footer.

## File-level plan

- `BAG-155 Align Inspect routes and sync shared site identity` covers `playground/index.html` and `playground/workspace.mjs`, the Inspect-only hunks in `playground/guide.mjs` and `tools/workspace.php`, and the `functions.php`, `header.php`, and `assets/inspect-preview.js` changes in `wp-content/themes/food-site`.
- Stage the matching BAG-155 hunks in `tools/editor-inspect.test.mjs` and `tools/verify-editor.mjs`, this ticket, the audit record, BAG-155 queue and plan rows, and the BAG-155 cross-reference and logo retest in the BAG-150 records. Keep the existing BAG-150 shortcut corrections and optional BAG-154 maintenance in their own commits.
- `BAG-155 Open Bakery shortcuts in the current editor` stages the live editor field and route hunks in `tools/workspace.php` and `playground/workspace.mjs`, the matching guide hunks in `playground/guide.mjs`, `editor-tours.php` and `assets/editor-tours.js`, the focused regression checks and the updated browser checklists.
