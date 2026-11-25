# BAG-129 Sync native edits with customer preview and browser Save

[BAG-131](BAG-131-hide-elementor-preview-actions.md) makes the Bagged sidebar and phone header the entry points for customer preview from Elementor.

## Findings

- The Elementor canvas renders the active document while it is being edited. Elementor's eye button can first save a revision, then opens WordPress's nonce-based revision preview in another tab.
- Bagged's preview uses the private site's normal permalink for published pages and an authenticated draft link for unpublished pages. It was reusing the previously selected page and rejecting unsaved native edits after already showing its opening banner.
- Browser recovery and native editor persistence are different steps. Elementor revision autosave can preserve the edit without updating the storefront. The Save button was re-enabled whenever a workspace operation ended, even when the browser snapshot was current.

## Plan

1. Keep the Elementor editing canvas and make its eye button open the same customer preview as the Bagged sidebar.
2. On Preview or Save, finish pending Elementor and WordPress block editor changes using their native save actions. Keep existing visibility. New pages save as drafts and explicit visibility changes stay in the native editor.
3. Preview the document just edited when it is available in the workspace and keep capacity to navigate or retry on a failure. Show the existing preview loader only for an actual navigation.
4. Disable browser Save when the snapshot is current. Show pending native edits and let automatic browser recovery checkpoint an applied change without creating duplicate Undo entries.
5. Verify the saved content, current page, editor failure recovery, draft privacy and toolbar handoff.

## File-level commit plan

`BAG-129 Sync WordPress edits with customer preview` owns the save and preview hunks in `playground/guide.mjs`, `playground/guide.css`, `playground/index.html` and the native bridge in `wp-content/themes/food-site/inspect-admin.php` and `assets/inspect-admin.js`. Include the focused coverage in `tools/editor-inspect.test.mjs`, the native save paragraph in `docs/LOCAL_WORKFLOW.md` and the ticket, index and plan rows. Keep earlier branding, Undo and refresh hunks in their existing ticket groups.

## Verification

- In the Codex in-app browser, opened the Bakery with Home selected, edited the Menu heading in Elementor, then used Bagged Preview without clicking native Publish. Menu was selected and showed the new heading. A second edit through Elementor's eye action opened the updated Menu in the same tab.
- Undo restored the previous Menu heading and kept Menu selected. A third native edit made Save available. Bagged Save applied it, returned to the disabled saved state, and the updated Menu survived a workspace refresh.
- At 390 px, created a new page in the block editor and tapped Preview site. The new page was selected, the heading rendered, and the preview showed Draft preview. Save was disabled after the browser checkpoint and the page fit the viewport.
- All 22 focused Inspect, native save, Undo, autosave and refresh checks passed. The automated native bridge checks include an untrusted sender, a failed save and deferral of a visibility change.
- Release `de661c23c60bd59d` is running on the usual local port. The packaged verifier passed both starter blueprints and all 130 packaged files.
