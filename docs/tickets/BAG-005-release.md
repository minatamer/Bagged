# BAG-005 — Package one Cloud Run-shaped local release

Owning phase: **07-build**  
Depends on: BAG-003 and BAG-004  
Queue: [Bagged ticket queue](README.md)

## Outcome and scope

Build reproducible `dist/bakery/` and `dist/portfolio-demo/` from one reviewed content/layout release. Package them in one Cloud Run-shaped Node HTTP server and non-root Docker runtime. Serve clean routes, true status 404, static assets and scoped public Blueprint CORS/content policy. Keep the sole live application route as same-origin `POST /editor/start`. Bound request/provider response, validate fixed hostname and action, keep proof and secret out of logs, require real verification when hosted, and default to explicit test verification locally.

## Ownership and acceptance

Own `tools/` release/serve/verify paths, the HTTP server, Docker recipe, blank configuration example and local release instructions. Include an immutable release receipt and maintain cache rules, source hashes, asset sizes, headers and exact public file inclusion. Preserve a prior compatible revision in the documented rollback procedure. Include local configuration and future blocked items for Google-managed HTTPS, Cloudflare DNS & registrar, origin acceptance and live Turnstile. Keep development DB, WordPress and secrets out of the image.

## Verification

Run a local build then inspect customer paths, real HTTP 404, packaged URLs, traversal resistance, POST limits, invalid verification, timeout, CORS/CSP and privacy. Use a local container if Docker is available and the same HTTP server directly for independently testable behavior. Record remote deployment and rollback separately from local artifact evidence. [Static release](../WORDPRESS_DEMO.md#20-static-export-and-feature-compatibility) · [Start check](../WORDPRESS_DEMO.md#hosted-start-check)
