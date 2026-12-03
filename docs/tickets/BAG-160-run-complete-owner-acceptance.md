# BAG-160 — Run the complete Bagged owner checklist

- **Status** All checks in the local predeployment checklist passed. The owner confirmed the direct native WordPress upload. Final local sign-off and deployment authorization are tracked separately.
- **Latest local browser QA build** `50b43204afda78b4` on 2 December 2026, using local Codex with frontend watch and live Turnstile. Record the build used for the owner result.
- **Outcome** Confirm that someone can browse the sample, customize their own restaurant site in both editors, save and recover edits, get help, and take the finished work with them.

## Local predeployment checklist

- [x] **Upload through the native WordPress chooser.** The owner confirmed uploading the image through the native flow and supplied a screenshot showing the new **Bagged Upload Test** thumbnail in WordPress Media Library. [BAG-189 evidence](BAG-189-verify-sidebar-and-native-identity.md#direct-upload-retest-on-2-december-2026)
- [x] **Native WordPress upload handling.** The actual asynchronous upload route and plain multipart form each created an attachment with identical original PNG bytes and a thumbnail in pinned Scratch WordPress. [BAG-189 evidence](BAG-189-verify-sidebar-and-native-identity.md)
- [x] **Storefront logo.** In the live Codex browser, the same test PNG uploaded through Bagged, appeared in WordPress's native Media Library, and was selected, cropped and saved in Site Identity. The storefront header decoded the resulting 149 × 52 image. [BAG-189 evidence](BAG-189-verify-sidebar-and-native-identity.md)
- [ ] **Record final local sign-off.** The upload result is in the [results table](#record-and-sign-off). Record formal sign-off for the reviewed release separately from deployment authorization.

Use the verified results below for previous checks. This batch already covers the two-tab replacement, simulated phone keyboard, native logo and favicon selection and crop, the sidebar guide sweep, save and Undo, actual PDFs and ZIPs, and import and Reset. The detailed matrices remain available for reproducing a finding or expanding coverage.

## Release verification after local sign-off

- [ ] **Exact release image.** The Linux container rehearsal in BAG-180 used the earlier `c5ec04764b2dc4bb` build. The release operator rebuilds from the exact approved commit and rehearses that image before any rollout. [BAG-180 local evidence](BAG-180-prepare-local-release-and-public-handoff.md#local-image) · [BAG-147 release sequence](BAG-147-deploy-bagged-to-cloud-run.md#execution-sequence)
- [ ] **Authorized HTTPS candidate.** After the owner authorizes BAG-147, verify live Turnstile, both native editors, media, save and recovery on the candidate before any public promotion. The first approved candidate can use Cloud Run HTTPS while the custom domain is pending. Hosted paid AI activation has its own approval and checks. [BAG-147 approval and rollout](BAG-147-deploy-bagged-to-cloud-run.md) · [BAG-157 hosted editor parity](BAG-157-verify-cloud-run-wordpress-editor-parity.md)

## Progress as of 2 December 2026

### Owner checks carried forward

- [x] Live Turnstile worked on the normal local demo on 27 November. [Owner verification](BAG-148-verify-turnstile-env-setup.md#owner-verification)
- [x] Bakery Elementor autosave and Preview matched. Menu Undo worked in the open workspace and after refresh, and the Undo confirmation preference persisted. [Earlier owner checklist](../validation/BAG-134-135-manual-checklist.md#verify-the-fixes-in-the-ui)
- [x] The owner confirmed Bakery Inspect click-through, a native upload used as the site logo, seasonal page creation and editing, the Scratch starter-kit submission, and return to the last WordPress screen. [Earlier owner checklist](../validation/BAG-134-135-manual-checklist.md#verify-editor-templates-and-navigation)
- [x] The owner confirmed the direct WordPress upload on 2 December. The Media Library screenshot shows the **Bagged Upload Test** thumbnail. [BAG-189 evidence](BAG-189-verify-sidebar-and-native-identity.md#direct-upload-retest-on-2-december-2026)

### Targeted checks completed

- [x] On 2 December the landing, workspace, and sample Bakery each returned HTTP 200 on port `46235`. The local Codex CLI showed an active ChatGPT sign-in. This startup check sent no assistant prompt.
- [x] Scratch and Bakery tour endings, the autosave and manual Save explanation, and return to the same guided chat passed in targeted browser checks. A live Scratch run also restored the guided conversation after refresh. [Tour checks](BAG-161-guide-site-setup-from-tour.md#validation-evidence) · [Chat read-back](BAG-164-verify-openai-api-editor-parity.md#shared-checks)
- [x] In the live Scratch editor, native logo and icon selection and crop, Escape and floating-control clearance passed via keyboard. The published preview displayed the distinct logo and favicon references. [Scratch identity evidence](BAG-185-verify-native-logo-and-site-icon-picker.md)
- [x] Native checks covered WordPress and Elementor identity sync, Bakery shortcuts switching to the saved editor, and Scratch homepage and menu prerequisites. The delegated sweep also verified sidebar destinations and a phone Inspect-to-Tagline path. [Native route evidence](../validation/BAG-155-editor-path-audit.md#verification) · [Sidebar sweep](BAG-189-verify-sidebar-and-native-identity.md) · [Phone Inspect](BAG-190-verify-save-undo-and-compact-controls.md)
- [x] The two-tab Bakery-to-Scratch replay verified retirement, stale Reset protection and ordinary refresh. Stale Save and Reset also passed focused tests. [Replacement evidence](BAG-183-verify-live-two-tab-replacement.md)
- [x] At 390 × 420 simulated keyboard space, the phone chat sent a message, used a suggested reply and handled Apply and Dismiss. [Phone chat evidence](BAG-184-verify-chat-with-simulated-keyboard-space.md)
- [x] The Bakery PDF saved and reopened with all 27 selected views. The downloaded long Scratch PDF preserved its uploaded photo and final content at Full, Tablet and Phone widths. [Bakery evidence](BAG-163-reliable-website-portfolio-pdf.md#local-evidence) · [Scratch evidence](BAG-186-verify-scratch-export-downloads-and-restore.md)
- [x] The editable ZIP downloaded from the live Scratch workspace restored into a disposable local WordPress with the actual photo and editable page intact. [Download and restore evidence](BAG-186-verify-scratch-export-downloads-and-restore.md)
- [x] Fresh Scratch startup and cancellation, tour navigation, centered finish, and separate Skip and Escape cases passed. [Startup and tour evidence](BAG-188-verify-scratch-startup-and-tour.md)
- [x] The delegated Scratch and Bakery sweep verified sidebar destinations, guide fixes, identity readback and native attachment alt text. The owner separately completed direct native file selection. [Sidebar and identity evidence](BAG-189-verify-sidebar-and-native-identity.md)
- [x] Autosave followed by manual Save now reopens the exact new draft on refresh. Scoped Undo and compact navigation and dialog clearance passed. [Save and compact verification](BAG-190-verify-save-undo-and-compact-controls.md)
- [x] PDF filtering, current-page selection and cancel/restart passed. The actual editable and content ZIPs matched their visibility options and the content ZIP preserved the native attachment alt text. [Export evidence](BAG-191-verify-export-options-and-handoff.md)
- [x] Import validation, stop and retry, private draft creation, exact receipt Preview and Undo passed. Reset cancellation survived refresh and confirmed Reset cleared the disposable copy. [Import and Reset evidence](BAG-192-verify-import-and-disposable-reset.md)
- [x] The live OpenAI run verified Bakery multi-edit review and Apply, Scratch draft setup, native identity guidance, and launch suggestions. The packaged WordPress regression verified that a Scratch block change saves before publication. [Provider evidence](BAG-164-verify-openai-api-editor-parity.md#paid-request-record)
- [x] Live Codex guided new Scratch and Bakery copies in the Codex in-app browser. Scratch progressed through building the site, draft preview, publication and homepage assignment. Bakery preserved the existing site while updating reviewed fields. The agent used local QA admission for these runs and restored normal Codex afterward. [Scratch journey](BAG-165-qa-scratch-to-bakery-with-assistant.md) · [Bakery journey](BAG-172-qa-adapt-the-sample-bakery-with-assistant.md)

## Full regression reference

For a fresh end-to-end rerun, use the [ordered Scratch walkthrough](../validation/BAG-160-scratch-walkthrough.md) and the matrices below. Refer to the [local predeployment checklist](#local-predeployment-checklist) for the sign-off record.

### Before you start

- [ ] Confirm the running build and use the Codex in-app browser at `http://127.0.0.1:46235`. The prepared owner run uses live Turnstile and the signed-in local Codex assistant. [Local workflow](../LOCAL_WORKFLOW.md#release)
- [ ] Use a disposable browser copy. Bagged keeps one recovery slot per browser origin. If you already have work in that slot, use an isolated Codex browser session if available or protect the work before proceeding. Finish one starter and save its test exports before starting the other. Keep both starters on the same default origin.
- [ ] Have three disposable images ready. Use a square image of at least 512 × 512 for the browser-tab icon, a visibly different logo, and a page photo. Pick distinct test names and values so you can recognize the results in Preview, archives and Undo.
- [ ] Record the build, date, device or viewport, input method, starter, and admission and assistant modes. Start on a laptop. Repeat the responsive pass at tablet and phone widths and record physical touch separately when available. Test the live Codex prompts one at a time. Split the prompt list over multiple disposable sessions as needed because each session allows up to 18 provider requests. Run any fixture-only error cases in a separate run on the same default port.

| Entry point | Open |
| --- | --- |
| Bagged landing | [Landing](http://127.0.0.1:46235/) |
| Public Bakery | [Sample Bakery](http://127.0.0.1:46235/demo/sample/) |
| Workspace chooser | [Workspace](http://127.0.0.1:46235/demo/) |
| Bakery starter | [Edit the Bakery](http://127.0.0.1:46235/demo/?starter=bakery&new=1) |
| Scratch starter | [Start from scratch](http://127.0.0.1:46235/demo/?starter=scratch&new=1) |

For a full regression run, exercise shared checks in both starters unless a check names one starter. Do the blank Scratch, first-run chat and startup checks before changing or replacing a fresh copy. The sidebar table records the scope of the existing verification for each starter. Use the results table for any **Fail** or **Blocked** result.

### Detailed checklists

Use these checklists for a broader rerun or to reproduce a specific issue. Individual boxes record each control, state or prompt in that run.

- [ ] [Bagged workspace controls](../validation/BAG-160-workspace-control-matrix.md) covers startup and resume, desktop and compact controls, tours, Preview and Inspect, recovery, import and exports.
- [ ] [WordPress and Elementor controls](../validation/BAG-160-native-editor-matrix.md) covers the native screens, forms, toolbars, widgets and settings used in Bagged.
- [ ] [Ask Bagged controls and exact prompts](../validation/BAG-160-ask-bagged-cases.md) covers buttons, suggestions, attachments, reviews, edits, guides, ambiguity, rejection and provider states.

## 1. Landing, sample and startup

### Landing page

- [ ] **Skip to content** moves keyboard focus to the main content.
- [ ] The **Bagged** header logo links to the landing page.
- [ ] **Features** brings the feature tour into view and leaves keyboard focus there.
- [ ] **Get started** brings **Choose where to start** into view and leaves keyboard focus there.
- [ ] **Open the WordPress demo** opens the workspace chooser.
- [ ] **Browse the sample Bakery** in the hero opens the public Bakery Home.
- [ ] **Menu** brings the Menu & Specials chapter into view.
- [ ] **Browse the sample menu** opens the public Menu.
- [ ] **Pages** brings the Pages & Navigation chapter into view.
- [ ] **See the Bakery’s story** opens About.
- [ ] **Design** brings the Design & Preview chapter into view.
- [ ] **Focaccia** selects the focaccia image in both previews. Check its pressed state and the live status.
- [ ] **Sourdough** switches both previews back. Check its pressed state and the live status.
- [ ] **Edit the Bakery** opens the Bakery starter at `/demo/?starter=bakery`.
- [ ] **Start from scratch** opens the Scratch starter at `/demo/?starter=scratch`.
- [ ] The footer **Bagged** logo links to the landing page.
- [ ] The footer **Visit the sample bakery** opens the public Bakery Home.
- [ ] Check that the landing copy leads with WordPress and explains browser editing, the sample Bakery and the blank starting point. The hero film runs while visible and pauses when the tab or film leaves view. Check the poster under reduced motion. Scroll the chapters on laptop and narrow phone widths and check the active chapter, visible controls, photos and focus.

### Public Bakery pages

- [ ] **Skip to content** on the public sample moves keyboard focus to the page content. For each navigation cell below, check the route and visible current-page indication where applicable. Repeat at phone width.

| Public navigation control | Destination | Header | Footer |
| --- | --- | --- | --- |
| Bakery brand | Bakery Home | ☐ | ☐ |
| Home | Bakery Home | ☐ | ☐ |
| Menu | Bakery Menu | ☐ | ☐ |
| Specials | Specials archive | ☐ | ☐ |
| Visit | Bakery Visit | ☐ | ☐ |
| About | Bakery About | ☐ | ☐ |

| Page | Control | Destination | Checked |
| --- | --- | --- | --- |
| Home | Explore the menu | Menu | ☐ |
| Home | See the full menu | Menu | ☐ |
| Home | See the specials | Specials archive | ☐ |
| Home | Plan a visit | Visit | ☐ |
| About | Plan a visit | Visit | ☐ |
| Visit | View menu | Menu | ☐ |
| Specials archive | Pear and almond weekend | Its detail page | ☐ |
| Specials archive | The autumn loaf | Its detail page | ☐ |
| Specials archive | Saturday tasting table | Its detail page | ☐ |
| Missing page | View menu | Menu | ☐ |
| Missing page | Plan a visit | Visit | ☐ |
| Missing page | Back to Home | Public Bakery Home | ☐ |

- [ ] Check the rendered address and hours on Visit. Enter `/demo/sample/qa-page-that-does-not-exist/` on the default origin to reach the branded missing page.

| Special detail page | All specials opens the archive | View menu opens Menu | Plan a visit opens Visit | Correct offer text and photo |
| --- | --- | --- | --- | --- |
| Pear and almond weekend | ☐ | ☐ | ☐ | ☐ |
| The autumn loaf | ☐ | ☐ | ☐ | ☐ |
| Saturday tasting table | ☐ | ☐ | ☐ | ☐ |

| Portfolio strip on the public sample | Edit the Bakery opens the Bakery starter | Back to Home opens the Bagged landing |
| --- | --- | --- |
| Home | ☐ | ☐ |
| Menu | ☐ | ☐ |
| About | ☐ | ☐ |
| Visit | ☐ | ☐ |
| Specials archive | ☐ | ☐ |
| Pear and almond weekend | ☐ | ☐ |
| The autumn loaf | ☐ | ☐ |
| Saturday tasting table | ☐ | ☐ |

- [ ] **Bread** on public Menu scrolls to Bread and marks its category active.
- [ ] **Pastries** scrolls to Pastries and marks its category active.
- [ ] **Lunch and coffee** scrolls to Lunch and coffee and marks its category active.
- [ ] Scroll from the top to the bottom of Menu. The sticky category control follows the section in view and the heading clears the rail after each jump.
- [ ] Open each dish below with **View details for …**. Check the matching name, category, price, photo and extended description, then close it before opening another dish.

| Public Menu item | Price | Checked |
| --- | --- | --- |
| Country Sourdough | US$8.50 | ☐ |
| Seeded Rye | US$9.00 | ☐ |
| Olive Loaf | US$9.50 | ☐ |
| Rosemary Focaccia | US$5.00 | ☐ |
| Butter Croissant | US$4.00 | ☐ |
| Citrus Morning Bun | US$4.50 | ☐ |
| Almond Croissant | US$5.25 | ☐ |
| Pear Danish | US$5.00 | ☐ |
| Tomato Focaccia Sandwich | US$10.50 | ☐ |
| Soup of the Day | US$7.50 | ☐ |
| Filter Coffee | US$3.00 | ☐ |
| Iced Latte | US$4.75 | ☐ |

- [ ] Open a dish by clicking its row, using Enter on its named control, and tapping at phone width. Close separate attempts with **Close item details**, Escape and a click on the backdrop. Focus returns to the same dish. Scroll a long description at narrow phone width and verify Close stays reachable.

### Workspace startup

- [ ] Open the workspace chooser. Start Bakery and Scratch in turn. When the authorized live human check appears, cancel once, reopen it and complete it. Observe the actual startup progress, cancel an in-progress start when available, and start again. Busy, cancelled, error/retry and ready states should be clear and usable.
- [ ] Confirm Bakery starts with the seeded restaurant and Scratch starts with the blank-site placeholder. From the blank Scratch placeholder, verify that its creation guidance leads to the next usable WordPress screen. In each starter, check that WordPress and the storefront preview both open.
- [ ] After the first saved checkpoint, reload or reopen `/demo/` and resume the same copy. Choose the other starter from the landing page, cancel during setup, and confirm the original still resumes. Retain any desired exports before allowing the next start to finish. Confirm the new copy takes over the recovery slot with a new chat and Undo history.

## 2. Every sidebar button and its guide

The pass below records destinations and guide coverage from BAG-189, with persistence and responsive evidence from BAG-190. For a broader rerun, follow each guide to its named control. **Replay guidance** should teach the current editor and **Replay Tour** should reopen the overview. [Sidebar evidence](BAG-189-verify-sidebar-and-native-identity.md) · [Persistence and responsive evidence](BAG-190-verify-save-undo-and-compact-controls.md)

| Sidebar button | Expected result | Bakery | Scratch |
| --- | --- | --- | --- |
| **Preview my site** | Customer site, page picker, Preview, Inspect and responsive widths. | ☑ Preview and representative Inspect | ☑ Preview, page picker and phone Inspect |
| **WordPress** | Opens the editor or returns to the exact last native screen. | ☑ Editor return | ☑ Site Identity return and saved draft resume |
| **Site name** | General Settings through **Save Changes**. | ☑ Route and guide | ☑ Route, guide and saved values |
| **Logo, tagline and site icon** | Customizer Site Identity through **Publish**. | ☑ Route, guide and shared identity readback | ☑ Route, guide, selection and crop |
| **Add a page** | New WordPress page with title, block inserter, and draft and publish actions. | ☑ New editor and guide | ☑ New editor, guide and draft save |
| **Restaurant page templates** | Native library with restaurant page patterns and **Add selected pages**. | ☑ Library and guide | ☑ Library, guide and four core pages |
| **Seasonal templates** | Seasonal collections and event pages, with **Add selected pages**. | ☑ Library and guide | ☑ Library and guide |
| **Manage pages** | Native Pages list and **Add Page**. | ☑ Route and guide | ☑ Route, guide and status readback |
| **Media library** | Native library, file chooser and attachment details. | ☑ Route and guide | ☑ Route, guide and native alt text. ☑ Owner confirmed direct upload |
| **Manage Specials** | Native Specials list and add action. | ☑ Seeded list and guide | ☑ Empty list and guide |
| **Edit Home page** | Named Bakery Home in Elementor. | ☑ Route, guide and canvas | ☑ Confirmed absent |
| **Edit food menu** | Named Bakery Menu in Elementor. | ☑ Route, guide and canvas | ☑ Confirmed absent |
| **Edit About page** | Named Bakery About in the block editor. | ☑ Route and corrected guide | ☑ Confirmed absent |
| **Edit Visit page** | Named Bakery Visit in Elementor. | ☑ Route, guide and canvas | ☑ Confirmed absent |
| **Set your homepage** | Pages prerequisite or native Reading settings. | ☑ Reading and guide | ☑ Publishing prerequisite and guide |
| **Style your storefront** | Layout, palette, fonts and navigation in the Customizer. | ☑ Route and guide | ☑ Route and guide |
| **Edit header links** | First-menu form, Manage Locations or assigned Primary menu. | ☑ Assigned menu and corrected guide | ☑ First-menu form and corrected guide |
| **Import content from a site** | Capture dialog and public HTTPS field. | ☑ Dialog opened | ☑ Stop, retry, draft, Preview and Undo |
| **Export and handoff** | Owner handoff and both WordPress ZIP options. | ☑ Dialog opened | ☑ Five routes and actual ZIP downloads |
| **Save** | Saves an eligible pending edit to this browser. | ☑ Clean state disables Save | ☑ Manual draft Save and refresh |
| **Undo** | **Keep editing** preserves changes. Confirmation reverts the current checkpoint. | ☑ Menu Undo and confirmation preference | ☑ Keep editing and scoped Undo |
| **Replay Tour** | Reopens the workspace overview. | ☑ Bakery overview reopened | ☑ Scratch overview reopened |
| **Reset** | Opens confirmation and clears the disposable copy after confirmation. | ☑ Confirmation and Keep editing | ☑ Cancel, refresh and confirmed Reset |

## 3. Build and edit two restaurant sites

### Both starters

- [ ] In General Settings, edit the business name and a visible date, time or language setting. Verify saving and reopening retain the values. Confirm infrastructure and account fields such as WordPress and Site Address, administration email, registration and default role are absent from the embedded form and tab order. Check the remaining menus are intelligible and that Media, Pages, design and handoff still work.
- [ ] Open the WordPress account menu and confirm it still offers **Log Out** while omitting **Edit Profile**. Check that the embedded Elementor administration omits **Connect Account**, **Add-ons** and upgrade prompts, and that Finder omits **Add-ons**. Check that page actions, Site Identity, templates and Media still open normally. Leave the copy signed in for the remaining tests.
- [ ] Upload a fresh photo through Media Library. Edit its attachment alt text and use it on a page. Change that page image's own alt text or replacement separately. Verify visible image and the appropriate saved alt value in each editor. Open an existing media asset and test the picker again with the new upload. The editing area should be free of distracting installer prompts.
- [ ] On disposable images, use WordPress **Enlarge on click** and verify the lightbox opens. In Elementor’s native Image Style panel, check **Hover**, a CSS filter, border and box shadow, then verify the saved result in Preview. Change a Heading or Text Editor **Text Shadow** natively and verify it still renders after a separate Typography edit.
- [ ] Through Site Identity, save a distinctive name, tagline, logo and separate site icon. Check the name and logo in the header and footer, the tagline in the footer, and the site icon in the native WordPress site tab where available. The outer Bagged workspace keeps its own tab branding. Replace and remove both images individually and use Undo on one image edit. The other image should keep its value.
- [ ] Open an Elementor page and read the four values in **Site Settings → Site Identity**. Edit and save them there. Reopen WordPress Site Identity and Preview and verify all four. Repeat a WordPress replacement or removal with Elementor reopening to the new value. If a disposable same-instance WordPress setup is available, leave Elementor open in one tab, change a logo or favicon in WordPress in another, then save an unrelated Elementor value. Check that the new WordPress image survives and repeat with the editor roles reversed. Record the same-instance result separately from two private Playground copies.
- [ ] On a document that exposes shared page settings, change the Title, Status, Featured image and Excerpt through Elementor and verify the values in WordPress. Change them back through WordPress and verify the Elementor readback. A page heading widget and image widget should remain independently editable from the native post title and featured image.
- [ ] Use **Add a page** for a blank or patterned page. Add a title and blocks, save it as a draft, and find it under draft pages. Select its private draft preview. Publish deliberately and find the page under published pages. Duplicate the page if the editor offers it, and move a disposable duplicate to Trash and restore it.
- [ ] Add one page from **Restaurant page templates** and one from **Seasonal templates**. Open each in Pages, edit a recognizable block, and check the resulting page in Preview. Confirm both use ordinary Pages, separate from Specials.
- [ ] Create a Special with text, date and featured image. Check its draft behavior, publish it and verify the Specials archive and detail page. Make a separate change to the detail and Undo it. Compare draft and published visibility in the customer preview and navigation.
- [ ] Change Homepage layout, Color palette, Font pairing and Navigation layout in the Customizer one at a time. Check the customer result in Preview after each. Check the plain-page layout prerequisite and Undo the latest setting while preserving earlier settings and header links.

### Bakery

- [ ] In **Edit Home page**, change the headline or main photo. In **Edit food menu**, change a dish and its price. In **Edit Visit page**, change the hours or location. For each, use **Site preview** and **Editing canvas**, then confirm Bagged Preview shows the same WordPress output and saved value. Open the edited dish detail and check its copy and price.
- [ ] In **Edit About page**, make a copy, image or button change in the block editor, then verify the page in Preview. On one disposable test page, switch the body between WordPress blocks and Elementor and check that the resulting frontend layout corresponds to the saved editor.
- [ ] Switch Bakery About to Elementor and save a heading. Return via **Edit About page** and check that it opens the same page in Elementor with the matching guide. Inspect the new heading and verify it targets the actual widget. Switch Bakery Home to WordPress, save a block edit, and confirm **Edit Home page** and Inspect open the same block document with the correct guide.
- [ ] Temporarily set a different published homepage in Reading. **Preview → Home** should show that page. **Edit Home page** should still target the original Bakery fixture. Save the original as a draft and check the shortcut still opens it. Move it to Trash and check for a clear **Manage pages** fallback. Restore it and confirm the original shortcut works again.

### Scratch

- [ ] With zero published Pages, then with only a draft, compare **Set your homepage** and the placeholder or homepage instructions in **Inspect**. Both should give the corresponding Pages prerequisite. Publish Home and Visit, recheck the routes, assign Home in Reading and verify the root. Undo the assignment and confirm both pages stay published, then assign it again.
- [ ] Compare **Edit header links** and **Inspect → Site controls → Header links** in three states. Start at the first-menu form, create a menu without an assignment, then use **Manage Locations** to set **Primary navigation**. The assigned menu should open directly. Add the two published pages and check the header and footer.
- [ ] On the Scratch homepage, build enough blocks to produce meaningful first, middle and last sections in the PDF. Use a new uploaded photo and add content you can recognize in the saved Preview. Use Elementor on another Scratch page so this copy exercises both editors.

## 4. Inspect, guidance, saving and recovery

- [ ] After using a sidebar shortcut, Inspect a visible title, photo, button or text block. It should open the exact editor control and clear the previous shortcut selection. Check a Bakery Menu item or dish, an About block, a Special field, and a new Scratch page. Verify a dynamic title or featured image targets the underlying WordPress field and an ordinary Elementor Heading or Image targets the widget.
- [ ] Click the storefront name and use every option in **Inspect → Site controls**. Check Site logo before setting a logo, Site icon, Tagline, Header links, Layout, Palette, Fonts and Header layout. The field or native equivalent should agree with the corresponding sidebar path. Try a plain page and an Elementor Canvas page, which intentionally omits the theme header and footer. Restore that template after checking it.
- [ ] In an assigned menu, rename and reorder two links in separate saves. Inspect a specific rendered link and verify its menu item opens in WordPress. Return from Preview, then refresh and check the selected row again. Undo one change and verify the prior order or label returns while earlier edits and homepage selection survive.
- [ ] Use **Navigation layout → Compact menu**, then open **Site menu** in Phone preview with pointer, keyboard and touch where available. Inspect a revealed item. Opening the disclosure alone should keep the copy's checkpoint state unchanged.
- [ ] Open a guide and try wheel, trackpad, scrollbar drag, touch swipe, Page Down, Tab and Shift+Tab. The editor and sidebar should stay still while the guide itself moves to each highlighted control. Confirm that the highlight, background treatment and readable card still make sense at each step. Try **Done**, **Skip tour** and Escape in separate visits, then confirm scroll, focus and native edits work again. Dismiss a replay and check focus returns to **Replay guidance**.
- [ ] Return to the same editor from Preview, reload while the editor is open, then open a different control via Inspect. Those routes should resume work without restarting a guide. Choose a different sidebar button deliberately and check that its guide matches the new editor.
- [ ] Leave an Elementor change and a WordPress block change pending in separate tries. Switch to Preview and to another sidebar shortcut. Check that supported edits save to the browser and update Preview, or that the native prompt keeps the same editor and unsaved work available. Follow the prompt and retry. Verify what stays draft and what updates an already published page.
- [ ] Exercise autosave and explicit **Save** with two distinguishable edits. Read back the saved values in Preview and after refresh. From Preview, press **WordPress** and verify the last editor and selected field return. Undo the second checkpoint once and confirm the earlier edit survives. Check feedback while saving and restoring, the returned editor or Preview page, and the final saved state.
- [ ] In the Undo dialog, select **Don’t show this again**, click **Keep editing** and confirm the preference stays unset. Repeat and confirm **Undo change**. Make another test edit and check the next Undo skips the dialog, including after a refresh. Also verify the native editor's Undo works on a change that has yet to save to WordPress.
- [ ] Repeat restore or expired-session recovery if the state is available in the disposable profile. A retry should reopen a recoverable copy with its previous values. Record storage denial or the fallback separately if your Codex browser setup makes it possible to exercise. Verify that recovery messaging explains the next usable action.

## 5. Ask Bagged and the first editing session

Use the [Ask Bagged prompt and control checklist](../validation/BAG-160-ask-bagged-cases.md) for the complete button and prompt pass. The steps here test the flow from a new copy through actual WordPress saves and recovery.

- [ ] On a fresh start in both starters, check that **Keep your work** explains autosave and manual **Save**. Go **Next** to the centered final card and check its starter-specific advice. Click **Finish tour** and verify Ask Bagged shows the matching sent request and first steps while WordPress stays unchanged. On separate starts, use **Skip tour** and Escape and confirm neither sends a message. Replay and finish to return to the guide without a duplicate request. Reload and check chat stays closed until opened. [Guided setup acceptance](BAG-161-guide-site-setup-from-tour.md)
- [ ] In Bakery, use a brand or menu suggestion. Skip a different suggestion and check that it stays skipped in the flow and focus moves to the next useful action. Review a distinctive branding or dish-price change, then apply it. Verify the native editor, live Preview, refresh and one Undo. Try a combined branding and menu change and inspect every reviewed item before applying.
- [ ] In disposable Scratch, try “I’m building a site for my Italian restaurant Pastini.” Review identity and named drafts, then open the real Pages list and the new documents. Check that missing facts such as hours, addresses, menu prices and photography stay as prompts until supplied. Supply a safe image, use the logo handoff, publish one reviewed page, assign it as Home and add a header link in separate steps. Verify Preview, recovery after reload and Undo of one step.
- [ ] Use **Show me where** or **Open in editor** for a WordPress block and an Elementor field. Verify the selected control is highlighted and the guide leaves its value alone. In a Gutenberg Image block with a link, compare **Open in new tab**, **Link relation** and **Link CSS class** with an Ask Bagged review. Verify the image click and caption links stay independent. In Elementor, compare Heading, Text Editor or Button Typography, including one device-specific value. Read both results back in the native editors, then check Preview and Undo.
- [ ] In Elementor **Image → Style**, set a height and try Object Fit, Object Position and Normal Opacity. Pair at least one control with Ask Bagged. Check the changed device width in both the editor and Preview and confirm that other device values, Caption and Hover settings remain intact.
- [ ] Pair a manual and assistant edit for identity or display settings, publication or page hierarchy, a Gutenberg Heading or List, and menu reorder or nesting. Read each result back in the native editor. Record when guidance is the only path available for a control. [Detailed parity matrix](../validation/BAG-153-assistant-parity.md)
- [ ] Ask an ambiguous question about two possible targets. Review should identify the exact target or request a choice. Change a reviewed field natively before attempting the old review and check that newer work is protected. Cancel a review and check the unchanged value. Stop a pending response, then retry and apply only a fresh review. Check a real undo result from an available chat receipt.
- [ ] Open **Run a launch check** on a copy with published pages. Check the result refers to the current site, gives concrete next actions, and leaves the site unchanged. Try assistant-unavailable or fixture mode as configured and confirm native editing still works. On the authorized live provider, repeat one mixed edit, one ambiguous request and one guided request. Label the language interpretation and the real WordPress save separately. Keep provider credentials out of the record.

## 6. Import a site and take the work with you

- [ ] Confirm the hosted workspace shows Export in both starters. Check **Import** in the local Preview toolbar using the separate local acceptance flow. [Local import and hosted scope](BAG-196-rebuild-editable-wordpress-sites-from-a-url.md)
- [ ] Open **Export** in Preview and choose **WordPress ZIP**. Expand **Advanced options** to find the drafts checkbox and the content ZIP.
- [ ] In blank Scratch, open **Export** and check the publish prerequisite and its route back to editing. After publishing and saving the separate long page, run the full PDF check below for Scratch and Bakery. Create a draft, a pending, a private and a password-protected test item before checking eligibility.
- [ ] In Preview, open **Export**, choose pages and **Full**, **Tablet** and **Phone**, then check that **Only the current page** scopes a second run correctly. Confirm the selection lists eligible public routes once and excludes restricted items and the empty scaffold. Exercise pending native changes so the export reflects the latest settled copy or explains which save is needed.
- [ ] Watch a real export name the page it is preparing, such as **Exporting Home…**, and reach the ready state. Cancel a running export and check that another run can start. With the approved failure fixture, retry an unavailable preview with **Try again** and test **Download partial PDF** separately. A partial PDF should list any omitted previews and retain the previews that succeeded. Return to the settled workspace and confirm export or cancellation did not create an Undo checkpoint.
- [ ] Save the real Bakery PDF and the real Scratch PDF using the Codex browser's download surface. If needed, try **Save PDF again**. Open each saved file. Compare the top, middle and footer of its selected routes against live Full, Tablet and Phone Preview. Include the changed dish price, a Special, the long Scratch page, the new photo, and menu/footer detail. Check viewport proportions, readable continuation sheets, cover, index or bookmarks, and Bagged credit/link. Normal exports should leave the page artwork free of a watermark. Record elapsed time, file size, sheet count and omitted views. [PDF evidence](../validation/BAG-158-portfolio-pdf.md#remaining-acceptance)
- [ ] From each real workspace, choose **Download editable project** with the drafts box clear. Save and open the ZIP from the browser downloads. Use **Save ZIP again** if needed. Confirm it contains the documented theme, plugin, content, referenced media, settings and restore files. Repeat with **Include drafts and pages pending review** selected. Check that eligible drafts and pending pages are included only when requested, and the editable project omits private/password-protected content, comments and credentials. [Editable project contents and restore commands](../validation/BAG-159-wordpress-project-handoff.md#reproduce-the-restore)
- [ ] Save and open the separate **Download content ZIP**. Read its disclosure and inspect the WXR and media. If your disposable content includes private records, password-protected records or comments, verify the bundle follows the disclosed scope and removes page passwords. Keep these test archives private.
- [ ] Using the actual downloaded project and a prepared disposable standard WordPress destination, follow the bundled restore instructions. Confirm Home, Menu, Visit or equivalents, Specials, menu links, branding, images and alt text match the source at Full, Tablet and Phone widths. Open a restored Gutenberg page and Elementor document, make a distinct edit in each and see both edits on the destination. Check links and images resolve from that destination while the original browser copy is unavailable. Record destination versions and ZIP checksum. If this setup is unavailable, record the restore separately as **Blocked**.

## 7. Tablet, phone and final cleanup

- [ ] In both starters, open the compact **Menu**, scroll the complete drawer including copy actions, launch a native shortcut, and reopen the drawer to check the selected item. Switch with **Preview site** and **WordPress**, dismiss the drawer with Escape or touch, and check focus lands on a usable control. Verify the Preview page and width controls fit without clipping or hiding their labels.
- [ ] At tablet and narrow phone widths, repeat Site name, Site Identity, Add a page and a Bakery Elementor guide. Check card and highlight placement, reachable buttons, scrolling, focus return and native editing after dismissal. At each width, use **Replay guidance** beside **Ask Bagged** and verify the dock clears notices, the menu and the chat.
- [ ] At each width, expand, compact, minimize and reopen chat. Confirm the draft and current conversation survive, application buttons remain reachable, and opening the intro does not automatically raise the phone keyboard. Check pending, failed, stopped, completed and review states using the available fixture. Try **Export**, a width choice, cancellation and the saved-file action with the same input methods.
- [ ] On the landing, workspace, guide and export/import dialogs, use keyboard navigation, visible focus, Escape where supported, and browser zoom or display scaling. Check long text and errors remain readable, the highlighted control is visible, and new status messages are understandable. Test reduced motion and confirm loading transitions preserve layout and communicate progress and recovery clearly.
- [ ] After saving both kinds of test exports, reload the public Bakery and confirm it still displays its original values. Try **Reset → Keep editing** once and check the disposable copy remains. Then confirm **Reset copy**. Reopen or start that starter again and verify the chooser or a clean starter appears with the temporary edits and checkpoints gone.

## Record and sign off

| Check and pass | Build, starter, device and mode | Pass, Fail or Blocked | Steps, expected and actual result | Screenshot or private file reference |
| --- | --- | --- | --- | --- |
| Direct native WordPress upload | Local workspace, owner manual test, 2 December 2026 | Pass | The owner confirmed uploading the image in WordPress. The completed upload appeared as the **Bagged Upload Test** thumbnail. | Owner confirmation and Media Library screenshot in chat |
| Embedded WordPress file chooser | `50b43204afda78b4`, disposable Scratch, Codex in-app browser | Blocked in automation | Pointer input was rejected in the nested frame. Direct keyboard activation of the focused plain file input exposed neither a chooser event nor an accessible system picker. | `native-file-input-before-selection.jpg` |
| Native multipart upload routes | `50b43204afda78b4`, isolated Scratch WordPress 7.1.5 and PHP 8.3 | Pass | The asynchronous upload returned HTTP 200 and the plain form returned HTTP 302 to Media Library. Both attachments retained the original PNG bytes and generated thumbnails. | `native-wordpress-multipart-proof.json` |
| Select, crop, save and render a new logo | `50b43204afda78b4`, disposable Scratch, Codex in-app browser | Pass | Bagged's successful file chooser supplied the PNG. WordPress listed the new attachment, cropped it natively and saved the logo. Preview decoded `cropped-qa182-saffron-logo.png` at 149 × 52. | `storefront-loaded-cropped-wordpress-logo.jpg` |

The local evidence above is under `.local/bag189-native-upload-retest/`.

- [x] The final owner browser test has a recorded outcome and screenshot. If you run a broader regression, record the tested build and each new result against its checklist row.
- [ ] Record each functional defect or visual issue against its checklist row. Capture the expected result, actual result and reproduction. For visual issues, include the viewport and a screenshot when available. Link any separate fix ticket from the affected row or results table. Keep customer data, passwords and private download links out of screenshots, tickets and Git.
- [ ] Retest each fix on the updated build. Repeat the failed step and any related checks the fix could affect. Record the result and build alongside the original finding. Keep a failed or blocked check open until it passes or the owner explicitly accepts the exception.
- [ ] Record final owner sign-off and the reviewed release. Record rollout authorization separately in BAG-147.
