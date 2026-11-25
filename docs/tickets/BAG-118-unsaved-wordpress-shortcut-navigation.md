# BAG-118 Guide visitors when unsaved native work blocks a WordPress shortcut

## Reproduction

On a disposable Bakery copy in Codex’s in-app browser, open the Home introduction with Inspect, append “Weekend pickup available.” in Elementor and leave Publish enabled. Choose Storefront design in the Bagged sidebar. Bagged shows a loading state and eventually reports “This WordPress screen could not open. Try again.” The edit remains in the original Elementor field. The same shortcut opens successfully after a native Publish. See `.local/editor-native-ui/follow-up/118-01-unsaved-native-text-before-shortcut.jpg` and `118-02-native-shortcut-timeout-kept-editor.jpg`.

[BAG-110](BAG-110-elementor-preview-with-unpublished-changes.md) and [BAG-113](BAG-113-wordpress-block-preview-with-unsaved-changes.md) already use the native saver state before entering customer Preview. WordPress sidebar shortcuts leave the same native editor via a separate route.

## Plan

- Reuse the existing native saver check and themed toast for shortcuts that leave a native editor. The wording should explain how to use native Publish or Save and retry the shortcut. Keep the existing Preview wording.
- Wait for a genuine native save. Check that the correct shortcut opens and the published result still appears in customer Preview. Use visible Bagged Undo and verify the original text and the native field. Cover an unsaved block editor alongside Elementor and a clean shortcut.

## Verification

- On release `61629b39d5d1df8e`, Storefront design gave native Publish guidance in 0.86 seconds and preserved the Home Text Editor field. Customer Preview still gave its separate Publish guidance. After native Publish, the correct Storefront design page opened and the newly saved introduction appeared in Preview. The later Undo mismatch is tracked separately in [BAG-119](BAG-119-undo-text-publish-after-native-shortcut.md). See `118-03` through `118-06`.
- The same release gave native Save guidance in 1.69 seconds for an unsaved About Heading 2. Saving opened the intended native Menus shortcut. The new heading appeared in customer Preview. One visible Undo restored the original heading text and level, and Inspect reopened the original Gutenberg block with Save disabled. See `118-08` through `118-12`.
- The focused regression exercises clean and dirty flows for both native editor types and confirms the workspace drawer closes. All 31 Node tests passed. The packaged route and asset verification passed.

## File-level commit plan

`BAG-118 Record the unsaved WordPress shortcut timeout` owns this ticket, `docs/tickets/README.md`, and `docs/tickets/COMMIT_PLAN.md`. `BAG-118 Protect unsaved edits when changing WordPress screens` owns `playground/guide.mjs`, the navigation regression in `tools/editor-inspect.test.mjs`, and the same ticket records with the validation evidence.
