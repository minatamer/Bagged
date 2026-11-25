# BAG-119 Restore the original text after publishing and opening a native shortcut

## Reproduction

On isolated release `61629b39d5d1df8e`, open the Home introduction through Elementor Inspect. Append “Weekend pickup available.” in the native Text Editor. Request Storefront design and customer Preview while the edit is still pending. Publish in Elementor, then open the saved Storefront design screen and customer Preview. The new sentence is visible. A single Bagged Undo finishes, but the sentence remains in both Preview and the reopened Elementor widget. The one Undo should restore the original introduction.

See `118-03` through `118-06`, `119-01-customer-first-undo-retained-text.jpg`, and `119-02-native-first-undo-retained-text.jpg` under `.local/editor-native-ui/follow-up/`.

## Plan

- Trace the checkpoints before and after native Publish and the clean Customizer route. Compare the original published document, revision metadata, and any changes that arose from opening WordPress controls without an explicit edit.
- Fix the confirmed history boundary. Retain genuine independent edits, explicit browser saves, existing sessions, and the autosave recovery rules. Add a focused regression for the observed checkpoint sequence.
- Reproduce with the corrected release. Verify that one visible Undo restores the original text and that the same Elementor widget opens on the original value. Retest native shortcut navigation and real checkpoint boundaries.

## Checkpoint trace

The native autosave and Publish grouped correctly. Draft revision 34 was consumed and the published Elementor document changed once. A clean Customizer visit then produced another automatic checkpoint even though the published document, metadata, and drafts stayed identical. The new checkpoint changed only `widget_categories`, `widget_rss`, and `widget_text`. WordPress replaced each empty setting with an empty instance at index 1 plus its `_multiwidget` marker. Undo selected the archive immediately before that initialization, which already held the visitor’s published text.

Normalize those three exact empty placeholders in the fingerprint when a sidebar does not reference the instance. Keep all widget content, assigned widget instances, and sidebar assignments in the fingerprint. Leave WordPress’s option data and existing saved archives intact.

## Verification

On isolated release `e3c6ba45a8179d07`, the native Text Editor autosaved the changed introduction while Publish was still available. Native Publish completed, and the untouched WordPress Customizer opened with Counter still selected. The customer Preview showed the published sentence. One visible Bagged Undo restored the entire original introduction, kept the neighboring headline, and consumed the only Undo step. Inspect reopened the same Elementor widget and both its native field and its canvas showed the original copy.

The native WordPress regression confirmed that the three empty unassigned placeholders preserve the complete fingerprint and Undo metadata. It also confirmed that real widget content and removal of an empty widget assigned to a sidebar change the fingerprint. Release verification and the 31 Node tests passed. See `119-06` through `119-10` and `119-clean-customizer-options-trace.txt` under `.local/editor-native-ui/follow-up/`.

## File-level commit plan

`BAG-119 Record the published text Undo mismatch` owns this ticket, `docs/tickets/README.md`, and `docs/tickets/COMMIT_PLAN.md`. `BAG-119 Keep empty Customizer setup out of Undo history` owns `tools/workspace.php`, `tools/verify-editor.mjs`, and the same ticket records with verification.
