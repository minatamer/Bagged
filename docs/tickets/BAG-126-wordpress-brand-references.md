# BAG-126 Use the WordPress mark where it clarifies the interface

The demo startup screen repeats the platform name in the label, heading and status. Keep the name where it identifies the platform or tells people which editor opens. Nearby copy should explain what the user can do or what is happening.

## Plan

1. Reuse the existing WordPress mark at text size on the landing, demo label, editor switches and branded assistant actions. Let the tour highlight the branded editor switch. Keep the visible name and treat the mark as decorative. Use the surrounding text color across light and blue surfaces.
2. Review startup, tour, preview, assistant, save, Undo and handoff copy for repetition. Keep setup progress, status messages and recovery choices intact. Leave native editor branding and assistant-generated copy under their existing ownership.
3. Package the shared styling and authored-text helper. Check the landing, startup and editor controls in the Codex in-app browser at desktop and phone widths and run the packaged release verifier.

## File-level commit plan

`BAG-126 Pair WordPress references with the official mark` owns `landing/index.html`, `landing/landing.css`, `landing/wordpress-reference.css`, `playground/index.html`, `playground/guide.css`, `playground/guide.mjs`, `playground/wordpress-reference.mjs`, `playground/workspace-tour.mjs`, `playground/assistant.mjs`, `playground/migration.mjs`, `playground/launch-check.mjs`, `tools/release-inputs.mjs`, `tools/editor-inspect.test.mjs`, the authored copy in `wp-content/themes/food-site/{index,design,restaurant-starter}.php`, and the ticket, index and commit plan entries.

## Verification

- In the Codex in-app browser, checked the inline landing mark at 360 and 1366 px. Verified that the single WordPress demo mark remained visible while the Bakery loaded on a phone and the scratch site started on desktop. Observed pending and partial progress during a saved-copy restore and exercised Cancel from the loading panel.
- Switched from customer Preview to the editor and back at 320 px. The WordPress mark appeared with the editor action and returned when Preview reopened. Checked that the tour highlights the single branded sidebar control and that the local assistant introduction shows one branded mention at 320 px.
- Release `47b60471a6187901` passed packaged verification for the landing, eight Bakery pages, both starter Blueprints and fallbacks, and all 129 packaged files. All 18 focused editor and assistant tests passed.
