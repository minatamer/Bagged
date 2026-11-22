# BAG-037 Preserve WordPress edits during preview and save

The local acceptance review found a stale page chooser when Apply design follows a native publish, possible loss of a live copy after a preview timeout, and a stale tab that can replace another tab's saved snapshot without the expected confirmation.

- Refresh published-page choices when a native admin session returns to customer preview through Apply design. Keep the preview selector and edit state in sync.
- Keep a successful price or photo write usable and saveable if opening the customer preview fails. Explain that the WordPress write succeeded and offer the normal preview action as recovery.
- Surface the fixture Home shortcuts only while the seeded Elementor page is the active homepage. Direct an outdated photo submission to the visitor's current page in WordPress.
- Confirm against the current browser save before replacing it. Protect the slot against another tab changing it while the snapshot is prepared. Preserve the other tab's copy on a conflict and offer a retry with the latest state.

## File-level plan

`BAG-037 Preserve WordPress edits during preview and save` owns `playground/guide.mjs`, `playground/storage.mjs`, `tools/workspace.php`, this ticket and its acceptance evidence.
