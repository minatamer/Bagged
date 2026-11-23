# BAG-050 Carry the landing starter into the workspace

**Dependencies** · BAG-033 demo routes and BAG-049 browser session recovery.

Both landing cards link to the demo with a `starter` query parameter. The workspace should begin preparing the selected WordPress starter on arrival and use the existing verification, loader, and tour.

- Both landing options start the corresponding private workspace without a second selection. The plain demo URL still recovers an available copy or shows the chooser.
- A saved copy of the same starter resumes. A different selected starter starts alongside the saved copy and keeps it available until an explicit replacement.
- Cancel returns to the chooser and clears the requested starter from the URL. Reload follows normal recovery. Reset leaves the same clean entry. Unrecognized starter values fall back to normal demo entry.
- Check both actual landing links in the Codex browser, including a matching and a different saved copy, the pending loader, cancel, reload and the local release verifier.

## File-level commit plan

`BAG-050 Carry the landing starter into the workspace` owns startup and cancel/reset routing in `playground/guide.mjs`, the initial loader in `playground/index.html`, the recovery note in `docs/LOCAL_WORKFLOW.md`, the follow-up in BAG-049, this ticket, the ticket index, and `COMMIT_PLAN.md`.

## Local evidence

- Clicked both real landing links in the Codex browser. On a clean browser origin, the Bakery link went straight to setup, then opened the Bakery tour and its seeded homepage. With a saved Bakery, the same link resumed its preview. Scratch opened its guided tour and blank native WordPress dashboard while keeping the saved Bakery intact.
- Canceled a second pending Scratch launch. Focus returned to the Scratch button, the URL became `/demo/`, and reload began restoring the saved Bakery. An unsupported starter showed the chooser on a clean browser origin.
- At 390 × 844, the Scratch setup showed its loader with a visible Cancel control, no second chooser and no horizontal overflow. It progressed to the workspace and focused the guided tour's Start tour button.
- `node --check playground/guide.mjs` and `node tools/verify.mjs` passed. Release `82a260f218adf0c8` served the landing, both starters, eight Bakery pages, and 109 packaged files.
