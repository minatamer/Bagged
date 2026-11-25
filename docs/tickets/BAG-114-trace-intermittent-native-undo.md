# BAG-114 Trace intermittent first-attempt Undo failures

Three native WordPress block checks had the same pattern. The published change appeared in customer Preview and the first Bagged Undo reported “Couldn't undo the change.” The current copy stayed open with the edited content. A retry restored the original Preview and native control. [BAG-104](BAG-104-remaining-bakery-widget-settings.md#live-evidence) records the About image style, paragraph appearance, and gradient cases. The last two failures appear in `104-40-about-italic-first-undo-failed.jpg` and `104-50-about-gradient-first-undo-failed.jpg` under `.local/editor-native-ui/follow-up/`.

## Plan

1. Use an isolated Bakery release to trace the current checkpoint, previous archive import, WordPress readiness, target navigation, change validation, and IndexedDB commit. Use the Codex in-app browser and record the failing stage without visitor content.
2. Address the confirmed failing stage. Preserve the active copy on failure and retain the existing checks for expiry, size, and edits saved in another tab. Keep recovery limited to a proven transient failure.
3. Repeat the failing native edit and several other Undo flows. Verify the active instance and archive stay correct, and check the styled progress and error states. Keep the diagnostic fixture local.

## File-level commit plan

`BAG-114 Record the intermittent first-attempt Undo failures` owns this investigation, the evidence references, and its rows in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`. Record the affected files after identifying the failing phase.
