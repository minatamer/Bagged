# BAG-180 · Prepare the local release and public handoff

The Scratch and Bakery beginner walkthroughs preceded the quality and defensive security reviews. Hosted execution and publication require the owner's separate approval. [Scratch](BAG-165-qa-scratch-to-bakery-with-assistant.md) · [Bakery](BAG-172-qa-adapt-the-sample-bakery-with-assistant.md) · [Quality](BAG-178-audit-quality-after-beginner-qa.md) · [Security](BAG-179-review-public-release-security.md)

The [BAG-147 rollout ticket](BAG-147-deploy-bagged-to-cloud-run.md#current-readiness) keeps the current cloud inventory and tracks the final image rehearsal, rollout and rollback.

## Local image

- Rebuilt the local release package `c5ec04764b2dc4bb` using the existing validated static Bakery export and current versioned workspace inputs. The SHA-256 of `dist/release.json` was `9025120253ba26684f9208306cc268bb283f0fddba9b24d062bf1976572fd094`. Repeat the full authoring export from the approved release checkout when preparing the hosted candidate.
- Built the checked-in Dockerfile for Linux amd64. The local tag is `bagged-local-preflight:c5ec04764b2dc4bb` and the local OCI image ID is `sha256:56eabcc589530b717247b492d825eee2ab9dfbb53690ef3e4a32e79ad4df7f84`. This ID is a local image record. A registry digest is recorded during an approved push.
- Ran the normal container entry point in hosted configuration with synthetic verification settings, no network interface beyond loopback and no host port binding. Node reported v24.22.3 as UID 1000. Verified 134 packaged files including the receipt and independently compared every listed SHA-256. All five ZIPs stayed under 32 MiB.
- Verified landing, workspace, public Bakery, Menu, Specials, true 404, private developer-watch route exclusion, security headers, a 64-byte HTTP video range, both versioned Blueprints, allowed Playground CORS, and the proof-required Start response. Confirmed the image excludes local env files, the local workspace, Git metadata and the watch module. Temporary test container was removed.
- The full HTTP verifier passed with fixture admission on port 46235, including the fresh starter links, eight Bakery pages, fallback routes, editor archives, and bounded Start. Its older assertion expected starter links to resume a saved copy. The verifier now checks the explicit fresh-copy links. Normal Codex mode was restored on the same port afterward.
- The isolated WordPress verification passed all five Bakery seasonal menus and confirmed Scratch still starts without a seeded seasonal menu. [Seasonal verification](BAG-181-seed-seasonal-bakery-menus.md)
- Packaged delivery and the local Codex browser editing evidence cover different parts of the release. A real Cloud Run HTTPS session and vendor verification remain the [hosted editor parity test](BAG-157-verify-cloud-run-wordpress-editor-parity.md).

## Google Cloud and GitHub

The project, budget and Turnstile/OpenAI secrets were created by the owner. Project visibility and secret references were verified through read-only metadata. The budget setup is owner-reported. The Cloud Run Admin API returned `SERVICE_DISABLED` and no custom domain is configured for this release. Secret values were never read. The approved deployment will provision the minimum necessary Google Cloud resources, verify the first candidate on its exact HTTPS origin, and add the custom domain after it is acquired.

The intended public configuration is one database-free Cloud Run service, request-based billing, zero minimum instances and an initial service-level maximum of one. The first hosted smoke run keeps paid AI off. Verify the actual service, Turnstile hostname, runtime identity, active revision and provider controls before enabling OpenAI as the public provider. [Cloud Run container contract](https://docs.cloud.google.com/run/docs/container-contract) · [Cloud Run instance settings](https://docs.cloud.google.com/run/docs/configuring/max-instances) · [Cloud Run secrets](https://docs.cloud.google.com/run/docs/configuring/services/secrets)

The public-facing README and documentation index link to the local setup, owner checklist, scoped security review, and release instructions. The [portfolio handoff](../PORTFOLIO_HANDOFF.md) records original screen sources and separate README and Upwork exports. Review GitHub visibility, license intent, and account-side secret protection at publication. No visibility change, cloud deployment, registry upload, or paid validation was performed in preflight.
