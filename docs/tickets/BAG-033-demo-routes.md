# BAG-033 Put both starters under the demo URL

Use `/demo/` for the chooser and `/demo/?starter=bakery` or `/demo/?starter=scratch` for the existing entry choices. The public sample lives below `/demo/sample/`, including its own real pages. Redirect previously shared `/editor/` and `/bakery/` links to their corresponding canonical destinations, preserving query strings. Keep admission, isolation, resource integrity and genuine HTTP 404 behavior intact. Check new and old paths, assets, Blueprints, starter launch and sample navigation.

## File-level commit plan

`BAG-033 Put both WordPress starters under the demo URL` owns `tools/serve.mjs`, `tools/package.mjs`, `tools/public-assets.mjs`, `tools/verify.mjs`, `tools/export-site.php`, the URL hunks in `landing/index.html`, `playground/index.html` and `playground/guide.mjs`, and the live links in `README.md`, `docs/LOCAL_WORKFLOW.md`, `docs/WORDPRESS_DEMO.md`, `docs/REDESIGN.md`, and `docs/PORTFOLIO_HANDOFF.md`. Package both recent native exports and saved static artifacts at the canonical prefix. Verify locally before deployment.

## Local evidence

The old `/editor/?starter=bakery` URL redirected to the new filled choice, and `/demo?starter=scratch` opened the blank choice at `/demo/` with its query retained. Both starters booted real WordPress. The native export used the isolated current redesign authoring copy. `node tools/verify.mjs` passed for release `903521110ea0ce67`, including redirects from both old prefixes, eight canonical sample pages, true 404s, both immutable Blueprint and fallback paths, scoped security headers, and 106 packaged files.
