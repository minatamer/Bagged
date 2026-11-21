# BAG-000 — Review the plan baseline

Owning phase: **06-plan-commit**  
Depends on: Ticket plan review and independent local Git permission  
Queue: [Bagged ticket queue](README.md)

## Outcome and allocation

Preserve the approved product scope and reviewable dependency queue. If authorized, allocate `README.md` and the intended planning files in `docs/` to a cohesive BAG-000 local commit. Inspect prior user changes and exact paths before staging. Source implementation and generated runtime files belong to later tickets.

## Acceptance and checks

The plan covers the blueprint's public, editing, feasibility and release requirements. Resolve local Markdown links and the ticket dependency graph. Check `git diff --check`, Git index state and the owned review diff. If Git permission is absent, retain the plan in the worktree and record that checkpoint's disposition.
