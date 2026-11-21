# BAG-027 Keep the chapter controls visible during a feature jump

The Photos link scrolls the end of the chapter list too close to the top. The sticky preview reaches its container boundary and carries the chapter links out of view.

Measure the preview and the space remaining after each chapter to set responsive anchor offsets. Retain the native links, including keyboard activation, direct URLs, and browser history. Keep the phone rail visible above the inline chapter and test the pinned and inline layouts.

## File-level commit plan

`BAG-027 Keep feature chapter controls visible` owns `landing/tour.mjs`, `landing/tour.css`, this ticket, and `docs/tickets/README.md`.

## Local evidence

- At 1366 × 679, opening Photos kept the chapter bar between 54 and 110 pixels and the bottom of the preview at 613 pixels. Pages, Photos, the direct Photos link, keyboard activation, and Back and Forward selected their matching scenes.
- The Photos anchor stayed aligned across 1366 × 679, 940 × 580, and 390 × 844. When scrolling away from the anchor manually, resizing respected the new reading position. At 390 and 320 pixels, the chapter bar stayed above the inline chapters and could switch back from Photos.
- Syntax, whitespace, and `node tools/verify.mjs` passed for local release `569cfec54bee6c72`.
