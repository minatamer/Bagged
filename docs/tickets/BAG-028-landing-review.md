# BAG-028 Shorten the landing and make the feature proof interactive

The landing repeats its sample, editing and starting choices in four consecutive sections after the feature tour. The animated tour has useful examples, but the long chapter spacing and decorative photo scene slow down the path to a demo choice.

## Plan

1. Keep the hero and its editable USD price. Keep the three animated feature chapters, shorten their scroll track, and preserve their direct links, sticky chapter bar and phone reading order.
2. Make the Photos chapter let visitors swap a real photo in both desktop and phone previews. Present the controls beside the example and change both frames together.
3. Replace the four lower sections with one closing workspace section. Keep the real editor image, the two paths into WordPress, and the same-browser save detail. Give the two paths useful links to their respective controls in the workspace.
4. Compare the page length and test the chapter bar, photo swap and choice links on desktop and phone. Keep the public Bakery reachable.

## File-level commit plan

`BAG-028 Tighten the landing and make the photo preview interactive` owns `landing/index.html`, `landing/tour.css`, `landing/tour.mjs`, `landing/product-sections.css`, `tools/release-inputs.mjs`, `tools/verify.mjs`, this ticket, and `docs/tickets/README.md`.

## Local evidence

- The landing went from six sections to three. Page height changed from 4,734 to 2,800 pixels at 1366 × 679 and from 5,175 to 3,303 pixels at 390 × 844. The final section puts both starter actions before the editor image on phone.
- Tab and Enter switched both desktop and phone photo frames to Focaccia while the chapter bar stayed in place. The choice survived a switch from the pinned preview to the inline phone layout, and switching back to Sourdough restored both images. The full dock still fitted at 1600 × 580.
- Both starter links opened the matching Bakery and scratch controls in WordPress. The USD price handoff still worked at 320 pixels, and the public Bakery link reached its homepage.
- Local release `73191b597e169a62` passed `node tools/verify.mjs`, including both starter targets and the 104-file package.
