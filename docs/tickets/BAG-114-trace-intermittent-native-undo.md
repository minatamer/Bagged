# BAG-114 Trace intermittent first-attempt Undo failures

Three native WordPress block checks had the same pattern. The published change appeared in customer Preview and the first Bagged Undo reported “Couldn't undo the change.” The current copy stayed open with the edited content. A retry restored the original Preview and native control. [BAG-104](BAG-104-remaining-bakery-widget-settings.md#live-evidence) records the About image style, paragraph appearance, and gradient cases. The last two failures appear in `104-40-about-italic-first-undo-failed.jpg` and `104-50-about-gradient-first-undo-failed.jpg` under `.local/editor-native-ui/follow-up/`.

## Plan

1. Use an isolated Bakery release to trace the current checkpoint, previous archive import, WordPress readiness, target navigation, change validation, and IndexedDB commit. Use the Codex in-app browser and record the failing stage without visitor content.
2. Address the confirmed failing stage. Preserve the active copy on failure and retain the existing checks for expiry, size, and edits saved in another tab. Keep recovery limited to a proven transient failure.
3. Repeat the failing native edit and several other Undo flows. Verify the active instance and archive stay correct, and check the styled progress and error states. Keep the diagnostic fixture local.

## Timed browser trace

On isolated release `bcda28132942b0f9`, the gradient restore completed in 36.45 seconds. The replacement WordPress startup took 33.63 seconds, and destination navigation took about one second. The next attempt used the previously failing About paragraph Appearance edit. The current checkpoint was verified and the archive read. Starting the replacement WordPress instance rejected with `TypeError: Failed to fetch`, before readiness, navigation, or an IndexedDB commit. The current edited copy remained visible. See `114-02-first-undo-wordpress-start-failed.jpg` and `114-03-wordpress-start-failure-trace.txt`.

Retry this specific startup error once with a fresh hidden frame, under the existing Undo deadline. Keep the reconnecting state visible while the second frame starts. Then use the same readiness, destination, fingerprint, and storage checks for the restored copy.

## Verification

The manual retry on the traced release completed in 32.93 seconds and restored the original About paragraph. On isolated release `598a01d90b5aca3a`, the test fixture injected the same fetch error once. The workspace showed “Reconnecting to WordPress…” while the edited About paragraph and its live frame stayed intact. The replacement opened automatically, Preview returned to normal type, and Inspect reopened the native Appearance field on Default. See `114-04` through `114-07`.

A second, ordinary Undo in that copy removed a native About image link after it had opened Visit. The workspace remained on Visit and the About image reopened unlinked in both Preview and WordPress. All 30 Node tests passed, including the startup retry, two failed starts, unrelated errors, and cancellation.

## File-level commit plan

`BAG-114 Record the intermittent first-attempt Undo failures` owns this investigation, the evidence references, and its rows in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`. Record the affected files after identifying the failing phase.

`BAG-114 Reconnect once when WordPress Undo startup fails` owns the bounded startup retry in `playground/guide.mjs`, its regression checks in `tools/editor-autosave.test.mjs`, and this ticket's verification, index, and commit plan.
