# BAG-080 Refresh the Bagged security review

Reassess the server and private editor after the assistant, launch check, export and migration features. Keep the review focused on substantial, evidenced risks for one Cloud Run service. Security selection is a provisional AFK decision under the owner’s current instruction.

## Findings and review

- **BAG-SEC-03, Medium.** Launch Check sends private editing context and conversation history with a published-page scan. The recommended fix is [BAG-081](BAG-081-minimize-launch-review-data.md).
- **BAG-SEC-04, Medium release risk.** Local counters are per process and reset on restart. Keep the existing bounded design and verify provider and service limits before a paid launch.

[Technical STRIDE review](../validation/BAG-080-security.md) · [PM summary](../validation/BAG-080-security.html)

## File-level commit plan

Stage this ticket, both security reports, the paid-release checklist in `docs/LOCAL_WORKFLOW.md`, and the two ticket index entries as `BAG-080 Refresh the security review and release safeguards`. Stage the selected code fix and final build progress with BAG-081.
