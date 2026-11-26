# BAG-140 Save Elementor changes without pressing Publish

## Finding

Bagged observes Elementor’s dirty and saving flags and checkpoints WordPress changes. It only asks Elementor to update the actual document when the guest explicitly clicks Bagged Save or Preview. Elementor 4.4.1 schedules its `document/save/auto` action, writes a personal revision for published pages and deliberately keeps `editor.isChanged` true. The canvas shows the typed edit while the customer route still serves the saved document. A shorter `AUTOSAVE_INTERVAL` therefore still leaves **Editor changes pending** after typing. The pinned `document/save/update` command can save the actual document with an explicit status. [Elementor autosave and published view](https://elementor.com/help/changes-dont-appear-online/)

## Plan and acceptance

1. In the admitted browser workspace only, wait for a pause in native Elementor interaction and call the existing status-preserving native save. Share the operation with Bagged Save and Preview. Do not overlap native requests or automatically change visibility or schedule. Auto-drafts become drafts, existing drafts stay drafts, and edits to already published pages update the private storefront. Block editor and Settings keep their existing behavior.
2. Report saving, success and a recoverable failure to Bagged. Leave edits open on failure and retain manual Save. Let the existing checkpoint path handle the persisted edit and Undo. Keep same-document navigation and focus intact.
3. Verify with a real edit to a published Elementor widget and no Publish or Bagged Save click. Capture the pending state and settled state, customer preview, refresh recovery and Undo. Verify that Scratch draft content stays a draft. Add coverage for automatic scheduling, failed saves and preserving status.

## File-level commit plan

`BAG-140 Autosave native Elementor document changes` owns the autosave hunks in `assets/inspect-admin.js`, `playground/guide.mjs` and `tools/editor-inspect.test.mjs`, plus this ticket and workflow/checklist updates.

## Verification

Verified the reproduced pending state, then used a real Menu Heading edit on the candidate. The customer page updated and Bagged checkpointed the edit without clicking native Publish or Bagged Save. The edit survived refresh and one Undo restored the original heading. Scratch’s new Elementor document stayed a draft. [Browser evidence](../validation/BAG-140-141-elementor-evidence.md)
