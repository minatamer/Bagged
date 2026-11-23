# BAG-058 Link the sample Bakery to its editor

**Dependencies** · BAG-033 demo routes and BAG-050 starter handoff.

- Give visitors a persistent bottom-right link to edit the Bakery from any sample page, including individual Specials.
- Link directly to `/demo/?starter=bakery` so the existing WordPress startup or resume flow handles the visit.
- Keep the card compact and keyboard accessible. Let visitors dismiss it for the rest of their browser tab session.
- Keep the card on the public sample pages so the private WordPress preview shows the storefront itself.

## File-level commit plan

`BAG-058 Link the sample Bakery directly to its editor` owns the public sample markup in `tools/package.mjs`, component styling and dismissal in `landing/sample-editor-cta.css` and `landing/sample-editor-cta.mjs`, their delivery in `tools/release-inputs.mjs`, the sample-route checks in `tools/verify.mjs`, and the ticket records.

## Validation plan

- Check every packaged sample route for exactly one direct edit link. Check the landing, workspace and missing-page HTML for absence of the sample card.
- Verify fixed positioning, keyboard and touch targets, and dismissal between sample pages in the Codex browser on desktop and phone.
- Click the public sample link on a fresh local origin and verify the Bakery setup starts without a second selection.

## Local evidence

- Release `c7acc68b3233c241` passed `node tools/verify.mjs` for all eight sample pages, their direct links, the landing and workspace boundaries, and 113 packaged files. JavaScript syntax and Git whitespace checks passed.
- The Codex browser showed the card 12 px from the bottom and right at 1366 × 768 and 390 × 844. On the phone viewport, the footer links scrolled clear of the card and both controls had at least 44 px hit targets. Tab focused the dismiss control with a visible outline. Enter dismissed the card, and the Menu page honored that dismissal.
- On a fresh local origin, clicking the invitation showed the Bakery setup immediately and opened the seeded workspace on the “Make the Bakery yours” tour.
