# BAG-137 Review Bagged before manual QA

Audit the actual release after BAG-136. Cover the landing and public Bakery, private Playground starters, browser snapshots, WordPress and Elementor edits, launch review, paid-provider admission, public-site import, owner export, and the Cloud Run image. Inspect pinned dependencies and existing policy tests. Use public vendor information and local fixtures.

## Findings and recommendation

- **BAG-SEC-05 · Medium · Static downloads can keep resources open after a disconnect.** Select a shared stream lifecycle for full and partial responses. Preserve the HTTP contract and verify it with the release smoke checks.
- **BAG-SEC-06 · Medium release hygiene · The installed local Node predates the current security patch, and the build has no explicit patched runtime floor.** Select Node 24.22.3 for the image and manual QA. Keep the current Node major and image family. No Bagged-specific exposure to the advisory's server prerequisites was established.
- **BAG-SEC-04 · Medium hosted release gate from BAG-080.** Keep the existing Cloud Run instance and provider-budget checks open for hosted release. The local work does not require a database, distributed limiter, or hosted account change.

See the [technical review](../validation/BAG-137-security.md), [owner summary](../validation/BAG-137-security.html), and [selected fix plan](BAG-138-release-stream-and-node-baseline.md). Complete the audit and record the AFK selection before implementing the fixes. Owner review remains provisional.

## File-level commit plan

`BAG-137 Document pre-QA security review` owns this ticket, the Markdown and HTML reports, its index and plan rows, and the security review phase decision in `docs/WORDPRESS_DEMO.md`.
