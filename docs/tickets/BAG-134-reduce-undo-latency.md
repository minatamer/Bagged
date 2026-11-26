# BAG-134 Reduce Undo latency in the open workspace

**Status** Fixed and locally verified. [Manual retest checklist](../validation/BAG-134-135-manual-checklist.md)

## Reproduction

The November 26 browser run restored the Bakery Menu heading in 8.36 seconds. On release `0159499fca1aee6e`, reopening the saved Bakery, editing the Menu heading in Elementor, returning to Preview and pressing Undo reproduced a slower path. At 19.37 seconds the original view was still showing the edited heading and the toast reported that a replacement was opening. The original heading eventually returned on Menu.

The in-place SQLite route only accepts checkpoints from the current Playground site URL with matching archive files. Refresh can put an older checkpoint on a different Playground scope. Uploads can also require the complete archive. On the baseline, Undo's replacement route used the standard Playground install. Compatible restores requested page and revision data in a separate PHP call after SQLite verified the restored revision.

## Plan

1. Use the existing pinned restore bundle for compact Undo replacements, with a bounded attempt and the existing standard retry on failure. Skip the bundle if it already failed during refresh or Undo in that workspace. Leave the visible editor or preview in place until a verified replacement is ready. Keep legacy archives on the standard route.
2. On a clean editor, check the browser revision before Undo and use the restore path's live fingerprint check to detect late writes. Capture the latest edit first when the editor reports a new save. Have verified in-place restores return the restored page list, editor destination metadata and revision in the same PHP response. Keep the archive compatibility checks, browser-storage commit, and rollback on a competing save. Use a fresh request when a replacement starts or restored settings change what WordPress bootstraps.
3. Open a replacement directly on the selected customer page when possible. Verify the selected page and actual loaded destination before omitting a second navigation. Keep Inspect's new session token and native post existence checks on their current paths.
4. Run focused fast path, fallback and conflict checks. Exercise actual SQLite and media fallback. Time native Menu edit → Preview → Undo in Codex, including after refresh, and capture the restored content, selected page, and completion feedback.

## Acceptance

- A same-runtime restore returns verified content state without a follow-up PHP state request.
- A compact replacement tries the pinned bundle when available, skips a known failed bundle, and falls back cleanly. If neither path works, the current copy remains available.
- The previous text returns in the selected view, unrelated edits survive, and the browser still saves the new history position. Mismatched revisions cannot silently overwrite parallel saves.
- Document measured browser results, including both the fallback bound observed on the baseline and any remaining restore delay. Screenshots show the active view and restored text.

## File-level commit plan

`BAG-134 Speed up Undo in the current workspace` owns `playground/guide.mjs`, `playground/workspace.mjs`, `tools/workspace.php`, `tools/workspace-undo.php`, `tools/editor-autosave.test.mjs`, `tools/refresh.test.mjs`, the Undo hunks in `tools/verify-editor.mjs`, the Undo note in `docs/LOCAL_WORKFLOW.md`, and this ticket, index and commit-plan entries.

## Verification

- On candidate `afaa80172d651582`, the Codex in-app Bakery editor saved a new Elementor Menu heading. Undo returned the original heading on the same page, showed **Change undone**, and kept the same Playground scope. The observed time from confirmation to completion was **3.94 seconds**. The original test measured **8.36 seconds**.
- Reloading the saved copy changed the Playground scope. Undo restored the original Menu heading and kept Menu selected. A second post-refresh run applied a sourdough price and layout edit, refreshed the browser, then used Undo. The old Menu and **US$8.50** returned in **18.49 seconds** on the replacement path. The baseline was still pending at **19.37 seconds**, so the retest confirms the result and shows the replacement remains slower than in-place Undo.
- The final changes also skip an already-failed bundle. The focused tests cover starting the pinned bundle, standard fallback, skipping a known failed bundle, cancellation, current page reuse, fresh state on a bootstrap change, and rollback on a browser revision conflict.
- Both native WordPress regressions passed. They exercise the verified SQLite state and actual render, including existing and unavailable post metadata, a competing fingerprint, and full archive fallback for changed media files.
- All 49 Node tests passed. The release verifier passed for final package `79e7dcb7817869d4`.
- Desktop proof is in **Bagged - fix evidence**, screenshots 01–03. Timing and before/after recordings are in the ignored local QA directory `.local/qa-undo-media/`.
