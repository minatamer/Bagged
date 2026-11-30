# BAG-157 — Local release and Cloud Run editor parity evidence

## Reference release

| Item | Observed value |
| --- | --- |
| Rehearsal | November 30, 2026 |
| Source | `966d2a3b6806542ec40adb8b4b32296f28751083` |
| Packager release | `7ca16024b76f6793` |
| `dist/release.json` SHA-256 | `71afef972959884ca67ea4fc1e5382087339e484a71ea23a50778c4dcbedc6c6` |
| Runtime | Node `24.22.3`, Playground client `3.1.65`, WordPress `7.1.5`, PHP `8.3`, SQLite, Elementor Free `4.4.1` |
| Public sample input | Previously prepared `export-78fe78cf` Simply Static export, copied with the pinned archives into an isolated checkout |

The rehearsal used the committed sources packaged under `.local`, a copied static export and disposable WordPress files extracted from pinned packages. The working demo and its saved copies were outside the rehearsal. Rebuild the final candidate and record its own receipt once the release commit is selected.

## Local fixture HTTP and unit checks

- `node tools/package.mjs` confirmed nine Bakery routes and produced the receipt above. Its largest entries were `elementor.zip` (24,810,482 bytes) and `restore-runtime.zip` (23,930,824 bytes), within the package verifier's 32 MiB limit.
- `node tools/verify.mjs` passed against `http://127.0.0.1:47541` served by `tools/serve.mjs --local --turnstile-fixture` with paid mode disabled. It verified 131 files including the receipt, the landing page, eight Bakery pages, redirects, a real 404, a landing-video byte range, limits on Start, both starter Blueprints and fallbacks, and local editor resources. The loopback request first hit the Windows sandbox's `EACCES` boundary. A narrowly scoped outside-sandbox run completed and shut down the temporary server.
- `node --test tools/runtime-config.test.mjs tools/editor-autosave.test.mjs` passed 19 of 19 tests, including hosted mode configuration, fixture denial in hosted mode, in-place Undo, a second-tab conflict, and recovery after interrupted startup or a failed checkpoint.

## Linux container rehearsal

The repository Dockerfile built and loaded `bagged-bag157:baseline-966d2a3` on Docker Desktop Linux `29.9.3`. The build used the locked production dependencies and Node base image `node:24.22.3-alpine@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5`. The local OCI index digest was `sha256:67afa90e50021563173312692fe6c181ff1cc1b193106dda5e907a670d2c6a71`. The `linux/amd64` image manifest digest was `sha256:52671ca5d9bbb952ca5cfd7d73a6a0ec9541d5c8fd2579bb6016a5a7d9991128`.

Both temporary containers used the Dockerfile's `node tools/serve.mjs` command, `K_SERVICE=bag157-local`, `PORT=8197`, `FRONTEND_ORIGIN=https://bag157.test`, and `FAKE_MODE=false` and `PAID_DEMO_ENABLED=false`. Each listened on `0.0.0.0:8197` as UID 1000. Both had network mode `none` and zero published ports. The probe used HTTP from inside the container to model the connection behind TLS termination and checked the exact HTTPS origin used in browser-facing responses.

