# BAG-119 Restore the original text after publishing and opening a native shortcut

## Reproduction

On isolated release `61629b39d5d1df8e`, open the Home introduction through Elementor Inspect. Append “Weekend pickup available.” in the native Text Editor. Request Storefront design and customer Preview while the edit is still pending. Publish in Elementor, then open the saved Storefront design screen and customer Preview. The new sentence is visible. A single Bagged Undo finishes, but the sentence remains in both Preview and the reopened Elementor widget. The one Undo should restore the original introduction.

See `118-03` through `118-06`, `119-01-customer-first-undo-retained-text.jpg`, and `119-02-native-first-undo-retained-text.jpg` under `.local/editor-native-ui/follow-up/`.

## Plan

- Trace the checkpoints before and after native Publish and the clean Customizer route. Compare the original published document, revision metadata, and any changes that arose from opening WordPress controls without an explicit edit.
- Fix the confirmed history boundary. Retain genuine independent edits, explicit browser saves, existing sessions, and the autosave recovery rules. Add a focused regression for the observed checkpoint sequence.
- Reproduce with the corrected release. Verify that one visible Undo restores the original text and that the same Elementor widget opens on the original value. Retest native shortcut navigation and real checkpoint boundaries.

## File-level commit plan

`BAG-119 Record the published text Undo mismatch` owns this ticket, `docs/tickets/README.md`, and `docs/tickets/COMMIT_PLAN.md`. Add the specific implementation and test files after tracing the saved versions.
