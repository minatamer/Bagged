# BAG-078 Refine the landing film’s editor framing and menu edits

The film’s pace works. The Storefront Design panel is too tight around its top header, and the menu chapter shows the editor opening without a readable customer-side transformation.

## Storyboard and plan

1. Reframe Storefront Design and review the palette, font, and photo chapters at the same film size. Give the native editor header room above it and use more of the available space below the panels. Keep the headline and action beats at their current scale and speed.
2. Open the menu chapter on plain Bread at US$5.00, then show the editor changes and a close, readable customer result. Reveal the switch to Country Sourdough, the sourdough photo, and the new US$9.50 price in order. Keep the controls recognizable and leave the changed result up long enough to read.
3. Render the same short, silent loop with its matching poster. Inspect the critical frames and watch the film in the landing card at desktop and phone widths. Verify the encoded loop and normal release checks.

## File-level commit plan

`BAG-078 Show a complete menu edit in the hero film` owns the storyboard and evidence in this ticket and its index entries, the chapter composition in `tools/render-hero.py`, the five new sources in `landing/film-src/`, the rendered MP4 in `landing/hero-film.mp4`, and the film’s accessible description in `landing/index.html`. The matching opening frame produced identical poster bytes.

## Capture and local evidence

Captured the actual Elementor title and price fields in an isolated Bakery copy. The image-edit beat uses the native Image control capture and the same photos as the illustrated customer-menu close-up. The final sourdough photo comes from the Bakery fixtures. The plain sandwich loaf was generated with the built-in ImageGen tool and saved as `landing/film-src/plain-bread.jpg`. The prompt called for a photographed ordinary white sandwich loaf with a honey-gold pan crust, two slices, and a warm bakery counter.

Inspected the encoded layout selection, both bread photos, and each menu edit at full frame and at the 342 px phone card scale. After the browser capture stopped, verification used decoded frames and the local release verifier. The film remains an 11.2-second silent loop at 1200×876 and 30 fps. The matching boundary frames had a mean decoded difference of 1.27 RGB levels. The 1,341,140-byte MP4 and the release asset checks passed in `acece61d2909bd92`.
