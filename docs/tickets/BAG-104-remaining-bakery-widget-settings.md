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
| 12 About paragraph text color | Inspect opened the first native paragraph. Chose Black in the Typography color picker and waited for WordPress's “Page updated.” Customer Preview computed `#000000` and kept the paragraph copy. | Restored its original `#655145` without the WordPress text color class. |
| 13 Visit heading alignment | Opened the Visit Heading through Inspect. Selected Center in the native Style panel and published. The customer heading computed as centered and kept its copy. | The customer heading returned to start alignment. |
| 14 About image width | Set 420 px in the native Image block's Styles dimensions. Preview measured 420 px in Full and Tablet and 349.31 px within the 384 px phone content viewport. The original alt text remained. | The inline width disappeared, and the full-width image returned to approximately 936 px in Full. |
| 15 Home button hover text color | Opened Elementor's Hover styles and set `#142F57`. In customer Preview the resting text stayed `#81261C`. Under the pointer, the actual link computed as `#142F57` and retained its Menu destination. | Removed the generated custom hover rule. The restored link computed as `#81261C` under the pointer. |
| 16 Home button widget padding | Published 18 px linked padding in Elementor's Advanced Layout panel. Customer Preview computed 18 px on Full and Phone. The link stayed within the phone pane and kept its Menu destination. | The widget returned to 0 px padding and kept its link. |
| 17 Home hero image lightbox | Set Link to Media File and kept Lightbox on Default. Preview generated a link to the original sourdough file and opened Elementor's lightbox. Its full-size photo loaded at 1122 px. | Removed the link and lightbox while retaining the original image and alt text. |
| 18 Home button mobile visibility | In Elementor Advanced, enabled Hide On Mobile Portrait. The customer link remained visible at 972 px in Full and 768 px in Tablet. At 394 px in Phone, the widget computed `display: none` and the link had no visible box. | Phone Preview had the link again, with the responsive hiding class removed. |
| 19 About image Square crop | WordPress saved Square. The affected storefront still capped the 936 px wide image at 480 px. After [BAG-107](BAG-107-honor-native-about-image-crop.md), the same native edit rendered a square in Full, Tablet and Phone. | Removed the native ratio and restored the original 936 × 480 px desktop crop. |
| 20 About button Outline | WordPress saved Outline. The affected storefront kept its tomato fill. After [BAG-108](BAG-108-honor-native-about-button-outline.md), the same edit rendered a transparent button with a 2 px tomato-dark border and matching text. | Undo restored the original Fill and retained the Visit destination. |
| 21 Visit heading font weight | Opened the native Heading's Typography popup and published Extra Bold. Customer Preview rendered weight 800 with the unchanged “Come by the counter.” heading. | The original 650 weight returned. |
| 22 Menu text alignment | Selected Center in the Country Sourdough description's native Text Editor. Customer Preview rendered the paragraph centered and retained the item title and copy. | Restored start alignment and the original copy. |
| 23 Home CTA order | Selected Start in the Elementor widget's Advanced Layout panel. Customer Preview used `order: -99999` and the CTA moved above the heading with its Menu link intact. | The widget order returned to 0 and the CTA returned below the heading. |
| 24 Home hero image border radius | Set a linked 24 px radius in the native Image Style controls. The customer image rendered with 24 px corners and the original photo and alt text. | Restored all corners to 0 px. |
| 25 About button explicit background | In native WordPress, chose Black under Background. Preview displayed `#000000` and retained the Visit destination. | Restored the tomato fill. |
| 26 About button explicit text color | Chose White under the Button's native Typography color. Preview displayed `#FFFFFF`, retained its tomato fill and still linked to Visit. | Restored the original cream text. |
| 27 Elementor hero image width | Published 72% from the native Image Style panel. Customer Preview rendered the same photo at 334.44 px in a 464.52 px container, with the original alt text. | Restored the image to the full 464.52 px. |
| 28 Visit heading letter spacing | In the native Typography popup, published 1.5 px letter spacing. Preview showed 1.5 px and retained the original line height, weight and text. | Restored the original spacing of approximately −2.27 px. |
| 29 Home button normal background | Selected `#FFE2A1` in Elementor's normal Background control. Customer Preview used that color and retained the original text color and Menu link. | Restored the original cream fill and kept the destination. |
| 30 Elementor hero image height | Published 320 px from the native Image Style panel. Customer Preview measured exactly 320 px after the reveal, with the original width and alt text. | Restored the original 580.64 px height. |
| 31 Home button Advanced custom width | Published a 67% custom width in the widget Layout controls. Customer Preview measured 229.09 px within the approximately 342 px available width. The link still pointed to Menu. | Restored the full available width and the original destination. |
| 32 Elementor hero image Contain | Set 320 px height to expose the Object Fit control, then published Contain in the same crop edit. Customer Preview computed `contain` at the requested height and retained the original photo's alt text. | Restored `cover`, the original 580.64 px height and the original focal position. |
| 33 Elementor hero image focal position | Published Top Left with the native Cover and height prerequisites. Customer Preview computed `0% 0%` and kept the same image and alt text. | Preview returned to 50% 62% and 580.64 px. The reopened native Image widget retained Top Left and 320 px. See [BAG-109](BAG-109-elementor-undo-retained-autosave.md). |
| 34 Menu text native color | Published `#173B31` on the exact Elementor Text Editor widget. Both the widget and paragraph computed the requested color. The item title and description remained unchanged. | Restored the original `#655145` on the widget and paragraph. |
| 35 Visit heading text shadow | Published a 3 px horizontal shadow from the native Heading. The shadow rendered, and the earlier 1.5 px spacing unexpectedly returned. | Preview returned to no shadow and −2.27 px spacing. Inspect reopened the native field with 1.5 px retained. See [BAG-109](BAG-109-elementor-undo-retained-autosave.md). |
| 36 Elementor hero image max width | Opened the Home Image through Inspect and published a 62% cap. Preview computed `max-width: 62%` and kept the original photo, alt text, and Cover fit. | Preview restored the 100% cap and full width. Inspect reopened the empty native Max Width field. |
| 37 Elementor hero image saturation | Changed Saturation to 38 in the native CSS Filters panel. Preview computed `saturate(0.38)` on the same photo, with the original crop and alt text. | Preview returned to `filter: none`. The reopened native filter displayed its default value of 100. |
| 38 About paragraph background | Opened native paragraph block 0 through Inspect. Set Pale cyan blue and waited for WordPress's “Page updated.” Preview rendered `#8ED1FC`, kept the original text color and content, and had no paragraph overflow. | The customer paragraph returned to transparent and lost the color class. The reopened native picker reported “No color selected.” |
| 39 Visit heading line height | Opened the exact Heading through Inspect. Changed native Line Height to 76 px, then published after verifying the [BAG-110 prompt](BAG-110-elementor-preview-with-unpublished-changes.md#verification). Preview computed 76 px and kept the copy and letter spacing. | Preview returned to 52.06 px. The same native field reopened empty with Publish disabled. See screenshots `110-03` through `110-07`. |
| 40 About paragraph appearance | Changed the native Appearance to Regular Italic. WordPress reported “Page updated.” Preview computed `italic` at the original weight, with the same text and color. | The first attempt left the copy open with “Couldn't undo the change.” The retry restored `normal` in Preview and `Default` in the native Appearance field. The first failure and successful restore are both captured in `104-40`. |
| 41 About paragraph letter spacing | Set the native Letter spacing to 1.25 px and waited for “Page updated.” Preview computed 1.25 px, kept the original font style, and showed no paragraph overflow. | Preview returned to `normal` and the reopened native field was empty. |

The first font-size attempt showed the larger text in the editor, then returned a customer page navigation error. The reopened copy kept the original size. The successful retry waited for WordPress's explicit “Page updated” confirmation before checking the customer preview. The original timeout is in `104-04-preview-transition-timeout.jpg`.

The first Visit letter-spacing attempt also timed out in the customer-view handoff with Elementor still offering Publish. Reopening the copy showed the original spacing. On retry, the native Publish button became disabled after saving and the customer edit and Undo both passed. See `104-28-heading-preview-navigation-retry.jpg` and the remaining `104-28` evidence.

The first Top Left attempt also hit the customer-view timeout before a completed native Publish. Reopening showed the original image. The successful retry confirmed native Publish had completed before opening the customer Preview. Its published rollback and subsequent native draft mismatch are recorded separately.

## Control inventory and gaps

| Surface | Tested here or in BAG-097 | Additional exposed controls |
| --- | --- | --- |
| Elementor Heading | Title, HTML tag, Blend Mode, responsive margin, widget CSS ID, native color, alignment, font weight, line height, letter spacing and shadow | Remaining typography fields, stroke and hover colors |
| Elementor Text Editor | Home intro and Menu description copy, Menu paragraph spacing, alignment and text color, Visit address and hours | Typography, shadow, hover text color and link colors |
| Elementor Image | Media selection, source size, replacement, caption, normal opacity, Media File link and default lightbox, border radius, width, height, fit, focal position, max width and saturation | Custom link and explicit lightbox override, alignment, hover opacity, remaining filter fields, border type and color, shadows and caption styling |
| Elementor Button | Label, link, border type and radius, hover text color and normal background | Position, typography, normal text color, hover backgrounds, shadows and button padding |
| Elementor Advanced | Widget CSS ID, phone-only margin, widget padding, mobile visibility, widget order and custom desktop width | Responsive width and placement, sizing and other layout controls |
| WordPress About blocks | Paragraph content, alignment, size, appearance, letter spacing, text color and solid background. Image replacement, Rounded style, custom crop, width and height. Button Outline, background and text color. | Paragraph decoration, letter case and gradients, image object position and border, Button dimensions and additional styles |

At the original 1280 px test width, the in-app browser refused pointer actions in the nested editor iframe at a fractional x-coordinate. The button Hover panel appears in `104-10-hover-pointer-blocked.jpg`. At 1200 px, the iframe starts at x = 228. Native Heading Alignment, Button Hover and its text color picker accepted clicks at that width. The untested controls in the table are outside the confirmed live coverage.

The follow-up checks also exposed a native canvas contrast issue, an About image sizing mismatch and an About Button style mismatch. Their fixes and evidence are in [BAG-106](BAG-106-elementor-hero-canvas-contrast.md), [BAG-107](BAG-107-honor-native-about-image-crop.md) and [BAG-108](BAG-108-honor-native-about-button-outline.md).

[BAG-109](BAG-109-elementor-undo-retained-autosave.md) fixed the case where a later Elementor publish could include a value that had already been undone. Visit letter spacing and the Home crop now restore in both customer Preview and the reopened native controls, including the Home crop after a browser refresh.

Screenshots are in `.local/editor-native-ui/follow-up/`. The `104-01` images include the restored native editor. The `104-06` group includes each preview width. The caption is below the initial fold in Tablet and Phone, where its bounds were checked from the rendered page. Some captures show the loading transition. The measured style and restored values in the table came from the live storefront DOM.

## File-level commit plan

`BAG-104 Plan the remaining Bakery widget checks` owns this ticket and its entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.

`BAG-104 Record native widget Preview and Undo checks` owns these results, inventory, and the matching ticket index and plan entries.

`BAG-104 Record extended native editor and Undo checks` owns cases 12–26, the updated coverage inventory, and the matching ticket index and plan entries.

`BAG-104 Record image and typography Preview checks` owns cases 27–35, the updated inventory, and the matching ticket index and plan entries.

`BAG-104 Record image filters and block background checks` owns cases 36–38 and the updated control inventory, index, and commit plan.

`BAG-104 Record line-height and paragraph typography checks` owns cases 39–41, the updated control inventory, index, and commit plan.
