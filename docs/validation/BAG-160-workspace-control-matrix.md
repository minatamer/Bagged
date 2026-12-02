# BAG-160 workspace controls

Use this alongside the [owner acceptance ticket](../tickets/BAG-160-run-complete-owner-acceptance.md). Open the [workspace](http://127.0.0.1:46235/demo/) in the Codex in-app browser. Work in a disposable copy of each starter. Save any test exports before replacing or resetting a copy. Complete the checks in order through Preview and editing, then do the destructive recovery checks last. The browser keeps one saved copy at this address.

Tick a row when every action and expected result in that row is verified. In the sidebar matrix, change each `☐` to `☑` separately. Conditional checks marked **when available** need the named state. Record a missing state as **Blocked** in BAG-160, with the build, starter, viewport and reason. Use the existing authorized fixture if one can supply it. Keep the live Codex session on the default port.

## Chooser and startup

- [ ] **Skip to workspace** becomes visible on keyboard focus and moves focus to the workspace main area.
- [ ] The chooser’s **Bagged home** link opens the product landing page. Return and confirm the chooser is usable.
- [ ] **Edit the Bakery** starts a private copy with the Bakery pages, dishes, photos and menus. Check that the selected starter is obvious while it loads.
- [ ] **Start from scratch** starts a private site with the first-page placeholder and no Bakery page shortcuts.
- [ ] Open the [Bakery starter URL](http://127.0.0.1:46235/demo/?starter=bakery) or [Scratch starter URL](http://127.0.0.1:46235/demo/?starter=scratch) directly. Check it starts the requested starter in a browser with no saved copy. With a saved copy, these ordinary links resume it.
- [ ] Reload a saved copy at `/demo/`. Automatic resume restores the same starter, edits and previously selected customer page or native editor. When the chooser offers **Resume saved copy**, click it and verify the same result.
- [ ] With a disposable copy saved, choose a starter from the landing page or chooser. When it opens, verify the new copy says **Saved to this browser** and refresh resumes it with a new chat and Undo history. Repeat for a fresh copy of the same starter. [Single-copy behavior](../tickets/BAG-162-keep-one-workspace-copy.md)
- [ ] **Cancel** during starter preparation returns to **Choose a starting point** with both starter buttons enabled. Verify focus returns to the starter or resume action and a pre-existing saved copy remains available.
- [ ] Observe startup and restore separately. Check the opening or restoring status, then a real completed-step count when available, then the workspace. While it loads, check that starter choices disappear, Cancel is reachable, and no late completion replaces a cancelled chooser.
- [ ] In a fresh admission session, complete **One quick check** if the Turnstile interaction appears. The chosen starter proceeds once. Verify the no-interaction path when the browser already has usable verification.
- [ ] With the challenge open, click **Cancel**. The widget closes, the chooser returns and the saved copy remains available. Repeat with Escape on a separate attempt.
- [ ] When verification needs attention, use **Try again** in **Couldn’t finish the check**. The error explains the next action, only one widget remains active, and a successful retry starts the same choice. Test timeout or a temporarily unavailable widget through an available fixture.
- [ ] When a startup failure exposes **Try again** on the chooser, restore the missing prerequisite and click it. For a fresh start it retries the chosen starter. For a failed restore it retries the saved copy with the earlier edits intact.
- [ ] When startup exposes **Open a fresh copy in WordPress Playground**, follow it in the Codex browser. It opens a fresh backup editor for the selected starter. The earlier Bagged copy remains recoverable.
- [ ] When the save is invalid, check the chooser’s explanation and the **Clear saved copy** path. With browser storage unavailable in a disposable session, confirm the warning explains that editing is available in this tab, Save to browser is unavailable, and native editing and Preview still work.
- [ ] At the saved copy’s two-hour expiry, revisit the workspace and check the session-ended explanation and fresh starter choices. The expired copy should cease to be offered.
- [ ] In a disposable session with JavaScript disabled, check **browse the bakery** still reaches the public sample. Restore JavaScript before continuing.

## Workspace navigation and sidebar

- [ ] Use **Bagged home** from the desktop sidebar. It reaches the landing page. Reopen the workspace and verify the saved changes are still there.
- [ ] Use **Bagged home** from the compact toolbar and repeat the same recovery check.
- [ ] On the compact toolbar, use **WordPress** from customer mode. It opens the remembered native screen or the Dashboard on first visit.
- [ ] From the native view, click **Preview site**. It returns to customer mode and settles eligible native edits. The outer label switches back to **WordPress**.
- [ ] Use **Menu** in the compact toolbar. Its accessible name is **Workspace menu**. It opens the drawer, exposes the selected mode or native shortcut, and moves focus inside. Scroll from the first section to the copy controls at the bottom.
- [ ] Click **Menu** again to close the drawer. Tab reaches the foreground controls and the closed drawer is skipped.
- [ ] Reopen the drawer and click or tap the dimmed area outside it. The drawer closes and focus returns to Menu.
- [ ] Reopen the drawer and press Escape. The drawer closes and focus returns to Menu.
- [ ] Open a shortcut from the drawer, then reopen it. The drawer closed on navigation and the shortcut is marked current.
- [ ] With the drawer open, enlarge the viewport to desktop and return to compact width. The drawer stays closed until Menu is opened again.
- [ ] In WordPress mode, check the customer page picker, width controls, Inspect options and Export leave the tab order. In customer mode, check the selected view is announced and the preview controls are back.

| Exact sidebar control | Expected visible result | Bakery | Scratch |
| --- | --- | --- | --- |
| **Preview my site** | Returns to the current customer page or the page just edited. Pending work settles or prompts for a native confirmation. | ☐ | ☐ |
| **WordPress** | Opens Dashboard on the first visit and returns to the last editor or focused field on later visits. | ☐ | ☐ |
| **Site name** | Opens General Settings at Site Title. | ☐ | ☐ |
| **Logo, tagline and site icon** | Opens the Customizer’s Site Identity controls for the logo, name, tagline and browser-tab icon. | ☐ | ☐ |
| **Add a page** | Opens a new WordPress Page at its Title, with the block or pattern controls available. | ☐ | ☐ |
| **Restaurant page templates** | Opens the restaurant page library with the site’s available templates and the add action. | ☐ | ☐ |
| **Seasonal templates** | Opens the seasonal tab and its campaign templates. | ☐ | ☐ |
| **Manage pages** | Opens the native Pages list. A title opens its document. | ☐ | ☐ |
| **Media library** | Opens native Media. Covers the empty and populated guide targets. | ☐ | ☐ |
| **Manage Specials** | Opens the native Specials list. Covers the empty and populated guide targets. | ☐ | ☐ |
| **Edit Home page** | Opens the original named Bakery Home in its current editor. Fresh Bakery starts in Elementor. | ☐ | Confirm absent ☐ |
| **Edit food menu** | Opens the named Bakery Menu in its current editor. Fresh Bakery starts in Elementor. | ☐ | Confirm absent ☐ |
| **Edit About page** | Opens the named Bakery About in its current editor. Fresh Bakery starts in WordPress blocks. | ☐ | Confirm absent ☐ |
| **Edit Visit page** | Opens the named Bakery Visit in its current editor. Fresh Bakery starts in Elementor. | ☐ | Confirm absent ☐ |
| **Set your homepage** | Opens the Pages prerequisite until a page is published, then Reading with the static page controls. | ☐ | ☐ |
| **Style your storefront** | Opens the Customizer’s storefront layout, color, font and navigation controls. | ☐ | ☐ |
| **Edit header links** | Opens the first-menu form, Manage Locations, or the assigned Primary menu according to the copy’s state. | ☐ | ☐ |
| **Import content from a site** | Opens **Import a public restaurant site** with an address field and capture action. | ☐ | ☐ |
| **Export and handoff** | Opens **Owner handoff** with two ZIP actions and five editor shortcuts. | ☐ | ☐ |
| **Save** | Becomes available for pending eligible changes or recoverable save problems. Explicit Save shows a result and the change survives reopening. | ☐ | ☐ |
| **Undo** | Becomes available after a saved change. Restores the previous checkpoint and preserves unrelated earlier edits. | ☐ | ☐ |
| **Replay Tour** | Opens the overview for the current starter. | ☐ | ☐ |
| **Reset** | Opens **Reset your copy?** and waits for a choice. Leave confirmation tests until exports are saved. | ☐ | ☐ |

- [ ] With a disposable Bakery copy, switch About to Elementor and Home to the block editor. The respective sidebar shortcuts and their contextual guidance follow the editors currently assigned to those named pages.
- [ ] Assign a different published page as the homepage. **Preview → Home** follows Reading. **Edit Home page** continues to open the original Bakery page. Draft the original and retry the shortcut, then trash it and check that the absent page no longer has an active shortcut. If a stale shortcut is still onscreen just before clicking, expect a clear fallback to **Manage pages**. Restore the original with its editor and recheck.
- [ ] In Scratch, try **Edit header links** with no menu, then with a created menu that has no location, then after assignment to **Primary navigation**. Confirm each destination and the resulting header and footer.

## Overview tour

- [ ] On first Bakery start confirm **Make the Bakery yours**. On first Scratch start confirm **Make it your business**. **Start tour** opens step 1. The welcome screen omits Back and the step count.
- [ ] At step 1, **Back** is disabled. After clicking **Next**, the count advances once, focus reaches the new Next control, and **Back** returns exactly one step.
- [ ] In Bakery, click through all seven steps. Check each highlight in sequence.
  - [ ] **Edit and preview your site** highlights the view switcher.
  - [ ] **Create a page** highlights **Add a page**.
  - [ ] **Edit a Bakery heading in Elementor** highlights **Edit Home page**, or **Manage pages** if Home is unavailable.
  - [ ] **Choose your storefront design** highlights **Style your storefront**.
  - [ ] **Meet your AI assistant** highlights **Ask Bagged**.
  - [ ] **Keep your work** highlights **Save** and explains autosave and manual Save.
  - [ ] **Make the Bakery your own** centers the card without a highlight and explains how to adapt the sample.
- [ ] In Scratch, click through all nine steps. Check each highlight in sequence.
  - [ ] **Edit and preview your site** highlights the view switcher.
  - [ ] **Name your business** highlights **Site name**.
  - [ ] **Create a page** highlights **Add a page**.
  - [ ] **Build a page in Elementor** highlights **Manage pages** and explains the editor switch.
  - [ ] **Set your homepage** highlights the homepage shortcut.
  - [ ] **Choose your storefront design** highlights the storefront design shortcut.
  - [ ] **Meet your AI assistant** highlights **Ask Bagged**.
  - [ ] **Keep your work** highlights **Save** and explains autosave and manual Save.
  - [ ] **Start with your business** centers the card without a highlight and distinguishes the name, logo and browser-tab icon.
- [ ] **Finish tour** closes the final card and sends the matching guided request once in Ask Bagged. Reload or resume and check the chat does not reopen on its own.
- [ ] **Skip tour** closes from the welcome or during a step and returns focus to a usable workspace control. Ask Bagged remains available.
- [ ] **Escape** closes a separate tour visit without triggering the first-run handoff.
- [ ] **Replay Tour** starts the overview again and closes open chat if needed. **Finish tour** starts guidance if it was skipped, or reopens the existing chat without sending the request again. Check that saved edits stay intact.
- [ ] Repeat progress, Back, Skip and Finish tour at compact widths with keyboard and touch where available. Check drawer visibility, highlight alignment, final card centering and reduced motion while moving or resizing.

## Contextual editor guidance

- [ ] Click each native sidebar shortcut for a fresh guide visit. Wait for its target to be ready. **Back** is disabled on the first step, **Next** moves once, and **Done** closes the final step. Repeat **Skip tour** and Escape in separate visits.
- [ ] Reopen the same editor and click **Replay guidance** beside Ask Bagged. Only the current editor’s guide opens. Closing the replay returns focus to its launcher when that control is available.
- [ ] Use Tab and Shift+Tab while guidance is open. Check that the highlight, card and controls are reachable, the background stays inert, and scrolling or native interaction resumes after dismissal.
- [ ] On a new Page, leave the native pattern or welcome dialog open once. Guidance should wait without covering that native choice. Dismiss it and check that the guide starts at the matching field.
- [ ] When a contextual target is delayed, observe **Finding the control for this step…** and confirm the intended field receives the highlight when it appears. If the control is genuinely unavailable, the card explains this and keeps a way to continue or close the guide.
- [ ] Switch to Preview, return to WordPress, reload and open an Inspect target. Match the restored controls without restarting the guide automatically. A deliberate new shortcut gives its own guidance.
- [ ] For each guide below, press Next through every listed target in order. Confirm the highlighted control or its labeled region is visible and the guide leaves the field unchanged.

| Guide and condition | Ordered targets |
| --- | --- |
| **Site name** | Site Title → Tagline → Site Icon → Site Language when available → Timezone → Date Format → Time Format → Week Starts On → Save Changes. |
| **Logo, tagline and site icon** | Logo → Site Title → Tagline → Site Icon → Publish. |
| **Add a page** | Title → block inserter → Publish or Save draft. |
| **Restaurant page templates** | Available page choice or existing page link → Add selected pages. |
| **Seasonal templates** | Available seasonal page choice or existing page link → Add selected pages. |
| **Manage pages** | Page title, filters or Add Page when empty → Add Page. |
| **Media library** | Add Media File → attachment or the empty library’s add area. |
| **Manage Specials** | Existing title or Add New when empty → Add New. |
| **Set your homepage** with no published Page | Publishing prerequisite → draft title or Add Page. |
| **Set your homepage** after publishing a Page | A static page → Homepage dropdown → Save Changes. |
| **Style your storefront** | Homepage layout → Color palette → Font pairing → Navigation layout → Publish. |
| **Edit header links** with no menu | Menu Name → Create Menu. |
| **Edit header links** with an unassigned menu | Primary navigation selector → Save Changes. |
| **Edit header links** with an assigned menu | Pages or menu source → menu item / name → Save Menu. |
| **Edit Home page** in Elementor | Editing canvas → Home heading or editor panel → Site preview. |
| **Edit food menu** in Elementor | Editing canvas → dish heading or price → Site preview. |
| **Edit Visit page** in Elementor | Editing canvas → location or hours → Site preview. |
| **Edit About page** after switching to Elementor | Editing canvas → story heading or paragraph → Site preview. |
| **Any named Bakery page in blocks** | Title → block inserter → Publish or Save draft. |

## Bagged controls inside WordPress and Elementor

- [ ] In Elementor, use **Site preview**. The selected button is announced, and Bagged shows the customer document for that page. Check a published page and then a draft, including the change after a native save.
- [ ] In Elementor, use **Editing canvas**. Elementor’s editable area becomes interactive again. Return to **Site preview** without saving a test change and check how the actual site view differs from the editing canvas.
- [ ] When the embedded Elementor preview is delayed, observe **Opening site preview…**. If the timeout exposes **Retry preview**, click it after recovery. The proper document opens and the retry clears. **Editing canvas** is still available if the preview cannot finish.
- [ ] In Scratch with no published Pages, follow **Create a page** in the homepage setup notice. Return with only a draft. The notice now directs you to publish a draft first. After publishing, **Set your homepage** opens Reading.
- [ ] In Scratch with no published Pages, follow **Create a page** in the menu setup notice, then return to menu setup. After publishing, check that the published page is available to add to the menu.
- [ ] With the relevant template library open, submit **Add selected pages** without checking any option. Check the appropriate pages or seasonal selection notice and no new entry.
- [ ] Check and uncheck each template below in the named library. For an existing page, verify its current status and open its status link, which has the accessible name **Edit existing [page] page**. For an available template, include it in a selected batch and verify its title, content, editor and published entry. Confirm the seasonal library groups collections separately from holidays and events.

| Template option | Bakery | Scratch |
| --- | --- | --- |
| Home | ☐ | ☐ |
| Menu | ☐ | ☐ |
| About | ☐ | ☐ |
| Visit | ☐ | ☐ |
| Catering | ☐ | ☐ |
| Events | ☐ | ☐ |
| Valentine’s dinner | ☐ | ☐ |
| Mother’s Day brunch | ☐ | ☐ |
| Spring collection | ☐ | ☐ |
| Summer specials | ☐ | ☐ |
| Fall collection | ☐ | ☐ |
| Halloween special | ☐ | ☐ |
| Thanksgiving menu | ☐ | ☐ |
| Black Friday offer | ☐ | ☐ |
| Christmas menu | ☐ | ☐ |
| Winter and New Year special | ☐ | ☐ |

- [ ] Use **Add the four core pages** in the restaurant template library. Expect Home, Menu, About and Visit to be added only when missing. Existing edits remain. The seasonal library omits this bulk core action.
- [ ] Use **Add selected pages** on an existing Bagged template draft that still can be added. It publishes the existing draft rather than duplicating it. In an authorized editor profile where the template screen offers **Create selected drafts** or **Prepare the four core pages**, check the corresponding draft behavior and absence from Published pages until the documents are published.
- [ ] Use **Set your site name** in the library’s **Make the site yours** section. General Settings opens at Site Title.
- [ ] Use **Style your storefront** from the same section. The Storefront design section opens in the Customizer.
- [ ] Use **Edit and publish your pages**. The Pages list opens.
- [ ] Use **Add your photos**. Native Media Library opens.
- [ ] Use **Set your homepage**. It follows the published-page prerequisite or opens the Reading controls.
- [ ] Use **Edit header links**. It follows the menu prerequisite or opens the assigned Primary menu.
- [ ] Use **View your site**. The copy’s home page opens with its published content.
- [ ] In **Homepage layout**, select **Counter**, **Editorial** and **Market** individually. Confirm selection and the matching preview structure. Publish one preset and reopen the field to verify it persisted.
- [ ] In **Color palette**, select **Tomato & cream**, **Olive & linen** and **Ink & butter** individually. Check updated colors and persistence after publishing.
- [ ] In **Font pairing**, select **Editorial serif**, **Modern sans** and **Classic print** individually. Check themed text and persistence after publishing.
- [ ] In **Navigation layout**, select **Inline**, **Centered** and **Compact menu** individually. Check each header and its links in Preview. Open **Site menu** in the Compact layout. Confirm that switching layout preserves menu labels and destinations.

## Customer Preview and Inspect

### Preview controls and page choices

- [ ] Click **Preview my site**, then **Preview** in the toolbar. The guest view renders with its links and disclosures working, and the Inspect hint and outlines clear.
- [ ] Use **Page** with the mouse and keyboard. Open each entry in **Published pages** and compare the title, visible content and selected value. In Bakery check Home, Menu, About, Visit, the Specials archive and each included published Special.
- [ ] In blank Scratch choose **Home**. The empty site explains how to add or publish a page. After publishing and assigning a page as the homepage, Home shows that page and the selector avoids duplicating it under its original route.
- [ ] Make a draft Page, a pending Page and an unpublished Special. Select each available entry under **Draft pages** and verify **Draft preview**, the correct content and absence from the public navigation. Publish one. The appropriate entry moves out of Draft pages, and the selector preserves a valid page as routes change.
- [ ] In **Page**, open one published page that uses Elementor and a saved draft that uses blocks. Confirm both render their own saved changes. Go back to WordPress and verify the remembered editor does not change just because you selected a different preview.
- [ ] When a page fails to open, verify its prior selection is restored, the open workspace stays usable and another page can be chosen. Check the pending **Opening your preview…** and error feedback if the state can be reproduced.
- [ ] Use **Full** on a wide viewport. The site fills the available preview and Full is marked selected.
- [ ] Use **Tablet** from a wide viewport. The preview is 768 px wide when there is room and the page keeps its content and selected state.
- [ ] Use **Phone** from a wide viewport. The preview is 394 px wide when there is room and the site’s compact behavior appears.
- [ ] Narrow the outer viewport until a width no longer fits. That option disappears from selection and keyboard navigation. Widen the viewport and check the useful choices return. Verify a selected width survives a reload when it still fits.
- [ ] In both **Preview** and **Inspect** click the storefront **Site menu** disclosure where shown. It opens and closes normally on pointer and keyboard, with no edit written by the disclosure alone.
- [ ] In Bakery Menu, click a visible dish’s detail opener. Check its name, category, price, description and photo where present. Use its close control and Escape on separate visits. Open another dish and verify the details refresh to that dish.

### Inspect toolbar and controls

- [ ] Click **Inspect**. The hint explains how to select an area, the mode is marked selected and the displayed page remains the same.
- [ ] Hover a supported target and move to another. The outline and its label move to the specific target, stay in view during scrolling and resize, and clear over unsupported or blank regions.
- [ ] In Inspect, use Tab to reach a supported target and Enter to open it. Repeat from Preview with Inspect returned and use Space on a different target. A touch tap should also select a target on a touch device when available.
- [ ] Press Escape in Inspect with no dialog or drawer open. Bagged returns to Preview. Repeat with a dish dialog open. The first Escape lets the dish dialog close, and a subsequent Escape exits Inspect.
- [ ] Open **Site controls** via pointer and keyboard. Close with the disclosure, reopen, then press Escape and check focus returns to **Site controls**. Open it again and select one option. It closes as the selected native control opens.
- [ ] **Site logo** opens the Logo control, including before the site has a custom image. Set a test logo, then try the visible logo itself and confirm it opens the same control.
- [ ] **Site icon** opens the Site Icon control. The test icon stays distinct from the storefront logo and appears at the WordPress site’s browser-tab level.
- [ ] **Tagline** opens the Tagline control. It agrees with selecting the tagline rendered in the footer.
- [ ] **Header links** follows the same no-menu, unassigned menu and assigned Primary menu states as the sidebar.
- [ ] **Layout** opens the Homepage layout control. Save a change and check the starter layout in Preview. On a plain page, confirm the control explains when the layout applies.
- [ ] **Palette** opens the Color palette control. Save a change and check the resulting page colors in Preview.
- [ ] **Fonts** opens the Font pairing control. Save a change and check its intended effect on themed text in Preview.
- [ ] **Header layout** opens Navigation layout. Save a change and compare with the result of inspecting the header itself.
- [ ] After a successful Inspect selection, verify the earlier sidebar shortcut is no longer selected. Switch to Preview and back with **WordPress**. Reload and confirm the exact editor or menu item is still remembered.
- [ ] Click **Preview** after an Inspect selection and check that mode and hints reset to guest browsing. Inspecting a target alone should leave its value and Undo history unchanged.
- [ ] When an inspected area cannot be matched or its editor fails to open, check the notice and ability to select another valid target. An unavailable target should leave the copy intact.

### Inspect the storefront targets

After each target, return to Preview and Inspect again. Check the target label, destination, selected control and whether its value stays the same until edited. Use a prepared draft where a particular block is missing from the starter.

| Area to select | Expected editor destination | Checked |
| --- | --- | --- |
| Header business name and footer business name | Site Identity → Site Title. Both show the same saved value. | ☐ |
| Header logo and footer logo, when set | The shared Logo control. | ☐ |
| Footer tagline, when present | The shared Tagline control. | ☐ |
| Plain header background | Customizer → Navigation layout. | ☐ |
| One named Primary navigation link in the header | The exact menu item and its label in WordPress Menus. | ☐ |
| Another named Primary navigation link in the footer | That specific item in the same WordPress menu. | ☐ |
| A link revealed under the compact **Site menu** | The right menu item. Opening the disclosure first stays available. | ☐ |
| Scratch first-page placeholder heading | A new Page with Title selected. | ☐ |
| Scratch homepage prerequisite text | Pages with publishing guidance before an eligible page exists, then Reading when the target is available. | ☐ |
| Specials archive heading | **Manage Specials** list. | ☐ |
| Special title | The owning Special’s native Title. | ☐ |
| Special featured image | The owning Special’s Featured image. | ☐ |
| Special date | The owning Special’s date in the native document settings. | ☐ |
| Special excerpt | The owning Special’s Excerpt. Repeat with the archive falling back to content on a Special with no explicit excerpt. | ☐ |
| Special body block | The owning Special and specific block where present. | ☐ |
| Native page title outside the page body | The underlying WordPress Title field. | ☐ |
| Plain native page body when no specific block is available | The owning document’s content editor. | ☐ |
| About or Scratch nested Paragraph / Heading | The exact clicked block in its Group, rather than a sibling. | ☐ |
| Core Image block | The exact Image block and its image controls. | ☐ |
| Core Cover block | The exact Cover block and its own media controls. | ☐ |
| Core Gallery and one nested image | The narrowest available gallery or image target, with the owning page unchanged. | ☐ |
| Core Media & Text | The exact Media & Text block. | ☐ |
| Core Button | The clicked Button block, rather than the outer Buttons block. | ☐ |
| A core Navigation Link inside page content | The specific block link, distinct from the shared header menu item. | ☐ |
| Rendered core Post Featured Image, Post Excerpt or Post Date when available | The corresponding marked block or field on the owning post, with the label matching the selected feature. | ☐ |
| Ordinary Bakery Elementor Heading | **Edit heading** opens the precise Elementor Heading widget, distinct from the WordPress title. | ☐ |
| Ordinary Bakery Elementor paragraph or other content widget | The clicked content widget. | ☐ |
| Bakery Elementor Image or Image Box | The clicked widget’s image controls, distinct from Media Library and the native Featured image. | ☐ |
| Bakery Elementor Button | The clicked Button widget. | ☐ |
| Bakery dish price | The clicked price widget for that dish. | ☐ |
| Bakery Menu jump links | The specific jump-link widget. | ☐ |
| Bakery Visit text for hours or address | The corresponding Elementor widget. | ☐ |
| Dynamic Elementor native Post Title, Post Excerpt, Featured Image or Post Info date when available | The actual WordPress post field for that rendered item, including a repeated item’s own post if applicable. | ☐ |
| Open dish dialog’s category, name, price, short description, long description and photo where present | Each target routes to its matching page source. Repeat on another dish and verify targets reflect that dish. | ☐ |
| Plain content and Elementor Canvas layouts | Check the visible targets that remain. Canvas may omit theme header and footer by design. | ☐ |

## Save, Undo and reset

### Save and handling pending work

- [ ] Start from a saved copy. **Save** is disabled when the copy has no pending change or recoverable conflict. **Undo** is disabled when there is no saved change to undo.
- [ ] Make a distinguishable edit in WordPress General Settings. Verify pending status, click **Save** while available, and check **Saving your copy…** followed by **Saved to this browser**. Reopen and read the saved value in both its editor and Preview.
- [ ] Let a different edit autosave. Confirm its visible state and that it survives refresh. Check progress announcements with a screen reader when available.
- [ ] Leave a native block edit pending, then use **Preview my site**. The edit appears if it can be applied, or an actionable prompt leaves that editor and its open work intact. Follow the prompt and retry.
- [ ] Repeat the pending-work check with a different native sidebar shortcut. The app should preserve the pending edit or prompt for completion before opening the new shortcut.
- [ ] In an Elementor draft, edit the heading and use **Preview my site**. The draft stays a draft. Repeat with a published Elementor document. Its customer page shows the saved update.
- [ ] In native settings, exercise a pending eligible save, an unfinished change that needs more input, and an action that requires explicit native confirmation. Verify the copy status explains which one applies and the intended interaction remains available.
- [ ] When Save cannot complete, verify the notification explains how to retry. Click **Dismiss notification** and check focus returns to the compact Menu button, Save or the current view control as appropriate. Repeat after retry succeeds and check the success notification clears on its own.
- [ ] Open the same disposable saved copy in two tabs. In one tab, start a fresh copy. Verify the older tab returns to the chooser, offers **Resume saved copy**, and cannot save or reset over the new copy.
- [ ] Resume the same copy in two disposable tabs and make conflicting saves. Check that **Save over the newer version?** offers **Cancel** and **Save this version** only for two versions of that same copy.
- [ ] Reset the saved copy in one disposable tab. Verify the other tab returns to the chooser and sees that the copy was cleared.
- [ ] With an available fixture for disabled storage, interrupted saves or an oversized archive, verify the exact explanation, the still-open work, and recovery after the condition is removed. Use a smaller supported file if size is the issue.

### Undo controls and return position

- [ ] Save two distinguishable edits in separate checkpoints. Click **Undo** and confirm the displayed dialog asks to undo the last saved change.
- [ ] In the Undo dialog, use **Keep editing**. The latest values and selection are still available. Repeat with Escape.
- [ ] Open Undo again and use **Undo change** without changing the preference. Only the latest checkpoint is undone. Check **Undoing your last change…**, **Change undone** and the reopened copy.
- [ ] Undo from Preview with a nondefault page and preview width selected. Verify it stays on that page and width when possible. Undo a separate edit from the native editor. The same editor and still-valid field are restored.
- [ ] Undo creating the currently open entry. Verify the Pages fallback and the message that the entry was removed. Check the remaining pages are still usable.
- [ ] Select **Don’t show this again**, then use **Keep editing**. Open Undo again and confirm the checkbox did not persist and the dialog still opens.
- [ ] Select **Don’t show this again** and this time click **Undo change**. Make a new disposable checkpoint. Subsequent Undo skips the dialog, including after refresh.
- [ ] Check a compatible quick Undo and, when available, a slower restore that reconnects to the saved version. The existing workspace remains visible while the replacement opens and the old copy is recovered if the attempt fails safely.
- [ ] When available, exercise Undo after the saved copy changed in another tab. The app explains the conflict and protects the other tab’s newer save. Retry against the actual current saved copy rather than overwriting it.

### Reset and clear saved copy

- [ ] From the workspace, click **Reset** and use **Keep editing**. Verify the same copy and values remain. Repeat with Escape in a separate visit.
- [ ] After retaining any test downloads, click **Reset → Reset copy**. Verify progress, the **Reset complete** message, both starting points and no Resume action for the cleared copy. Start the same starter and check the disposable edits are gone.
- [ ] When **Clear saved copy** is available on the chooser, click it and use **Keep editing**. Verify **Resume saved copy** is still available.
- [ ] Use **Clear saved copy → Reset copy** on a disposable chooser save. Verify it clears the stored copy, returns focus to a valid starter action, and leaves the public Bakery unchanged.
- [ ] When a fixture can reproduce a failed clear, check the error is visible, controls recover and the app allows a retry without pretending the copy was removed.

## Import a public restaurant site

Use a public restaurant page you own or have permission to reuse, or the existing approved capture fixture. Preserve the source’s actual facts. The option set varies with what the page contains.

- [ ] Click **Import content from a site** in each starter. Check the field’s **Public HTTPS address** label, **Capture site**, and **Close**.
- [ ] Click **Close** on the entry screen. Reopen it and verify the workspace is unchanged. In a separate visit, dismiss with Escape.
- [ ] Submit **Capture site** with an empty or malformed address. Native validation identifies the field and there is no draft or capture receipt. Try an insecure URL such as `http://example.com/` and verify the public HTTPS guidance appears if submitted.
- [ ] Enter the allowed test address and click **Capture site**. Observe **Reading the public page…**, one in-flight request and the pending button state. The result identifies the source hostname and the number of captured pages.
- [ ] While capture is pending, click **Stop capture**. It reports **Capture stopped**, leaves the field usable and creates no draft. Repeat and use **Close** or Escape during capture, then reopen and check that the cancelled job cannot take over the new visit.
- [ ] In the same approved review, check the reconstructed static screenshot or the message that a screenshot was unavailable. The choice controls remain usable in both cases. Tab through **Captured menu items** and scroll the list when it overflows.
- [ ] **Homepage text** is selected by default when available. Uncheck it and create selected drafts using another option. No homepage draft is created for the omitted section. Recheck it in a separate capture and verify the resulting draft uses the reviewed name and text.
- [ ] **Menu items** is selected by default when available. Toggle it off and on and compare the resulting draft with the exact captured items. Observe the price warning and blank prices where the source lacks confirmed USD.
- [ ] **Hours and visit details** is selected by default when available. Toggle it off and on. Verify the corresponding draft uses the reviewed details. With a conflicting-source fixture, verify the caution and that omitted visit values are not invented.
- [ ] **Apply the suggested layout** starts unchecked and displays the selected preset by name, such as Counter, Market or Editorial. Enable it alongside selected content in a disposable copy and verify the result. Use Undo if you want to continue with the previous layout.
- [ ] Uncheck each available content checkbox. **Create selected drafts** is disabled with no content selected, including when only the layout is selected. Recheck one content checkbox and verify the action becomes available again.
- [ ] Where capture omits a content type, its option stays unavailable and the other available choices work. A checked item in a prior capture must not carry over to an unavailable choice.
- [ ] In an available review, click **Change source**. The address field receives focus and stale choices clear. Capture the replacement source and compare the new hostname, preview and available selections.
- [ ] Click **Create selected drafts** once for a known selection. Check **Creating editable drafts…**, disabled duplicate clicks and blocked dismissal while writing. The final **Drafts ready** receipt lists the correct count. Preserve the edited fields of existing pages and menus.
- [ ] Click **Open Preview** from the receipt. The dialog closes and customer Preview opens. Select the new drafts in the Page picker. Check their visible content and confirm they stay out of the published navigation until you publish them.
- [ ] When no draft is created because the selected entries already exist or need another review, check the explanation. The UI should leave the copy usable. If a fixture yields a partial write, record the exact count and which drafts were actually saved.
- [ ] If the copy changed between review and **Create selected drafts**, verify the stale review does not write over it. Repeat with a fresh review.
- [ ] In an approved failure fixture, check the message and retry for each available branch: unsupported address or page format, unreachable public page, redirect, no restaurant content, stopped or timed-out capture, session expiry, busy capture, and capture limit. Record missing fixture branches as Blocked.
- [ ] After a successful import that offers workspace Undo, verify Undo removes the import from that checkpoint and keeps the earlier edited copy.

## Export a website PDF

- [ ] **Export** opens **Export website PDF** from Preview. Check **Finding published pages**, an indeterminate progress state while the count is unknown, and a useful Cancel action.
- [ ] While Bagged is finding pages, click **Cancel** or press Escape on separate visits. Reopening **Export** starts a fresh page check.
- [ ] With an empty Scratch site, verify **Publish a page to export** and use **Add a page**. It closes the panel and opens the native new-page workflow with guidance.
- [ ] On a fixture with over 120 published entries, verify **This site has too many pages**, the limit explanation and **Close**. The app should not offer to capture a partial list without user review.
- [ ] On a saved public-page fixture, click the checkbox for each page or Special you want included. Each listed route is eligible and appears once. Test that draft, pending, private and password-protected disposable posts and the blank Scratch scaffold do not appear in the list.
- [ ] **Only the current page** checks exactly the current published route and keeps the chosen widths. Check that it is absent when the current page is ineligible or the file has only one eligible page.
- [ ] Toggle **Full (1440 px)** off and on. Check a resulting export contains the Full captures only when selected.
- [ ] Toggle **Tablet (768 px)** off and on. Check a resulting export contains the Tablet captures only when selected.
- [ ] Toggle **Phone (394 px)** off and on. Check a resulting export contains the Phone captures only when selected.
- [ ] Deselect every page and check **Download PDF** is disabled. Select one page and deselect every width. Download remains disabled. Recheck one width to enable it.
- [ ] Click **Download PDF** with known page and width selections. Observe **Preparing your PDF**, page names such as **Exporting Home…** during capture, then **Putting your PDF together**. The progress bar advances while the dialog names each page.
- [ ] During capture, click **Cancel**. The panel returns to selection with **Export cancelled** and your selections intact. Repeat with Escape in a separate run. A fresh run starts normally.
- [ ] When a page-list failure exposes **Try again**, click it after recovery. It rechecks WordPress and rebuilds the choices. If the saved revision changes during export, verify the message, use **Check pages again**, and capture the newly settled revision.
- [ ] In an approved capture-failure fixture, verify **Some page previews couldn’t be exported** lists each affected page and width with a reason. Click **Try again** and confirm successful captures stay available while the unavailable previews are retried.
- [ ] In a separate partially failed run, click **Download partial PDF**. The PDF contains the successful previews and identifies the omitted ones. When all captures fail, confirm **Download partial PDF** is hidden.
- [ ] At **Your PDF is ready**, verify the included and omitted counts, the actual download, filename, and image or text readability. Open the file and compare its cover, index or bookmarks and the selected widths against the live copy. Confirm an export itself leaves Undo history unchanged.
- [ ] Click **Save PDF again**. The browser can save the same ready file without repeating capture. Open the saved file and confirm its contents match.
- [ ] Click **Export another PDF** and confirm the selection screen returns. Choose a different page or width and verify the new downloaded file has the new selection.
- [ ] In the selection, failed, and ready states, click **Close** separately. Check the modal dismisses, the old generated file link does not appear on a new visit, and the workspace is still usable.

## Export and handoff ZIPs

- [ ] Click **Export and handoff** to open **Owner handoff**. Its description distinguishes the editable project, WordPress content ZIP and separate PDF route.
- [ ] Click **Pages and drafts**. The modal closes and the native Pages list opens.
- [ ] Click **Menu** in Bakery. The named menu document opens in its current editor. Confirm the missing named page case in Scratch falls back to Pages.
- [ ] Click **Visit and hours** in Bakery. The named Visit document opens in its current editor. Confirm the missing named page case in Scratch falls back to Pages.
- [ ] Click **Media library**. The modal closes and opens native Media.
- [ ] Click **Navigation**. The modal closes and opens the assigned menu, location chooser or first-menu state as appropriate.
- [ ] Leave **Include drafts and pages pending review in the editable project** unchecked and click **Download editable project**. Check **Preparing ZIP…**, both download buttons and the checkbox disabled while preparing, and the ready message. Open the real download and find `README.txt`, the theme and plugin, editable content, referenced media, settings and restore tooling. Verify draft and pending entries are omitted by default.
- [ ] Check **Include drafts and pages pending review in the editable project** and repeat. Confirm those eligible records are present while private or password-protected content, comments and credentials stay excluded from the editable project.
- [ ] Make an eligible pending edit, then try **Download editable project**. Check it settles and packages the latest saved edit or gives the native confirmation needed before retry. Confirm the result by opening the actual archive.
- [ ] Click **Download content ZIP**, then open the actual download. Verify WordPress WXR, local media and former URLs. Compare its description with output when disposable drafts, private records, protected records and comments exist. Check passwords have been removed.
- [ ] With the drafts checkbox set, try **Download content ZIP** again. The content export follows its own disclosure. The checkbox controls the editable project’s inclusion of drafts and pending pages.
- [ ] **Save ZIP again** appears for each kind only after a successful download is prepared. Click it and reopen the actual saved file. Start the other ZIP action and verify the old retry clears while preparation is active.
- [ ] Use **Close** during a ZIP preparation when possible. Reopen and verify the request and ready status cleared and the drafts box is unchecked. Repeat dismissal with Escape on a separate visit. After a failure, the visible message and original download buttons should allow a retry.
- [ ] Restore an actual downloaded editable project into the prepared disposable WordPress destination. Verify the Home assignment, links, private editing access, photos and responsive output recorded in BAG-160. Check both the native block editor and Elementor can edit the restored copy. [Restore steps](BAG-159-wordpress-project-handoff.md#reproduce-the-restore)

## Finish the workspace pass

- [ ] Repeat the workspace modes, page picker, a saved Inspect target, one contextual guide, every tool dialog and the Save or Undo recovery check at compact widths. Try touch where available, keyboard-only navigation, normal and reduced motion, and zoom or larger text. Record device and input method separately.
- [ ] For each modal and native guide, verify background controls stay inactive, focus reaches the active choices, notices stay readable on desktop and compact screens, then focus returns to a usable control after dismissal.
- [ ] Record every observed functional defect or visual issue against its control in the main ticket. Include the named starter, page or native editor, viewport, trigger and expected result. Rerun the affected check after a fix.
