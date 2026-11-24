# BAG-084 Try the blue bistro stripe background

Use the approved second mockup for the landing. The cream weave carries through the light surfaces. Thin pairs of blue threads frame the hero and finish the footer.

## Plan

1. Derive the plain tile and the blue stripe from the same generated café textile. Check the tile joins and keep the striped trim sparse.
2. Use the shared ivory background in the landing, workspace and sample edit card. Place the landing stripes between the masthead and hero, below the hero and below the footer links. Keep the existing cloth breeze and its timing.
3. Check the textile at phone and desktop widths, including its spacing from the text and film. Package the release and verify the local routes and assets.

## File-level commit plan

`BAG-084 Try the blue bistro stripe background` owns the shared ivory `landing/cafe-tablecloth.jpg` tile, the new `landing/bistro-ticking.webp` strip, the related background styles in `landing/linen.css` and `landing/landing.css`, the footer hunk in `landing/index.html`, the packaging entry in `tools/release-inputs.mjs`, and the ticket and index entries.

## Local evidence

Inspected the prepared textile and stripe repeats at 1366, 390 and 320 px in a static asset proof. The trim is 24 px deep on desktop and 12 px on both phone widths. The stripe tile has matching horizontal edges, and the two textile files total about 65 KiB. These checks compared the assets outside a live browser.

`npm run package` and `node tools/verify.mjs` passed for release `ad8c995a25d0ffd5`. The loopback server returned the stripe as `image/webp`, and the release verified both starters, eight Bakery pages and all 124 packaged files.

## Image source

The approved blue bistro textile came from the built-in ImageGen tool. The implementation crops the ivory center for the seamless tile and isolates the blue threads from the upper stripe for the transparent trim.

> A real warm cream woven French bistro café tablecloth seen exactly from overhead. Three sparse double narrow horizontal pale dusty cobalt ticking stripes near the top perimeter and again near the bottom perimeter, with at least 70 percent clear ivory height for text. Fine irregular blue threads from a loom, muted in the hue of Bagged’s royal blue. Diffuse soft daylight, flat fabric, landscape 3:2. Keep the surface free of objects, vertical lines, grid marks, dark folds, logos and text.
