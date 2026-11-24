# BAG-083 Show typing and drag-and-drop in the hero film

The menu chapter already shows the finished edits. Show the interaction that produces each result in Elementor while keeping the film’s current pace, framing, and loop.

## Storyboard and plan

1. Start with the existing Bread title and US$5.00 price. In each native Elementor field, show a focused caret, backspace the old value, hold briefly on empty, and type the replacement. Update the customer menu at the end of each entry.
2. Between the text edits, show the sourdough photo following the cursor into the WordPress media upload target. Show the selected image and update the customer menu after the drop.
3. Keep the existing chapter boundaries, final menu hold, and 11.2-second silent loop. Inspect decoded frames at full size and phone card scale. Verify the first and last frames and run the packaged release checks.

## File-level commit plan

`BAG-083 Animate typing and photo upload in the hero film` owns the interaction timing and composition in `tools/render-hero.py`, the rendered `landing/hero-film.mp4`, the description hunk in `landing/index.html`, and this ticket and its index entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.

## Local evidence

Checked each backspace and typed character for both values. Inspected 14 decoded storyboard frames at full size and at a 342 px phone card width, including the empty fields, drag target, media selection, and completed menu. The upload beat illustrates the WordPress media workflow using the existing Elementor capture and Bakery photo.

The silent film remains 11.2 seconds at 1200×876 and 30 fps. Its 1,336,892-byte encode had a mean boundary difference of 1.26 RGB levels, and the opening poster was byte-identical. `npm run package` and `node tools/verify.mjs` passed for release `76c7dfd41aece040`, including both starters and all 123 packaged files.
