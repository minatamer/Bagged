# BAG-034 Design loading, preview and empty states

Review ClipBuilder’s actual loading and placeholder implementation. Reuse its useful state and geometry patterns in Bagged’s existing visual language. Show a designed startup preview, genuine progress when known, an indeterminate state otherwise, and a stable preview shape during genuine updates. Keep ready, blank, canceled and error states distinct with existing retry and cancel actions. Exercise both starters, mobile and tablet, pending transitions, and the recovery paths without adding artificial waits.

ClipBuilder’s `apps/frontend/src/shared/ui/media-loading-overlay.tsx` keeps the media box stable while an actual readiness signal controls the overlay. Its CL-062 and CL-278 tickets explain how the shared presentation keeps copy and motion consistent. Voyagenda’s `apps/frontend/src/shared/design/WorkInProgress.tsx` keeps the animated paper separate from the operation that decides when work is done. Bagged uses those two patterns with its existing blue, paper and gold palette.

## File-level commit plan

`BAG-034 Design loading and empty states around real work` owns the loading and preview hunks in `playground/index.html` and `playground/guide.mjs`, `playground/onboarding.css`, `wp-content/themes/food-site/index.php`, the `.empty-site` rules in `wp-content/themes/food-site/assets/bakery.css`, and the actual-pending photo rules in `wp-content/themes/food-site/assets/motion.css` and `assets/motion.js`.

## Local evidence

- Phone startup displayed the animated paper window and an indeterminate rail before Blueprint counts were available. Cancel returned to the chooser and a new start reached the real scratch workspace.
- Tablet startup reported an actual Blueprint count of 4 of 6. Switching the filled preview to Visit showed the loading window while the iframe was busy, then displayed the real location and hours. Opening WP Admin used its own loading label and arrived at Dashboard.
- The phone scratch shortcut switched immediately to the visible preview with an “Opening WordPress…” window, then reached General Settings. Returning to Preview showed the blank customer site and its first-page instructions.
- A separate local process with verification unavailable showed the error state, removed the startup animation, and focused Try again at 320px. Retrying preserved a usable error message. WordPress launches with the normal local configuration succeeded.
