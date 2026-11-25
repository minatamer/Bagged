# BAG-120 Use chevrons selectively in Bagged

The first icon pass replaced generic arrows with an individual pictogram on almost every action. At desktop size this made the sidebar harder to scan, and on a phone the icon badges competed with the starter titles. The labels and control styling already communicate most of those actions.

## Plan

1. Use a shared rounded chevron for Get started, Open the demo, and the two starter choices on both entry points. Use the same down chevron in the Inspect design disclosure, rotating it when open.
2. Use text-led controls for secondary landing links, workspace shortcuts, owner handoff, save recovery, and the public Bakery toolbar. Retain icon-only actions such as Send, Expand, and Compact. Keep native WordPress, Elementor, and browser control semantics.
3. Verify the packaged routes and both starter links. Check desktop, tablet, and phone layouts in the Codex in-app browser. Confirm keyboard scrolling and disclosure behavior.

## File-level commit plan

`BAG-120 Use chevrons selectively in Bagged` owns the shared stylesheet and sprite in `landing/action-icons.css` and `landing/action-icons.svg`, plus `landing/index.html`, `landing/landing.css`, `landing/product-sections.css`, `landing/tour.css`, and `landing/sample-editor-cta.css`. Stage the workspace changes in `playground/index.html`, `playground/guide.css`, `playground/guide.mjs`, `playground/onboarding.css`, `playground/assistant.css`, and `playground/assistant.mjs`. Include the Bakery toolbar markup in `tools/package.mjs`, the release assets and checks in `tools/release-inputs.mjs` and `tools/verify.mjs`, the Customizer copy in `wp-content/themes/food-site/design.php`, and the ticket, index, and commit plan.

## Local evidence

- Desktop showed a single forward chevron on the primary demo action and an underlined text link for the sample. Pressing Enter on Get started scrolled to the starter section, moved focus there, and preserved the URL. At 360 px both landing starter cards measured 87 px high with no horizontal overflow.
- At 820 px, the public Bakery toolbar rendered text-only buttons with 44 px targets. Edit the Bakery opened the live Bakery workspace. Both starter destinations and the two demo chooser chevrons were confirmed.
- In the restored Bakery workspace, Enter opened the Site design disclosure, its chevron rotated 180 degrees, and Space closed it while retaining keyboard focus. The handoff dialog showed all five shortcuts with text labels. The text-led sidebar opened at 360 px without horizontal overflow.
- Release `bed50070eda65b7d` passed packaged checks for eight Bakery pages, both starter Blueprints, routes, and 126 files. All eight focused editor navigation and Inspect tests passed. Source review confirmed there are no obsolete badge selectors or unused glyphs in the shared sprite.
