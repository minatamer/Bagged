# BAG-113 Preserve unsaved WordPress block edits when opening Preview

In the Bakery About paragraph, choosing Small made WordPress's Save available. Opening customer Preview at that point waited for navigation and showed “This customer page could not open. Try again.” WordPress remained open with Small selected. The same request opened Preview normally after native Save, where the paragraph rendered with the Small style. See `113-01` through `113-04` in `.local/editor-native-ui/follow-up/`.

The pinned block editor checks for unsaved entity records before leaving the page. [BAG-110](BAG-110-elementor-preview-with-unpublished-changes.md) already checks Elementor's equivalent native saver before opening Preview.

## Plan

1. Reuse the existing scoped Preview status request for native WordPress post and new-post screens. Ask the block editor about unsaved records through its own store and keep the response limited to a boolean.
2. Keep the open block and controls in place when WordPress has unsaved changes. Use the shared toast with native Save or Save draft guidance. Keep the Elementor Publish prompt and normal navigation for saved content.
3. In the Codex in-app browser, verify an existing block edit stays open, saves, renders in Preview, and restores through Bagged Undo. Check a new draft, a clean Elementor editor, and the unchanged Elementor prompt for an unpublished edit.

## File-level commit plan

`BAG-113 Record the unsaved block Preview timeout` owns this reproduction and its entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.

`BAG-113 Guide Preview from unsaved WordPress block edits` owns `playground/guide.mjs`, `playground/workspace.mjs`, `wp-content/themes/food-site/inspect-admin.php`, `wp-content/themes/food-site/assets/inspect-admin.js`, the route and responder checks in `tools/editor-inspect.test.mjs`, and this ticket's verification, index, and commit plan.
