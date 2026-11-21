# BAG-015 Connect guided actions to live WordPress content

Read the [redesign brief](../REDESIGN.md) and [research](../REDESIGN_RESEARCH.md) for the product context.

## Dependencies

BAG-013, BAG-014

## Implementation

Use a private finite action dispatcher and native WordPress APIs. Record stable native field selectors. Provide a guided menu edit and navigation to Elementor, About, Specials, Pages and Appearance. Preview changes in the same runtime.

## File-level staging plan

playground/guide.mjs, playground/workspace.mjs, tools/workspace.php

Use a BAG-015-prefixed commit after validation. List any additional exact files and why they belong to this ticket before staging.

## Acceptance

A menu price edit reaches the actual WordPress page, appears in live preview and preserves other content. Edit and preview actions target the same instance. Invalid input gives actionable feedback.

## Status

Implemented. A guided USD price changed the actual native Elementor widget and its same-instance customer page. Native WordPress About and Add Page screens opened after resume. [Evidence](../validation/BAG-018.md)
