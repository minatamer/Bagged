# BAG-085 Keep Features below the first viewport

A strip of the blue Features section appears at the bottom of the initial landing view on some screen sizes. Keep the masthead and hero in the first viewport, with Features beginning after the visitor scrolls or chooses it in the navigation.

## Plan

1. Set the hero’s minimum height from the visible viewport minus the shared masthead minimum. Let a taller masthead or hero content grow naturally at narrow widths and increased text sizes.
2. Center the hero contents within the available space and retain the existing responsive padding, navigation, video aspect ratio, and cloth trim.
3. Check the sizing rule across laptop, desktop, tablet, and phone viewports. Verify the local packaged release.

## File-level commit plan

`BAG-085 Keep Features below the first viewport` owns the responsive sizing hunk in `landing/landing.css` and the ticket records in `docs/tickets/README.md`, `docs/tickets/COMMIT_PLAN.md`, and this file.

## Local evidence

Checked the document order and viewport sizing rule at 11 modeled sizes, including the reported 1366×679 content viewport, a 1920×1080 desktop, a 768×1024 tablet, a 320×568 phone, and a landscape phone. The minimum masthead and hero heights cover each viewport. Additional height from content pushes the Features section further down. The existing Features scroll control still targets that section. These checks used the markup and CSS rather than browser screenshots.

Release `9f2af8368a8433e1` passed `npm run package` and `node tools/verify.mjs`. The local preview served the new viewport rule and verified all 124 packaged files.
