# BAG-101 Inspect individual fields in the Menu details dialog

Open the Bakery Menu, turn on Inspect and activate View details for Country Sourdough. Bagged intercepts the button as part of the surrounding Elementor row and opens Edit Container. The detail text and photo stay unavailable in the customer view.

## Plan

- Keep the modal open and close controls operable during Inspect.
- Let the dialog’s displayed fields point to the same existing Inspect targets as their source widgets or blocks.
- Show the active field outline inside the dialog’s visible layer.
- Verify the live dialog opens in Inspect, the long description opens its exact editor field, and a saved change appears in the dialog and rolls back with visible Undo.

## Local evidence

Reproduced the jump to Edit Container in the native Bakery starter. With the patch, Return on the dish button opened the native dialog. Escape closed it and left Inspect active. The dialog exposed distinct source targets for the photo, category, heading, price, summary and long description. Keyboard focus showed the Edit content outline over the long description inside the dialog. Activating it opened that exact text widget in Elementor. The original and revised descriptions were both checked in Elementor’s Visual tab and canvas.

The first attempt left the revised text in Elementor’s recoverable draft while the customer dialog still showed the original. After reopening the browser copy, publishing the recovered draft displayed the revised text in the customer dialog and preserved the name and US$8.50 price. The visible Bagged Undo action restored the original description in the customer dialog.

Release `bce49da46285fc19` passed packaged release verification and all 23 existing automated JavaScript checks passed. The Inspect screenshot, native Elementor capture and edited/restored customer dialogs are in `.local/editor-native-ui/33-menu-detail-*.jpg`.

## File-level commit plan

`BAG-101 Inspect individual fields in the Menu details dialog` owns `wp-content/themes/food-site/assets/inspect-preview.js` and the matching ticket records. It uses the menu dialog markup already present in the workspace.
