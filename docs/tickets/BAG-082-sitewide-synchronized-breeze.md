# BAG-082 Sync the landing entrance and share the breeze across Bagged

Open the landing with the first cloth sweep already crossing the area behind the headline as it fades and rises. Keep the paragraph stagger and the shared resting interval between sweeps.

Use one clipped, non-interactive viewport layer behind the page content. Load its stylesheet on the landing, workspace and public sample, and use the same asset in the native WordPress theme for customer previews. Share the animation while retaining each surface’s palette, controls and scroll behavior.

## File-level plan

- `wp-content/themes/food-site/assets/cloth-breeze.css` defines the reusable layer, sweep and buffer.
- `landing/index.html`, `landing/landing.css` and `playground/index.html` attach the layer and coordinate the landing text entrance.
- `wp-content/themes/food-site/functions.php` and `wp-content/themes/food-site/header.php` attach the layer to full native storefront pages.
- `tools/package.mjs`, `tools/release-inputs.mjs` and `tools/verify.mjs` deliver and verify the stylesheet and marker on the public entry points and in the theme archive.
- Stage this ticket and its two index records as `BAG-082 Synchronize and share the cloth breeze`.

## Acceptance

- Landing copy rises and fades while the first sweep is visible behind it. The breeze loops with the established still buffer.
- The product landing, both demo entry paths, and Bakery routes share one CSS source. The layer stays behind interactive content, follows the viewport, and clips its own overflow.
- Verify the packaged pages and theme, timeline rules, native integration and unaffected release routes. Record browser checks according to the owner’s instruction about opening the browser.

## Local evidence

Verified the source and packaged CSS share one zero-delay sweep and retain the 4.2-second movement and 9.8-second rest. The headline rises and fades over 780 ms, and the paragraph starts 125 ms later. A native WordPress smoke test rendered the stylesheet and decorative layer exactly once. The released landing, demo, eight Bakery pages and 404 responses also contain exactly one shared link and layer. Release `d7f5534002633e4d` passed the route and package verifier, all 17 focused tests, and whitespace checks. The timing was checked in the packaged CSS without reopening the browser.
