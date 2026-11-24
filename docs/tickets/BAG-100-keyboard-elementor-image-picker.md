# BAG-100 Make the inspected Elementor image picker keyboard-operable

Inspect opens the correct Bakery image widget. In the pinned Elementor image control, Choose Image and Add are plain clickable containers. The focus handoff currently lands on the enclosing media area, so Enter cannot open the picker.

## Plan

- Focus the image picker’s existing action within the inspected Elementor field. Keep Elementor’s native Media Library and selection behavior.
- Give the non-interactive action button semantics and support Enter and Space after Inspect. Leave a native button or link under its own keyboard behavior.
- Retest from the Bakery Home image through Inspect, replace the photo with an existing Media Library image, capture the customer preview and verify visible Undo restores the loaf.

## Local evidence

Activated the Bakery Home photo in Inspect and reached the native Choose Image action by keyboard. Enter opened Elementor’s own Media Library. Selected the Pear and almond pastry image and published through Elementor. The customer preview loaded the pastry photo. Bagged’s visible Undo restored the original loaf. The edited and restored previews are `24-hero-photo-after.jpg` and `24-hero-photo-undo.jpg` in `.local/editor-native-ui/`.

## File-level commit plan

`BAG-100 Make the inspected Elementor image picker keyboard-operable` owns its changes in the theme Inspect script and matching ticket records.
