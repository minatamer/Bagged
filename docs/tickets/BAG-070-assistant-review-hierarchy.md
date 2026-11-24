# BAG-070 Make assistant decisions easy to see

At 1280×720, the first proposal review frame ends at y=612 while Apply starts at y=843. Keep one Apply/Dismiss strip above the composer while the proposal is active, preserve conversational history, shorten starter labels, and give the launch check a distinct visual report with coverage and findings. Verify on desktop and narrow phone, including focus and a real fixture apply.

## File-level commit plan

`BAG-070 Keep assistant review actions visible` owns Assistant markup in `playground/index.html`, `playground/assistant.mjs` and `playground/assistant.css`. Include this ticket and its index and commit-plan rows.

## Local evidence

At 1280×720, Apply moved from below the review viewport (y=843) into the dock (y=563). At 320×568, it remained visible without scrolling. Applied two fixture-proposed changes on desktop and dismissed a proposal on the short phone. On a 390 px phone, Launch review highlighted coverage and automatic findings separately from suggestions.
