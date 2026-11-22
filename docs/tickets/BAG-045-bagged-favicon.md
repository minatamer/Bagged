# BAG-045 Use the Bagged mark as the favicon

Use the existing Bagged mark for browser tabs on the product landing, the demo workspace, and all public Bakery pages, including the 404. Wire the WordPress theme and export so the icon survives a fresh package.

Verify Google's current favicon guidance before choosing the public asset format and size. Use a stable, crawlable asset URL and link the icon from the Bagged homepage. Keep the private demo route outside search indexing.

Check the served icon, content type, HTML declarations, generated pages, and tab display in the Codex in-app browser. Check search eligibility and the published host after deployment. Google chooses when to recrawl and display the icon.

## Implemented

The existing Bagged mark is served as a square 96 × 96 PNG at the stable path `/favicon.png`. The landing, demo and generated Bakery pages declare that URL. The theme supplies the mark when an editable copy has no WordPress Site Icon. The local verifier checks the declarations, image dimensions, media type and crawler access. Search appearance remains a hosted check. [Google Search Central favicon guidance](https://developers.google.com/search/docs/appearance/favicon-in-search)
