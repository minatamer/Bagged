# BAG-151 · Sidebar tours and demo editor scope

This audit covers the 23 Bakery and 19 Scratch sidebar controls, the screens they open, and the administrator controls reachable from those screens. It records source findings, owner feedback and verification of the new Scratch General Settings and Site Identity tours. Full browser acceptance remains open. [Sidebar route baseline](BAG-150-sidebar-acceptance.md) · [Inspect and editor ownership audit](BAG-155-editor-path-audit.md)

## Site name and branding

**Site name** opens WordPress General Settings. Site Title is the business name used in the storefront header and footer. Tagline is the short site description, displayed in the storefront footer when present. Site Icon is the WordPress site's browser-tab icon. The **Logo** beside the storefront title comes from Customizer **Site Identity → Logo**. Elementor Site Identity also offers separate **Site Logo** and **Site Favicon** controls. [Sidebar routes](../../playground/workspace.mjs) · [Storefront brand markup](../../wp-content/themes/food-site/parts/site-brand.php) · [Identity synchronization](../../wp-content/themes/food-site/functions.php)

The owner demonstrated that General Settings opened a single title guide and could scroll behind it. The page also showed two WordPress URLs, Administration Email Address, Membership, and New User Default Role. Guide the visible business settings in page order, explain where to set the storefront logo, and finish at native Save Changes. Keep the title and logo launchers distinct. [Native tour definitions](../../wp-content/themes/food-site/assets/editor-tours.js) · [Native settings behavior](../../wp-content/themes/food-site/settings-autosave.php)

## Native sidebar destinations

All rows apply to both starters except the four named Bakery pages. The tour column describes the checkpoints to verify, including screens where the existing guide covers only the first control. Every tour must be dismissible before editing. The editor should continue normally after the tour ends. [Sidebar markup](../../playground/index.html) · [Native guide registration](../../wp-content/themes/food-site/editor-tours.php)

| Sidebar control | Guide through the editing task | Editor scope |
| --- | --- | --- |
| **Site name** | Site Title → Tagline → Site Icon → relevant language and display formats → Save Changes. Explain the separate Logo picker in Site Identity. Skip fields unavailable on that installation. | Keep business identity, timezone, date and time format, and week start. Site Language depends on the available languages and save path. Hide and protect ownership, URLs, membership, and default role in the embedded demo. |
| **Logo, tagline and site icon** | Logo for the header and footer → Tagline → Site Icon for the browser tab → Publish and check Preview. | Preserve the native media picker, crop and removal, including a blank identity. Preserve WordPress and Elementor access to the same fields. |
| **Add a page** | Handle the WordPress welcome or starting-pattern dialog first. Show title, blocks or patterns, and the draft or publish action. | Keep block inserter, editor tools, draft, preview, publication and revision settings. Check that the tour and native dialogs each own focus in turn. |
| **Restaurant page templates** | Show the restaurant collections, selection, adding pages, and where generated Pages appear. | Keep pattern selection, already-added state and open-page links. The guide describes Add selected pages without submitting the form. |
| **Seasonal templates** | Show seasonal collections and holidays, add the selected pattern and open the resulting Page. | Keep both collections and the list of created Pages. Manage Specials is a separate workflow. |
| **Manage pages** | Show Add Page, existing titles, status and search. Explain draft and Trash recovery where a row exists. | Keep page editing, ownership links, Quick Edit, drafts, publication and Trash. Verify the guide when the page list is empty. |
| **Media library** | Show Add Media File, select an attachment, and explain Attachment Details and alt text. | Keep upload, native selection, details, accessibility text and replacement. Existing demo filters suppress the Elementor AI upload controls and optimizer promotion. Conditional details should be described without requiring a real upload in the tour. |
| **Manage Specials** | Show Add New, existing offers and status. Explain featured image and when a published offer appears in Preview. | Keep the native Special fields and publication controls. Check the empty Scratch list and populated Bakery list separately. |
| **Edit Home page** · Bakery | Show Site preview, Editing canvas, then the headline and hero image as available. Show the block editing guide if the page switches to WordPress. | Keep document settings, widgets and publish. Reading assigns the storefront home page independently. |
| **Edit food menu** · Bakery | Show Site preview, Editing canvas, then dish title, price and photo as available. Show the block editing guide if the page switches to WordPress. | Keep dish content controls for the editor that opens. The Primary navigation menu is edited separately in WordPress. |
| **Edit About page** · Bakery | Show the page title, story block and saving the page. Show the Elementor canvas and story controls if the page switches to Elementor. | Keep content, draft and publication controls in the current editor. |
| **Edit Visit page** · Bakery | Show Site preview, Editing canvas, then the address, hours and directions as available. Show the block editing guide if the page switches to WordPress. | Keep widget, page and responsive controls where available. |
| **Set your homepage** | Blank or draft-only Scratch shows the prerequisite and where to create or publish. With a published Page, show A static page, Homepage, and Save Changes. | Keep the homepage assignment and compatible reading options. Move feed, posts-page and other low-frequency settings out of the guided task. Any edit restriction needs separate coverage for their documented functionality. |
| **Style your storefront** | Guide through Homepage layout, Color palette, Font pairing, Navigation layout and Publish. | Keep the four storefront controls. Separate this task from Elementor widget style and global kit design. Plain pages can lack the starter layout hooks. |
| **Edit header links** | First menu shows naming, Primary navigation and create. An unassigned menu shows location assignment and save. An assigned menu shows adding, arranging and saving links. | Keep page, custom link, menu location and ordering controls. Verify the shared Primary navigation in header and footer. Leave menu deletion available where supported by WordPress and outside the guided steps. |

