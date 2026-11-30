# BAG-155 sidebar and Inspect audit

The owner’s Scratch screenshot shows **General Settings → Site Icon** with a bread image. The Scratch preview shows the edited site title. Site Icon supplies the customer site's favicon. The theme renders **Logo** in the storefront header and footer. Elementor’s **Site Settings → Site Identity** exposes both values separately as **Site Logo** and **Site Favicon**. A page Image widget controls that image in the page body.

## Every sidebar entry

Bakery exposes all 23 rows. Scratch exposes 19 and omits the four named Bakery document shortcuts. This matrix records the corresponding control and ownership. The owner’s original browser pass remains in the [BAG-150 checklist](BAG-150-sidebar-acceptance.md).

| Sidebar entry | Inspect or corresponding native path | Saved value and expected outcome |
| --- | --- | --- |
| **Site name** | Click the rendered site title → Site Identity Site Title. Sidebar opens General Settings. Elementor Site Identity has Site Name. | WordPress `blogname`. Header and footer site names reflect it. |
| **Logo, tagline and site icon** | The sidebar opens Site Identity. Click a rendered logo or tagline, or select **Site logo**, **Tagline** or **Site icon** from **Inspect → Site controls**. Elementor Site Identity offers all three. | WordPress `custom_logo`, `blogdescription` and `site_icon` respectively. Expect logo in header/footer, tagline in footer, favicon on the WordPress site. A decorative Bakery mark shares the site-title link. |
| **Add a page** | Click the blank Scratch page placeholder to open a new Page at its title. | WordPress Page. Existing published layouts offer their actual content targets. |
| **Restaurant page templates** | Browse the template library from the sidebar. Inspect can edit the resulting rendered blocks on a created page. | The library adds WordPress pages using restaurant patterns. |
| **Seasonal templates** | Browse the seasonal library from the sidebar. Inspect can edit the resulting page. | Seasonal templates create WordPress pages. A Special uses its own content type. |
| **Manage pages** | Inspect selects a rendered target on a selected customer page. WordPress Pages manages the collection. | Pages list covers drafts, publishing and trash. Body edits go to the document’s owning editor. |
| **Media library** | Inspect a visible photo to edit its Elementor widget or WordPress block. Use its picker or open the sidebar library. | The library owns the file and attachment metadata. A block or widget can own its own image selection, crop, link, and supported overrides. |
| **Manage Specials** | Inspect the Specials archive heading to open the list, or a rendered title, photo, date, excerpt or body to reach its owning post field. | WordPress `food_special` posts. Bakery’s Elementor Home promo and seasonal Pages can have independent text and links. |
| **Edit Home page** | Inspect Bakery Home body widgets for targeted edits. | Named Bakery Home document. Elementor in the fixture. Reading chooses which page serves `/`. |
| **Edit food menu** | Inspect dishes, prices, photos, buttons or menu jump links on Bakery Menu. Dish details use the same rendered sources. | Named Bakery Menu document in Elementor. Primary navigation labels and order are saved in WordPress Menus. |
| **Edit About page** | Inspect About text, image or button to focus its native block. | Named Bakery About page in the block editor. |
| **Edit Visit page** | Inspect hours, address, or calls to action within the document. | Named Bakery Visit page in Elementor. A contact setting or text entered elsewhere can have a separate source. |
| **Set your homepage** | Inspect the instructions on a blank Scratch homepage. | Pages prerequisite until an eligible Page is published, then the native Reading settings. The assignment determines the real storefront root. |
| **Style your storefront** | **Inspect → Site controls** gives Layout, Palette, Fonts and Header layout. Inspecting the header background goes to its appearance control. | Theme `bagged_storefront_design` presets. Elementor global colors and fonts are separate kit settings and can override styling on Elementor content. |
| **Edit header links** | **Inspect → Site controls → Header links** or select an individual link in the storefront. | Both use the WordPress Primary navigation menu. Its links also appear in the footer. |
| **Preview my site** | Select Preview or Inspect on the selected customer page. | View controls. Inspect adds editor entry points to the same storefront. |
| **WordPress** | Return from Preview to the last native editor. | A remembered destination, including supported Inspect control parameters. |
| **Import content from a site** | Workspace import dialog. | Entry to public-site capture, with created content editable in its owning native editor. |
| **Export and handoff** | Workspace handoff dialog and its native shortcuts. | Copy export and administrative links. |
| **Save** | The workspace button remains available after entering through either edit path. | Native edit and Bagged browser checkpoint. Publishing is explicit where native editors require it. |
| **Undo** | The workspace button remains available after entering through either edit path. | Restore the prior saved revision and reopen the applicable editor or Preview. |
| **Replay Tour** | Workspace action. | Opens onboarding and keeps the current copy. |
| **Reset** | Workspace action. | Confirmation precedes resetting a disposable copy. |

