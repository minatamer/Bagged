# BAG-198 · Improve repeatability and fidelity of website imports

**Scope** Local Bagged import on port `46235`. Use Seven Fortunes as the cross-site benchmark and Koffee Kulture as a regression benchmark. Build and reopen editable WordPress drafts in the disposable browser copy. Keep public URL validation, source crawl rules, per-scan bounds, and the raster media restrictions in BAG-197. [Import design](BAG-196-rebuild-editable-wordpress-sites-from-a-url.md) · [Import safety](BAG-197-harden-website-import-security.md)

## Baseline and acceptance

- The same Seven Fortunes URL previously yielded 39 drafts with 55 photos and 42 drafts with 52 photos. A crawl-rule timeout separately yielded zero. Identify which changes are caused by domain reachability, discovery ordering, media recovery, and the way the recap counts replacements.
- Compare the source and resumed WordPress drafts using the same representative routes. Check Home and identity, catalog and product detail, the branch index, the gallery, and related navigation. Capture screenshots of the real site and the rebuilt drafts. Record source functions and assets the draft cannot preserve.
- Verify that fixes recognize public page structures and media declarations across sites. The ticket should not add Seven Fortunes-specific URLs, page titles, selectors, or expected records to production code.
- Repeat the real Seven Fortunes scan on the corrected build, then build, save, reopen, and inspect the resulting drafts. Record route, page, image, and replacement counts alongside the evidence for catalog prices and links, branch coverage, and rendered photos. Run the relevant offline regressions and a Koffee Kulture spot check.

## What changed

| Area | Evidence and change |
| --- | --- |
| Repeatability | A fresh scan of the exact same URL on the original release returned the crawl-rules timeout. The previous two successful scans also had different discovered routes. The crawler now visits primary navigation before optional sitemap work and uses the same order when selecting transient retries. It preserves safe header links outside the navigation landmark, recognizes custom catalog listings, and leaves account and region-switch actions outside the draft. |
| Photo recovery | Previously, concurrent image downloads spent the shared byte budget in the order they finished. The importer now applies that budget in planned order and groups source-declared renditions of the same WordPress upload. It reads more responsive and lazy image declarations and drops emoji from the photo inventory. The recap distinguishes oversized files, unsupported formats, timeouts, source limits and unavailable photos. |
| Cover photo | The live catalog cover was a same-origin WebP declared in an inline CSS rule. The importer now recognizes a single matching raster cover around the first page heading when there is no ordinary image there. It admits the photo through the existing guarded fetch and validation path. |
| Brand and catalog | The site had a real header wordmark with accessible text and no site name metadata. The brand text now travels to WordPress even when the logo is an SVG. Visible catalog cards keep their names, price and currency, and links to imported detail pages. A detail draft can use the matching catalog price when the listings agree. Named options stay separate from price and stock controls. |
| Locations | The live branch index had 12 repeated cards that linked each image, heading, and button to the same branch. The draft kept only the first ten headings. The importer now groups repeated location links into one editable card per branch and keeps its summary and image when available. |

## Source and draft comparison

