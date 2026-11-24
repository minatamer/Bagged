# BAG-089 Share a minimal scrollbar style

Use a thin, muted blue thumb and a transparent track across Bagged’s public pages, demo workspace, and storefront previews. Apply the style through one class and keep native scrolling.

## Plan

1. Add one stylesheet scoped to `bagged-scrollbars` and use the class at each Bagged document root. Remove the assistant’s separate scrollbar styling.
2. Ship the same stylesheet in the public release and the WordPress theme. Verify the document roots, workspace sidebar and assistant, and paths to the shared asset.

## File-level commit plan

`BAG-089 Share a minimal scrollbar style` owns `wp-content/themes/food-site/assets/scrollbars.css`, the related hunks in both product entry pages, `playground/assistant.css`, the theme header and enqueue code, the public packaging and verifier, and this ticket and its index entries.

## Local evidence

Release `5f56cee5c047af82` built successfully. Checked the shared class and stylesheet on 13 live documents, including the workspace sidebar and assistant, and matched the WordPress theme archive to the served CSS. The export check also confirmed that existing root classes are retained and an existing scrollbar class and stylesheet link appear only once. The thumb meets 3:1 contrast against both cream and ink.

`node --check` and `git diff --check` passed. The full release verifier stopped on the pending menu stylesheet’s motion rule. Visual browser rendering was outside these checks.
