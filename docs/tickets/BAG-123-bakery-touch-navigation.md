# BAG-123 Improve touch navigation and the public Bakery toolbar

## Audit

All eight sample pages and the 404 fit at 320 and 768 px. At 320 px, the smallest main navigation link was 30 px wide. The 259 px floating demo toolbar covered the first Specials card title and appeared over the first Menu photo. It also sat above paragraph content on the Visit page at tablet width. The dish dialog already opened and closed on a phone using a 44 px close target. The tablet screenshot exposed a second issue on Specials. A portrait thumbnail dictated its own frame height, pushing the second title far below the first.

## Plan and acceptance

- Make horizontal main navigation targets at least 44 × 44 px on the phone and tablet, keeping the five sample labels together at 320 px.
- Use a persistent bottom rail on phones with two text actions and safe-area padding. Put the toolbar flush to the tablet viewport edge to keep the inset treatment on desktop. Reserve enough space for the end of the page and scroll targets, including the final footer links. Keep both routes and the no-dismissal behavior.
- Keep archive photos inside equal 5:4 frames so adjacent dates and titles align. Let the detail template retain its own image treatment.
- Recheck all sample routes and the 404, a category jump and a dish dialog, footer visibility, and the two toolbar destinations in the in-app browser.

## File-level commit plan

`BAG-123 Improve touch navigation in the Bakery sample` owns the relevant rules in `wp-content/themes/food-site/assets/bakery.css` and `landing/sample-editor-cta.css` and this ticket and its index and plan entries. Keep the BAG-120 icon cleanup separate.

## Verification

- Reopened Home, Menu, Specials, Visit, About, all three Special details, and the missing route at 320, 768, and 1024 px. All 27 page and viewport combinations had zero horizontal overflow and 44 × 44 px or larger main navigation links on one row.
- The tablet Specials screenshot showed both first-row images at 267 px high and both titles starting at y=582. The preceding capture showed the portrait image pushing its title below its neighbor.
- At the end of Menu on a 320 px phone, the bottom-most footer target ended at y=607 and the persistent rail started at y=613. The Lunch and coffee jump moved focus to its section with an unchanged URL. Filter Coffee opened its dialog, and Escape returned focus to its trigger. Back to Home returned to the landing. Edit the Bakery opened the chosen starter during the workspace audit and retained the same route in the final package.
