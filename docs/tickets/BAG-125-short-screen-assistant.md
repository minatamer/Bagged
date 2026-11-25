# BAG-125 Keep Ask Bagged usable on short screens

## Audit

With the in-app browser at 740 × 360, the compact panel gave the conversation 115 px, while the expanded panel provided 162 px. During rotation the animated height temporarily placed the header above the viewport. The existing visual viewport handler tracks height without accounting for the visible bottom edge when a keyboard reduces the viewport.

## Plan and acceptance

- Give both panel sizes more vertical room on short screens. Keep the height transition while immediately capping the frame to the visible area. Position the panel at the visual viewport bottom when that differs from the layout viewport.
- Verify compact and expanded states, visible dismissal and composer actions, suggestion and intro scrolling, and focus return in portrait and landscape. Use the local capability introduction without a paid provider request. Record whether a physical keyboard viewport could be reproduced in the in-app browser.

## File-level commit plan

`BAG-125 Give Ask Bagged room on short screens` owns the panel sizing in `playground/assistant.css`, visual viewport handling in `playground/assistant.mjs`, and this ticket and its index and plan entries.

## Verification

On the live Bakery workspace at 740 × 360, the compact conversation grew from 115 px to 178 px and kept its composer and 44 px close target visible. Expanded mode kept its wider canvas. Opening the local introduction displayed suggestions after the reply. Portrait-to-landscape resizing kept the top and bottom of the compact panel in bounds, and Escape returned focus to Ask Bagged. Screenshots captured the compact conversation before and after. The in-app browser verified viewport resizing. An actual mobile on-screen keyboard was unavailable for testing.
