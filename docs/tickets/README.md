# Bagged ticket queue

The [blueprint](../WORDPRESS_DEMO.md) owns product and acceptance decisions. Use this queue in dependency order. Each packet ends in something the next packet can verify or use. The build progress block in the blueprint owns the current phase and approval record. Track ticket results here only after checking the actual work.

| Ticket | Outcome | Hard dependency | Status |
| --- | --- | --- | --- |
| [BAG-000](BAG-000-plan.md) | Review the planning allocation for an authorized local commit | Ticket plan review and separate Git permission | [Local plan committed](COMMIT_PLAN.md) |
| [BAG-001](BAG-001-feasibility.md) | Make one native Page and Special round-trip through authoring, export and a clean editor copy | None | [Native slice verified, remaining checks recorded](../validation/BAG-001.md) |
| [BAG-002](BAG-002-foundation.md) | Reproducible source sync, WordPress settings, Specials and fixtures | Runtime evidence from BAG-001 for version-specific execution | Clean setup, seed and preservation checked |
| [BAG-003](BAG-003-bakery.md) | Seven native customer pages, USD menu and styled 404 | Demonstrated native Page, Special, export and seed paths from BAG-001, plus BAG-002 | Bakery and native layouts checked |
| [BAG-004](BAG-004-editor-guide.md) | Guided Elementor and WordPress edits with real preview, recovery and reset | Tested temporary runtime from BAG-001 and BAG-003 starting content | Local guide and temporary saves checked |
| [BAG-005](BAG-005-release.md) | One local Cloud Run-shaped release with a verified Start path | BAG-003 and BAG-004 | Local HTTP and container checked |
| [BAG-006](BAG-006-rehearsal.md) | Reproducible local release and documented maintenance evidence | BAG-005 | [Rehearsal and open checks](../validation/BAG-006.md) |
| [BAG-007](BAG-007-post-deployment-and-pre-sharing.md) | Quality review, defensive audit and selected local fixes before sharing | BAG-006 and visual review | Local fixes verified, owner review provisional |

## How to sequence the work

BAG-001 keeps the experiment to one native Page and one published Special. If an approved runtime action needs OS consent, a persistent connector credential or a protected external action, record which acceptance item remains blocked. A proven native path can support work that is independent of an unavailable connector; the official same-page MCP authoring gate still requires evidence. Complete independent source work when possible and keep unmet implementation requirements visible.

BAG-002 through BAG-006 run inside Phase 07. Check each changed feature at its normal entry point and inspect the complete settled diff against its ticket. Retain receipts for native editor read-back, content parity, route behavior, browser states and the local package. Treat unverified behavior as pending. Keep reviews and local commit permissions separate.

After the build queue, Phase 08 checks measured bottlenecks and bounded failure paths in Playground and Start if still relevant. Phase 09 reviews the actual bakery and editor guide. Phase 10a handles functionality-preserving quality cleanup, Phase 10b records a defensive security audit and proposed checks, and Phase 11 handles selected local fixes. Phase 12 prepares handoff with the Bagged README cover and a separate exact 4:3 Upwork thumbnail from verified product visuals. Save artwork source, dimensions and small-card check in the handoff. The separate thumbnail is planned for final repo placement and Downloads delivery.

Live Cloud Run deployment, a live Turnstile widget, the Cloudflare Registrar domain, DNS and managed TLS belong to an authorized hosted release. Local packaging and simulated admission continue independently. Use the approved product scope and the [verification matrix](../WORDPRESS_DEMO.md#29-verification-strategy-and-acceptance-matrix) to settle acceptance.