The Codex browser captured the source homepage with its wordmark and hero, the catalog cover and footer, the Peru detail hero, the Venue Finder and the gallery. The corresponding previously saved WordPress previews showed a generic business name, photo-only catalog cards, no price or related links on Peru, and duplicated or missing media around the locations and gallery. The old catalog had six image elements, no prices and no links to its six accessible product drafts. The old Venue Finder had ten branch headings and 19 replacement placeholders. The old gallery draft had six image elements and four replacement placeholders. [Home](https://sevenfortunes.com/) · [Catalog](https://sevenfortunes.com/products/) · [Product](https://sevenfortunes.com/product/peru-san-ignacio/) · [Locations](https://sevenfortunes.com/locations/) · [Gallery](https://sevenfortunes.com/gallery/)

- The source's account, regional switching, checkout, live forms and policy destinations require their own integrations or review. SVG logos and unsupported photos keep a text fallback or a replacement slot within the existing constraints.
- Tests exercise equivalent responses arriving in opposite orders. Real scan coverage still depends on source reachability and the HTML for the region the source serves.

## Live runs

| Build | Public address | Observed result |
| --- | --- | --- |
| `50b147c003468e66` | Seven Fortunes homepage | A fresh scan stopped at the crawl-rules timeout. The prior saved copy still had 42 drafts. |
| `373987483629d129` | Seven Fortunes homepage | 48 records, six ready drafts and seven ready photos. Seven page requests timed out and 29 other routes hit the crawl deadline. The recap listed 32 replacements, comprising 27 image timeouts, three unavailable images, and two slots without a usable source. The catalog, contact, Journeys and gallery did not return in time. |
| `151a5f9f50651b9b` | Seven Fortunes homepage | 34 records, seven drafts and two ready photos. Home and All Products recovered on retry. Branches and Gallery again timed out. The recap listed 18 replacements, comprising 14 image timeouts, two unavailable images, one photo too large, and one slot without a usable source. One **Build drafts** click saved and reopened all seven drafts in the disposable workspace. |
| `d021c29daabcddc4` | Seven Fortunes catalog, `/products/` | 89 records, 41 drafts and 51 ready photos. The source returned the branch index, gallery, catalog and detail routes. The recap used the Seven Fortunes name. It listed 96 replacements: 58 beyond the aggregate byte budget, 19 above an individual file limit, 17 beyond the image count limit, and two slots without a usable source. No image timeouts appeared in this recap. |

The exact guarded catalog probe returned the same 213,237-byte body at both published forms. `/products` redirected and took 3.43 seconds. `/products/` returned directly in 1.42 seconds. After a transient failure, the crawler now uses an already discovered same-route directory alias when source rules permit. It keeps the normal first attempt and existing retry budget. This avoids an extra redirect on the retry without guessing URLs or bypassing a source refusal.

The Seven Fortunes catalog on `151a5f9f50651b9b` displayed all six source product names and their public prices. All three catalog categories reopened with one, two and three named cards and the corresponding prices. The six product detail requests did not return within the scan, so matching native detail links were unavailable in this result. One real coffee photo loaded in the catalog. Five product photos and the cover appeared as replacement slots. The cover caption confirmed Bagged identified the source URL but could not download its image. The draft still showed **Your business** in its header on this pass. The live wordmark is in a plain div before `main`, with no `<header>` or `banner` landmark. The importer now checks for an explicitly branded same-origin home link before the main content when a landmark does not supply one.

The Catalog preview rendered without horizontal overflow at 758 CSS px. The after screenshot showed that full-width replacement placeholders obscured the usable catalog. Missing covers and catalog photos now open from closed, editable WordPress disclosures, with their dimensions and failure reasons inside. Cards show their names and prices above the missing-photo disclosure. The full-site Seven Fortunes fidelity check is still open because the public source timed out on key pages and photos.

Koffee Kulture returned its established 40 addresses, 36 draftable pages, and 89 ready photos with zero replacements on `151a5f9f50651b9b`. The test checked its scan recap, then closed the dialog and left the Seven Fortunes draft copy available. [Koffee Kulture](https://koffee-kulture.com/)

All 82 focused importer checks and the package verifier passed on `151a5f9f50651b9b`, including the directory-alias retry and Shopify route inventory.

All 83 focused importer checks, all nine native WordPress checks, and the package verifier passed on `d021c29daabcddc4`. Native WordPress tests confirmed that replacement disclosures start closed, keep their dimensions, and preserve the order of product prices before repair controls.

## Saved WordPress result

- The catalog-first run completed **Build drafts**, saved to browser storage, reopened the copy, and opened all 41 drafts through the Page selector. Each had one H1. The reopened drafts used **Seven Fortunes** as the text identity. The SVG wordmark remained a replacement item. The browser recorded seven one-pixel horizontal overshoots at the 758 px full preview width. The catalog fit the 384 px phone canvas exactly.
- **All Products** showed six distinct product names, public prices in EGP, and six real product photos. Each card linked to the page ID independently opened in the draft sweep. The cover could not be downloaded at a supported size on this run. Its real WordPress repair disclosure started closed and the first product heading moved from approximately 1,208 px to 588 px down the preview. **Edit draft** opened the catalog in the WordPress block editor with the replacement disclosure and native Publish action available.
- **Peru – San Ignacio** showed 750 EGP and its introduction and origin details. The live grind and weight controls and related-product links were absent from that draft. **Venue Finder** showed all 12 source branch headings and links, up from ten headings in the previous import. **Lifestyle Gallery** displayed two decoded original photos and four replacements, compared with six loaded originals on the live site. [Live product](https://sevenfortunes.com/product/peru-san-ignacio/) · [Locations](https://sevenfortunes.com/locations/) · [Gallery](https://sevenfortunes.com/gallery/)
- The final header kept the brand text and the two primary links, Heritage and Branches. The site's regional Shop control, separate Contact and Order Online buttons, and the original SVG wordmark did not carry over. The drafts still use Bagged's editable WordPress theme. [Source navigation](https://sevenfortunes.com/)
- The Codex browser captured seven source views across Home, Catalog, Peru, Venue Finder and Gallery. It also captured the matching older drafts and the final catalog, detail, branch index and gallery. The 41-draft copy was left on **All Products** in the Codex browser. The test stayed on the default local port and used zero paid AI calls.

## December 4 Codex-mode retest

Tested the live `/products/` URL twice on release `d021c29daabcddc4` with Bagged in Codex mode at `127.0.0.1:46235`. Both runs built and reopened editable drafts in a fresh, private browser workspace. The check used live Turnstile and made zero assistant requests.

| Attempt | Saved drafts | Photos ready | Replacements |
| --- | ---: | ---: | --- |
| First scan | 15 | 3 | 68. The recap reported 60 timeouts, five unavailable from the source, two without a usable source and one oversized photo. Indonesia, Brazil and Burundi detail routes timed out. |
| Same-URL retry | 41 | 51 | 96. The recap reported 58 over the total byte limit, 19 oversized, 17 beyond the photo limit and two without a usable source. No image timeouts were reported. |

- **Catalog.** Both scans retained the six product names and prices. The first showed two original card photos and linked three detail drafts. On retry, all six originals decoded after scrolling, all six card destinations matched saved drafts, and each destination opened from the page picker with the expected price. Direct card activation could not be verified in the embedded preview because the browser control reported the link target was unavailable. The original coffee hero became a closed **Replace cover photo** control. The live Burundi out-of-stock label was absent. The draft fit the 758 px Full and 384 px Phone previews without horizontal overflow. **Edit draft** opened native WordPress blocks and the **Publish** action.
- **Peru, branches and gallery.** The Peru draft kept the 750 EGP price, photo and origin details. Related product imagery appeared but its links and the live add-to-cart control were absent. Both runs retained 12 branch names. The retry linked all 12 branch destinations to saved drafts. The gallery had one decoded original on the first scan and two on retry, compared with six live originals.
- **Home and identity.** The draft showed the Seven Fortunes brand text and retained the lead headline. The original SVG wordmark, overlaid navigation, typography, and page composition still differ from the live site. The catalog uses Bagged's warm background, serif headings and bordered cards. The replayed scan still reported that some rendered source views were unavailable and used public page structure.
- The 83 focused importer checks and nine native WordPress checks passed. Browser captures from both runs and the live source are in the ignored local run output. The final saved workspace was left on **All Products**. The exact same source can still produce much lower page and photo coverage when requests time out.
