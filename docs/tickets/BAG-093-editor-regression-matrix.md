# BAG-093 Automate the WordPress editor regression matrix

Verify both starters with disposable copies. Exercise Bagged’s shortcuts, the WordPress state behind them, and the customer preview before and after changes. Keep the owner’s browser copy out of the run.

## Test matrix

| Area | Changes and checks |
| --- | --- |
| Workspace | Preview, WordPress, each sidebar shortcut, phone and tablet widths, Inspect, Save, Undo, Replay Tour, Reset and reload |
| Identity | Name, tagline, logo, and site icon. Keep the text name visible with a custom logo in header and footer |
| Content | Create a draft and a native autosave, create Catering and Events from the restaurant kit, edit and publish a page, insert a primary navigation item, upload media, and publish a Special |
| Elementor | Change the Bakery homepage headline and a menu item's USD price through native document saves. Open the About block editor and check its edited story |
| Design | Homepage selection, layout, palette, fonts, and header style. Check that storefront links and unrelated content survive |
| Optional tools | Owner handoff content, reviewed public-site import, and Ask Bagged’s guide, proposal, approval and launch-check paths |
| Recovery | Native save or autosave, then a browser checkpoint without Bagged Save. Compare content after reload and Undo. Exercise temporary errors, write conflicts and the fixed deadline |

Native settings such as the Customizer, Menus and Reading require their own Publish or Save action. The browser checkpoint should pick up those committed changes. An editor’s in-progress buffer and the last completed browser checkpoint are separate states.

## Execution and evidence

### Follow-up validation plan

- Capture the baseline and each changed checkpoint. For each edit, reload the prior SQLite state from its archive and compare the WordPress fingerprint and previous storefront output. Reload the edited checkpoint and verify the new fingerprint before continuing. Keep the full Playground restore cases for the database and uploads together.
- Render authenticated Inspect previews and follow the targets emitted by the theme through the real workspace bridge. Cover site identity, homepage, navigation, storefront design, native blocks and the Bakery’s Elementor widgets. Verify the destination and the admin highlight assets. Exercise the live Inspect controls and highlight where the in-app browser permits interaction.
- Test browser autosave and Undo against real test archives using Bagged’s IndexedDB transaction functions, including reloading the current revision and walking history in the same order as the recorded edits.

### Repeat the tests

1. Run `npm run verify:editor` after provisioning the local WordPress files and packaging the release. To run one starter, use `node tools/verify-editor.mjs bakery` or `node tools/verify-editor.mjs scratch`.
2. The command prints a `.local/editor-regression-*` output directory. It holds the preview HTML for each edit and rollback, plus the real checkpoint ZIPs and a manifest for each starter.
3. From the repo, run `node tools/editor-browser-qa.mjs <output-directory>`. Open the loopback URL it prints in the Codex in-app browser and verify each starter. The test page uses IndexedDB at its own origin and clears the test record at the end.

### Initial validation

| Check | Local evidence |
| --- | --- |
| Native writes | 15 Bakery cases and 11 scratch cases. Each produced a changed fingerprint, a valid ZIP containing the saved database, and a rendered preview. The media checkpoint contained the uploaded image. A WordPress block autosave created a recoverable revision. |
| Restore and Undo | Imported two archived versions per starter with the Playground importer and checked the previous logo and site title. In the in-app browser, an Ask Bagged edit in each starter survived a reload, and the Undo button restored the original preview. |
| Sidebar and Preview | Opened every Bakery sidebar editor shortcut. Verified Elementor Home and Menu after fixing [BAG-096](BAG-096-elementor-shortcut-loading.md). Checked Full, Tablet and Phone, Inspect entry, owner handoff, and the tour and reset confirmations. |
| Assistant | A live Codex request resolved both clauses of one synthetic name-and-layout prompt. The browser fixtures exercised review, approval, preview, restore and Undo. The suite also tested read-only edit guidance and launch review result handling. |
| Export and migration | Verified the handoff ZIP contains the published page in WordPress WXR. Applied structured test data through the real import bridge and checked that the menu appeared as a private draft. |

### Follow-up validation

- The native matrix reloads the previous SQLite database from the saved archive for each case, verifies its WordPress fingerprint and storefront, then reloads the edited database. Both starters also retain the separate Playground importer tests for the full archive.
- The browser matrix passed all 15 Bakery and 11 Scratch cases through Bagged’s actual IndexedDB storage functions. It reopened each edit, restored the previous archive byte for byte, rejected stale Undo requests, and confirmed that Undo keeps the session deadline.
- Authenticated Inspect tests verify the focus routes for site identity, navigation items, storefront design, scratch onboarding, native content blocks, and the Bakery’s Elementor title, photo and menu price. Representative editor pages load the real highlight script. A live palette Inspect shortcut opened the native Customizer and visibly highlighted the palette control.
- Saved a title and tagline through the standalone WordPress General Settings UI in a disposable copy. Verified the save notice, both field values, and the public storefront output. Inserted the Catering pattern in the native block editor, saved it as a draft, and opened its private preview.

Screenshots from the in-app browser are under `.local/editor-qa-run/`. The `previews/` subdirectory contains 34 WordPress storefront renders covering each scripted case, both baselines and recovery checks. The numbered files include the live Inspect highlight, the native settings save and storefront, and the browser Undo matrices. `contact-sheet.jpg` shows the initial comparison.

The in-app browser could open nested WordPress screens and change a Customizer selection, but blocked the storefront element click and the nested Publish click. Site-content Inspect was verified through rendered targets and native editor routes. The full visible Undo workflow was exercised once per starter, and the browser storage suite covers rollback after every scripted edit. Controls outside the documented demo matrix remain outside this run. The import check uses a local fixture, and the launch check uses test findings.

## File-level commit plan

`BAG-093 Automate the WordPress editor regression matrix` owns `tools/verify-editor.mjs`, `tools/editor-regression.php`, `tools/editor-browser-qa.mjs`, `tools/editor-browser-storage.mjs`, the `verify:editor` package script, and this ticket's index and plan entries. Generated evidence stays in `.local/`.
