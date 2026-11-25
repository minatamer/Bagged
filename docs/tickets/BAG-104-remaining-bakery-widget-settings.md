# BAG-104 Verify remaining Bakery widget settings

Queued after [BAG-103](BAG-103-fresh-wordpress-media-upload.md). Use the [BAG-097 live matrix](BAG-097-native-bakery-editor-ui.md#live-evidence) as the baseline. The previous pass already exercised content, links, image replacement and resolution, CTA border radius and a widget CSS ID.

## Next session

- Inventory the editable controls exposed by the actual Home, Menu and Visit Elementor widgets and the native About blocks. Mark previously verified controls from BAG-097, then list the remaining controls by widget or block and by Content, Style and Advanced where available.
- Start with heading and text alignment and typography, image presentation, button states, and widget spacing or responsive overrides where the editor exposes them. Check each remaining storefront-facing control independently. Record which controls repeat across widgets and which behave differently across templates or viewport sizes.
- For each edit, use a fresh disposable Bakery copy or a verified baseline. Capture the original, open the exact native control from Inspect where supported, make one change, and save or publish through WordPress. Wait for Bagged to checkpoint the edit. Check the intended change and neighboring layout in customer Preview, including desktop, tablet and phone for responsive controls. Use visible Bagged Undo and verify the original value and rendering before moving on.
- Use the Codex in-app browser throughout. Capture the changed and restored previews and any Inspect highlights under `.local/editor-native-ui/follow-up/`. Record controls blocked by the browser or native editor separately from confirmed checks. File, fix and validate any product defects under separate ticket prefixes.

## Live evidence

| Case | Native editor and customer Preview | Visible Undo |
| --- | --- | --- |
| 01 Home heading HTML tag | Inspect opened the exact Elementor Heading. Changed H1 to H2 and published from Elementor. Customer Preview rendered H2 with the original heading copy. | Customer Preview restored H1. Reopening the same control in Elementor showed H2 with Publish enabled, so the native editor and live view still differed. See [BAG-105](BAG-105-verify-undo-checkpoint-boundaries.md). |
| 02 Visit heading Blend Mode | Opened the exact Elementor heading through Inspect. Changed Normal to Multiply and published in the same interaction. The customer H1 computed as Multiply and its copy stayed intact. | The customer H1 computed as Normal again. Inspect reopened the same native control with Normal selected. |
| 03 About paragraph alignment | Inspect opened paragraph block 0. Selected Align text center from the WordPress toolbar. The published paragraph rendered centered and kept its original copy. | The customer paragraph returned to start alignment and lost the center class. The same block reopened without that class. |
| 04 About paragraph font size | Changed the native font preset to Large. After WordPress reported “Page updated,” the customer paragraph used the Large class and rendered at 36 px. | The Large class disappeared and the customer paragraph rendered at the original 16.96 px. |
| 05 About image shape | Opened the image's native Styles tab and applied Rounded. WordPress reported “Page updated.” The existing image kept its source and the customer figure used the Rounded class and a 9999 px corner radius. | The first attempt showed “Couldn't undo the change.” A retry restored the original 0 px radius and removed the Rounded class. |
| 06 Home hero caption | Set Custom Caption in Elementor and published the new caption. Customer Preview showed the expected text and kept the original hero image. Measured the caption within the available width in Full, Tablet, and Phone. | The custom caption disappeared and the original image remained. |
| 07 Visit heading mobile margin | Inspect opened the exact Heading. Set the linked Advanced margin to 14 px in Mobile Portrait and published. The customer widget measured 14 px on Phone and 0 px on Tablet and Full. | The customer heading returned to 0 px on Phone. |
| 08 Home button border style | Inspect opened the exact Explore the menu button. Published Dotted from Elementor's Style panel. The customer link had a 1 px dotted border and retained its Menu destination. | The border returned to solid at 1 px and the same Menu route. |
| 09 Menu text paragraph spacing | Inspect opened the Country Sourdough description's exact Elementor Text Editor. Published 22 px paragraph spacing. Elementor and the customer paragraph computed at 22 px, with the description and item title intact. | The customer paragraph returned to 0 px and retained its original text. |
| 11 Home hero image opacity | Inspect opened the exact Elementor Image widget. Published 65% opacity. The settled customer image reached 65% and kept the original photo and alt text. | The customer image returned to 100%, and a screenshot confirmed the same seeded loaf was visible. |

The first font-size attempt showed the larger text in the editor, then returned a customer page navigation error. The reopened copy kept the original size. The successful retry waited for WordPress's explicit “Page updated” confirmation before checking the customer preview. The original timeout is in `104-04-preview-transition-timeout.jpg`.

## Control inventory and gaps

| Surface | Tested here or in BAG-097 | Additional exposed controls |
| --- | --- | --- |
| Elementor Heading | Title, HTML tag, Blend Mode, responsive margin, widget CSS ID, normal text color in BAG-106 | Alignment, typography, stroke, shadow, hover colors |
| Elementor Text Editor | Home intro and Menu description copy, Menu paragraph spacing, Visit address and hours | Alignment, typography, shadow, normal and hover text and link colors |
| Elementor Image | Media selection, source size, replacement, custom caption, normal opacity | Link and lightbox, alignment, dimensions, object fit and position, hover opacity, filters, borders, shadows and caption styling |
| Elementor Button | Label, link, border type and radius | Position, typography, normal and hover colors and backgrounds, shadows and padding |
| Elementor Advanced | Widget CSS ID and phone-only margin | Padding, responsive width and placement, order, sizing and visibility |
| WordPress About blocks | Paragraph content, alignment and size. Image replacement and Rounded style. | Additional block settings, including paragraph color and image dimensions |

The heading Alignment radios and the button Hover tab lack keyboard-operable targets in this Elementor panel. Both locator and screenshot-based clicks hit the same fractional nested iframe restriction in the Codex in-app browser. The button Hover state appears in `104-10-hover-pointer-blocked.jpg`. The untested controls in the table are outside the confirmed live coverage.

The Home button check also exposed a native canvas contrast defect. [BAG-106](BAG-106-elementor-hero-canvas-contrast.md) owns that fix.

Screenshots are in `.local/editor-native-ui/follow-up/`. The `104-01` images include the restored native editor. The `104-06` group includes each preview width. The caption is below the initial fold in Tablet and Phone, where its bounds were checked from the rendered page. Some captures show the loading transition. The measured style and restored values in the table came from the live storefront DOM.

## File-level commit plan

`BAG-104 Plan the remaining Bakery widget checks` owns this ticket and its entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.

`BAG-104 Record native widget Preview and Undo checks` owns these results, inventory, and the matching ticket index and plan entries.
