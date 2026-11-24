# BAG-102 Open the visual block editor for an inspected field

WordPress remembers Code editor mode. Inspecting the About image while that setting is active selects the right block in WordPress, then times out because the editable block has no visible canvas.

## Plan

Use the native editor mode action when Inspect needs a title or a block. Wait for the visual canvas before applying the existing highlight. Keep document settings available in the current editor mode.

Reproduce the case from the Bakery About page. Verify the exact image highlight, replace the image in WordPress, check the customer preview, and use the visible Undo action to restore the original.

## Local evidence

On release `69843713b260be19`, opening About directly showed Code editor selected in WordPress. Activating the customer image through Inspect switched to the visual editor and selected the exact image block. Its sidebar exposed the current file, the media picker and its alt text. Selecting the pear and almond photo in Media Library and saving in WordPress updated the customer About page and kept the existing story and Visit link. Visible Bagged Undo restored the original seeded-loaves photo.

All 24 JavaScript tests and the packaged release checks passed. The new test verifies the mode change occurs before block selection and focus. The Before, edited and restored screenshots are under `.local/editor-native-ui/37-about-*.jpg`.

## File-level commit plan

`BAG-102 Inspect blocks from WordPress Code editor mode` owns the block focus change in `wp-content/themes/food-site/assets/inspect-admin.js`, the corresponding test in `tools/editor-inspect.test.mjs`, this ticket and its index and plan entries.
