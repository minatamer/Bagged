# BAG-172 · Verify Ask Bagged can adapt the filled Bakery sample

Follow-up to [BAG-165 Scratch QA](BAG-165-qa-scratch-to-bakery-with-assistant.md). The Bakery starter already has a homepage, header navigation, Menu, Visit, About, and Specials. Its guide should help the visitor choose what to adapt first, work on existing content, and preserve the rest of the starter unless the visitor requests a specific change.

## Acceptance and checkpoints

1. Reopen the previously built Scratch copy and confirm its published routes, configured Home, image and header links. Re-run the focused assistant suite and retain the prior browser limits.
2. Open a disposable fresh Bakery copy. Finish the tour, inspect its opening actions, and ask where to begin. Exercise contextual suggestions, a review and Apply, and an exact editor handoff. Verify the preserved routes and actual changes in Preview.
3. Cover identity, existing Menu prices and names, Home photo or copy, Visit details, a design choice, existing navigation, seasonal content, and a launch review. Exercise one phone-width workflow and verify a dismissed review leaves the original value. Fix confirmed issues and replay the affected checkpoints. Keep screenshots temporarily in `.local/bag172-qa/`.

## Progress

Scratch last validation used build `de411bacdde24d12` on port `46235`. All 18 existing assistant tests passed. The browser restored Northstar with the published Home, Menu, Visit, About and Winter pages, the hero image, Editorial design, and all three verified links. Live Turnstile was unavailable during reopen, so browser testing used test admission with live Codex and the real local WordPress runtime. The native browser gaps listed in BAG-165 remain open.

The first fresh Bakery opened with **Business name** and two naming actions, despite its nine published routes. Live Codex accurately described the existing Homepage, menu, navigation and design when asked. Its advice still followed the shared naming-first guide. Screenshots `03` and `04`. The fix makes the Bakery tour handoff start from the current WordPress page list and offer the existing menu or name as first choices. The remaining steps cover the existing homepage, menu and visitor details, navigation, style, and the published seasonal content. The provider prompt now explicitly distinguishes adapting the published sample from creating a new site.

## Clean Bakery journey

| Check | Observed result |
| --- | --- |
| First step | **Make the sample yours** listed Home, About the bakery, Menu and Visit, noted the existing header, and offered **Change the bakery name** or **Review the existing menu**. The owner could start with the menu while retaining the original name. No site edit was proposed. Screenshot `05`. |
| Menu inventory | Codex picked real dishes and showed relevant reply buttons. A named query read US$8.50 for Country Sourdough and US$4.00 for Butter Croissant. The broad shortcut initially omitted verified prices. [BAG-173](BAG-173-include-prices-in-bakery-menu-review.md) covers the retrieval fix. |
| Confirmation and identity | At 390 × 760 the exact US$8.50 → US$9.85 review fit with Apply and Dismiss visible. Dismiss left US$8.50 in Preview. A later review changed only the price, `Alder & Oat Bakery`, and `Slow bread and good coffee`. The Menu and header reflected the approved values. Screenshots `07`–`09`. |
| Existing Elementor Home | The read-only photo guide named the current Country sourdough media and exact Hero → Photo widget. After a separate approval, the headline read `Slow mornings start here` and the `pear-and-almond.jpg` image decoded in customer Preview. Screenshots `10`–`12`. |
| Existing Visit and About | Visit displayed `42 Market Lane` with Exampleton and the previous hours. About displayed the exact replacement story. Both pages remained published. Screenshots `13`–`14`. |
| Navigation and style | Renamed only the header label **Specials** to **Seasonal menu**, matching the original link destination and position. Codex recommended Editorial for the existing headline and photo, and offered **Review Editorial** or **Keep Counter**. The reply filled the composer and a separate review was required. After approval, the existing Home had the Editorial layout and unchanged photo. Screenshots `15`–`18`. |
| Seasonal | The guide chose the published December Special and cited actual dishes and prices. After approval the new excerpt appeared on the Specials archive card. The full Special and separately authored Home teaser stayed intact. Screenshots `19`–`25`. |
| Homepage and editor handoff | The explicit homepage action was exercised from a seasonal page. After the transition settled it selected `/` and the published Home. The live **Open in editor** guide opened the existing Menu document in Elementor and selected the Price Text Editor showing US$9.85. Direct native input failed through both pointer and keyboard automation inside the iframe. Screenshots `26`–`27`. |
| Launch | The initial report sampled six of nine pages and told the owner to add Visit, which was already in the header. [BAG-174](BAG-174-respect-existing-bakery-header-links-in-launch-review.md) expands the sample and distinguishes partial data. |

## Fresh beginner follow-up

Harbor Hearth Bakery was a new Bakery copy opened through the landing page in the Codex in-app browser with live Codex and local QA admission. The visitor asked what already existed before clicking, typed only the new name when asked, checked the existing prices, chose Seeded Rye from the offered replies, and approved US$9.00 → US$9.25. The published Menu showed the new price and the exact Elementor handoff opened its Text Editor. The browser still could not activate the nested Inspect target. Asking for a direct editor action and then for the customer preview succeeded.

After the homepage lookup fix, the original request produced one review for both the heading and the main photo. Published Home showed “Good bread for good neighbors.” and decoded the Pear and almond pastry image. A less specific replay without “main headline on Home” found the photo alone, so the test records the exact successful wording in BAG-176. Preview also displayed the separately approved `18 Test Wharf Lane` and `Wednesday to Sunday, 8 am to 2 pm`. The assistant pointed to the published Specials and explained the distinction between an excerpt, a full post and the separately authored Home teaser. The launch review sampled six of nine pages, pointed out placeholder wording in the homepage title and did not misreport Visit as missing. Evidence `fresh-04`, `fresh-11`, and `fresh-15` through `fresh-22` in `.local/bag172-qa/`.
