# BAG-052 Show loading feedback in the WordPress Customizer preview

Show a centered, animated Bagged loading card whenever WordPress dims the whole preview during a Customizer refresh. Follow WordPress’s existing refresh state so the card disappears on completion or when WordPress restores the previous preview after a failure. Leave the controls visible and keep the indicator out of the customer site.

Check a real storefront layout change at desktop and phone widths. Verify the pending and ready states and confirm that the status works without moving focus. Check the release includes the editor-only assets.

## File-level commit plan

`BAG-052 Show Customizer preview loading feedback` owns the Customizer-only markup and asset registration in `wp-content/themes/food-site/design.php`, `assets/customize-loading.css` and `assets/customize-loading.js` in that theme, `tools/release-inputs.mjs`, the ticket, its row in the ticket index and its entry in the shared commit plan.

## Local evidence

- In the Codex browser at desktop width, a keyboard change from Counter to Editorial showed the animated status above the native dimmed preview. The selected radio kept focus. The Editorial preview arrived with the card hidden and the live status empty.
- At a 390 px browser width, a real change from Editorial to Market showed the loader centered inside the 375 px preview content area. Focus stayed on Market. The refreshed preview cleared both the card and the status. The public Bakery served neither the markup nor the associated assets.
- Exercised the status listener with pending, unrelated class mutations and cleared native state. `node --check` and the HTTP/package verifier passed for release `d86ec96c16b686d9`, including both starter theme archives.
