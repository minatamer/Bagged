# BAG-201 Recover public links from imported headers

## Scope

Seven Fortunes shows Shop, Heritage, Branches, Contact, and Order Online in its source header. The imported header in the owner’s screenshot showed Heritage and Branches. On the live site, the brand, primary nav, and public Contact and Order Online actions share a wrapper with no `header` or banner role. The importer chose the first `nav` and dropped its sibling actions. Shop is a regional disclosure with request parameters. Both options name `/products/` as their intended route, and Order Online independently links to the public `/products` catalog.

## Acceptance checks

- Infer a bounded header wrapper from the primary nav and a home link when the source omits a banner landmark. Recover public sibling actions in source order and retain the ordinary menu links.
- Prefer an already linked trailing-slash variant for a recovered action when the source advertises both forms and crawl rules permit it.
- For a disclosure whose state-changing links point toward an independently linked, same-origin public catalog, offer the disclosure label as a link to its editable catalog. Retain the separately labelled Order Online link. Keep other ambiguous destinations in review.
- Exclude mobile drawer duplicates, main and footer links from the header fallback, and account, checkout, and regional request URLs from linked drafts.
- Verify discovery, WordPress rendering, and a fresh Seven Fortunes import. Keep existing workspace edits intact.

## Validation

- The Codex in-app browser identified the source header wrapper, Contact’s `/contact` link, Order Online’s `/products` link, and the Shop disclosure’s matching `/products/` destination. Both Contact URL forms independently resolved to `/contact/` through the guarded fetch.
- The first browser import produced 38 drafts and showed four of the five links. Contact was absent from the drafts. A separate guarded crawl fetched Contact and its catalog from their canonical trailing-slash pages. The importer now uses the public directory form corroborated in the site header and footer where available.
- The discovery and rebuild suites passed all 44 tests after the correction. Regression evidence covers inferred sibling links, the safe catalog adaptation, a matched directory alias, and excluding private controls, hidden links, main links, and unconfirmed actions. The native WordPress writer suite passed all nine tests, including staged header rendering and link remapping after export and restore.
- The second Codex in-app import prepared 41 drafts and 51 photos. The saved WordPress customer preview showed Shop, Heritage, Branches, Contact, and Order Online in that order. Shop and Order Online both linked to catalog draft `58`. Keyboard activation of Contact opened draft `61` and showed “Let’s talk coffee.” The contact form was flagged for setup in WordPress. [Rendered header](../../.local/bag201-202-evidence/bag-201-seven-fortunes-header.jpg)
- All 106 focused assistant and import tests passed. The browser checks used disposable workspace storage so the owner’s saved copy kept its existing drafts and edits.
