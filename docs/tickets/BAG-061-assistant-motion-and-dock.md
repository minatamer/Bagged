# BAG-061 Make Ask Bagged compact, expandable and animated

**Dependencies** · BAG-059 in the existing working tree.

- Give the assistant three sizes. The closed state is an accessible icon. The compact panel shares the screen with WordPress. Expand opens a larger reading workspace with one transcript, one draft and one pending request.
- Remove the repeated subtitle and welcome explanation. Keep the composer immediately below the scrollable transcript, with compact chrome, suggestions and a short provider notice.
- Animate opening, resizing, shrinking and minimizing, with distinct incoming and outgoing message motion, a finite card reveal and an animated pending indicator driven by real activity. Keep visual motion separate from accessible announcements.
- Preserve scroll position and draft while resizing or minimizing. Keep focus and touch targets usable, including a short phone viewport. Route save toasts above the icon when minimized and to a visible safe spot when the assistant is open.
- Verify the icon, compact and expanded states at desktop, tablet, regular phone and short phone sizes. Exercise pending, message, keyboard and save toast transitions in the Codex browser. [Dialog motion reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog)

## File-level commit plan

`BAG-061 Refine the animated assistant dock` owns assistant markup, motion and state in `playground/index.html`, `playground/assistant.css`, `playground/assistant.mjs`, save toast positioning in `playground/guide.css`, and the ticket records.

## Local evidence

- Checked the icon, compact dock and expanded dock in the Codex browser at 1280×720, 768×1024, 390×844 and 320×568. The short-phone composer and 44 px Send control stayed inside the viewport with no horizontal overflow. Minimizing restored focus to the launcher and reopening preserved the unsent draft.
- Observed a real pending message, reply and action card. Save indicators and workspace chat occupied separate areas in both the open and minimized states.
