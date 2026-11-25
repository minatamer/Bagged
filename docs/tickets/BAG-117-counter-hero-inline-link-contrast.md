# BAG-117 Keep inline links readable in the Bakery hero

## Reproduction

On a disposable Bakery copy in Codex’s in-app browser, open the Home hero introduction through Inspect. Use Elementor’s Text Editor to link “flaky pastries” to Menu and publish. The customer link works, but the inherited storefront default is dark tomato (`#81261C`) on the Counter hero’s tomato background. Adjacent text is cream. The original customer render is in `.local/editor-native-ui/follow-up/104-92-native-text-link-baseline.jpg`.

## Plan

- Give links inside hero prose a readable default from their current layout’s text color and keep the underline visible. Scope the rule to prose and preserve explicit WordPress and Elementor colors and button styles.
- Test the same native edit in the Elementor canvas and the customer Preview at desktop and phone widths. Verify the Menu destination and one Bagged Undo. Check a light layout or the native block hero and confirm a deliberately selected Elementor link color still takes effect.

## File-level commit plan

`BAG-117 Record the unreadable hero inline link` owns this ticket, `docs/tickets/README.md`, and `docs/tickets/COMMIT_PLAN.md`. `BAG-117 Keep hero prose links readable` adds `wp-content/themes/food-site/assets/bakery.css` and includes the same ticket records with live verification.
