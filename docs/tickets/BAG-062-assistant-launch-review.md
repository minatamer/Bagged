# BAG-062 Review storefront readiness in Ask Bagged

**Dependencies** · BAG-059 and BAG-061.

- Offer Launch check from chat and recognize equivalent natural-language requests. Inspect up to six published pages inside the active WordPress copy. Read the page title, main heading order, image descriptions, primary navigation and links, and presence of opening hours, a menu and contact or visit information.
- Compare internal links to the current site's known routes and on-page anchors. Inspect local rendered markup in an inert template. Keep external references out of the checker and never request them. Treat ambiguous or unlisted routes as needing review.
- Show actionable findings, affected pages and controls. Use the assistant to prioritize improvements grounded in the scan. Keep checked facts distinct from AI suggestions and retain the deterministic findings if inference is unavailable. All remediation uses the normal reviewed edit flow.
- Verify target link safety, checks in both starters, unavailable-provider behavior, and useful chat cards and editor links.

## File-level commit plan

`BAG-062 Add assistant-led storefront readiness review` owns the inert scanner module, assistant and Guide connections, model review context and contract changes, workspace bridge data needed by the scan, packaging, checks and ticket records.

## Local evidence

- On the Bakery starter, checked six of eight published routes, including Home. The report distinguishes the six-page scan from editorial recommendations produced by the live local Codex provider. The public home render skips Playground’s login redirect without using browser auth cookies or navigating the preview.
- On the Scratch starter with only private drafts, the natural-language prompt returned the publish-first state. The assistant contract rejected edits attached to a launch review, and the scanner never dispatches requests from page links.