| Check | Result |
| --- | --- |
| Shipped contents | Application root and server tool allowlists matched. The receipt SHA-256 matched the isolated package and all 130 asset hashes and byte counts matched the receipt. |
| Routes, framing and transport | `/`, `/demo/`, `/demo/sample/` and the sample menu returned 200. The legacy editor and Bakery routes returned 308 to the canonical paths, a missing route returned 404, and the video served a 64-byte `206` response and rejected an invalid range with `416`. Responses carried HSTS and `nosniff`, and the workspace used `noindex` and allowed the two Playground frame origins in its CSP. |
| Hosted Start with missing keys | Start returned `503 verification_config`, `Cache-Control: no-store` and no admission cookie. A mismatched request origin returned `403`. |
| Hosted Start with simulated verification | An external test fixture replaced the Siteverify fetch inside the process. The image kept the hosted route active with its local fixture switch disabled. It accepted the known response, emitted a `Secure`, `HttpOnly`, `SameSite=Strict` cookie scoped to `/demo/start`, and reused the grant for the other starter. The response used the correct Bakery or Scratch Blueprint and same-origin package paths, with temporary official Playground fallback URLs and assistant billing disabled. Missing or rejected proof, wrong verification hostname or action, upstream failure and bad provider configuration produced seven expected outcomes, including rejected proof submitted with an existing cookie. |
| Same-origin process replacement | Two sequential servers in the same image reproduced the grant boundary. The prior cookie returned `200` on its original worker and `428 proof_required` on the replacement. A new simulated proof issued a fresh grant, and the workspace reused it for the second starter at the same configured origin. |
| Versioned packages | Six representative SDK/archive response bodies totaled 51,845,018 bytes and matched the receipt SHA-256, length, MIME and ETag. This included Elementor, the restore runtime, the theme, the site plugin and the starter fixture ZIP. Allowed Playground origins received scoped CORS and an unrelated origin did not. |
| Older asset path | The isolated container returned `404` with `no-cache` for `/demo/releases/a9893c636b1c8479/restore-runtime.zip`, which exists in a separate local release. The approved same-origin rehearsal must prove older asset retention or the saved-copy recovery path before promotion. |

The network-disabled rehearsal used a simulated provider. The [BAG-148 localhost evidence](../tickets/BAG-148-verify-turnstile-env-setup.md) records the genuine widget check.

## Local native editor evidence

The stock PHP-WASM regression booted the packaged Bakery with its local filesystem mount and pinned SQLite integration. It checked the native destinations, rendered WordPress media screens, and verified that opening Customer Preview left Undo history untouched. Customizer widget placeholders, edits and assignments passed. The Inspect checks generated the expected Home heading and image editor routes and returned the highlight script from the actual Elementor Menu edit response and WordPress About edit response. Eight scenarios passed checkpoint, preview and prior database restoration through Pages, including Site Settings, a test image, branding, page creation, native autosave, restaurant templates and seasonal templates. The Settings restore reused the open runtime.

For Scratch, an isolated copy of the same regression loaded the pinned WordPress ZIP directly into PHP-WASM, avoiding the Windows filesystem mount. WordPress media and Inspect checks passed. They exercised a rendered storefront, Site Identity, Reading and the new-page block editor response, including the expected highlight script. Twelve scenarios passed checkpoint, preview and prior database restoration through Reading, including Site Settings, media, branding, draft creation, native autosave, restaurant templates, seasonal templates, Pages, Specials, design and navigation. The Settings and design restores reused the open runtime. These counts describe the verified portions of the native regression at the rehearsal checkpoint.

These native checks use the bundled WordPress and Elementor code to validate rendered responses and checkpoints. Nested frame interaction and browser storage require the browser run.

## Local browser evidence

The same release served the Scratch workspace over a separate fixture-only loopback port. The in-app tab open returned `Browser is not available: iab`, and a provider inventory showed no enabled Codex browser surface in the verification session. Editor clicks, nested iframes, browser storage and responsive interaction are unverified in this browser session. The temporary loopback server was stopped after the check.

Separate local release `32c83d86ccad1cb1` reached both in-app starter workspaces, opened the Bakery Elementor Menu canvas and the Scratch Site Title route, and verified responsive landing widths. It also verified a WordPress Customizer palette edit in the Bakery customer Preview and two successive Undo actions. [BAG-156 responsive and editor entry evidence](../tickets/BAG-156-position-bagged-around-wordpress-customization.md) · [BAG-153 palette and Undo evidence](BAG-153-assistant-parity.md)

## Corrected export build on the local Linux runtime

