# BAG-118 Guide visitors when unsaved native work blocks a WordPress shortcut

## Reproduction

On a disposable Bakery copy in Codex’s in-app browser, open the Home introduction with Inspect, append “Weekend pickup available.” in Elementor and leave Publish enabled. Choose Storefront design in the Bagged sidebar. Bagged shows a loading state and eventually reports “This WordPress screen could not open. Try again.” The edit remains in the original Elementor field. The same shortcut opens successfully after a native Publish. See `.local/editor-native-ui/follow-up/118-01-unsaved-native-text-before-shortcut.jpg` and `118-02-native-shortcut-timeout-kept-editor.jpg`.

[BAG-110](BAG-110-elementor-preview-with-unpublished-changes.md) and [BAG-113](BAG-113-wordpress-block-preview-with-unsaved-changes.md) already use the native saver state before entering customer Preview. WordPress sidebar shortcuts leave the same native editor via a separate route.

## Plan

- Reuse the existing native saver check and themed toast for shortcuts that leave a native editor. The wording should explain how to use native Publish or Save and retry the shortcut. Keep the existing Preview wording.
- Wait for a genuine native save. Check that the correct shortcut opens and the published result still appears in customer Preview. Use visible Bagged Undo and verify the original text and the native field. Cover an unsaved block editor alongside Elementor and a clean shortcut.

## File-level commit plan

`BAG-118 Record the unsaved WordPress shortcut timeout` owns this ticket, `docs/tickets/README.md`, and `docs/tickets/COMMIT_PLAN.md`. `BAG-118 Protect unsaved edits when changing WordPress screens` owns `playground/guide.mjs`, a focused navigation regression, and the same ticket records with the validation evidence.
