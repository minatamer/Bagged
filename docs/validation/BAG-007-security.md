# Bagged security review

**Scope.** Local source, WordPress authoring and export, packaged Bakery, temporary editor, Start, Docker and the proposed single-service Cloud Run deployment. The audit checked real local artifacts and the observed provider/configuration boundaries.

## Findings

### BAG-SEC-01 · Medium · Broad public seed inputs

`tools/package.mjs` recursively collects `fixtures/`, `elementor/`, `design/` and WordPress source directories. The resulting seed and theme ZIPs are intentionally readable as public editor assets. A future private backup, scratch file or local setting saved below one of those directories could ship inside a public archive. The existing verifier checks the outer asset path and its digest. A wrong entry can still have an expected outer ZIP name and a valid digest. The present release contains the synthetic fixture set.

**Fix plan.** Define the exact public source entries for the three project ZIPs. Derive the allowed JPEG filenames from the reviewed fixture media map. Copy the three guide files explicitly. Reuse the archive map when verifying the actual ZIP members and reject an unexpected file count or name. Keep the official Elementor package pin and digest. Verify with a temporary test marker in a source directory and confirm the packaged ZIP omits it, then confirm the same real seed boots.

### BAG-SEC-02 · Medium · Hosted verification can fill the service's outbound capacity

The sole dynamic route bounds the incoming JSON and provider response, checks the browser origin and enforces the exact hostname and action returned by Siteverify. Each well-formed request that reaches the hosted verification function can still occupy a provider call for up to 4.5 seconds. A busy queue can delay legitimate starts and compete with static reads on the small intended service. Cloud Run instance limits and concurrency settings govern capacity. [Google Cloud concurrency](https://docs.cloud.google.com/run/docs/about-concurrency) [Cloudflare server validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)

**Fix plan.** Cap live in-flight Siteverify calls per process at eight. Reject excess Starts with the existing generic unavailable response and a short Retry-After header. Release the slot on success, denial, timeout and provider error. Keep the deterministic local verifier, exact checks and deadlines. A scripted local provider stub will confirm the cap, static route availability during saturation, release after timeout/failure, and the independent checks for allowed hostname and action. Live widget, production throughput and billing remain release-environment checks.

## STRIDE map

| Area | Observed boundary and residual risk |
| --- | --- |
| Spoofing | Start checks configured Origin, Siteverify success, hostname and action. The browser receives the public site key. Synthetic admin login stays in the temporary WordPress instance. The real widget hostname, key and TLS need the hosted check. |
| Tampering | Root files come from the release receipt. Vendor archives use recorded checksums. A staged output replaces the previous compatible release with recovery on publish failure. Archive input selection needs BAG-SEC-01. |
| Repudiation | Release receipts and image revisions are the operator's trace. The app serves a demo without visitor identities or edit history on the host. Preserve private export and provider-side operations logs. |
| Information disclosure | Package and HTTP checks exclude WordPress administration, local databases and logs from the served root. Seed assets are intentionally public and contain fictional data. CORS is scoped to the applicable official Playground origins. BAG-SEC-01 covers ZIP contents. Keep backups and app passwords local. |
| Denial of service | Start has request and verification deadlines and a single provider call. BAG-SEC-02 bounds overlapping live calls. At release, check managed service limits, watch error rates and verify spend in USD. An instance limit does not act as a billing cap. |
| Elevation of privilege | The shipped server runs as UID 1000 and serves static outputs. WordPress and PHP run in private authoring or temporary browser contexts. Keep official MCP authorization separate from visitor credentials. |

## Dependencies and operational checks

- Inspected the locked Playground CLI and client 3.1.65 and Zip.js 2.7.57, the actual WordPress 7.1.5 runtime, Elementor Free 4.4.1 and Simply Static Free 3.8.27. Review the pinned release and public maintainer notices again at launch and after changes. This audit used public sources and local code and did not send the package inventory to a scanner. [Playground advisories](https://github.com/WordPress/wordpress-playground/security/advisories) [Zip.js advisories](https://github.com/gildas-lormeau/zip.js/security/advisories)
- Elementor's 4.4.1 notes list renewed permission and data checks. Its archive still runs in the isolated visitor copy. Simply Static runs during local authoring and export. Repeat the native save, clean export and temporary boot after updates. [Elementor changelog](https://wordpress.org/plugins/elementor/#developers) [Simply Static changelog](https://wordpress.org/plugins/simply-static/#developers)
- In the authorized hosted environment, use the exact HTTPS origin and hostname, a matching Turnstile widget and least-privilege secret access. Check valid Start, denial, missing config, public read availability during provider failure, DNS/TLS and traffic rollback. Review Cloud Run capacity and budget with the owner. [Secret configuration](https://docs.cloud.google.com/run/docs/configuring/services/secrets)

## Selected local fixes and evidence

- **BAG-SEC-01.** The package and verifier share the exact project archive member list. A synthetic stray file placed under fixture media during the build was omitted. The verifier loaded every project ZIP and checked its entries, hashes and the reachable resource URLs. The final package booted the actual WordPress dashboard in Codex.
- **BAG-SEC-02.** A local Siteverify stub held eight checks open, rejected the ninth with HTTP 503 and `Retry-After: 2`, and served the Bakery and guide while all eight slots were occupied. The hosted-mode path rejected mismatched hostname and action, denied proof, provider error and timeout. A second burst demonstrated recovery of the full eight slots. The separately built non-root image (UID 1000) served both roots and the true 404, and returned a closed HTTP 503 for Start without live credentials.
- The final local release is `8e1ae577dbe9c590`. Both fixes were selected provisionally in AFK. Live provider, hosted capacity, rollout, registrar, DNS/TLS and the owner's review remain open.

The [PM review](BAG-007-security.html) summarizes the decisions.
