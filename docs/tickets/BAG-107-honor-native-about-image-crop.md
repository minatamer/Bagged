# BAG-107 Honor WordPress image crops in the About preview

The native WordPress Image block saved Square (1:1), and the customer page received the requested aspect ratio. The About theme still limited the height to 480 px. At a settled desktop width of 936 px, the visible frame remained roughly 2:1. See `.local/editor-native-ui/follow-up/107-01-about-square-preview-before-fix.jpg`.

The earlier 420 px width edit also left the theme's rust background visible across the full-width figure, occupying the space beside the resized photo. See `104-14-about-image-width-after.jpg`.

## Plan

1. Keep the existing About image crop as the default. Let native Image block aspect ratios and explicit heights take priority over the default crop and height limit. Apply the image's default background within the image bounds.
2. In a packaged disposable Bakery copy, use Inspect to open the exact Image block and make a native Square edit. Confirm WordPress saves it, then measure visible dimensions in Full, Tablet, and Phone. Confirm the original framing returns after visible Bagged Undo. Keep the source and alt text intact.
3. Verify the default About image retains its original presentation, including content created before the change. Repeat the 420 px width edit and check that the extra colored panel is gone. Record screenshots and commit separately from BAG-104.

## Verification

Packaged release `03d8eb0758e83946` and exercised all three edits in the native WordPress block editor. WordPress reported “Page updated” and Bagged checkpointed each edit before the visible Undo.

| Native edit | Actual customer Preview | Undo |
| --- | --- | --- |
| Square | 935.73 × 935.73 px in Full, 690.41 × 690.41 px on Tablet, and 349.31 × 349.31 px on Phone. Alt text remained intact. | Original 935.73 × 480 px desktop crop returned. |
| Width 420 px | Rendered at 420 px, with the native `height:auto` and original image proportions. The figure outside the image was transparent. | Native width and height declarations were removed and the default crop returned. |
| Height 560 px | Rendered at 560 px, above the former cap, at natural proportional width with the same alt text. | The height returned to 480 px at the original width. |

Evidence is in `.local/editor-native-ui/follow-up/` under `107-01` through `107-10`.

## File-level commit plan

`BAG-107 Honor WordPress image crops in the About preview` owns the About image rule in `wp-content/themes/food-site/assets/bakery.css`, this ticket, and the matching rows in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.
