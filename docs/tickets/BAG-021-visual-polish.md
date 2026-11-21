# BAG-021 Critique and refine the whole visitor journey

The product and WordPress features are in place. Their presentation needs stronger hierarchy, better proportions and motion that makes the interactions legible. Review the [design lessons](../DESIGN_LESSONS.md) and [redesign brief](../REDESIGN.md) before changing the UI.

## Critique

| Surface | Observed problem | Design decision |
| --- | --- | --- |
| Bagged landing | Most of the first screen is flat paper. The two receipts communicate an edit, but their similar arrival barely registers. On the short laptop the showcase runs below the first screen. The support sections lose the distinctive restaurant print treatment. | Extend the warm order-paper palette into a full-width backdrop with a faded woven-check pattern at the edges. Bring the controls and sample output up together. Stage the editor, transfer cue and customer ticket so the relationship reads on arrival, then repeat the cue on a real price change. Continue the same motion rhythm as the workflow enters the viewport. |
| Bakery Home | At 1366 × 633 the hero is 815px high and the main CTA ends at 700px. The Counter grid deliberately sized its first card larger. The resulting card widths are 425, 369 and 369px, with photos 340, 296 and 296px high. Titles begin at different levels. | Scale the hero to the actual laptop viewport and keep the menu CTA in reach. Give the Counter three equal tracks and one image ratio, with matching title and divider edges. Adjust the crop per subject only where necessary. |
| Bakery Menu | The category control works, but its first browse cue sits far down the desktop page and the rhythm is still that of a document. Long text and a narrow price column compete for space. | Tighten the introduction and preserve the sticky links. Make category, food and price hierarchy legible at rest, show a visible response to selection, and bring section photos and text in without moving the anchor. |
| Bakery Visit | The global 65.6px display size breaks “Location” into two lines in a 231px card. Its title is 135px high while Hours is 68px. The photo and information are offset vertically. | Use a card-scale heading and common padding, start both columns on the same top edge, keep the whole heading free to wrap naturally on narrow screens, and balance photo height with the information. |
| Bakery About | An 88.8px headline and very long introduction compete with a full-width bread crop. Its title, opening and image carry comparable emphasis. | Align the editorial column, give the opening a readable line length, reduce the type scale and make the photograph an intentional break in the story. Keep the native blocks. |
| Specials, detail and 404 | The same large intro treatment delays scanning. Archive cards need a clear opening and believable interaction. The error page needs quick paths back to browsing. | Share a compact intro rhythm with Menu and Visit, guide the eye from headings into cards or copy, and preserve the 404 status and destinations. |
| WordPress workspace | The welcome repeats the landing pitch. On narrow screens the forms and native shortcuts push the preview far down the page. The public Bakery link looks like a preview and navigating there in the same tab can discard unsaved work. | Keep Start explicit and visible with real progress. Compact the welcome and add a clear mobile way to move between editing and preview while the same WordPress instance stays mounted. Name the public example explicitly and keep it separate when editing. Keep pending, error and save feedback readable without shifting the work unnecessarily. |

## Execution order

1. Fix alignment and responsive proportions. Start with the defects shown in the screenshots, then apply a common heading scale, gutters and spacing to the surrounding pages. Preserve native Elementor and WordPress content.
2. Add motion to the corrected layout. Use one short entrance for the most important content and short, one-shot section reveals where they help reading. Animate visible effects on valid interactions. Leave focus targets, navigation and sticky anchors stable. Keep the motion-sensitive treatment to light opacity or color feedback.
3. Clarify the workspace journey. Improve the first action, keep the preview available on phones and protect work while opening the public sample. Keep the current WordPress, Start and browser-save mechanisms.
4. Export through the regular WordPress and local packaging path. Review the new pages and a real guest session in the Codex browser before the final local commits.

## Acceptance

- At 1366 × 633, the landing editor and result, the Home menu CTA and the workspace Start action are all available in the first screen.
- Counter image boxes, headings and bottom rules match at three-column widths. Verify a narrower layout as well. Visit cards align at the top and “Location” fits as a word. About copy uses a deliberate line length and its image reads as a distinct section.
- Verify arrival and scroll motion on the landing and customer pages, desktop and phone. A valid amount updates the customer price immediately and restarts its cue cleanly. An invalid amount preserves the last price and supplies feedback. Menu links still respond to keyboard and pointer input and the selected category stays accurate.
- Verify 320px and 390px widths for overflow, reachable actions and a usable preview. The static content and links stay available without JavaScript. Check actual workspace startup, cancel, edit and preview.
- Repackage, verify the release file list, redirects and true HTTP 404, and capture the specific alignment measurements again.

## File-level commit plan

- Landing composition and motion belong to `landing/index.html`, `landing/landing.css` and `landing/landing.mjs`.
- Bakery layout belongs to `wp-content/themes/food-site/assets/bakery.css` and `wp-content/themes/food-site/assets/menu.css`. Shared Bakery motion belongs to `wp-content/themes/food-site/assets/motion.css`, `wp-content/themes/food-site/assets/motion.js`, `wp-content/themes/food-site/functions.php`, `tools/release-inputs.mjs` and the scoped release assertions in `tools/verify.mjs`.
- Workspace interaction and hierarchy belong to `playground/index.html`, `playground/guide.css` and `playground/guide.mjs`.
- Stage settled, validated groups with `BAG-021` messages. Record findings here and in the ticket queue and commit plan.

## Status

Completed in local release `631faec40c3373b7`. The critique and plan were recorded before implementation. The initial desktop measurements came from the original package in the Codex browser and matched the supplied screenshots.

The subsequent [full-motion verification](BAG-022-full-motion.md) records the animation behavior in the current release.

- At 1366 × 633, the Home hero fell from 815px to 517px and the CTA moved from 700px to 517px. All three Counter cards measured 388px wide, with 310px-tall photos and shared heading and bottom-rule positions. On Visit, the photo and information panel started at the same vertical position, and both headings fit in 30px boxes.
- The landing proof fitted inside the short laptop. On the 320px phone, the 305px content width matched the horizontal scroll width and the customer price ended at 533px. Keyboard price changes immediately updated the output, and invalid input preserved the last valid amount.
- In-app motion checks confirmed one-shot scroll reveals, the Bakery entrance treatment on Home, Menu, Visit, About, Specials, a Special detail and the 404, and active pastry selection after a phone tap. The in-app browser used reduced motion, so these checks exercised the opacity and color variations. Navigation and core content remain available in the source markup if JavaScript is unavailable.
- At phone width, a real WordPress price update opened its preview in the same workspace. Returning to Edit and opening the public example in another tab preserved the changed price. The short-phone startup cancel returned to the starter with its status message.
- `node tools/verify.mjs` passed for the landing, eight Bakery pages, scoped theme motion assets, redirects, the true 404, editor resources, bounded Start and 96 packaged files.
