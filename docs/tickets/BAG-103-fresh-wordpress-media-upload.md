# BAG-103 Verify a fresh WordPress Media Library upload

Follow-up to [BAG-097](BAG-097-native-bakery-editor-ui.md#live-evidence), where 37 edits passed customer Preview and Bagged Undo. This pass verified a fresh native paste upload, independent image placement, browser recovery, and Undo.

## Test procedure

1. Start a disposable Bakery copy and use only the Codex in-app browser. Create a small synthetic image with a unique filename so it is distinguishable from seeded media.
2. Open WordPress Media Library → Add Media File. Register the in-app browser’s supported file chooser before activating Select Files. If the embedded panel still blocks the chooser, try WordPress’s dedicated Add New Media screen inside the same in-app browser. Record which entry point, control and browser operation failed if neither opens the chooser.
3. Verify that WordPress shows the new attachment and thumbnail. Wait for Bagged’s browser checkpoint. Capture the attachment, use the visible Bagged Undo button, and verify that the new attachment is gone. Capture the restored library.
4. Re-upload the same synthetic image, let that checkpoint settle, then select the new attachment in an existing editable image field. Keep that attachment use as its own edit. Verify the new image loaded in the customer Preview and survives reopening the saved copy. Use visible Undo and verify the old image returns while the upload remains available. Capture the customer preview before, after and after Undo.

Save evidence under `.local/editor-native-ui/follow-up/`. If a product defect blocks the flow, document the reproduction and plan first, then fix and revalidate it in its own ticket-prefixed commit. Keep browser upload results distinct from the automated WordPress upload in [BAG-093](BAG-093-editor-regression-matrix.md).

## Live evidence

On a disposable Bakery copy of release `69843713b260be19`, the dedicated WordPress Add Media File screen exposed its built-in browser uploader. The in-app browser reported that the file input could not be clicked and timed out waiting for the chooser after keyboard activation. A native WordPress block editor paste accepted the synthetic PNG, loaded the 720 × 480 original and made the `clipboard` attachment. After Bagged checkpointed the edit and the workspace reopened, Media Library displayed the new attachment and its generated 300 × 200 thumbnail.

Screenshots `103-01-dedicated-chooser.jpg`, `103-02-editor-paste-complete.jpg` and `103-03-attachment-after-reopen.jpg` are in `.local/editor-native-ui/follow-up/`.

Retested the dedicated upload screen in release `645aad810a934819` at a 1200 px in-app viewport, where the workspace iframe starts at exactly 228 px. The visible multi-file input still rejected the click, and keyboard activation of Select Files did not produce a chooser event. The simpler browser uploader exposed its native file input, but keyboard activation also timed out waiting for the chooser. The test stayed inside the Codex in-app browser. See `103-10-file-chooser-retest-1200.jpg`.

The original release could run out of Undo history while the restored library still contained the upload. After the [BAG-105 retention fix](BAG-105-verify-undo-checkpoint-boundaries.md), a clean library went from 12 to 13 attachments and a separate native draft title checkpoint followed. The first visible Undo removed the titled draft from the Preview page picker while retaining the image. The fourth reached the 12-attachment baseline with the uploaded file gone. The intermediate checkpoints still contained the attachment. See screenshots `105-07` through `105-14`.

The separate placement edit passed. Inspect opened the About image block, the native Media Library picker selected the uploaded PNG, and the saved customer page rendered the new 720 × 480 image. After reopening the browser copy, the new image still loaded. Visible Undo restored the original seeded-loaves photo and kept the uploaded attachment available in Media Library. Screenshots `103-05` through `103-09` show the original, changed, reopened and restored states.

## Outcome

The native paste supplied the fresh WordPress attachment used for the placement check. The platform file chooser remains blocked inside the in-app browser at both documented WordPress upload entry points. Placement and its one-step rollback are confirmed independently of the earlier attachment checkpoints.

## File-level commit plan

`BAG-103 Plan the fresh WordPress media upload check` owns this ticket and its entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.

`BAG-103 Record the native upload and image placement checks` owns these live results and the updated ticket status. Screenshots remain in `.local/`.

`BAG-103 Confirm fresh media can be undone` owns the patched rollback results here and its rows in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.

`BAG-103 Record the native file chooser retest` owns the 1200 px upload evidence here.

`BAG-103 Close the native media upload verification` owns the final outcome and its index and commit-plan entries.
