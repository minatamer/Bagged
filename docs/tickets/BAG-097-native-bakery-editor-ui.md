# BAG-097 Exercise the Bakery’s native WordPress controls

Cover the customer-facing changes available in the Bakery starter, including the native WordPress navigation, the Customizer, the block editor and the Elementor canvas and panel. Use a disposable local copy and the Codex in-app browser.

## Test plan

1. Inventory the native sidebar and the editable storefront surfaces. Record which admin tabs own a storefront change and which are maintenance or account tools.
2. For each native edit, record the baseline, change a value in the editor, use the native save or publish action, and watch for Bagged’s autosave. Open the matching storefront page, check the edited field and neighboring content, and capture the preview. Try the visible Bagged Undo action, then verify and capture the restored state.
3. In Inspect mode, activate a rendered title, copy, photo, price, button, navigation item and WordPress block. Verify the native destination and the field highlight. Check pointer and keyboard activation where supported by the in-app browser.
4. Keep editor writes, Inspect navigation and Undo results separate in the evidence. Document fixes in their own tickets. Record exact controls and technical blockers for any incomplete cases.

| WordPress surface | Bakery controls to check |
| --- | --- |
| General settings and Site Identity | Name, tagline, logo, logo removal, site icon |
| Storefront Customizer | Counter, Editorial and Market layouts, palette, fonts, navigation style |
| Menus and Reading | Add a page to the navigation, change the label or order, remove a link, choose a homepage |
| Media and Pages | Attachment metadata and replacement, restaurant templates, block title, text, image, links, draft and publish |
| Home, Menu and Visit in Elementor | Headline, copy, picture, button label and link, menu item name, price, summary and details, address and hours, layout control |
| About and Specials | Story blocks and image, Special title, excerpt, date, featured image and publishing |
| Other native admin tabs | Inspect available site-affecting controls and map relevant changes back to the storefront. Record maintenance and account areas separately. |

## Live evidence

The native sidebar exposed 12 visible top-level tabs. Opened Dashboard, Elementor, Posts, Media, Pages, Comments, Specials, Appearance, Plugins, Users, Tools, and Settings. The Templates and second Elementor entries were hidden in the native menu. The editable customer controls checked below came from the native editors. Maintenance and account pages were opened for navigation checks.

| Saved edit | Evidence prefix | Storefront and visible Undo checks |
| --- | --- | --- |
| Site Identity title and custom logo | 01, 04 | Title changed, the uploaded logo kept the title beside it, and Undo restored each prior header |
| Site Icon and General Settings tagline | 08, 22 | WordPress’s 32px icon markup and changed footer text returned to their originals |
| Editorial and Market layouts | 02, 17 | Counter switched to each layout and returned to Counter |
| Palette, fonts and navigation style | 06, 10, 12 | Olive, Modern sans and Compact menu were saved independently and each returned to the original |
| Native link label and homepage assignment | 07, 15 | Visit changed to Plan your visit, and About became the homepage in a separate save. Both restored their previous state |
| Elementor headline, CTA label, Menu price and Visit hours | 03, 18, 05, 11 | Verified each independently in Preview. Preserved the CTA destination, USD price formatting and other opening hours |
| Elementor Style and Advanced | 20, 21 | Verified the CTA’s four 4px corners and a separate widget ID. Undo restored the 999px radius and removed the added ID |
| Elementor image resolution and replacement | 23, 24 | Verified a smaller source at desktop and phone widths, and a separate pastry photo replacement in the hero |
| Media attachment alt text | 19 | Both frontend uses changed after the cache fix and restored the old text on Undo |
| About paragraph, native draft and Special title | 09, 13, 16 | Verified new About copy, the private draft preview and the renamed live Special. Restored all three |
| New Catering page publication | 25 | Confirmed the published URL and content, then verified the visible Undo removed the published URL after reopening the copy |
| Add a page to the primary navigation | 26 | WordPress added Sample Page, the storefront showed the correct link, and Undo removed it from the header |
| Move and remove native menu links | 27, 28 | Moved Visit ahead of Specials and restored the previous order. Removed About from the header in a separate edit and restored it with Undo |
| Elementor call-to-action destination | 29 | The home CTA opened Visit. Undo restored its Menu destination |
| Elementor Menu item name | 30 | Country Rye Loaf appeared on the customer Menu and was restored to Country Sourdough |
| Elementor Visit address | 31 | 42 Pastry Lane appeared with the existing city and opening hours. Undo restored 18 Flour Lane |
| Elementor Menu summary | 32 | Reopened the recovered draft and published from the native widget. The customer Menu showed the revised sentence with the original name and price. Undo restored the original sentence |
| Elementor long dish description | 33 | Inspect outlined the description in the open dialog and activated its exact native widget. Republished after reopening the recovered draft, checked the new text in the customer dialog, then used Undo to restore the original |
| Native Special excerpt | 34 | Changed the Pear and almond weekend excerpt in the block editor. Verified the revised text on the Specials listing, then restored the original through Undo |
| Native Special publication date | 35 | Moved Pear and almond weekend from October 24 to October 23 in the native date picker. The listing reflected the new date and Undo restored October 24 |
| Native Special featured image | 36 | Selected Country Sourdough from Media Library. Its source and alt text appeared on the Special card with the original title and excerpt. Undo restored the pear pastry photo |
| Native About image block | 37 | Verified Inspect opened the exact block in WordPress, selected a pastry photo from Media Library, verified the story and Visit link remained intact, and restored the original image with Undo. Captured the highlight on the original image figure |
| Native About button URL | 38 | Inspect highlighted the exact nested button block. The customer button opened Menu after the native edit and opened Visit again after Undo |

Inspect was activated by keyboard on real storefront targets, including the identity title, navigation item, Elementor heading, photo, price, button, hours and dish details, and native About blocks. The in-app browser restricted pointer input inside the nested Playground iframe, so the native save and Inspect actions used keyboard navigation whenever needed. The WordPress Welcome guide, attachment alt-text staleness, Elementor image picker keyboard access, dish details and remembered Code editor mode each have a separate fix ticket.

The screenshot set is in `.local/editor-native-ui/`, including edited and restored previews and selected field evidence. Across the live matrix, 37 distinct edits reached the customer preview and were restored through the visible Bagged Undo button. The first patterned-page publish attempt reached confirmation before its two-hour copy expired. In a fresh copy, published and verified a Catering page through the native block editor, then undid the publication.

The native Media Library opened the upload panel. The in-app file chooser timed out after activating Select Files by keyboard and the browser could not target the file input on retry. Replacement from existing media and attachment alt text have their own successful checks. New file upload, additional native block and widget settings, and repeated item-level variations still need direct UI evidence. BAG-093 covers additional cases through native WordPress APIs and storage tests.

## File-level commit plan

`BAG-097 Record native Bakery editor UI checks` owns this ticket and the matching ticket index and commit plan rows. Keep temporary sites, session data and screenshots in `.local/`.
