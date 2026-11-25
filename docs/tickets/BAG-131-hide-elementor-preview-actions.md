# BAG-131 Keep customer preview in the Bagged workspace

Elementor offers a duplicate preview action plus a separate View Page action in its Save Options menu. Bagged already opens the active document, applies pending edits, and uses the private customer's WordPress route.

## Plan

1. Hide both Elementor actions and remove the former eye-button relay. Keep the editing canvas and native save actions.
2. Verify Bagged Preview from a pending Elementor edit, and confirm the Elementor buttons are gone from the toolbar and Save Options.

## File-level commit plan

`BAG-131 Keep customer preview in the Bagged workspace` owns the related Elementor action overrides and relay removal in `wp-content/themes/food-site/inspect-admin.php`, `assets/inspect-admin.js` and `playground/guide.mjs`, the focused assertion in `tools/editor-inspect.test.mjs`, the native editing paragraph in `docs/LOCAL_WORKFLOW.md` and the ticket, BAG-129 cross-reference, index and commit-plan records.

## Verification

- On local release `938fd87163e9be99`, the Bakery Elementor Utilities and Save Options menus omitted the preview and View Page actions. Save Options retained Save Draft and Save as Template, and the native Publish button remained available.
- Edited the Menu heading and clicked Bagged's Preview my site. Menu was selected and showed the edit. The Scratch Elementor canvas and native Publish controls also loaded.
