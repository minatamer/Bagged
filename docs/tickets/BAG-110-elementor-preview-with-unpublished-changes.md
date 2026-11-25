# BAG-110 Keep Preview usable when Elementor has unpublished changes

In the Bakery Home Image widget, opening Style → CSS Filters can enable native Publish even before changing a slider. With that edit pending, Bagged's Preview command spun before reporting “This customer page could not open. Try again.” A retry produced the same error. The WordPress frame remained on the same Elementor document. Native Publish cleared the pending state and Preview immediately opened the same Home page. See `110-01-preview-timeout-with-native-publish-enabled.jpg` and `110-02-preview-opens-after-native-publish.jpg` in `.local/editor-native-ui/follow-up/`.

The pinned Elementor editor registers a `beforeunload` check against its saver status. Bagged currently asks Playground to navigate away without checking that status. Preserve the native guard and surface an immediate, actionable message in the workspace when Preview would interrupt an unpublished edit.

## Plan

1. Ask the active, embedded Elementor editor whether its native saver has changes before switching to Bagged Preview. Use the known Playground origin and the current framed document. Return only the native status through the request's message port.
2. Keep the editor and the current widget open when Elementor reports pending changes. Reuse Bagged's toast and point to native Publish. Open Preview normally after Publish and when a different editor or no supported responder is active.
3. In the Codex in-app browser, change a native Elementor field, request Preview before saving, verify the toast and the unchanged native field, then Publish and verify the intended customer change. Use visible Bagged Undo and verify the native value and Preview both return to baseline. Check that a clean Elementor page and a WordPress block edit can still open Preview directly.

## Verification

On release `7bc71f41387b0166`, Inspect opened the exact Visit heading in Elementor. Setting Line Height to 76 px and requesting Preview showed “Publish your changes first” in under a second in the test run. The same field stayed at 76 and native Publish remained available. Once Publish finished, Preview displayed 76 px and cleared the toast. One Bagged Undo restored approximately 52.06 px in Preview and the empty native Line Height field. The clean Elementor editor opened Preview directly. Screenshots `110-03` through `110-07` show the baseline, prompt, published view, and restore.

Saving the native About paragraph as Regular Italic still opened customer Preview directly after WordPress reported “Page updated.” Preview rendered the expected italic type. All 26 Node tests passed, including the new Playground route and native responder checks.

## File-level commit plan

`BAG-110 Record the unpublished Elementor Preview block` owns this reproduction and plan and the matching rows in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.

`BAG-110 Guide Preview from unpublished Elementor changes` owns the Preview action in `playground/guide.mjs`, Elementor route recognition in `playground/workspace.mjs`, the native status responder in `wp-content/themes/food-site/inspect-admin.php` and `wp-content/themes/food-site/assets/inspect-admin.js`, the route and responder checks in `tools/editor-inspect.test.mjs`, and the ticket validation, index, and commit plan.
