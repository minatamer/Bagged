# BAG-069 Recover loaded storefront photos

The Bakery preview showed ‘Photo unavailable’ on the hero and three feature photos. The scoped upload returned HTTP 403, and the embedded browser also blocked the alternate web origin. Reconcile delayed image readiness and give the four built-in Bakery photos compact inline copies for the preview to try after a native image failure. Normal uploads keep their native source. Verify delayed recovery, retry, genuine failure and the isolated preview.

## File-level commit plan

`BAG-069 Clear stale missing-photo states in the storefront` owns `wp-content/themes/food-site/functions.php`, `wp-content/themes/food-site/assets/motion.js`, `tools/storefront-photo.test.mjs`, the preview constant in `tools/package.mjs`, the fixture archive additions in `tools/release-inputs.mjs`, and the images and notes in `fixtures/media`. Include this ticket and its index and commit-plan rows.

## Local evidence

Restored a saved Bakery copy in Codex’s browser at 390×844 and 1440×900. The hero and three feature cards showed the original subjects, retained their alt text, and cleared their fallback markers. Ran a launch review of the restored copy and received coverage and findings. Focused tests also cover a late decode and the unavailable state after a failed retry.
