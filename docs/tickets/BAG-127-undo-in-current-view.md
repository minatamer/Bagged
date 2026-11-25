# BAG-127 Undo saved changes in the current view

[BAG-114](BAG-114-trace-intermittent-native-undo.md#timed-browser-trace) measured 36.45 seconds for a restore. Starting the replacement WordPress instance accounted for 33.63 seconds. The full-screen loader obscures the editor, and a successful Undo in WordPress mode opens the dashboard.

## Plan

1. Keep the current screen visible and show progress in the existing toast. Preserve the current Preview page, Inspect mode, width, or native editor destination when the restored content supports it. Open Pages if Undo removes the entry currently being edited.
2. Restore a compatible checkpoint in the running instance when it changes only the database. Verify the current revision, archive origin, database and unchanged files before using this path. Keep the existing verified background restore for uploads, older archives and incompatible checkpoints.
3. Retain confirmation, expiry and storage revision checks. Refuse to leave an editor with detected unsaved changes. If saving the new history position fails, restore the prior runtime state or report the recovery problem.
4. Test compatible text and settings changes, media fallback, consecutive Undo, storage conflicts and exact native routes. Verify the visible pending state, restored content and timing in the Codex in-app browser.

## File-level commit plan

`BAG-127 Keep Undo in the current WordPress view` owns the Undo hunks in `playground/guide.mjs`, the runtime restore and destination helpers in `playground/workspace.mjs`, the PHP bridge in `tools/workspace.php` and `tools/workspace-undo.php`, its archive entry in `tools/release-inputs.mjs`, regressions in `tools/editor-autosave.test.mjs` and `tools/verify-editor.mjs`, `docs/LOCAL_WORKFLOW.md`, and this ticket, index and plan rows. Earlier branding changes in shared files belong to BAG-126.

## Verification

- In a disposable Codex in-app Bakery copy, applied a reviewed price and layout change using the local test fixture. Undo from desktop General Settings returned on the exact same URL in 4.3 seconds. On a 390 px phone viewport, Undo from the Menu took 9.6 seconds and restored US$8.50 while preserving Inspect mode. The editor or preview stayed visible while the toast was pending.
- On final release `9961f4bcd6c5927c`, an in-place Undo between two newly saved edits restored Editorial from Market in the same WordPress instance and Storefront design section. The completion toast arrived in 7.1 seconds and the native control showed the restored layout by 10.7 seconds. An older checkpoint after a reload took 36.4 seconds on the background restore. The Customizer stayed visible while it ran, and the replacement returned to Storefront design with Counter selected. The full restore remains necessary for incompatible archives, including uploads that change the saved files.
- All 17 focused Undo and Inspect tests and the packaged release verification passed. The tests cover revision conflict rollback, current-route navigation, and the bounded retry when the fallback runtime cannot start.
- The native WordPress regression passed in both Bakery and Scratch. It exercised the actual SQLite restore for settings, storefront design, and Bakery Elementor and block content. Compatible restores took 2.1–4.3 seconds before browser redraw. The tests also confirmed that uploads stay on the complete-archive path and that a fingerprint mismatch leaves the edited database intact.
