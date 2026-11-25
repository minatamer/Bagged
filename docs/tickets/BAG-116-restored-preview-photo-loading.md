# BAG-116 Verify Bakery photos on the first Preview render after Undo

## Reported observation

On a disposable Bakery copy in Codex's in-app browser at 1200×850, publish the Home Elementor image with Link set to Media File and Lightbox set to No. Use the customer link to open the raw attachment and then use Bagged's Undo. The Home header, original image description, and original unlinked image markup all returned. The browser's read-only DOM evaluation reported `complete: true` and `naturalWidth: 0` while the bundled JPEG data URL was active. Opening Menu and then Home returned `country-sourdough.jpg` as the source with a reported intrinsic width of 972 px. Inspect reopened the original Elementor Image widget with Link set to None.

The before, immediate restore, and reopened page screenshots are `104-69-direct-media-file-open.jpg`, `104-69-elementor-lightbox-undo.jpg`, and `104-69-elementor-lightbox-reopened-home.jpg` under `.local/editor-native-ui/follow-up/`.

## Verification

The screenshot captured on the first restored Home view shows the original sourdough photo displayed at its full intended size. A second isolated copy reached the same data-URL and DOM result after undoing a Button Hover color. The screenshot and a fresh visual observation again showed the full photo immediately, with no missing-photo state. The bundled JPEG recovery worked in both copies. The browser evaluation's width reading disagreed with the rendered image, so screenshot evidence is required when that inline source is active. This investigation closed without a product change.

See `104-69-elementor-lightbox-undo.jpg` and `104-70-elementor-button-hover-focus-undo.jpg`.

## File-level commit plan

`BAG-116 Record the restored Preview photo failure` owns the initial report, `docs/tickets/README.md`, and `docs/tickets/COMMIT_PLAN.md`. `BAG-116 Correct the restored Preview photo diagnosis` owns the visual verification and those same ticket records.
