# BAG-018 Rehearse the complete local visitor experience

Read the [redesign brief](../REDESIGN.md) and [research](../REDESIGN_RESEARCH.md) for the product context.

## Dependencies

BAG-009–017

## Implementation

Build against the real WordPress seed and export. Follow product landing, dashboard, native edit, preview, media, resume/reset and custom navigation in the Codex browser. Capture desktop and phone evidence. Check generated files, exact routes and status.

## File-level staging plan

docs/validation/BAG-018.md, targeted tools/verify.mjs changes

Use a BAG-018-prefixed commit after validation. List any additional exact files and why they belong to this ticket before staging.

## Acceptance

Local HTTP and container checks pass. Evidence names the actual gesture and observed result for native and guided edits. Record external evidence gaps separately.

## Status

Completed for local release cfc5fb42c0933771. The acceptance receipt names each actual browser and native action and its remaining tooling limits. [Evidence](../validation/BAG-018.md)