## Additional shared and independent fields

| Area | Ownership and audit finding |
| --- | --- |
| Site identity | Elementor Free 4.4.1 publishes name, description, logo and favicon to the same WordPress fields. Name and description already have native reverse listeners. The baseline lacks reverse media sync. Both new writes and previously stale copies need coverage. |
| Page fields | Elementor Page Settings and WordPress use the same post title, status, featured image and supported excerpt. Dynamic Elementor widgets that render native post values Inspect into the underlying WordPress post field. The candidate labels an ordinary Elementor Heading **Edit heading** and keeps **Edit title** for the underlying post field. |
| Page body | Bakery Home, Menu and Visit begin as Elementor documents. About and the Specials begin in WordPress. Scratch patterns are WordPress blocks. A builder document’s generated HTML can also appear in WordPress content. The sidebar reads each Bakery fixture’s saved editor before opening its body. |
| Theme layout and styling | Homepage presets apply to recognizable starter markup and blank Scratch. Selecting a plain published page may leave a saved layout preset with no visual effect. Elementor Canvas pages intentionally hide the shared header and footer. Verify theme and Elementor styles where they actually apply. |
| Navigation and calls to action | The Primary menu’s items are global. Page buttons and jump links own their own labels and destinations. Scratch Special details can show fixed Menu and Visit links before those pages exist. Treat that as a separate missing-destination finding. |

## Reproductions and changes

- On baseline `e75747f4588e98dc`, native checks on Scratch and the Elementor-authored Bakery Menu confirmed a favicon-only edit changes the WordPress document’s icon links while leaving existing branding alone. Adding a different Logo changes the storefront header. Restoring the prior checkpoint removed the Logo while preserving the favicon and title.
- On the same baseline, a published Elementor kit save changed WordPress and the Bakery storefront. The next WordPress replacement left both configured Elementor media fields on the previous image despite their control defaults reflecting the new value.
- The candidate mirrors committed WordPress media changes into Elementor’s active kit. It uses the current WordPress values when opening existing published kits with stale media and leaves autosave revision values to Elementor.
- The candidate shares the sidebar’s prerequisite-aware Homepage and Header links routes with Inspect. It exposes **Site logo** before an image exists and lets the compact **Site menu** disclosure open normally. It preserves the exact menu item and new-page focus when returning to WordPress or restoring a revision, and clears a previous sidebar selection after opening an exact control.
- Named Bakery shortcuts use the page’s saved editor state and load guidance for that editor. The original fixture ID remains stable when Reading assigns another page to the homepage. Missing or trashed fixtures fall back to Manage pages.

## Verification

- Fifty focused editor, autosave and refresh tests passed. The isolated Scratch native run passed both homepage entry paths before and after publishing, all Primary menu setup states, exact item routing, reads without checkpoint changes, and homepage and menu Undo. The isolated Bakery run covered the assigned Primary menu, replacement homepage, editable draft and pending fixtures, and missing-fixture fallback.
- The isolated Elementor kit round trip passed with the candidate theme. A WordPress edit, an Elementor publish, and a subsequent WordPress edit each agreed with the kit’s loaded values. Clearing the IDs and deleting the logo and icon options also cleared both Elementor fields. The real Elementor document-config response used WordPress’s current logo for a stale kit without rewriting its saved identity data.
- On packaged release `4af464e2ad7a1d50`, thirty focused checks and the native Bakery setup regression passed. The packaged test switched draft Home from Elementor to blocks and pending About from blocks to Elementor, checked the real editor responses and tour registration, and verified the named fixture and Trash fallback after changing the assigned homepage.

Browser acceptance remains open. Follow the [manual checklist](BAG-151-155-manual-checklist.md#bag-155-sidebar-inspect-and-shared-edits) for both starters, including editor switches, the two-tab identity case and the Save, Preview, refresh and Undo sequence.
