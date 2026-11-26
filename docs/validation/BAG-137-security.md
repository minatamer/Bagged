# Bagged security audit before manual QA

Reviewed 26 November 2026 against the BAG-136 candidate `e9d7242aa7ef0473`. The public Google Cloud Run design is one non-root Node service publishing the landing, static Bakery, and immutable Playground resources. Each guest's WordPress, uploads, and editor history stay in a private browser copy. Start verification, assistant suggestions and public-site capture are the three host-side actions. The local test used fixtures and public vendor sources. It did not access production accounts or submit repository data to a scanner.

## Material findings

### BAG-SEC-05 · Medium · Interrupted static downloads can leave work open

`tools/serve.mjs` pipes file reads into HTTP responses with a handler for read errors. When the response closes early, plain `pipe()` detaches from the destination without ensuring the open file source is destroyed. This applies to complete files and the video range path. The release contains two publicly served archives around 24 MB each, so normal cancellations can accumulate open file streams and place pressure on the one serving process. Severity is based on availability. The source review established missing lifetime coupling. It did not measure live traffic impact.

Use Node's `pipeline()` for both kinds of download. Keep ordinary GET, HEAD, range, ETag and cache behavior, including successful full archive streaming and media seek. Keep failures handled at the existing response boundary. [Node streams](https://nodejs.org/api/stream.html#streampipelinesource-transforms-destination-callback)

### BAG-SEC-06 · Medium release hygiene · Node security patch absent from the local floor

The local release used Node 24.22.1. The repository declared 24.18.0 as its floor and Docker used the moving `24-alpine` tag. Node 24.22.3 is the release with the November security fixes. The reviewed high-severity server paths require Node HTTP/2 or TLS server behavior absent from the Bagged HTTP/1 backend. Cloud Run terminates public TLS. This is a patch baseline issue, with no confirmed Bagged-specific exploitability. Pin the published Node 24.22.3 Alpine image, raise the declared floor, and run the final local QA server on the verified official 24.22.3 executable. [Node security bulletin](https://nodejs.org/en/blog/vulnerability/november-2026-security-releases/) · [Official Node container tags](https://hub.docker.com/_/node)

### BAG-SEC-04 · Medium hosted gate · Per-process limits reset

Retained from BAG-080. Start limits simultaneous live verifications. Assistant and capture separately bound per-session use, simultaneous work, and per-process day windows. The windows reset on restart and overlap during rollouts. They do not cap the provider's USD charges. Before attaching a hosted key, verify the one-instance and single-revision configuration and actual provider controls. Budget notifications are alerts. The no-key path preserves manual editing and local launch findings. [Google Cloud Run instance limits](https://docs.cloud.google.com/run/docs/configuring/max-instances-limits) · [OpenAI project budgets](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform)

## STRIDE coverage

| Category | Boundaries inspected and assessment |
| --- | --- |
| Spoofing | The hosted Start check requires the exact configured origin and a successful Turnstile response bound to the expected hostname and `editor_start` action. Assistant and capture require short-lived random grants issued after Start. Browser Inspect messages require an allowed Playground origin, the current iframe, and a matching request token where relevant. [Cloudflare Turnstile validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) |
| Tampering | The receipt allowlists public files and packaging checks archive inputs. WordPress applies edits with the current revision, allowed field IDs, type-specific sanitation and native capabilities. Assistant plans require guest confirmation and migration stages drafts from reviewed, sanitized data. Browser snapshot and Undo checks protect copy identity and restore compatibility. |
| Repudiation | Package receipts identify release bytes, and the guest sees review and Apply state. The visitor is anonymous and hosted edit history is out of scope. Operator diagnostics stay private. |
| Information disclosure | Cloud Run serves approved static assets and public starter packs. The per-guest PHP bridge runs in Playground outside its web root and the host does not run PHP. Export is local and capability-checked. BAG-081 minimizes launch review to published scan inputs. Edit suggestions still transfer relevant field data to the selected provider. Tracked path and common credential-marker scans showed only the blank env example as an environment file, with no matching keys. |
| Denial of service | Request body and time limits, bounded verification and provider concurrency, and capture limits already apply. Import uses public HTTPS only, vets resolved addresses, pins the connection, rechecks redirects, limits same-origin subrequests, and parses bounded inert content. BAG-SEC-05 addresses interrupted static transfers. BAG-SEC-04 remains a hosted gate. |
| Elevation of privilege | The packaged host runs as non-root and serves static release files. The browser-owned WordPress admin does not get host authority. Hosted mode excludes Codex and fixture providers. Local Codex is configured for schema-only inference with tools and user configuration disabled. |

## Dependency and release scope

- WordPress 7.1.5 is the current stable security release in the official archive as of this review. Elementor 4.4.1 includes the vendor's security changes. The 4.4.2 notes describe fixes for Markdown response behavior, Agent Ready and the SVG picker. They do not identify a new applicable security fix for the shipped demo. Simply Static 3.8.27 is confined to local export. Keep those pins for the validated QA candidate. [WordPress release archive](https://wordpress.org/download/releases/) · [Elementor changelog](https://wordpress.org/plugins/elementor/#developers) · [Simply Static changelog](https://wordpress.org/plugins/simply-static/#developers)
- The production lock resolves seven packages. The two direct runtime dependencies are `parse5` 7.3.0 and `html2canvas` 1.4.1. Reviewed their published advisories and the maintainer pages for browser/build packages Playground 3.1.65 and Zip.js 2.7.57. The sources reviewed did not establish an applicable material advisory. This was a targeted public-source review. A full production image scan and the independently hosted Playground/PHP runtime remain outside the local verification. [Parse5](https://github.com/inikulin/parse5/security/advisories) · [html2canvas](https://github.com/niklasvh/html2canvas/security/advisories) · [Playground](https://github.com/WordPress/wordpress-playground/security/advisories) · [Zip.js](https://github.com/gildas-lormeau/zip.js/security/advisories)
- Verify the deployed image digest, confirmed custom-domain and Cloud Run HTTPS, hosted Turnstile and the account-side provider limits at release. Local smoke tests can exercise route and data contracts and the fixture flow without making a paid request.

[Owner summary](BAG-137-security.html) · [Implementation plan and verification](../tickets/BAG-138-release-stream-and-node-baseline.md)
