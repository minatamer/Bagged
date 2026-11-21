# BAG-009 Publish the product, Bakery and workspace as separate routes

Read the [redesign brief](../REDESIGN.md) and [research](../REDESIGN_RESEARCH.md) for the product context.

## Dependencies

BAG-008

## Implementation

Use one release manifest and server. Export customer content under /bakery/, retain known customer-path redirects, scope editor CSP and unchanged Start protections, and expose only named product and editor files.

## File-level staging plan

tools/package.mjs, tools/release-inputs.mjs, tools/public-assets.mjs, tools/export-site.php, tools/wordpress.mjs, tools/serve.mjs, tools/verify.mjs

Use a BAG-009-prefixed commit after validation. List any additional exact files and why they belong to this ticket before staging.

## Acceptance

GET and HEAD cover the product, customer routes, scoped dependencies and editor. Incorrect methods, unknown files and customer 404 behave correctly. Native Playground site remains root-scoped.

## Status

Implemented. The final release passed the full route, file manifest, archive, method, and scoped asset verifier. The published sample uses /bakery/, old links redirect with their query intact, and the editor keeps its independent headers and Start contract. [Evidence](../validation/BAG-018.md)
