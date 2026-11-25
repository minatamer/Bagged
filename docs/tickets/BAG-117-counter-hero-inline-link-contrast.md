# BAG-117 Keep inline links readable in the Bakery hero

## Reproduction

On a disposable Bakery copy in Codex’s in-app browser, open the Home hero introduction through Inspect. Use Elementor’s Text Editor to link “flaky pastries” to Menu and publish. The customer link works, but the inherited storefront default is dark tomato (`#81261C`) on the Counter hero’s tomato background. Adjacent text is cream. The original customer render is in `.local/editor-native-ui/follow-up/104-92-native-text-link-baseline.jpg`.

## Plan

- Give links inside hero prose a readable default from their current layout’s text color and keep the underline visible. Scope the rule to prose and preserve explicit WordPress and Elementor colors and button styles.
- Test the same native edit in the Elementor canvas and the customer Preview at desktop and phone widths. Verify the Menu destination and one Bagged Undo. Check a light layout or the native block hero and confirm a deliberately selected Elementor link color still takes effect.

## Verification

- Packaged and verified release `00fbc5acd869aad8` on a disposable Bakery copy. The same inline edit rendered `#FFF9EF` on `#A83224` in Elementor and in Full and Phone customer Preview. The underline stayed visible. Keyboard activation on the 384 px customer document opened the real Menu page, and the page picker selected Menu. One visible Bagged Undo restored the original plain paragraph in the storefront and the exact Elementor Code field.
- Published an explicit Elementor Link Color of `#FFD478`. It took effect in the native canvas and customer Phone Preview with the same destination and underline. Undo restored the theme’s cream link, and the native color reopened unset.
- Published the Editorial layout through the native Customizer. The preview inherited `#655145` from the paragraph on a cream panel, kept the underline, and retained the Menu link. One Undo restored the Counter colors in Preview and the Counter selection in the reopened Customizer.
- The 30 Node tests passed. Release verification passed for both starter blueprints, the eight Bakery pages, route handling, and all 124 packaged files. Browser screenshots `117-02` through `117-15` are in `.local/editor-native-ui/follow-up/`.

## File-level commit plan

`BAG-117 Record the unreadable hero inline link` owns this ticket, `docs/tickets/README.md`, and `docs/tickets/COMMIT_PLAN.md`. `BAG-117 Keep hero prose links readable` adds `wp-content/themes/food-site/assets/bakery.css` and includes the same ticket records with live verification.
