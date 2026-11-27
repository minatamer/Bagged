# Bagged manual QA checklist

Use release `1e47eee0aa6d395c` in the Codex in-app browser. It includes the Bakery template redesign, template autosave, and return to the last WordPress screen. The [isolated QA demo](http://localhost:47445/demo/) runs on Node 24.22.3 and uses a separate browser copy from the usual local demo. Run the Bakery checks first, then open the Scratch starter.

The owner confirmed the Bakery template redesign, seasonal page creation and autosave, the Scratch starter kit, and return to the last WordPress screen on November 26, 2026.

## Local Turnstile

- [x] **Live Turnstile on the normal local demo.** The owner confirmed it works well on 27 November 2026. [Local demo](http://127.0.0.1:46235/demo/) · [BAG-148 owner verification](../tickets/BAG-148-verify-turnstile-env-setup.md#owner-verification)

## Verify the fixes in the UI

- [x] **Undo in the open Bakery workspace.** Open **Menu in Elementor**, change the main heading, then click **Preview my site**. Confirm the edit is visible and the sidebar says **Saved to this browser**. Click **Undo → Undo change**. The Menu should remain visible as Undo runs, the original heading should return, and **Change undone** should appear. The measured confirmation-to-completion time was 3.9 seconds.
- [x] **Undo after refreshing.** Make a second test edit on Menu and wait for **Saved to this browser**. Refresh the workspace. Check that the edited Menu reopens, then confirm Undo. The previous value should return on Menu and an unrelated saved edit should survive. A full replacement took 18.5 seconds in the recorded run. Check whether the pending toast makes the wait clear.
- [x] **Remember the Undo preference.** After the two Undo checks above, make another edit and let it save. In Undo, select **Don’t show this again** and click **Keep editing**. Reopen Undo and confirm the box is unchecked. Select it and confirm **Undo change**. The next Undo should skip the dialog, even after a refresh.
- [x] **Media Library and upload controls.** The owner confirmed the Library and upload flow. [Earlier regression evidence](../tickets/BAG-135-remove-media-library-promotions.md#verification) covers the native controls and promotion removal in both starters.

## Verify editor, templates, and navigation

- [x] **Elementor autosave and preview parity.** The owner confirmed autosave and that the previews align. [Recorded browser evidence](BAG-140-141-elementor-evidence.md)
- [x] **Inspect click-through in Bakery.** The owner confirmed Inspect works.
- [x] **Fresh upload in Bakery.** The owner uploaded a new image and used it as the site logo.
- [x] **Bakery template design and preview parity.** Open a Bakery campaign in Gutenberg and Preview. Confirm that the headline, photo, and layout match and that the preview fits on a phone. Scratch shows editable starter prompts. [BAG-143 verification](../tickets/BAG-143-bakery-template-design.md#verification)
- [x] **Add and edit a seasonal page.** Open **Content → Seasonal templates**, select **Fall collection** or **Halloween special**, and click **Add selected pages**. Find the page under **Preview my site → Page → Published pages**. Edit a block, wait for **Saved to this browser**, check the customer page, then Undo. [BAG-144 verification](../tickets/BAG-144-save-template-pages-in-private-demo.md#verification)
- [x] **Native starter-kit submission in Scratch.** Open **Restaurant starter kit**, select **Catering** and **Christmas menu**, and click **Add selected pages**. Check that you can open each separately from the **Page** picker in Preview.
- [x] **Return to the last WordPress screen.** Open a template editor, switch to Preview, then click **WordPress**. Repeat after refreshing from Preview. Check that the original editor opens again. [BAG-145 verification](../tickets/BAG-145-restore-last-wordpress-screen.md#verification)

Record the starter, page, and steps for anything that fails. For a slow Undo, time from **Undo change** to **Change undone** and note whether you refreshed immediately before it.

[Undo ticket](../tickets/BAG-134-reduce-undo-latency.md) · [Media Library ticket](../tickets/BAG-135-remove-media-library-promotions.md) · [Code quality verification](../tickets/BAG-136-final-code-quality-audit.md) · [Security verification](../tickets/BAG-138-release-stream-and-node-baseline.md)
