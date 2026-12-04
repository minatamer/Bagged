# BAG-202 Add a full-screen homepage hero layout

## Scope

Add Full-screen hero to Storefront design. Use the homepage’s editable hero image as a viewport-filling cover, with navigation layered over the top and enough contrast for the header and hero content. Keep the layout within Bagged’s visual system and support the starter’s Elementor hero and native block homepage hero.

The cover uses a warm dark photo gradient, a light wordmark and a quiet divider. It keeps the existing mobile menu component, which shows its links on a solid surface. The photo comes from the current Home image widget or block. Imported and custom pages with other content structures render their current layouts.

## Acceptance checks

- Users can select the layout in the existing design controls and see it after saving and reloading. The existing default and other choices are available.
- The image reaches the viewport edges and extends behind the header. Copy, actions, branding, skip navigation, and the menu remain legible and usable on desktop and phone.
- The homepage supports an image that can be replaced in its existing editor. Inner pages and homepage content without a supported hero image use their ordinary layout and solid header.
- Verify the actual controls and preview in the Codex in-app browser. Record regression and compatibility checks.

## Validation

- Codex in-app browser, 1366×679 desktop window. The Bakery’s preview content and loaded image filled the 1096×614 customer area from `(0, 0)`. Navigation occupied the top 80 px over the photo. The next section started below the cover. [Desktop preview](../../.local/bag201-202-evidence/bag-202-desktop.jpg)
- Codex in-app browser, 390×844 phone window. The photo filled the 380×669 customer area. Keyboard Tab reached Site menu, Enter opened the panel with Home, Menu, Specials, Visit, and About, and Escape closed it and returned focus to the disclosure. The About page used a solid, in-flow header with the new layout still saved. [Phone preview](../../.local/bag201-202-evidence/bag-202-phone.jpg) · [Open phone menu](../../.local/bag201-202-evidence/bag-202-phone-menu.jpg)
- The WordPress Customizer showed the new fourth choice. The saved selection was applied through Bagged’s reviewed-change path because browser pointer input could not reach the nested Customizer. A full reload restored the layout, the checked WordPress radio, and the original loaded Elementor image widget.
- In isolated WordPress/PHP 8.3, published the native Scratch Home pattern with its empty photo slot, applied the layout, then selected a real media-library image. The rendered Home pattern kept its editable WordPress attachment and persisted the layout. Its no-photo case retained the pattern’s add-photo hint. Scratch was checked at rendered markup level. [Native fixture output](../../.local/editor-regression-Fxe6HF/scratch/previews/)
- The packaged release verifier and the full Bakery native WordPress editor regression passed. Existing design checkpoints, navigation changes, prior layout restores, and Home edits all remained usable.
