# BAG-136 Audit code quality before manual QA

Baseline is `70aa46e` plus the local BAG-134 Undo and BAG-135 Media Library changes. This pass preserves the guest flows, native WordPress behavior, and design. The earlier quality review is [BAG-079](BAG-079-code-quality-review.md).

## Review and implementation plan

| Surface | Evidence and decision |
| --- | --- |
| Guest startup, refresh, and Undo | Refresh and replacement Undo each create a Playground iframe, configure bounded boot, clean up failed frames, and decide whether to fall back from the pinned bundle. These routines already drifted in one recovery path before BAG-134. Share frame ownership and the bundle fallback decision. Keep startup progress in the startup caller and the Retry behavior/text in the Undo caller. |
| Customer Preview and Inspect | The Preview/Inspect toggle waits for an unbounded current-URL probe before the navigation can start. The workbench already keeps a valid preview path and uses a short URL probe elsewhere. Apply the same bounded lookup and use the saved page when a slow probe cannot answer. Preserve cancellation and fresh Inspect tokens. |
| Read-only launch review | Each scanned link currently recreates an array of the rendered pages and parses candidate URLs again. Index the first rendered result per normalized route once. Preserve the scan, issue caps, visibility and link semantics, partial results, and read-only behavior. |
| Save, storage, and PHP editors | Keep the content fingerprint, media/SQLite compatibility check, rollback and IndexedDB revision check at their respective boundaries. These protect distinct work. Keep the current native settings permission and nonce checks and the screen-scoped Media Library changes. |
| Landing and theme | The product and theme share the section scroll controller and directional assets across their own surfaces. The loading components and typography intentionally differ between the landing, workspace and private customer site. Preserve motion, keyboard activation, legacy route handling, and customer layout. |
| HTTP, migration, packaged artifacts, and logs | Retain separate route, byte, concurrency and content boundaries. Keep the package's rollback and source receipt. Guest copy is typed or deliberately generic. Keep private PHP and operator logs. Review security-specific changes in the next phase. |

## Acceptance

- Fresh startup still shows progress. Resume and Undo each try the pinned bundle when available, fall back as before, and remove failed or cancelled frames. Startup and Undo keep their existing readiness budgets and independent progress behavior.
- Preview and Inspect use the actual current path when it is available. A slow URL probe uses the stored page. A cancelled switch does not navigate.
- Launch check preserves broken-link and fragment findings, ignores draft/external destinations according to the existing scope, and stays within the original limits.
- Run focused tests, the full Node suite, package verification and in-app smoke checks for affected behavior. Preserve the previous native WordPress evidence when the PHP surface is unchanged. Report any browser-only gap.

## File-level commit plan

`BAG-136 Consolidate workspace recovery and bounded preview` owns the quality hunks in `playground/guide.mjs`, `playground/launch-check.mjs`, `tools/editor-autosave.test.mjs`, and `tools/refresh.test.mjs`. It also owns this ticket, its index and plan entries, and quality-phase progress. The earlier BAG-134 and BAG-135 portions stay allocated to their existing tickets. Stage only with current Git authorization.

## Verification

Passed all 50 Node tests, JavaScript syntax checks for 41 sources, and `git diff --check`. Packaged release `e9d7242aa7ef0473` passed the HTTP verifier, including both starters and all eight public Bakery pages.

In the Codex browser, the Bakery starter opened and the Menu page loaded. Inspect exposed the Menu heading as an editable target. The fixture assistant changed the price and layout, saved the result, and Preview showed US$9.25. Launch review checked six of eight published pages and returned no automatic findings. Workspace Undo restored US$8.50 and kept Menu selected. The fixture made no paid requests.

The read-only validation pass found no actionable regression in the changed paths. The native WordPress checks pending owner feedback remain in the [manual checklist](../validation/BAG-134-135-manual-checklist.md).
