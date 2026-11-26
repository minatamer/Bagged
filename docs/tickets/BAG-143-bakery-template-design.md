# BAG-143 Give Bakery templates a finished storefront design

## Diagnosis and plan

The Bakery and Scratch choosers insert the same worksheet-like patterns. The Gutenberg canvas loads campaign styles but inherits different type and spacing from the storefront. Build Bakery-specific content and use the same campaign typography, layouts, image and spacing rules across the native block canvas and customer render. Continue using real, individually editable WordPress blocks. Keep Scratch templates easy to fill in.

- Give all ten seasonal and event templates Bakery copy, menu highlights, local imagery and visitor calls to action. Use different layouts for collections and events. Give add-on Catering and Events pages the same level of finish.
- Use existing Bakery attachments for images. Keep site navigation and branding controlled by WordPress. Preserve existing custom pages and edits.
- Compare the same native blocks and customer page on desktop and phone. Account for the theme header and footer and the different available canvas width. Check that copy, image, typography and hierarchy agree and that the layouts fit on narrow screens.

## File-level plan

`BAG-143 Design finished Bakery add-on pages` owns `wp-content/themes/food-site/bakery-campaigns.php`, `campaigns.php`, `page.php`, `assets/campaigns.css`, the theme archive hunk in `tools/release-inputs.mjs`, and the design assertions in `tools/verify-editor.mjs`.

## Verification

- Final release `1e47eee0aa6d395c`, Codex browser at 1300 × 800. The published Fall hero and its Gutenberg canvas rendered the same Fraunces heading and loaded the same pear and almond photo. Both displayed a two-column hero with no horizontal overflow. Content widths measured 950 px in Preview and 840 px in Gutenberg because of the native canvas margins. The customer page had a single campaign H1. The Halloween customer render placed its photo on the left and showed the holiday-specific menu and copy.
- At phone size the Fall photo stacked below the headline, filled the hero width and loaded without overflow. At 390 × 844, Scratch Christmas showed its generic copy and prompts rather than Bakery content. Native WordPress pattern rendering verified all 12 Bakery variants, including actual readable JPEG attachments, and all ten generic Scratch campaigns.
- Early browser evidence exposed a generated block wrapper that caused a blank hero column and an editor-only spacing difference. Both were fixed and the final Fall editor and Preview geometry were rechecked. Full browser comparison covered the representative collection and event layouts. The remaining variants were checked in the real WordPress pattern registry and renderer.
