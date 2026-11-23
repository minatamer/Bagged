# BAG-051 Align the WordPress demo label with the workspace title

Place **Business workspace** on the left and **WordPress demo** on the right of the same onboarding header row. Keep both visible and readable at desktop, tablet and phone widths.

## File-level commit plan

`BAG-051 Align the WordPress demo label` owns the header markup hunk in `playground/index.html`, the header layout and responsive type in `playground/guide.css`, this ticket, the ticket index, and `COMMIT_PLAN.md`. In the shared HTML file, stage the starter loader changes separately under BAG-050.

## Local evidence

The Codex browser verified the title and right-aligned label share a single row at 1366, 768, 390, and 320 px, with no horizontal overflow. Local release `83b16626cdba2e80` serves the updated header.
