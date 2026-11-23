# BAG-056 Design the workspace save status and action grid

Show Save and Undo in the first row, with Replay Tour and Reset in the second. Keep the manual save toast. Replace the plain sidebar status with a compact Bagged-style panel that distinguishes pending, saved and unavailable states. Make Undo availability clear without shifting the layout.

Verify desktop and phone widths, touch targets, keyboard access, focus after actions, and the actual pending, saved, unavailable and Undo states.

## File-level commit plan

`BAG-056 Design the save and undo controls` owns the sidebar status and presentation hunks in `playground/index.html`, `playground/guide.css` and `playground/guide.mjs`, the updated button labels in `docs/LOCAL_WORKFLOW.md`, the ticket and its index and commit-plan entries.

## Local evidence

- The Codex browser showed Save and Undo on the first row, Replay Tour and Reset on the second at 1280 px and 390 px. All four actions retained 44 px target heights without horizontal overflow. A fresh copy presented the saved state with Undo disabled. Native edits enabled Undo and the confirmation focused Keep editing.
