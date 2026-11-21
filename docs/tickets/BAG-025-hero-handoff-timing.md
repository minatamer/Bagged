# BAG-025 Show both hero cards and land the price before updating the menu

The entrance mask clips card text and the price controls while the cards are already visible. A second animation automatically sends the same opening price to the customer menu after it has already been displayed.

## Plan

- Bring both complete cards into place with short movement. Keep the initial price readable, with no automatic flight.
- Start a ticket on a valid edit or Replay. Keep the customer menu at the last delivered price until the current ticket lands, then update the price and stamp it. A newer edit supersedes a flight in progress.
- Check the entrance, initial state, receipt at landing, rapid edits, and replay in the Codex browser on desktop and phone.

## File-level commit plan

`BAG-025 Fix the hero card entrance and price handoff` owns `landing/landing.css`, `landing/landing.mjs`, this ticket, and `docs/tickets/README.md`.

## Local evidence

- At 1366 × 650, 390 × 844, and 320 × 640, the moving cards were fully opaque with no clip mask and stayed within the stage. The opening customer price was US$8.50, with no ticket during the entrance or after it settled.
- A keyboard edit on desktop sent US$9.00 while the customer card still showed US$8.50. The customer price and stamp changed when the ticket landed. Quick edits discarded superseded tickets, and returning to the displayed amount canceled the pending handoff.
- At phone widths, a valid edit landed on the customer card. Invalid text left the price intact, US$999.99 fitted, and Replay sent the current price without changing it.
- The packaged release `edf090737ba33a02` passed `node tools/verify.mjs`.
