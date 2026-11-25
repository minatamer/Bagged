# BAG-111 Keep the Preview page picker on the page the customer opened

In the Bakery customer Preview, a published Home photo link opened About inside the live WordPress frame. The Preview page picker still showed Home. A toolbar action such as returning from WordPress or reopening the saved workspace can then use the stale page. See `104-47-home-image-link-destination.jpg` in `.local/editor-native-ui/follow-up/`.

## Plan

1. Subscribe to the active WordPress Playground client's navigation event. When a known page finishes opening inside customer Preview, update the same selected page, draft indicator, and saved workspace view used by the page picker.
2. Keep picker-driven requests and Inspect transitions under their existing navigation controls. Ignore retired clients and destinations outside the copy's known Preview pages. Subscribe again after Bagged Undo replaces the live WordPress frame.
3. Verify ordinary storefront navigation and a custom WordPress link in the Codex in-app browser. Check the matching page picker, switching back to Home, reopening the saved workspace on the linked page, and link navigation after Undo.

## File-level commit plan

`BAG-111 Record the stale Preview page picker` owns this reproduction and plan and its entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.

`BAG-111 Sync the Preview picker with WordPress navigation` owns the navigation observer and lifecycle in `playground/guide.mjs`, this ticket's live evidence, and the ticket index and commit plan.
