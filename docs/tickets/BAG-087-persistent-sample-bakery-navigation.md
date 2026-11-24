# BAG-087 Keep the Bakery sample navigation available

Visitors who explore the public Bakery sample need a clear route back to the Bagged landing. Keep the floating edit card available throughout the sample, including for visitors who dismissed it in an earlier visit.

## Plan

1. Add a secondary “Back to Home” link beside “Edit the Bakery” in the public sample’s floating card. Use a filled primary action and an outlined secondary action with no arrows.
2. Remove the close button and its session-storage script. Keep both actions as links, with keyboard focus styles and room for the footer links on phones.
3. Verify that all public sample pages contain both links and that the floating card is visible without JavaScript. Check that the product landing and workspace keep their own navigation.

## File-level commit plan

`BAG-087 Keep the Bakery sample navigation available` owns the markup in `tools/package.mjs`, floating card styles in `landing/sample-editor-cta.css`, removal of `landing/sample-editor-cta.mjs` and its `tools/release-inputs.mjs` entry, verification in `tools/verify.mjs`, and this ticket and its two index entries.

## Local evidence

On release `992588c31b82fa50`, a focused check confirmed exactly two arrow-free links with the expected labels and destinations on all eight public Bakery pages. The landing, workspace, and error pages keep their own navigation, and the retired dismissal script returns a 404. Both controls have a 44 px minimum height, with visible keyboard focus and reserved space below the footer links. Bundled font measurements put the card at about 289 px of the 296 px available in a 320 px viewport. The blue primary action has 8.5:1 text contrast.

The complete verifier passed before the style revision in release `07537cec2ac5bc6f`. The new package built successfully. Its complete verifier stopped on the pending BAG-088 menu stylesheet’s motion rule. The focused navigation check passed against the active preview.
