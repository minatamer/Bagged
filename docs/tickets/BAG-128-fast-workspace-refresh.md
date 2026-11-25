# BAG-128 Reopen the saved workspace faster on refresh

On release `9961f4bcd6c5927c`, a disposable saved Bakery copy took 34.2 seconds to reopen in the Codex in-app browser. The editor connected at about 29 seconds, applied the saved archive and packages by 31 seconds, and then showed the workspace. The boot of the browser WordPress runtime is the largest part of the delay.

## Plan

1. Test a private Playground runtime that can survive a refresh of the same tab. Compare against the saved-copy baseline before adopting it.
2. Keep IndexedDB, the original expiry and revision checks as the recovery source. Verify that a missing or obsolete runtime can still open the archive and that separate tabs do not share editing state accidentally.
3. Keep the same customer page or native editor where possible. Keep the loading state accurate and usable when recovery is required.
4. Verify actual refresh timing, saved changes and Undo in the in-app browser. Record both the measured path and its limitations.

## File-level commit plan

`BAG-128 Reopen the saved workspace faster on refresh` owns the refresh hunks in `playground/guide.mjs`, the bundle and pin handling in `tools/package.mjs`, `tools/pinned-archive.mjs`, `tools/restore-runtime.mjs`, `tools/wordpress-versions.json` and `tools/wordpress.mjs`, the bundled driver and configuration in `tools/workspace-restore-{config,sqlite}.php`, the archive hooks in `tools/release-inputs.mjs` and `tools/workspace.php`, `tools/refresh.test.mjs`, the release verifier, the local workflow, and the ticket, index and plan rows. Earlier branding and Undo work in shared files belongs to BAG-126 and BAG-127.

## Approach

The SharedWorker experiment reinstalled WordPress after a same-tab refresh and took 34.4 seconds. A PHP-only boot connected in about a second. The bundled prototype loaded the saved Bakery copy in 13.0 seconds. Package only the pinned core and driver, generate runtime auth salts locally, and use the existing Playground importer for saved files and URLs. The generated SQLite drop-in stays out of new checkpoints so the standard runtime can still open them.

## Verification

- On packaged release `47ae6116a6090de0`, a saved Bakery from the previous release reopened in 16.6 seconds. A second refresh with an edited copy returned to native General Settings in 13.1 seconds and retained Undo history. The menu still showed the saved US$9.25 price. Undo restored US$8.50 and kept Menu selected.
- A saved Scratch copy reopened its WordPress Dashboard in 21.2 seconds at a 390 px viewport. The real loading phases and responsive workspace were visible, and the completed page had no horizontal overflow.
- All 20 focused refresh, Undo, and Inspect checks passed. These cover cleaning up a failed bundled frame, the standard fallback, cancellation, the same native route, and Undo revision fencing. The packaged verifier passed across both starters and 130 release files. A restore still starts a PHP runtime. Initial demo startup and archived Undo recovery still use the standard Playground boot.
