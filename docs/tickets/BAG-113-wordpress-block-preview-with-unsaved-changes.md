# BAG-113 Preserve unsaved WordPress block edits when opening Preview

In the Bakery About paragraph, choosing Small made WordPress's Save available. Opening customer Preview at that point waited for navigation and showed “This customer page could not open. Try again.” WordPress remained open with Small selected. The same request opened Preview normally after native Save, where the paragraph rendered with the Small style. See `113-01` through `113-04` in `.local/editor-native-ui/follow-up/`.

The pinned block editor checks for unsaved entity records before leaving the page. [BAG-110](BAG-110-elementor-preview-with-unpublished-changes.md) already checks Elementor's equivalent native saver before opening Preview.

## Plan

1. Reuse the existing scoped Preview status request for native WordPress post and new-post screens. Ask the block editor about unsaved records through its own store and keep the response limited to a boolean.
2. Keep the open block and controls in place when WordPress has unsaved changes. Use the shared toast with native Save or Save draft guidance. Close the workspace drawer before the prompt on phones so the editor and its save control stay reachable. Keep the Elementor Publish prompt and normal navigation for saved content.
3. In the Codex in-app browser, verify an existing block edit stays open, saves, renders in Preview, and restores through Bagged Undo. Check a new draft, a clean Elementor editor, and the unchanged Elementor prompt for an unpublished edit.

## Verification

On `8d1d3bdfa9317da1`, selecting Small on the About paragraph and requesting Preview showed the Save prompt promptly and kept the exact native block and changed value open. Native Save produced a 13 px paragraph. Bagged Undo restored 16.96 px in Preview and cleared the Small selection in WordPress. See `113-05` through `113-09`.

The first direct new-page test showed that Bakery identifies its private copy with the fixture marker, while Scratch uses the starter option. The responder now uses both existing markers. On `cad25d03ebfe6887` at 420 × 844 px, opening Preview with an unsaved new title showed the shared toast, closed the drawer and kept the raw title and Save draft control in WordPress. Save draft made the page selectable and readable in the phone Preview. One Bagged Undo removed it from the picker. See `113-10` through `113-13`.

The direct Home in Elementor shortcut loaded the same responder. A clean editor switched to Preview and a pending heading edit still received the original Publish prompt. Native Publish rendered the requested italic heading. See `113-14` and `113-15`. All 27 Node tests passed.

## File-level commit plan

`BAG-113 Record the unsaved block Preview timeout` owns this reproduction and its entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.

`BAG-113 Guide Preview from unsaved WordPress block edits` owns `playground/guide.mjs`, `playground/workspace.mjs`, `wp-content/themes/food-site/inspect-admin.php`, `wp-content/themes/food-site/assets/inspect-admin.js`, the route and responder checks in `tools/editor-inspect.test.mjs`, and this ticket's verification, index, and commit plan.
