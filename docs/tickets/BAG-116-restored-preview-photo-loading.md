# BAG-116 Restore Bakery photos on the first Preview render after Undo

## Reproduction

On a disposable Bakery copy in Codex's in-app browser at 1200×850, publish the Home Elementor image with Link set to Media File and Lightbox set to No. Use the customer link to open the raw attachment and then use Bagged's Undo. The Home header, original image description, and original unlinked image markup all returned. The photo still failed to decode in that first render. Its `complete` property was true, `naturalWidth` was zero, and its source was the bundled JPEG data URL used by the existing recovery path. Opening Menu and then Home loaded `country-sourdough.jpg` at 972 pixels wide. Inspect reopened the original Elementor Image widget with Link set to None.

The before, immediate restore, and reopened page screenshots are `104-69-direct-media-file-open.jpg`, `104-69-elementor-lightbox-undo.jpg`, and `104-69-elementor-lightbox-reopened-home.jpg` under `.local/editor-native-ui/follow-up/`.

## Plan

- Check the first restored render and compare the scoped media request, fallback state, and image readiness with a normal page navigation.
- Fix the confirmed failure at its source. Keep customer uploads and native source selection intact. Keep the existing missing-photo state for genuine failures.
- Repeat a native edit and a visible Bagged Undo. Verify the original photo is decoded on the first customer render and the native image widget still has its original fields. Add a focused regression check for the failing path if needed.

## File-level commit plan

`BAG-116 Record the restored Preview photo failure` owns this ticket, `docs/tickets/README.md`, and `docs/tickets/COMMIT_PLAN.md`. The implementation files will be listed here after the diagnosis.
