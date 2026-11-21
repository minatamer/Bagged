# BAG-012 Make menu browsing quick and enjoyable

Read the [redesign brief](../REDESIGN.md) and [research](../REDESIGN_RESEARCH.md) for the product context.

## Dependencies

BAG-011

## Implementation

Progressively enhance the category navigation around the native Menu widgets. Keep category labels evident, track the selected section, show what is active, and enrich the menu with purposeful visual rhythm. Preserve full HTML and prices for visitors without JS.

## File-level staging plan

wp-content/themes/food-site/assets/bakery.css, assets/menu.js, functions.php, elementor/bakery.php

Use a BAG-012-prefixed commit after validation. List any additional exact files and why they belong to this ticket before staging.

## Acceptance

All categories work with touch, keyboard and links. Long native edits, price-free content and empty categories keep a usable layout. All seeded prices use USD.

## Status

Implemented. The category rail follows the native menu sections, highlights the active section, and supports direct anchors for script-free browsing. Browser tests confirmed semantic selection after keyboard activation at desktop width and a click at 390px. [Evidence](../validation/BAG-018.md)
