# BAG-108 Honor the WordPress About button's Outline style

Inspect opened the About “Plan a visit” Button block. WordPress saved Outline and rendered the native `is-style-outline` class. Customer Preview still showed the theme's tomato fill and cream foreground, with a cream 2 px border added. The published link still pointed to Visit.

## Plan

1. Use distinct theme defaults for native Fill and Outline. Keep the original Fill styling and sizing. Use transparent background and tomato-dark foreground for Outline. Allow explicit WordPress text and background colors to keep taking priority.
2. In a disposable Bakery copy, use Inspect to open the exact About Button block. Select Outline and save through WordPress. Confirm the customer Preview uses the outline and retains the Visit link. Check the actual visual result and use Bagged Undo to restore the original Fill.
3. Verify the change is scoped to About Button blocks and stage it separately from the BAG-107 image fix and BAG-104 QA record.

## Verification

In packaged release `5e15355a0a5ee189`, the default filled button retained its tomato background and cream foreground. Inspect opened the exact Button block and WordPress saved Outline. Customer Preview used a transparent fill and a 2 px `#81261C` border and foreground. The Visit destination stayed intact. Visible Bagged Undo restored Fill.

In separate native WordPress edits, the Black background option rendered exactly `#000000` and the White text option rendered exactly `#FFFFFF`. Each kept the unaffected color, label, and destination. Their individual Undo operations restored the tomato fill and cream text, respectively. Each save showed WordPress's “Page updated” and Bagged's saved state.

Screenshots `108-02` through `108-08` are in `.local/editor-native-ui/follow-up/`.

## File-level commit plan

`BAG-108 Honor the WordPress About button Outline style` owns the About button rules in `wp-content/themes/food-site/assets/bakery.css`, this ticket, and its rows in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.