The committed source `70053a7049e7d101b1b8ff3004b5d3a4c526fd6e` produced release `1b2bf8cf68c5bcbb` from a clean Git export. The regular loopback verifier checked 134 files including the release receipt. A separate artifact check parsed the shipped workspace JavaScript, matched seven packaged PHP and JavaScript members to the tracked files, and confirmed that both starter Blueprints load the corrected archive. Native WordPress runs from this release generated the editable project ZIP and verified the PDF route boundary in both starters.

The network-disabled repository Docker build reached `npm ci` and failed on registry DNS. The local rehearsal image instead reused the already verified production dependency layer after the committed `package.json` and `package-lock.json` matched it byte for byte. The rehearsal replaced the packaged app and server files. It used Linux x64, Node `24.22.3`, UID 1000, network mode `none`, and zero published ports. The OCI index digest was `sha256:3396846263434fbd126f7ba9cfa48e32f3929bcc50d8c0a12b07722658f41b2b`. The receipt digest was `ca13a08ad317fb48a5b3e1687f9121de7d12aaab1c010390dc1d20db0a4da62e`.

Both hosted-shaped modes passed. The fixture admitted both starters, exercised seven rejection cases and matched 51,910,459 downloaded bytes to the receipt. All 133 assets matched their hashes. An uncached restore ZIP URL from the previous release `7ca16024b76f6793` still returned 404. Confirm recovery or retention on the owner-approved candidate before promotion.

## Local in-app startup, checkpoint and Undo

A prior local editor attempt timed out before the remote Playground connection callback. Two bounded Codex in-app browser probes then used the same dedicated PHP 8.3 recipe without installing WordPress. The official client served alongside the remote runtime returned its PHP marker in 3.77 seconds. Bagged's packaged client 3.1.65 returned it in 1.27 seconds. Those runs show an available runtime on both paths. They leave the cause of the earlier timeout open.

Both client paths opened the real Scratch WordPress dashboard with release `3a7e43c64226f89d` and its normal Scratch Blueprint. On the packaged client, Ask Bagged used local fixture responses to review and save the Site Title “Pinned Scratch Proof.” General Settings and the workspace's saved state confirmed the write. Reload reopened General Settings with the same value. One confirmed **Undo** restored “Your business” in the same native field, and the workspace showed **Saved to this browser**. This check used local admission, with production Cloud Run and the payment-dependent provider outside the rehearsal.

The exact clean packaged release `3a9dc947f9d08c9c` subsequently started Bakery using the packaged client and standard Content Security Policy. The fixture-assisted palette and Country Sourdough price edits saved to WordPress, and live Menu Preview displayed `US$8.29`. The local release verifier passed 134 packaged files, and the exact committed test suite passed 94 tests.

## Checks requiring the approved release candidate

| Surface | Status | Evidence to collect |
| --- | --- | --- |
| Cloud Run HTTPS candidate | Owner pending under [BAG-147](../tickets/BAG-147-deploy-bagged-to-cloud-run.md) | Record the image digest, revision, effective configuration, real TLS and Cloudflare Turnstile. Download the largest resources over the public candidate connection and open the remote Playground runtime from the exact matching origin. |
| Canonical HTTPS origin | Owner pending under BAG-147 | Repeat critical delivery, genuine Start for both starters, same-origin checkpoint and Undo checks on the promoted canonical host. The [BAG-148 localhost evidence](../tickets/BAG-148-verify-turnstile-env-setup.md) covers the genuine widget on a separate local origin. |
| Same-origin revision replacement and rollback | Owner pending under BAG-147 | Keep a previous-revision tab with a saved edit and image. Exercise uncached older asset delivery, renewal of Start and reopening of the saved copy, then restore the prior revision and verify the saved edit, media and Undo. Record configuration before and after. |
| Browser and physical-device editor acceptance | Pending on the approved candidate | Follow the [BAG-157 editing sequence](../tickets/BAG-157-verify-cloud-run-wordpress-editor-parity.md#execution-and-evidence) in the Codex in-app browser for desktop. Record laptop Elementor authoring, WordPress block edits, browser persistence, storage denial and fallback. Capture preview, Inspect and recovery on tablet and phone separately from responsive viewport checks. |
