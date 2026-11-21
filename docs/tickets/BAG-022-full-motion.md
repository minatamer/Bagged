# BAG-022 Ship and verify full motion

Use a single motion treatment across Bagged. Preserve the actual entrance, scroll and interaction sequences for every viewer. The installed build routine carries the mandatory rule and the desktop and phone visual check.

## Changes

- The landing stages a larger headline lift and a photo crop reveal, then brings the editor receipt, arrow, and customer ticket into view in sequence. A valid input updates the price immediately, then moves the arrow and lifts the price. The supporting sections reveal as they enter the viewport.
- Bakery headings move into place. Home, Menu, Visit, About, Specials and each Special detail reveal food photos and supporting content without moving the page grid or sticky navigation. Selecting a real Menu category draws the accent rule below its heading.
- The editor uses its existing motion on every viewport. Release verification rejects the motion-preference selector in Bagged-authored packaged HTML, CSS and JavaScript.

## Browser and release evidence

- Checked release `1b7a03b34c784926` in the Codex browser at 1366 × 768 and 390 × 844. On both viewports, sampled actual movement on the landing, Bakery Home, Menu, Visit, About, Specials, all three Special details, and the themed 404. The Bakery heading lift was up to 28px. The landing customer ticket had a 36px horizontal offset on desktop and a 15px offset on phone, with vertical movement and rotation on both. The Home photo used a real scale and clip transition.
- On both viewports, exercised the photo reveal on all eight image-bearing Bakery routes. The scrolling targets picked up the reveal and showed no horizontal overflow. On phone, tapping Pastries set the active anchor and started the underline at zero scale.
- Keyboard and phone-width pointer checks each moved the arrow and price. The landing output settled at its original position after the effect. An invalid price preserved the last valid amount without animating a new update.
- At 320 × 640, the landing CTA and price remained in view during the entrance. Its content and scroll widths matched at 305px.
- `node tools/verify.mjs` passed for all routes, HTTP 404, editor resources, bounded Start, and all 96 packaged files. The installed build skill passed its structural validator.

## File-level commit plan

- Stage `landing/landing.css`, `landing/landing.mjs`, `playground/guide.css`, `wp-content/themes/food-site/assets/motion.css`, `wp-content/themes/food-site/assets/motion.js` and `tools/verify.mjs` as the runtime and release check.
- Stage `docs/LESSONS_LEARNED.md`, `docs/WORDPRESS_DEMO.md`, `docs/references/naming/WORDPRESS_NAME_COMPARISON.html`, this ticket, `docs/tickets/BAG-021-visual-polish.md`, `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md` as the documentation and evidence.
