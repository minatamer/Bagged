# Bagged manual QA after the Undo, Media and audit fixes

Use release `f7defe00d0a6c061` in the Codex in-app browser. It includes the reviewed Undo and Media changes. The [isolated QA demo](http://localhost:47445/demo/) runs on Node 24.22.3 and uses a separate browser copy from the usual local demo. Run the Bakery checks first, then open the Scratch starter.

## Verify the fixes in the UI

- [ ] **Undo in the open Bakery workspace.** Open **Menu in Elementor**, change the main heading, then click **Preview my site**. Confirm the edit is visible and the sidebar says **Saved to this browser**. Click **Undo → Undo change**. The Menu should remain visible as Undo runs, the original heading should return, and **Change undone** should appear. The measured confirmation-to-completion time was 3.9 seconds.
- [ ] **Undo after refreshing.** Make a second test edit on Menu and wait for **Saved to this browser**. Refresh the workspace. Check that the edited Menu reopens, then confirm Undo. The previous value should return on Menu and an unrelated saved edit should survive. A full replacement took 18.5 seconds in the recorded run. Check whether the pending toast makes the wait clear.
- [ ] **Media Library and upload controls.** Open Media Library and Add Media File in both starters. [Earlier regression evidence](../tickets/BAG-135-remove-media-library-promotions.md#verification) covers the native controls and promotion removal in both starters.

Record the starter, page, and steps for anything that fails. For a slow Undo, time from **Undo change** to **Change undone** and note whether you refreshed immediately before it.

[Undo ticket](../tickets/BAG-134-reduce-undo-latency.md) · [Media Library ticket](../tickets/BAG-135-remove-media-library-promotions.md) · [Code quality verification](../tickets/BAG-136-final-code-quality-audit.md) · [Security verification](../tickets/BAG-138-release-stream-and-node-baseline.md)
