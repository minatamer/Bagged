# BAG-103 Verify a fresh WordPress Media Library upload

Queued for the next editor QA session. Resume from [BAG-097](BAG-097-native-bakery-editor-ui.md#live-evidence), where 37 edits passed customer Preview and Bagged Undo. Image replacement from existing Media Library files passed. The in-app browser timed out waiting for a file chooser after activating Select Files and could not target the nested file input on retry.

## Next session

1. Start a disposable Bakery copy and use only the Codex in-app browser. Create a small synthetic image with a unique filename so it is distinguishable from seeded media.
2. Open WordPress Media Library → Add Media File. Register the in-app browser’s supported file chooser before activating Select Files. If the embedded panel still blocks the chooser, try WordPress’s dedicated Add New Media screen inside the same in-app browser. Record which entry point, control and browser operation failed if neither opens the chooser.
3. Verify that WordPress shows the new attachment and thumbnail. Wait for Bagged’s browser checkpoint. Capture the attachment, use the visible Bagged Undo button, and verify that the new attachment is gone. Capture the restored library.
4. Re-upload the same synthetic image, let that checkpoint settle, then select the new attachment in an existing editable image field. Keep that attachment use as its own edit. Verify the new image loaded in the customer Preview and survives reopening the saved copy. Use visible Undo and verify the old image returns while the upload remains available. Capture the customer preview before, after and after Undo.

Save evidence under `.local/editor-native-ui/follow-up/`. If a product defect blocks the flow, document the reproduction and plan first, then fix and revalidate it in its own ticket-prefixed commit. Keep browser upload results distinct from the automated WordPress upload in [BAG-093](BAG-093-editor-regression-matrix.md).

## File-level commit plan

`BAG-103 Plan the fresh WordPress media upload check` owns this ticket and its entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.
