# BAG-154 — Clean up temporary local artifacts when disk space is needed

- **Status** Optional, planned. Run only when the owner requests a cleanup pass.
- **Depends on** None. This is local maintenance and can stay open while feature and release work continues.
- **Workflow** [Local authoring, backup and release](../LOCAL_WORKFLOW.md)

This maintenance pass is independent of [BAG-160 owner acceptance](BAG-160-run-complete-owner-acceptance.md). Keep the packaged release and any proof archives needed for that checklist. When checking process ownership, use the workspace's [default-port rule](../../AGENTS.md#local-ports).

## Starting candidates

The 28 November 2026 inventory found about 3.15 GiB across these three disposable QA copies. Recheck the paths and sizes when this ticket runs.

| Path | Observed size | Cleanup scope |
| --- | ---: | --- |
| `.local/bagged-undo-preference-qa/` | 1.35 GiB | Completed Undo-preference QA copy |
| `.local/editor-native-ui-text-undo-trace/` | 0.91 GiB | Completed text Undo trace copy |
| `.local/qa-undo-media/candidate/` | 0.89 GiB | Candidate checkout only. Keep the screenshots, recordings and timing evidence in its parent folder. [BAG-134 evidence](BAG-134-reduce-undo-latency.md#verification) |

The wider historical inventory was about 9.8 GiB including these three candidates, the other `editor-native-ui-*` copies and old Undo trace snapshots. Treat that as an estimate of candidates to review. Keep any evidence required by an open ticket or explicitly retained by the owner.

## Future candidates

- Look for completed QA copies, editor regression outputs, preview or packaging candidates, generated archives, temporary screenshots and logs, and rebuildable caches. Verify what created each candidate and whether it is still referenced. A name pattern or age is a lead for review.
- Preserve `.local/site/`, authoring copies and real backups, `.local/packages/`, local environment files, the working Node runtime and dependencies, `dist/` and its receipt, and the retained compatible rollback artifact. Protect `.local/latest-export.txt`, `.local/pending-export.txt`, and their targets. At the time of the audit, the targets were `.local/export-78fe78cf/` and `.local/export-Qg57sG/`. Resolve the pointers again before cleanup.
- When QA evidence and a generated checkout share a folder, select the generated subtree and leave the retained evidence in place. Leave items with unclear provenance, active process ownership or a current work reference for later review.

## Execution and acceptance

1. Record exact candidate paths, sizes, purpose, and evidence to keep. Check active Bagged and QA processes and current export and release references. Verify resolved paths stay within the Bagged workspace before any recursive deletion. Skip paths that resolve through links or junctions.
2. Remove only the selected paths during the requested cleanup pass. Review entries individually before including them in a batch.
3. Record what was removed, what was kept, and the measured space reclaimed. Confirm the retained authoring data, export targets and release receipt still resolve. If the demo was already running, check it is still reachable. Confirm the cleanup leaves tracked files untouched apart from any maintenance notes.

## File-level plan

- `BAG-154 Plan optional local artifact cleanup` adds this ticket, its queue entry and the matching commit-plan entry. Record any later cleanup results in this ticket.
