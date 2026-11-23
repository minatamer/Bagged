# BAG-053 Move browser-save feedback to a floating toast

Show manual browser-save feedback in the bottom-right corner of the workspace. Use Bagged’s paper background, blue accent, typography and motion. Leave the preview and editor at their existing height.

Show indeterminate progress for the real save and dismiss the success toast automatically. Keep an actionable error visible until dismissal or another save. Keep the replacement confirmation and the sidebar’s recovery status. Check real saves on desktop and phone, keyboard focus, timeout cleanup and the unchanged preview dimensions.

## File-level commit plan

`BAG-053 Float browser save feedback in a toast` owns the save toast markup in `playground/index.html`, the toast styles in `playground/guide.css`, the save feedback and dismissal hunks in `playground/guide.mjs`, this ticket, the ticket index and `COMMIT_PLAN.md`. Keep each earlier ticket’s markup, behavior and styles in its own planned commit.

## Local evidence

- On the isolated Bakery copy, a keyboard-triggered save at 1400 × 820 and a pointer-triggered save at 390 × 844 both showed the animated pending toast, then success, then automatic dismissal. The live announcement cleared and the sidebar still showed the saved state.
- The workspace preview rectangle and page scroll position stayed constant in both runs. Focus returned to the save button on desktop and to the workspace menu on the phone. The inline banner stayed hidden during the manual save.
- A controlled timer check verified that pending has no dismissal timer, success auto-dismisses, a newer state cancels the previous timer, and an error can be dismissed. The package and HTTP verifier passed on release `166e6308571739e9`.
