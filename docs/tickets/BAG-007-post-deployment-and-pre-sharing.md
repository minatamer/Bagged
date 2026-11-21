# BAG-007 — Post deployment and pre sharing

Owning phases: **10a-quality**, **10b-security-review**, **11-security-fixes**  
Depends on: BAG-006 local acceptance and the provisional visual review  
Queue: [Bagged ticket queue](README.md)

## Quality review and plan

| Surface | Review and planned action |
| --- | --- |
| WordPress setup and seed | Keep the pinned runtime, explicit seed, persistent site, stable fixture keys and package hashes. Retain the tested first-request export warm-up, plugin log and bounded resume. |
| Bakery theme and layouts | Keep one shared shell, native editor widgets and native Specials. Reuse the existing color, responsive, image and keyboard behavior. |
| Editor guide | Keep one active generation and existing recovery controls. Review late callbacks and the visible status flow. Preserve the simple generic messages in the browser and the local operator's diagnostic paths. |
| Release building | A prior compatible output currently moves aside before the candidate is published. If publishing fails, restore the prior output to the active path. Keep both errors and the saved location available to the local operator when recovery also fails. |
| Release HTTP service and checks | Preserve the scoped public file list, real 404, normal port, release receipt, Start verification and separate cache policy. The verification command checks both roots. |

Change `tools/package.mjs` for the confirmed recovery gap. Exercise ordinary build/publish and a disposable failure-path test. Keep the new ticket, linked queue and checkpoint in the same BAG-007 quality commit. Keep the export warm-up in its own BAG-005 commit after a fresh export succeeds.

The failure rehearsal moved an existing private test release aside, induced an absent candidate error, and found the original receipt back at the active path. A normal rebuild then produced release `a533b1df96645300`. The local HTTP verifier passed both roots, seven Bakery pages, 404, asset closure and Start. Project JavaScript modules passed syntax validation.

## Security review and implementation

Audit the locally packaged release using STRIDE and relevant provider and dependency guidance. Record substantial findings and careful fixes in a technical Markdown report and a short, severity-ranked PM HTML. Keep live Cloud Run, DNS, cost, credential and provider tests explicit. Run only fixes selected through the security review decision.

The two local fixes passed the archive, native startup and provider-capacity checks. [Technical security review](../validation/BAG-007-security.md) · [PM review](../validation/BAG-007-security.html)

## Future edits

Check the native editor, public route content, both package roots and guest states through the normal entry points. Preserve the tested pending, failure and recovery paths, visual focus, clean export, reviewed public source and private diagnostic logs. Return friendly statuses to visitors. Keep authoring copies and full backups private. Recheck the pinned runtime, responsive behavior, asset closure, Start admission and release boundary after material changes.
