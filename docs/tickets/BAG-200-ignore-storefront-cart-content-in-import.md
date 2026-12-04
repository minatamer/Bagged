# BAG-200 · Keep storefront cart content out of imported pages

**Status** Open. Reproduced in local release `2650e92a738c6dda` on 4 December 2026. [Importer implementation](BAG-196-rebuild-editable-wordpress-sites-from-a-url.md) · [Repeatability and fidelity](BAG-198-improve-repeatable-website-imports.md)

## Reproduction

Import the exact [Brown Nose Coffee homepage](https://brownnosecoffee.com/) from the normal workspace. Repeat the scan and use **Build drafts** in the documented disposable profile. Both live scans found 40 draftable pages and three ready photos. The recap flagged eight image slots without a usable source. The disposable run saved and reopened all 40 WordPress drafts.

- The source homepage contains a `<main>` inside a `dialog-wrapper` with the heading **Your cart is empty**. A second `<main id="mainContent">` contains the actual homepage, with Coffee and three featured products. The document contains both landmarks in that order.
- The rebuilt **Brown Nose Coffee**, **Our Story**, **Locations**, and **Menu** show the page title followed by **Your cart is empty** and **Continue shopping**. The **Holiday Blend Drip Bags** draft retains its description, photo, and 650.00 EGP price, but also includes cart text. That draft opened in the native WordPress editor with the Publish action.
- Discovery, source replay, and rebuild currently select the first `main` or `role="main"` node. Review their content selection together. The Brown Nose writes were confined to disposable browser storage. After restoring normal Codex mode on `127.0.0.1:46235`, the existing 41 Seven Fortunes drafts reopened.

## Acceptance

- Identify the public content landmark when a storefront also declares a `main` inside a cart drawer, dialog, or comparable interface. Use a shared rule across the paths that choose public page content, with fixtures for multiple landmarks, a single ordinary main, and documents with no main. Keep the existing safe fetch and crawl-rule enforcement.
- Retest the live Brown Nose homepage, Story, Locations, Menu, and a product in the disposable profile. Verify that actual page content becomes editable and that cart text and actions are excluded. Compare available photo coverage after content selection is corrected. Keep the correct product data and links from the previous result where the source provides them.
- Record the actual scan, save and reopen results, and any remaining source or renderer limits. Restore the regular localhost profile and verify that its saved copy still opens.
