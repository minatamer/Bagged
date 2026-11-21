# BAG-026 Use one primary Bagged blue

Use the blue from “on the menu” (`#263dad`) for prominent Bagged fills and accents. Reserve navy for text, outlines, shadows, and small contrast details. Use warm paper for the landing’s WordPress overview to give the feature tour a distinct edge. Carry the same primary blue into the workspace chooser and keep the fictional Bakery’s own palette.

Check the hero, the three feature chapters, the WordPress overview and final action, and the workspace chooser on desktop and phone.

## File-level commit plan

`BAG-026 Unify the Bagged blue palette` owns `landing/landing.css`, `landing/tour.css`, `landing/product-sections.css`, `playground/guide.css`, `playground/onboarding.css`, this ticket, and `docs/tickets/README.md`.

## Local evidence

- At 1366 and 390 pixels, the hero headline accent, demonstration stage, feature tour, final action, and WordPress chooser shared `#263dad`. The WordPress overview used warm paper with a blue accent. The tour switched chapters on desktop and retained the inline scenes on phone.
- The checked cream, gold, and muted text pairs met 4.5:1 contrast against their blue backgrounds. The local package and `node tools/verify.mjs` passed for release `c7a29643e546a00b`.
