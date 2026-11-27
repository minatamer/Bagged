# BAG-147 — Deploy Bagged to Cloud Run

- **Status** Planned. Hosted execution requires owner authorization.
- **Depends on** [BAG-005](BAG-005-release.md), [BAG-137](BAG-137-final-security-audit.md), [BAG-138](BAG-138-release-stream-and-node-baseline.md), [BAG-145](BAG-145-restore-last-wordpress-screen.md), [BAG-146](BAG-146-hosted-turnstile-admission.md), [BAG-148](BAG-148-verify-turnstile-env-setup.md)
- [Bagged ticket queue](README.md)

## What ships

Follow the established setup of a versioned Linux image in Artifact Registry, one Cloud Run service, Cloudflare Registrar/DNS and Google-managed HTTPS. The image serves the landing page `/`, private workspace `/demo/`, and public Bakery sample under `/demo/sample/`. The workspace uses WordPress Playground and keeps copies in the browser. The Node service owns Start, the bounded assistant and public capture routes. No hosted WordPress database is planned. `trybagged.com` is the documented target. Confirm ownership and service details before making changes. [Bagged local workflow](../LOCAL_WORKFLOW.md#google-cloud-and-cloudflare)

BAG-005 established a reproducible local package and HTTP contract. Its reference to `/editor/start` predates the current routes. Use the committed Dockerfile, `dist/release.json`, `POST /demo/start`, `POST /demo/assistant` and `POST /demo/capture` as the release baseline. Carry forward immutable resources under `/demo/releases/<release>/`, true 404s, narrow Blueprint CORS, security headers and the non-root runtime. Update stale handoff references during execution. [HTTP routes](../../tools/serve.mjs) · [Container recipe](../../Dockerfile)

| Reference | Practice to carry forward |
| --- | --- |
| [Retailor release runbook](../../../Retailor/docs/operations/RELEASE.md) | Fingerprint committed source, record the actual OCI digest, stage a named revision, retain the previous revision and verify the canonical host after promotion or rollback. |
| [Retrosum manual deployment](../../../Retrosum/docs/operations/MANUAL-DEPLOYMENT.md) | Confirm domain ownership, use Google's exact DNS records and start with Cloudflare DNS-only during certificate provisioning. Preserve unrelated records. |
| [ClipBuilder Cloud Run runbook](../../../ClipBuilder/docs/operations/CLOUD_RUN_PUBLIC_DEPLOYMENT_2026-10-07.md) | Bind secrets per runtime identity and match the widget and application origin to the hostname. Record paid activation separately from no-key smoke tests. |

## Decisions and inputs before execution

| Input | What to confirm and record |
| --- | --- |
| Account and scope | Google Cloud project, billing account, region, Artifact Registry repository, Cloud Run service and deployer identity. Confirm the approved spend and whether a service already exists. Record existing service settings before edits. |
| Domain and TLS | Ownership and access for `trybagged.com`, canonical hostname and intended handling of alternates. Select a supported Google-managed HTTPS path. Use direct Cloud Run domain mapping only if the selected region supports it and its preview limitations are accepted. Otherwise price and approve the supported Google HTTPS load-balancer path before provisioning. [Cloud Run domain options](https://docs.cloud.google.com/run/docs/mapping-custom-domains) |
| Admission and runtime identity | Separate approved candidate and canonical host settings. For each, use the exact `FRONTEND_ORIGIN`, matching `TURNSTILE_SITE_KEY` and the correct enabled Secret Manager version for `TURNSTILE_SECRET_KEY`. Give the runtime identity access only to its referenced secrets. Use hosted mode and `editor_start`. [Cloud Run secrets](https://docs.cloud.google.com/run/docs/configuring/services/secrets) |
| Paid features | Set `FAKE_MODE=false` and `PAID_DEMO_ENABLED=false` and omit the OpenAI key for the initial candidate and cutover. Enable paid OpenAI through the optional gate below. Local Codex and fixture mode stay local. |

## Execution sequence

1. **Freeze and verify the release.** Start at a clean reviewed Git commit and check BAG-148's genuine localhost Turnstile evidence. Run `node tools/wordpress.mjs export`, `npm run package`, `npm run verify` and the editor/server tests. Build the exact committed Dockerfile with the generated `dist` on the target Linux architecture. Run the image locally in hosted mode with a test configuration and confirm non-root execution, `$PORT` binding, route and header behavior, correct release manifest/resources, static video `Range` responses and exclusion of local data and secrets. Record Git SHA, release ID/manifest digest, Linux image architecture and the registry digest.
2. **Stage by digest with paid AI off.** With cloud authorization, deploy that digest to a named revision. Use request-based billing, zero minimum instances and a service-level maximum of one initially. Check the effective revision and service configuration. If a live revision exists, keep it serving while checking the candidate at a revision tag. For a first deploy without a prior revision, agree how to restrict and withdraw the bootstrap service before enabling public invocation. Run protected checks only on an approved HTTPS candidate origin configured for that exact host and widget. A production-origin revision tested through a tag can serve static checks, while protected Start must enforce the configured origin. Keep rollback revision IDs and settings. [Cloud Run rollouts and rollback](https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration) · [Service scaling limits](https://docs.cloud.google.com/run/docs/configuring/max-instances-limits)
3. **Connect and verify the canonical host.** Record the previous DNS state. Apply Google's exact required records in Cloudflare, DNS-only during certificate provisioning where that path requires it. Preserve unrelated mail and TXT records. Wait for resolvable DNS and valid Google-managed TLS. Use the same verified digest with the canonical origin and widget settings. Confirm alternate hosts follow the approved redirect or deny policy for protected actions. Candidate and canonical workspaces are tested separately because browser storage is origin-scoped.
4. **Promote and confirm.** Send canonical traffic to the named compatible revision and repeat critical smoke checks there before public sharing. Verify open sessions can still request the release resources they reference after promotion and rollback. If the candidate cannot serve previous immutable paths for active sessions, validate recovery to a compatible current build with the saved copy intact before promotion. Record the retained release or tested recovery. Remove only temporary revision tags created for this rollout after verification.

## Hosted acceptance and rollback

| Area | Evidence to retain in the release receipt |
| --- | --- |
| Public delivery | Status, expected canonical behavior, valid TLS, headers/cache and real 404. Check landing, all five Bakery pages and phone/tablet navigation. Spot-check hero playback, versioned Blueprint/archive resources and one real video `Range` response. |
| Private editing and anti-bot | In the Codex browser open both starters. Make an edit, switch to Preview, return to the same editor, refresh the saved session, and exercise Undo. In Bakery, add one seasonal page and verify its saved preview. Check a genuine live Turnstile start and same-session reuse. If the provider requires interaction, record that outcome and verify the dialog. Use BAG-146's deterministic evidence for silent success, interactive and rejected variants, and verify the hosted origin boundary. Keep screenshots temporary unless the owner asks to retain them. |
| No-key behavior | Manual editing, Inspect and local launch findings remain usable. The assistant shows its unavailable state. Public capture remains subject to the scoped grant and existing bounds. Verify an authorized neutral HTTPS capture only if approved for the hosted check. |
| Operational recovery | Record candidate/canonical origins, timestamps, commit, release ID, image digest, revision names, traffic allocation, config names without values, observed faults and the rollback result. Stop promotion or restore the prior compatible named revision if TLS, admission, saved work, critical routes, asset compatibility or cost controls fail. With no prior revision, withdraw the first launch and restore only recorded DNS changes as needed. Verify the live host and release ID again after reversal. |

### Optional paid activation

For this gate, require a dedicated OpenAI project, a scoped Secret Manager reference, an effective service-level maximum of one and one active traffic revision. Verify provider-side limits, usage alerts and observable behavior after restart. BAG-137 found that Bagged's 240 assistant and 60 capture attempts per 24-hour window are per process, so restarts and overlapping revisions can reset allowances. Budget notifications are alerts. If the available controls fail the agreed spend envelope, keep `PAID_DEMO_ENABLED=false`. If authorized, enable the key and switch together, run one representative hosted assistant request, compare the usage record, and verify that returning to the no-key revision keeps the core workspace functional. [BAG-137 finding](../validation/BAG-137-security.md#bag-sec-04--medium-hosted-gate--per-process-limits-reset)

## File-level plan

- `docs/LOCAL_WORKFLOW.md` for the verified commands, origin bindings, rollout and rollback. Record the evidence in `docs/validation/BAG-147.md` during execution. Update this ticket and the index with independent local, hosted and paid statuses.
- Use the existing `Dockerfile`, `.dockerignore`, `.env.example`, `tools/package.mjs` and `tools/verify.mjs` as inputs. Stage a file only if verified release work requires a corresponding change. Add the exact paths and reason to the [commit plan](COMMIT_PLAN.md#hosted-release-preparation) before staging.
