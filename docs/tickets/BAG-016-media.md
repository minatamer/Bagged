# BAG-016 Let a visitor use their own image

Read the [redesign brief](../REDESIGN.md) and [research](../REDESIGN_RESEARCH.md) for the product context.

## Dependencies

BAG-015

## Implementation

Provide a bounded raster photo input, create a native WordPress attachment, and apply it to a visible page. Keep media bytes inside the temporary runtime. Reuse the existing fixture media as safe samples.

## File-level staging plan

playground/workspace.mjs, playground/index.html, playground/guide.css, tools/workspace.php

Use a BAG-016-prefixed commit after validation. List any additional exact files and why they belong to this ticket before staging.

## Acceptance

A personal JPG, PNG or WebP appears in the preview. Invalid or oversize content fails with useful feedback. The public Bakery remains unchanged.

## Status

Implemented. Native runtime checks created a real JPEG attachment and alt text. The in-app test applied and restored the starter photo through the same upload action. The in-app OS file chooser stalled, so that browser-specific manual gesture remains unverified. [Evidence](../validation/BAG-018.md)
