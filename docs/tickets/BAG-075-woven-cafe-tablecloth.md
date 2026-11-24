# BAG-075 Use woven café tablecloth for the shared background

The linen check from BAG-066 looks like a UI grid at the scale of the landing. Replace it with a close-up of pale woven tablecloth with a small amount of butter-yellow ticking. The cloth should read as a material behind the content on desktop and phone.

## References and direction

Caravan’s ivory and mustard linen-cotton tablecloth uses narrow stripes. Embrin’s Natural Stripe tablecloth uses fine lines woven in ecru and raw linen. These physical textiles informed the open field of flax, understated color and single direction of the stripes in the Bagged cloth.

- [Caravan Eze Ivory & Mustard Tablecloth](https://www.caravanhomedecor.com/products/eze-ivory-mustard-tablecloth)
- [Embrin Washed Linen Tablecloth in Natural Stripe](https://www.embrin.fr/en/shop/washed-linen-tablecloth-natural-stripe)

Use the built-in image generator to create an original fabric scan with irregular flax threads and one narrow group of butter-yellow stripes per repeat. Size and compress the image for shared use. Inspect the stripe color, tile joins, and text contrast at real layout widths.

## File-level plan

- `landing/linen.css` keeps the common surface tokens and switches their pattern to the cloth image.
- `landing/landing.css` spaces the ticking across the landing and positions its first stripe above the hero headline on phones.
- `playground/guide.css` softens the weave in the workspace. `playground/assistant.css` lets that same cloth show through the welcome panel instead of starting a second stripe there.
- `landing/cafe-tablecloth.jpg` stores the optimized original cloth image.
- `tools/release-inputs.mjs` packages the image next to the shared stylesheet.
- This ticket, `docs/tickets/README.md`, and `docs/tickets/COMMIT_PLAN.md` record the design, evidence, and planned commit `BAG-075 Use woven café tablecloth for the shared background`.

## Acceptance checks

- Confirm the cloth reads as pale woven fabric with widely spaced yellow stripes across the landing header, hero, starter chooser, and footer. Look for two visible bands around the hero with room for the headline and video.
- Check desktop and phone for visible tile seams, clean text and CTA contrast, steady backgrounds, and the existing solid blue feature section.
- Confirm the common asset is served locally and appears in the workspace and on the Bakery sample edit card.

## Local evidence

Verified the landing in Codex’s browser at 1366×768 and 390×844. The ivory weave was visible across the full canvas, including behind the masthead and footer. Moved the phone stripe up 48 px after it crossed the headline in the first test. The yellow stripe now sits above the text. The blue section stayed solid, the footer keyboard outline remained visible, and the landing had no horizontal overflow.

Verified the same local fabric on the sample Bakery edit card, the restored WordPress workspace, the phone drawer, and Ask Bagged. The workspace uses a lighter treatment, with one cloth layer visible through the assistant welcome panel. Release `5c7802d1a72aaa5f` passed the route verifier with 122 packaged files. The asset is a 768×768 JPEG and weighs 123 KiB.

Rechecked the spaced repeat in release `4d95d40550eb2902`. The hero shows two bands at both widths. The fabric repeats every 464 px at 1366×768 and every 512 px at 390×844. Both bands clear the headline and calls to action. The release verifier passed again.

## Image generation

Made with the built-in ImageGen tool and compressed for the web as `landing/cafe-tablecloth.jpg`. The prompt below describes the fabric and its weave.

> Photorealistic textile asset for the repeating pale page background of a restaurant website. Create a square flat-bed macro photograph / seamless scan of a genuine woven café tablecloth, an original material inspired by traditional French bistro ticking and natural washed flax. The field is warm pale ivory cream (#f8f4eb, quiet mostly uniform brightness), with irregular flax slubs, visually discernible individual warp and weft threads, organic close-woven cotton-linen handfeel. The fabric is laid perfectly flat and photographed perpendicular at 90 degrees against even diffuse light with no cast shadows, no variation in lighting across the canvas. Exactly ONE widely spaced bistro ticking band group crosses the entire image horizontally near 30% from top: 2 whisper-thin dyed yarn pinstripes flanking one short-width stripe of soft straw butter yellow, an understated diluted version of #f9cf70. Fine colored threads interlace with ivory threads inside the striped band, visible fibers create soft imperfect edges. Stripe group total height is only 4 percent of the image, the rest is broad ivory woven cloth. No stripes running the other way, no plaid, no rectangular grid motif, no modern graphic, no print, no speckled paper, no text, no hem, no folds, no props, no vignette, no brand. Edges must align seamlessly when repeated on all sides, including the uninterrupted horizontal stripes at left and right. A properly exposed silky matte high-key cloth scan, warm cream and blonde, clean enough for dark text to sit over the texture, but genuinely tactile when viewed at ~500 px. Entire image only the raw photograph of this linen, edge to edge.
