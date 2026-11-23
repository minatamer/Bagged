# BAG-055 Undo saved edits across the WordPress workspace

Add Undo for recent saved WordPress changes, including blocks, Elementor edits, media, site settings, menus and storefront design. Restore the same private site from a previous complete checkpoint. Keep up to four previous versions within the existing 50 MiB budget. Group edits captured in one checkpoint. Ignore identical content so refreshing or manually saving an unchanged copy cannot use up Undo.

Keep history in first-party browser storage with the existing session deadline and revision fencing. Confirm before replacing the active version. Boot and validate the prior version in a separate Playground frame before changing the saved record or replacing the active frame. Failures and competing writes must leave the current site open. Preserve device width and customer view when the page still exists. In WordPress mode reopen the dashboard of the restored copy. Native editors retain their own Undo for unsaved input.

Exercise a saved change in each supported editor category, reload with history, consecutive Undo, a failed or conflicting restore, budget, expiry and legacy saved-copy handling. Verify an Undo changes the actual WordPress state and that the result survives reload.

## File-level commit plan

`BAG-055 Undo saved WordPress changes` owns compact checkpoint export in `tools/workspace.php` and `playground/workspace.mjs`, checkpoint history and atomic restore in `playground/storage.mjs`, prior-version startup and Undo action wiring in `playground/guide.mjs`, Undo control and confirmation markup in `playground/index.html`, the ticket, and related workflow, index and commit-plan entries.

## Local evidence

- Codex browser checks restored the Scratch site title, kept the earlier autosaved draft and reopened the undone version after reload. In Bakery, Undo restored Counter after a native Editorial publish and restored the original Home headline after a real Elementor publish. Two consecutive Undos restored the original attachment title in Media and the original menu name in Menus.
- Created a Bakery draft with native block autosave, confirmed it appeared in WordPress Pages, then undid it. The restored Pages list kept the original Home and omitted the test draft.
- Tested startup migration from a full browser archive to the compact format. A PHP 8.3 ZIP check retained database, uploads and visitor-added plugin files and omitted pinned editor/theme files and generated CSS. The pinned importer rebases URLs when it opens a copy. Checkpoint comparison therefore uses each live copy’s own baseline and checks the exact revision before replacing it.
- A storage fixture covered the four-version limit, unchanged saves, consecutive Undo, stale revisions, Reset, the shared size budget, deadline retention and legacy adoption. The release verifier passed for `880a69b74a4d6dcb`.