## Workspace controls

These eight controls operate in Bagged, with two distinct editor entry points. Keep their existing confirmation, progress and recovery behavior. Native tours end before another workspace action starts and must leave editing and scroll available afterward. [Workspace controls](../../playground/index.html) · [Tour bridge and workspace actions](../../playground/guide.mjs)

| Workspace control | Keep and verify |
| --- | --- |
| **Preview my site** | Customer output, page and draft selection, Inspect and width. Returning from a guide or to Preview preserves pending work and uses the existing save behavior. |
| **WordPress** | Return to the previous editor or open Dashboard on a fresh copy. Opening from Preview or restoring the tab does not automatically start a native guide. |
| **Import content from a site** | Keep the public capture entry and draft review. Check that opening and closing the dialog has no write. |
| **Export and handoff** | Keep Download ZIP and the existing native shortcuts. Verify the downloaded copy can be opened by the owner with standard WordPress administration outside the embedded demo. |
| **Save** | Finish native edits and create the existing browser checkpoint when content changed. Stepping through a tour alone must not create a checkpoint. |
| **Undo** | Keep confirmation and restore the previous saved edit. Check the actual value after reopening the editor and verify unrelated work remains. |
| **Replay Tour** | Keep the workspace overview separate from per-screen replay. Both should release their overlay, focus and scroll behavior when they close. |
| **Reset** | Keep the explicit confirmation and cancel path. Test a confirmed reset only on a disposable copy. |

## Administration and write boundaries

| Area | Decision and evidence |
| --- | --- |
| General Settings account and infrastructure | Hide WordPress Address, Site Address, Administration Email Address, Membership and New User Default Role on the embedded demo. The current guest URLs come from Playground. Core receives the email change as `new_admin_email`, separate from the stored `admin_email`. Keep the options unchanged through ordinary native saves and direct write attempts in the demo. |
| Allowed General Settings | Keep `blogname`, `blogdescription`, `site_icon`, `timezone_string`, `date_format`, `time_format`, and `start_of_week`. Preserve `gmt_offset` for fixed-offset timezone and the native companion fields for custom formats. Treat Site Language as optional and verify a valid local language separately. WordPress can attempt a language pack download during a native language change. |
| Form and REST writes | Hiding a row or removing a menu controls presentation. Validation must also cover the ordinary General `options.php` submission, the existing Bagged partial field autosave, the generic All Settings route, and the WordPress REST Settings route. The latter exposes the administrative email and site URL under different REST field names. Report each protected path individually. |
| WordPress navigation | Posts, Comments, Plugins, Users and Updates are already reduced in demo menus. Keep capabilities needed for Pages, Specials, Media, Reading, Menus, Customizer, uploads, revisions, export and the current assistant writes. See the remaining menu and account decisions below. |
| Elementor services | Keep working page, widget, canvas, media and Site Identity controls. Existing demo logic suppresses the Angie installer, selected promotions and AI media entry points. Review remaining account sign-in, upsells and service connectors individually. A UI reduction does not change Elementor authorization or the enabled editor features. |
| Demo boundary | Require the embedded workspace marker in addition to verifying the Bakery or Scratch fixture. The Bakery authoring site can also have `bagged_fixture_site`. Keep restrictions scoped to the embedded copy and verify a standard authoring or exported copy independently. Avoid changing account settings or roles in the source fixture or owner export to simplify the sidebar. |

The repository's settings autosave has a limited `allowed_options` branch for Bagged background saves. The assistant deliberately writes an enumerated set of display, homepage and media settings. Preserve both paths. The pinned WordPress General form, REST Settings registrations and export boot behavior were inspected for this audit. [Settings autosave](../../wp-content/themes/food-site/settings-autosave.php) · [Assistant settings fields](../../tools/workspace-assistant-settings.php) · [Native admin and Elementor filtering](../../wp-content/themes/food-site/inspect-admin.php) · [Workspace boot](../../playground/guide.mjs) · [Local owner workflow](../LOCAL_WORKFLOW.md)

### Remaining controls to review within the demo

The candidate trims the embedded WordPress menus for the entries marked hidden below. The menu trims change navigation. Direct write restrictions in this pass cover the General Settings paths described above. [Admin filtering and fixture boundary](../../wp-content/themes/food-site/functions.php) · [Local editing and handoff workflow](../LOCAL_WORKFLOW.md)

