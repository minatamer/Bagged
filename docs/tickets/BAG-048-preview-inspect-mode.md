# BAG-048 Inspect editable areas from the customer preview

Add a Preview / Inspect switch beside the independent Full, Tablet, and Phone controls. Preview keeps normal navigation. Inspect names and outlines editable content on hover, keyboard focus, or touch. Activating a target opens the native WordPress screen, selects the block or widget when available, and highlights the matching field.

Cover Elementor headings, text, images, buttons and other content widgets, native page blocks, page titles, Specials fields, site identity, menu items, and the four Storefront design controls. The blank starter links its placeholder to Add a page and its instructions to Reading settings. Use the closest owning WordPress control when a custom block or widget exposes no separate field.

Keep preview sizing and draft selection. Use the private Playground instance for selection and editing. Public pages stay ordinary customer pages and WordPress retains ownership of every edit.

## Acceptance

- Open both starters in the Codex in-app browser and check desktop and phone controls. Follow a visible target to its native editor. Check the Elementor and block editor handoffs along with site identity or navigation. Test the blank and populated preview paths.
- Confirm turning Inspect off restores normal navigation. Check published and draft pages, the current visitor page, stale selection handling, and the absence of Inspect assets or controls on public pages.
- Run the release checks and record any editor fallback observed.

## File-level commit plan

`BAG-048 Route preview inspection to native WordPress controls` owns the Inspect toolbar and runtime in `playground/index.html`, `playground/guide.css`, `playground/guide.mjs`, its destination contract in `playground/workspace.mjs` and `tools/workspace.php`, and the theme's Inspect PHP, JS and CSS assets, rendered markers, manifest wiring, and ticket records. The existing BAG-047 startup-only changes in the shared Playground files belong to BAG-047.

## Local evidence

- Both packaged starters completed the Inspect readiness handoff in the Codex in-app browser. Bakery exposed the correct hero and About block targets. Returning to Preview kept About and the phone preview width and cleared all Inspect markers. Scratch exposed the blank-site target and the toolbar fit at 390 pixels without horizontal overflow.
- The actual phone workspace opened the exact WordPress Color palette control from the Site design disclosure and displayed the focus highlight.
- Disposable native WordPress tests clicked the Bakery heading and photo, then verified Elementor opened **Title** and **Choose Image** respectively. The media test confirmed focus on the image chooser. A Scratch menu heading resolved to its exact nested block. When the canvas was unavailable, native List View selected and highlighted **Main dishes**. A saved draft exposed its own Elementor widget ID. The blank site target opened **Add a page**.
- The browser control could inspect the embedded Playground DOM but could not reliably send pointer or keyboard input into the nested cross-origin preview. The isolated browser rehearsals exercised actual clicks, the same target resolver, and the native editor integration. The packaged demo exercised the authenticated frame handshake and the toolbar-to-Customizer handoff.
- Focused checks exercised native menu disclosure and labels, new-page chooser priority, route validation and draft URLs. The release verifier checked both Blueprints, all public sample routes, and the absence of Inspect assets on public HTML.
