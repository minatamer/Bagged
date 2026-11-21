# BAG-013 Seed a native editable About page and preserve custom navigation

Read the [redesign brief](../REDESIGN.md) and [research](../REDESIGN_RESEARCH.md) for the product context.

## Dependencies

BAG-008 plan; BAG-011 visual layer

## Implementation

Seed origin, craft, a replaceable lead image and Visit action in native WordPress content. Include About in the seed menu. Keep standard Page rendering and primary menu so a visitor can add and arrange a Catering page through native admin.

## File-level staging plan

fixtures/site.json, fixtures/bakery.json, tools/seed-site.php, wp-content/themes/food-site/page.php and related Bakery CSS

Use a BAG-013-prefixed commit after validation. List any additional exact files and why they belong to this ticket before staging.

## Acceptance

About appears in the static Bakery, can be edited in WordPress, and seed reruns preserve user changes. A published custom Page appears in the scoped site nav after native menu update.

## Status

Implemented. A separate native WordPress run verified editable blocks and attachment, pristine menu migration, preservation of edits and an intentional removal, and published custom-page navigation. The final public About route and native guest shortcut passed. [Evidence](../validation/BAG-018.md)
