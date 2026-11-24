# BAG-086 Try honey oak beneath the landing linen

Use the selected honey oak study on the landing. Keep ivory linen behind the masthead and copy, with the stitched diagonal revealing a strip of real wood below the hero film.

## Plan

1. Crop and optimize the selected study. Use the existing shared linen as the base and blend the photo into it above the stitched edge.
2. Size the lower-right reveal with the hero so it stays visible on phones and wide displays. Keep the cloth breeze and first-viewport sizing. Use the plain linen for the footer and other light surfaces.
3. Inspect the composite and its position at desktop, tablet and phone sizes. Package and verify the local release.

## File-level commit plan

`BAG-086 Try honey oak beneath the landing linen` owns `landing/hero-honey-oak.webp`, the hero background and footer hunks in `landing/landing.css` and `landing/index.html`, the landing asset entry in `tools/release-inputs.mjs`, and the ticket and index entries. In a sequence that includes BAG-084 first, remove `landing/bistro-ticking.webp` from the release with this ticket. The stripe sample can remain available in the ignored design studies.

## Local evidence

Inspected static composites at 1366×679, 768×1024, 390×844 and 320×568 using the release asset and the hero’s CSS sizing and blend. The stitch and wood were visible below the film at all four sizes, and the hero still filled at least the first viewport. The WebP is 1440×576 and about 119 KiB. The breeze stylesheet and its timing remain shared.

Release `a4fd9056c235c7de` passed `npm run package` and `node tools/verify.mjs`, including both demo starters and all 124 packaged files. The local server returned the asset as `image/webp` and served the updated hero styles.

## Image source

The chosen study was made with the built-in ImageGen tool by editing the layered-linen reference. The direction kept the ivory cloth and diagonal stitched hem, and replaced the exposed lower corner with matte quarter-sawn honey oak with fine horizontal grain in soft daylight. The release asset uses the lower crop of that study.
