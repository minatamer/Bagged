# BAG-106 Keep Elementor canvas colors aligned with the storefront

On a disposable Bakery copy, Inspect opened the native Home button widget. Its Elementor canvas used tomato red for both the headline and the Counter hero panel. The published headline was cream in Bagged Preview. Elementor injected its default global widget colors on top of the theme, including the primary color on the heading and the text color on the introduction. The original canvas is in `.local/editor-native-ui/follow-up/106-01-native-hero-contrast-before.jpg`.

## Plan

1. Let Elementor inherit the active storefront theme colors by default through its native Disable Default Colors preference. Preserve a stored preference and explicitly selected widget colors. Leave the kit and its selectable swatches in place.
2. Build a disposable release. Open Bakery Home from Preview through Inspect and compare the actual foreground and background in the native canvas and customer Preview. Check the introduction and button alongside the heading. Verify the option's default and that an explicit Elementor widget color can still be rendered.
3. Record live screenshots and any limits. Stage this fix separately from the BAG-104 evidence.

## Verification

- Packaged release `645aad810a934819`. Opened the Counter hero headline through customer Preview Inspect. Elementor and Preview both rendered the headline, eyebrow and introduction at `#FFF9EF` on `#A83224`. The button used `#81261C` on `#FFF9EF` in both views. The headline remained visible at Elementor's 360 px Mobile Portrait width.
- In the native Elementor color picker, applied `#FFE8A1` to the headline. Elementor and the published customer Preview both rendered the chosen color. Bagged checkpointed the edit, and visible Undo restored `#FFF9EF` and the other original hero colors.
- An isolated packaged WordPress smoke check verified that an explicit saved Elementor preference supersedes the theme default and that Elementor generates the chosen widget color in its post CSS.
- Screenshots `106-01` through `106-07` show the original canvas, the fixed desktop and mobile views, the explicit edit and Undo.

## File-level commit plan

`BAG-106 Align Elementor canvas colors with the storefront` owns the theme default in `wp-content/themes/food-site/functions.php`, this ticket, and its rows in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.
