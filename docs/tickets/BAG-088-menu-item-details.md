# BAG-088 Open a dish from the menu

Visitors can select any Bakery dish or drink to see its photo, price and a short note about how it is prepared or served. The same row opens a text-only detail view when a restaurant leaves out the photo or extended description.

## Plan

1. Add optional media and descriptions to the existing Elementor menu rows. Use the same detail interaction for native restaurant menu patterns.
2. Keep the menu readable before JavaScript runs. Add one keyboard-accessible dialog with a focus return to the row.
3. Validate every sample item and representative viewports. Keep the owner’s authoring copy intact while rebuilding the public sample.

## File-level plan

`BAG-088 Open a dish from the menu` owns `assets/menu.js`, `assets/menu.css`, the menu hunks in `functions.php` and the two native menu patterns under `wp-content/themes/food-site/`. The new sample content lives in `elementor/bakery.php`, `fixtures/bakery.json`, and eight new JPEG pairs in `fixtures/media/` and `fixtures/media/preview/`. Stage the ticket, its index and plan rows, `docs/LOCAL_WORKFLOW.md` and `fixtures/media/README.md` with the menu change.

## Photo direction

Built-in ImageGen supplied the olive loaf, butter croissant, citrus morning bun, pear Danish, roasted tomato focaccia sandwich, soup with country bread, black filter coffee and iced latte. Each prompt requested a natural editorial food photograph with warm window light, tactile texture, muted linen or wood, and an unbranded item centered in a landscape frame. These are fictional Bakery illustrations. The other four items reuse the matching existing photos.

## Local validation

Release `a1fb819faa814258` is available at [the Bakery menu preview](http://127.0.0.1:46237/demo/sample/menu/). A fresh, isolated WordPress seed rendered the new item fields. Simply Static crawled the updated pages and media, then stopped during its 404 generation step. The isolated package used Bagged’s existing exported theme 404. The release verifier passed, including the HTTP 404, eight Bakery pages, both starter Blueprints and 148 package files.

In the Codex in-app browser, all 12 items opened with the matching price, loaded photo and extended description. Clicking the row worked on desktop. Enter opened the named dialog, Escape returned focus to the item, and the close button was 44 × 44 px. The dialog fit at desktop 1280 × 720, tablet 768 × 1024, and phone 390 × 844 and 320 × 568. At 320 px, the long sandwich description scrolled 65 px while Close stayed in the same place. The viewport override was reset. The scratch pattern and editable field wiring were reviewed in source. The owner’s WordPress editor and main preview were not used for the test.
