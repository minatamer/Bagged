# BAG-141 Show the Bagged storefront beside Elementor controls

## Finding

BAG-131 hid two separate Elementor preview commands. The screen-sized pane in the report is the embedded live editing canvas. The pinned vendor editor has direct iframe DOM access, uses the canvas to construct widget views, and depends on it for Structure selection, drag-and-drop and responsive editing. Bagged Inspect also uses those views to select the correct widget. Removing or replacing that iframe with an ordinary page would break editing. A separate WordPress rendering can take its visible place with a switch back to the native canvas. [Editor structure](https://elementor.com/help/explore-the-elementor-editor/) · [Canvas editing](https://elementor.com/help/add-elements-to-a-page/) · [Elementor preview internals](https://developers.elementor.com/docs/editor/elementor-preview/)

The baseline browser showed a 1,025 px Elementor Desktop iframe inside 757 px of available space at a 1,280 px viewport, with a horizontal scrollbar and clipped navigation and price columns. The theme’s Menu module also intentionally bypasses visitor interactions in the editing canvas. Dish photos and expanded details stay visible as editable widgets there. The customer renderer puts them behind **View details**, and it builds the working category navigation. Fitting the canvas fixes the clipping. Showing the normal customer document beside the controls makes the visitor behavior available while editing.

## Plan and acceptance

1. Share the WordPress helper that resolves customer routes for Bagged Preview. Add the resulting trusted route to Elementor document configuration in browser demo copies. Use the normal customer permalink for published pages and an authenticated, ID-based draft route. Keep the customer frame inside the current Playground scope. Skip documents without a supported customer page.
2. Show **Site preview** next to the live Elementor controls by default. Keep the Elementor canvas mounted with an explicit **Editing canvas** switch for selecting, adding, reordering or dragging widgets, and constrain its native desktop minimum to the available editor width. Use the same view for the next document when possible. Refresh the customer rendering after a successful save or a document switch, with an in-theme loading state. Keep full-size Bagged Preview and existing Inspect available. The native toolbar’s responsive controls continue to apply to the editing canvas.
3. Capture screenshots and DOM evidence of the same edited marker in the new pane and full Bagged Preview, show the actual element picker in the native canvas, test switching both ways, and verify that a Scratch draft works. Check narrow workspace behavior. Browser evidence must identify the frame and document so a screenshot of the vendor canvas cannot satisfy the site-preview check.

## File-level commit plan

`BAG-141 Show Bagged customer preview in Elementor` owns shared preview resolution in `functions.php` and `tools/workspace.php`, Elementor configuration and pane changes in `inspect-admin.php`, `assets/inspect-admin.js`, `assets/elementor-customer-preview.js` and `assets/inspect-admin.css`, `tools/release-inputs.mjs`, the preview workflow/checklist notes, and the [browser evidence](../validation/BAG-140-141-elementor-evidence.md).

## Verification

The inline and full customer previews rendered the same autosaved Menu route and actual visitor behavior. Menu’s native Desktop canvas fit the measured available width, and both native widget selection and new widget insertion worked with **Editing canvas**. Global Inspect opened the highlighted Title control using the keyboard. The Scratch draft rendered in both preview locations, including a 390 px phone viewport in full Bagged Preview. [Browser evidence](../validation/BAG-140-141-elementor-evidence.md)
