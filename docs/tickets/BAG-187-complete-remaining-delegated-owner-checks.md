# BAG-187 · Complete the remaining delegated owner checks

Follow-up to [BAG-160](BAG-160-run-complete-owner-acceptance.md) and [BAG-182](BAG-182-complete-delegated-browser-acceptance.md). Use the Codex in-app browser, the default port 46235, and disposable WordPress content. Capture screenshots and downloads in an ignored local evidence directory. Record exact entry points, outcomes, and any gap between fixture and live behavior. Fix verified defects and replay the affected interaction.

| Ticket | Acceptance | Status |
| --- | --- | --- |
| [BAG-188](BAG-188-verify-scratch-startup-and-tour.md) | Fresh Scratch startup, cancellation and first-tour finish, Skip and Escape | Verified |
| [BAG-189](BAG-189-verify-sidebar-and-native-identity.md) | Scratch and Bakery sidebar routes, guide controls, native upload, alt text and shared identity | Verified. The owner confirmed direct native upload, closing the remaining browser check. |
| [BAG-190](BAG-190-verify-save-undo-and-compact-controls.md) | Autosave, explicit Save, refresh, scoped Undo, and tablet and phone workspace controls | Fixed and verified |
| [BAG-191](BAG-191-verify-export-options-and-handoff.md) | PDF selection, exclusions and cancellation, handoff routes and actual ZIP contents | Verified |
| [BAG-192](BAG-192-verify-import-and-disposable-reset.md) | Import validation, cancellation and draft creation, then safe Reset | Fixed and verified |

First checkpoint: record a fresh Scratch startup and its first-tour outcome. Keep the Scratch copy for identity, save, responsive and export checks. Verify a fresh Bakery separately. Record the first specific blocker and the next distinct action. Stop retrying the same failure after one meaningful correction and continue independent checks.

Local baseline: release `5e06db14ce94cabb` in normal Codex mode on `46235`. The previous QA copy was identifiable as Saffron Dock. The new Scratch run used disposable Pastini QA 187 content. Evidence is under `.local/bag187-qa-20261202/`.

The final package is `50b43204afda78b4` and responds in normal Codex mode on the default port. All 50 focused editor, migration and replacement tests passed. The isolated Scratch WordPress regression passed on the import-fix build and the final live browser verified the corrected guide and draft-resume behavior. Temporary downloads and screenshots stayed in the ignored evidence directory.
