# BAG-010 Make the product landing show a real menu interaction

Read the [redesign brief](../REDESIGN.md) and [research](../REDESIGN_RESEARCH.md) for the product context.

## Dependencies

BAG-008 plan; BAG-009 integration

## Implementation

Design the folded-bag identity, distinctive type and high-contrast restaurant art direction. Make a menu price in the hero update its own customer preview. Add demo and Bakery links, then a short explanation of what visitors can customize.

## File-level staging plan

`landing/index.html`, `landing/landing.css`, `landing/landing.mjs`, `landing/bagged-mark.svg`, `landing/inter.woff2`, `landing/inter-OFL.txt`, `landing/fraunces.woff2` and `landing/fraunces-OFL.txt`. The release maps two existing fixture photographs under /landing/.

Use a BAG-010-prefixed commit after validation. List any additional exact files and why they belong to this ticket before staging.

## Acceptance

The hero’s main action is visible on phone and short laptop. A real control updates the preview with USD formatting and a perceptible transition. Links, keyboard, focus, no-script presentation and photography work.

## Status

Implemented. In the Codex browser, keyboard activation changed the sample output from US$8.50 to US$9.00, and the primary link opened the real workspace. At 320 × 640, the final hero ended at 593px and the price was visible at 544px. The page had no horizontal overflow. Focused source checks covered price formatting, invalid input recovery and the static fallback. The desktop and narrow-phone visual choices remain provisional.
