# BAG-099 Refresh Elementor image text after a native Media edit

Open the Bakery’s Country sourdough attachment in WordPress Edit Media. Change Alternative Text and press Update. WordPress confirms that the attachment was updated, while both uses of the photo on Home continue announcing the original text.

## Plan

- Invalidate Elementor’s rendered content cache when WordPress adds, updates or removes attachment alt text.
- Leave CSS and image files outside the invalidation. Use the existing native attachment and Elementor cache records.
- Retest the full Edit Media save on a fresh copy, verify both storefront images expose the changed alt text, then use Bagged’s visible Undo and verify the old text is restored.

## Local evidence

The full Edit Media screen confirmed the updated Country sourdough attachment in the rebuilt Bakery. Both rendered uses of the photo announced the new text. Bagged’s visible Undo restored the old alt text in both places. The native save, changed storefront and restored storefront were captured in `.local/editor-native-ui/19-media-fixed-save.jpg`, `19-media-after.jpg` and `19-media-undo.jpg`.

## File-level commit plan

`BAG-099 Refresh Elementor image text after a native Media edit` owns its theme hook in `wp-content/themes/food-site/functions.php` and the matching ticket records. The Browser QA screenshots stay in `.local/`.
