# BAG-130 Keep the Angie installer out of the demo editor

Elementor's optional Angie add-on opens its installer automatically on some editor visits. The same dialog can open from the toolbar, Custom Widget prompt, or Page Audit. The installer failure in the Bakery workspace comes from this add-on.

## Plan

1. Disable the auto-show setting and exclude the package that mounts the installer in the Bakery and Scratch editors.
2. Remove the editor's Angie installer shortcuts. Check that normal widgets and the Bagged assistant remain available.

## File-level commit plan

`BAG-130 Hide Elementor's Angie installer in the demo` owns the Angie hooks in `wp-content/themes/food-site/inspect-admin.php`, the Angie toolbar and prompt changes in `assets/inspect-admin.{js,css}`, the focused assertion in `tools/editor-inspect.test.mjs` and the ticket, index and commit-plan records.

## Verification

- In the Codex in-app browser, opened Elementor in a restored Bakery copy and a fresh Scratch page. The Angie installer script was absent from both editor documents. The widget canvas and Ask Bagged were available.
- The Scratch copy needed one Playground startup retry before opening. The installer check ran in the connected editor.
- All 23 focused checks and the packaged release verifier passed.
