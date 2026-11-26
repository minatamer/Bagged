# BAG-138 Close interrupted downloads and use the patched Node runtime

Implements BAG-SEC-05 and BAG-SEC-06 from [BAG-137](BAG-137-final-security-audit.md). Both changes fit the existing public service and local development setup.

## Plan and acceptance

1. In `tools/serve.mjs`, use one awaited Node stream pipeline for the file body, with optional range bounds. Preserve receipt checks, MIME, cache headers, HEAD, byte ranges, not-modified responses, and the generic static error response. Reuse the current top-level error handling.
2. Use official Node 24.22.3 Alpine in `Dockerfile` and declare 24.22.3 as the minimum in package and lock metadata. Keep the installed system Node and existing projects untouched. Verify a side-by-side QA executable with the checksum in the official Node release, then run the final local candidate on it. Document the supported version in the README and workflow.
3. Run the full Node suite and final release verifier. Confirm actual downloaded bytes for a full public archive and the existing video-range contract. Verify the managed serving runtime and recheck both starters through the in-app browser using the fixture. No hosted deployment or paid call is required for this ticket.

## File-level commit plan

`BAG-138 Close interrupted asset streams and update Node` owns `tools/serve.mjs`, the new streamed archive check in `tools/verify.mjs`, `Dockerfile`, `package.json`, `package-lock.json`, `README.md`, the version and release notes in `docs/LOCAL_WORKFLOW.md`, the current boundary paragraph and fix progress in `docs/WORDPRESS_DEMO.md`, this ticket and its index/plan rows. The handoff URL is recorded in the manual checklist.

## Verification

- **BAG-SEC-05 fixed.** Full and ranged files use the same awaited pipeline. The release verifier passed GET, HEAD and video range checks. It fetched the complete 24,810,482-byte Elementor archive and matched its length, ETag and SHA-256 to the release receipt. Disconnect handling was verified against the Node stream contract and by reviewing both response branches.
- **BAG-SEC-06 fixed locally.** The official Windows Node 24.22.3 binary matched the vendor's SHA-256. It ran the packaging step, 50 passing tests, 41 syntax checks and the local QA service. The Dockerfile uses the published 24.22.3 Alpine tag. Docker Desktop was unavailable for a local image run. Verify the image runtime and digest before Cloud Run promotion.
- Release `f7defe00d0a6c061` passed the packaged HTTP verifier for 130 files, all eight public Bakery pages, 404, both Blueprint and fallback paths, and Start admission. In the Codex browser, Scratch started and showed its blank preview. The saved Bakery restored, rendered Home and Menu, and enabled Inspect with the correct heading target. The in-app automation did not complete the nested-frame click into Elementor. That click-through remains on the [manual checklist](../validation/BAG-134-135-manual-checklist.md).
- Read-only validation found no additional actionable issue in the changes. Hosted Turnstile, Cloud Run and paid provider configuration remain release checks. Browser smoke used an isolated fixture copy, and the QA endpoint uses the ordinary local provider default.