| Exposed admin control | Proposed scope |
| --- | --- |
| **Settings → Connectors**, account activation, and add-on installers | The candidate hides Connectors from Settings. Other account or add-on entry points require individual review. They can open external account setup or service settings. |
| **Settings → Writing and Discussion** | The candidate hides both from Settings. Default post category, remote publication, and comment moderation have no named Bagged editing task. Retain page and Special publishing. |
| **Settings → Reading** | Keep homepage selection. Keep existing feed-related saves if they remain visible. Preserve the private demo's discoverability defaults when reducing the screen. |
| **Settings → Media** | Keep image sizes and crop. These affect real Media and editor behavior and are supported by the assistant. Leave infrastructure paths and URL settings out of guided editing. |
| **Settings → Permalinks** | The candidate hides global Permalinks navigation. Page slug editing stays in the page editor. Global rewrite settings can affect Preview and menu links. |
| **Settings → Privacy** | The candidate hides policy settings from Settings. A guest-facing Privacy Page remains editable in Pages. |
| **Tools → native Import, Export and Site Health** | The candidate hides native Import and Site Health from Tools. WordPress Export and the Bagged public-site import and ZIP handoff remain reachable. |
| **Tools → personal data export or erase**, **Users**, **Profile** | The candidate hides the two personal data entries. Users was already hidden from the demo menu. The profile and direct account capabilities need separate review. |
| **Appearance → Themes, file editors and plugin management** | The candidate hides Theme File Editor. Plugins was already hidden. Keep native Menus, Customizer and the template launchers. Theme activation and code-editing permissions remain separate decisions. |
| **Elementor account panels, AI and promotions** | Hide only the third-party setup and conversion prompts that block or distract from editing. Preserve editing and responsive controls, accessible media workflows, document settings and shared Site Identity. |

## Acceptance checks to record

- Open each native row in both starters in the Codex in-app browser. Verify first entry, Next, Back, Skip, Done, Escape and a deliberate per-screen replay where offered. Include blank lists, delayed editor fields and targets in the Elementor or block-editor iframe. Verify an unavailable target has a usable way forward. Reopen a native editor from Preview and confirm it does not start a new tour automatically.
- Verify the dimmed background and a clear target and card at desktop, tablet and phone sizes. While the guide is active, test wheel, touch, trackpad, scrollbar drag, and keyboard scrolling on the editor frame and the surrounding workspace. Next and Back should move the highlight and allow the guide to scroll to its target. Check Tab and Shift+Tab, visible focus and useful focus return. Confirm ordinary scrolling and editing resume after Done, Skip, Escape, navigation or an editor load failure.
- In General Settings, verify hidden rows are absent visually and for keyboard and assistive technology. Check that allowed fields save through both native Save Changes and Bagged autosave, including a fixed-offset timezone and a custom format. Check that direct protected writes leave the saved values unchanged, including requests mixing allowed and protected fields. Verify native permissions, nonces and legitimate site-icon uploads still work and that the authoring copy remains editable.
- Use different images for Logo and Site Icon, verify each result at its own surface, then check Preview, refresh, a real Undo and the other editor. Confirm closing a tour without edits leaves the checkpoint unchanged. The owner’s full manual sidebar checklist still applies. [BAG-150 owner checklist](BAG-150-sidebar-acceptance.md) · [BAG-155 cross-editor criteria](../tickets/BAG-155-align-sidebar-and-inspect-editing-paths.md)

## Recorded verification

- In the Codex in-app browser, final isolated release `7ca899d1c337eca3` opened the eight-step Scratch Site name walkthrough. At 1280 × 720, the last step brought Save Changes from below the viewport into view and highlighted it. Page Up left the editor position unchanged while the tour was visible. Skip removed both native and workspace scroll locks. All five protected General Settings rows were hidden.
- On the same release, the Site Identity tour distinguished the storefront Logo from the browser-tab Site Icon. At a 390 × 740 viewport, the first four cards fit the editor and Escape dismissed the guide and released the workspace. On the earlier isolated package, Back and Done worked, and ordinary wheel scrolling resumed after Done.
- The packaged Scratch native setup test on `9b06710d56d7e769` passed the normal General form save, fixed UTC offset, partial Bagged autosave, blocked legacy All Settings routes, protected REST settings and ordinary WordPress controls. The candidate's settings PHP is unchanged in `7ca899d1c337eca3`. That run also passed Scratch homepage and menu setup and Undo. Thirty-seven focused editor, autosave and refresh tests passed after adding the tour scroll regression.
- On release `07b680a947b34733`, **Replay guidance** and **Ask Bagged** stayed centered on one row at 1280, 768, 390 and 320 CSS pixels. Both targets were at least 44 pixels tall. Replay opened the current native guide at 320 pixels and Escape returned focus to its button. The dock cleared the open assistant panel and phone menu. Replay hid in customer Preview and became available on returning through **Site name**.
- Full per-screen browser testing on Bakery and Scratch, touch and scrollbar drag, and the download handoff check remain on the [manual checklist](BAG-151-155-manual-checklist.md#bag-151-guided-tours). End-to-end fidelity on standard WordPress has its own [handoff research ticket](../tickets/BAG-159-verify-portable-wordpress-project-export.md).
