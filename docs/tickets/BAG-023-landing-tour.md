# BAG-023 Build a longer product landing

The previous page treated animation as an entrance effect. The headline and two cards moved briefly, then visitors reached a short feature list and the final action. The landing should explain what someone can do with Bagged and show the result.

## Plan

1. Make the hero demonstration a visible handoff. Print the actual price on a small ticket and move it from the editable field to the customer result. Keep the controls and both destinations available as the scene plays.
2. Add a feature tour for menu and Specials, pages and navigation, and photos and preview. On desktop the next chapter changes the live illustration while visitors scroll. On phones each chapter remains readable and reachable without a pinned pane.
3. Add sections for the private WordPress workspace, the fictional starter site, and the workflow from opening a copy through saving it in the browser. Use the current Bakery photography and a real workspace capture. Keep links specific and product claims grounded in the application.
4. Test the published landing at laptop and phone widths. Verify the real price update and ticket path, forward and backward chapter changes, button and keyboard selection, mobile reading order, and the real links to the editor and Bakery.

## File-level commit plan

1. `BAG-023 Expand the landing into an interactive product tour` owns `landing/index.html`, `landing/landing.css`, `landing/landing.mjs`, `landing/product-sections.css`, `landing/tour.css`, `landing/tour.mjs`, `tools/release-inputs.mjs`, and `tools/verify.mjs`.
2. `BAG-023 Record the landing tour verification` owns this ticket, `docs/tickets/README.md`, and `docs/tickets/COMMIT_PLAN.md`.

## Local verification

- On a 1366 × 633 viewport, the customer menu updated to US$9.00 and the printed ticket visibly moved across the stage. Scrolling moved the pinned artwork from Menu through Pages and Photos, filled the progress bar, and restored earlier artwork when scrolling back. The Pages chapter also opened from the keyboard and produced the `#feature-pages` link.
- On a 390 × 844 viewport, the ticket traveled to the customer menu and cleared after landing. Rapid price adjustments displayed the final price, invalid input kept the last valid price, and typing 12.75 sent a ticket carrying US$12.75. At 390 and 320 pixels, all three chapters fitted in the page without horizontal overflow. The narrow layout kept the primary button and price input in the first view. The Photos jump and the link to the real Bakery workspace both opened the expected destination.
- `node tools/package.mjs` and `node tools/verify.mjs` passed against the local release and its 102 public files. The verifier checked all six landing sections, the eight Bakery routes, redirects, the editor and its assets, missing paths, and bounded Start behavior. The packaged motion check passed.
