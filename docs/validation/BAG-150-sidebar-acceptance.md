# BAG-150 owner acceptance for the workspace sidebar

Use the Codex in-app browser at the two disposable QA URLs supplied for this review. They use separate origins so the Bakery and Scratch copies can stay open together. Check the empty Scratch homepage, header and storefront routes before creating pages. Use test content only, and confirm **Reset copy** only on a disposable copy.

Record the release, URL, date and viewport. Mark each cell **Pass**, **Fail**, or **Blocked** after activating the control and checking the result. For a failure or blocker, record the starter, button, expected and actual behavior, and a screenshot when useful. A route counts when the expected native control is visible and usable. When a guide opens, dismiss it and check the underlying control.

## Native sidebar buttons

| Sidebar button | Expected destination and control | Bakery | Scratch |
| --- | --- | --- | --- |
| **Site name** | WordPress **General Settings**, with **Site Title** in view. | ☐ | ☐ |
| **Logo, tagline and site icon** | Customizer **Site Identity**, with the logo picker, **Tagline** and **Site Icon** controls. | ☐ | ☐ |
| **Add a page** | New WordPress Page in the block editor, with a title and a way to insert a page or section pattern. A first-run WordPress dialog can be dismissed and the editor remains usable. | ☐ | ☐ |
| **Restaurant page templates** | Native **Restaurant page templates** screen, with page patterns such as **Catering** and the **Add selected pages** action. | ☐ | ☐ |
| **Seasonal templates** | Native **Seasonal templates** screen, with **Seasonal collections** and **Holidays and events**. | ☐ | ☐ |
| **Manage pages** | Native **Pages** list with **Add Page** and edit links for existing pages. | ☐ | ☐ |
| **Media library** | Native **Media Library** with **Add Media File**. Expect the sample assets in Bakery and an empty library in fresh Scratch. | ☐ | ☐ |
| **Manage Specials** | Native **Specials** list with the add action. Expect seeded Specials in Bakery and an empty list in fresh Scratch. | ☐ | ☐ |
| **Edit Home page** | The Bakery Home document in Elementor. **Editing canvas** exposes the headline and photo widgets. | ☐ | Confirm absent ☐ |
| **Edit food menu** | The Bakery Menu document in Elementor. **Editing canvas** exposes the dishes and prices. | ☐ | Confirm absent ☐ |
| **Edit About page** | The Bakery About story in the WordPress block editor, with its title and content blocks. | ☐ | Confirm absent ☐ |
| **Edit Visit page** | The Bakery Visit document in Elementor. **Editing canvas** exposes the location and hours. | ☐ | Confirm absent ☐ |
| **Set your homepage** | With eligible pages, WordPress **Reading Settings** opens to **Your homepage displays** and the **Homepage** selector. With no eligible page, **Pages** explains how to create or publish one. | ☐ | ☐ |
| **Style your storefront** | The Customizer opens **Storefront design**, with **Homepage layout**, **Color palette**, **Font pairing** and **Navigation layout**. | ☐ | ☐ |
| **Edit header links** | WordPress **Menus** opens to the assigned **Primary navigation** menu, **Manage Locations** for an unassigned menu, or the first-menu form. The setup screen explains how to publish a page for links. | ☐ | ☐ |

## Workspace and utility buttons

| Sidebar button | Expected result | Bakery | Scratch |
| --- | --- | --- | --- |
| **Preview my site** | Shows the customer site from this copy. Use the **Page** picker, switch between **Preview** and **Inspect**, and change preview width. In Scratch, the placeholder **Home** can appear before a real page exists. | ☐ | ☐ |
| **WordPress** | Returns from Preview to the last native screen. On a fresh copy without a remembered screen, it opens Dashboard. | ☐ | ☐ |
| **Import content from a site** | Opens **Import a public restaurant site** with a **Public HTTPS address** input and **Capture site**. Close it without contacting a site. | ☐ | ☐ |
| **Export and handoff** | Opens **Owner handoff** with **Download ZIP** and WordPress shortcuts. Open **Pages and drafts** to confirm the link reaches native Pages. | ☐ | ☐ |
| **Save** | With a recoverable edit pending, saves the copy to this browser and shows save feedback. A clean copy can show Save disabled. Use the script below to exercise the active button. | ☐ | ☐ |
| **Undo** | After a saved change, opens **Undo the last saved change?** unless confirmation was disabled. Cancel once with **Keep editing**. Then confirm **Undo change** and check the actual previous value. | ☐ | ☐ |
| **Replay Tour** | Opens the workspace walkthrough again. Dismiss it and confirm the current copy and editor are still available. | ☐ | ☐ |
| **Reset** | Opens **Reset your copy?** with **Keep editing** and **Reset copy**. Cancel once and verify the copy is intact. At the end, confirm on the test copy and verify that the chooser returns without the saved test edits. | ☐ | ☐ |

## Setup states and edits to verify

### Logo and site icon

- [ ] In Scratch, open **Logo, tagline and site icon → Logo**, choose the header logo, and click **Publish**. Return to **Preview my site** and check the header and footer. The image chosen under **General Settings → Site Icon** is the website favicon. Check the favicon in the WordPress site itself. The enclosing Bagged demo tab has its own icon.
- [ ] Use different images for the favicon and logo. Replace the logo, wait for Bagged to finish saving, return to Preview, and Undo once. The previous logo should return and the favicon should keep its own image. Cross-editor verification is recorded in [BAG-155](BAG-155-editor-path-audit.md).

### Homepage

- [ ] **Scratch with no published page.** Open **Set your homepage** from a fresh copy. In Pages, confirm the prerequisite is explained and use the create action or **Add Page**. Save `BAG-150 Test Home` with a distinctive heading as a draft. Reopen **Set your homepage**. It should return to Pages and tell you to publish the draft. Check customer Preview shows the draft only when selected as a draft.
- [ ] **Scratch with a published page.** Publish the test page, and create a second published page named `BAG-150 Test Visit`. Open **Set your homepage**, select **A static page** and choose the test Home. Save the change, wait for Bagged to save to this browser, and confirm **Preview my site → Home** renders its distinctive heading. Refresh, reopen Reading, and check the selection. Use one **Undo** to restore the prior homepage setting while both test pages remain published. Assign test Home again for the remaining tests.
- [ ] **Bakery with a chosen homepage.** Record the selected homepage in Reading. Temporarily choose About, save and check that customer **Home** shows About. **Edit Home page** should still open the original Bakery Home document in Elementor. Refresh to confirm persistence. Undo the homepage selection and check the original customer Home returns.
- [ ] **Bakery with an unpublished or missing fixture.** In the disposable Bakery, make a different page the homepage. Switch the original Bakery Home to draft and click **Edit Home page**. It should still open the named draft in Elementor. Move the draft to Trash and click **Edit Home page** again. **Manage pages** should be selected and explain how to find the page in Trash or create a replacement. Restore the trashed page after the check.

### Header links

- [ ] **Scratch without a menu or published pages.** In the fresh copy, open **Edit header links**. Confirm the first-menu form explains the published-page prerequisite and has a **Create a page** link. Visiting the form must leave the copy clean. Continue this script after publishing the two test pages above.
- [ ] **Scratch with an unassigned menu.** Create `BAG-150 Header` with the **Primary navigation** location unchecked. Wait for the checkpoint. Reopen **Edit header links** and check **Manage Locations** opens at **Primary navigation**. Assign the test menu there and save. Reselect the shortcut and confirm it opens the assigned menu directly. Add both published test pages and save, then verify both links work from the actual customer header.
- [ ] **Both starters with an assigned menu.** In Bakery use the existing Primary menu. In Scratch use the test menu. Rename one item and save. Reorder two links as a separate saved edit. Check the customer header shows the new label and order. Switch through **Set your homepage**, **Edit header links**, and **Preview my site** without touching any controls in those screens. Undo once and confirm the old order returns while the earlier label change, menu assignment and homepage selection survive. Refresh and check the same values.

### Identity, appearance and recovery

- [ ] **Site identity in both starters.** Change **Site Title**, save, and check the customer name. Through **Logo, tagline and site icon**, use a disposable image and a square site icon of at least 512 × 512 px, adjust the tagline, and publish the test changes. Check the logo and name together in the customer header and reopen Site Identity to check the saved tagline and icon.
- [ ] **Storefront appearance in both starters.** In blank Scratch, confirm the Customizer explains how to create, publish and assign a homepage to see its content in a layout. Once a homepage is selected, change the layout and check the Customizer preview. Save it and verify the result in Bagged Preview. Change the palette, fonts and navigation layout one at a time, checking each result. Use **Undo** to restore the latest setting while preserving earlier changes and the header link labels and order.
- [ ] **Manual Save and autosave in both starters.** Make a valid native setting change and wait for **Saved to this browser**. Refresh and check that it survived. Make one more edit, then use **Save** while available. Confirm the save feedback, verify the actual customer result, and refresh again. Undo once to revert just that second edit. If autosave finishes before the click, make one new test edit to exercise **Save**.
- [ ] **Pending native edits in both starters.** Leave a native block or Elementor edit pending, then switch to **Preview my site** and try a different sidebar shortcut. The edit must stay available. If Bagged can save it, verify the result. If it asks you to save or publish in the native editor, confirm the same editor and unsaved value stay open and retry after using the named control. If the block edit saves as a draft, check its private draft preview. From Preview, use **WordPress** to return to that exact editor, then repeat after refresh.
- [ ] **Content library distinction in both starters.** Use **Add a page** for an empty page or a block pattern, **Restaurant page templates** for a restaurant page, and **Seasonal templates** for a seasonal collection or event. Add one test page from each library, and check it opens separately in native Pages and the correct private customer preview. Open **Manage Specials** and confirm it is separate from Pages.

## Phone drawer, keyboard and focus

- [ ] **Both starters on phone.** Open **Menu** in the compact toolbar. Confirm the drawer scrolls through all available sections and the bottom copy actions. Activate a native shortcut and check that the drawer closes, the intended screen opens and its button remains marked current when you reopen the drawer. Scratch still has no Bakery page shortcuts. Use the compact **Preview site** and **WordPress** buttons to switch and return. Repeat drawer opening and closing on a tablet-size viewport.
- [ ] **Both starters with a keyboard.** Tab and Shift+Tab through the sidebar and use Enter or Space to activate controls. Check visible focus, the active native shortcut after navigation, and keyboard use of the actual native field. Open the compact drawer and close it with Escape. Focus should return to **Menu**. In Undo and Reset, check that **Keep editing** receives initial focus, then dismiss with Escape and verify you can continue from a visible control.

## Technical audit

### Build and scope

On 30 November 2026, the Codex in-app browser audited disposable Bakery and Scratch copies on local package `4856d8859a23f525`. Both copies used fixture admission. The final QA package is `e75747f4588e98dc`. The packaged workspace PHP and guide were checked against the edited source. The test ports were isolated from the normal local demo. The owner checklist above covers all 23 Bakery controls and the 19 Scratch controls plus the four controls that should be absent.

### Route and interaction evidence

| Controls | Observed result |
| --- | --- |
| **Site name** and **Logo, tagline and site icon** | Both starters opened native General Settings with the right Site Title and native Customizer Site Identity with logo and site-icon controls. On the final package, both attempts to type into Scratch Site Title were blocked by nested-frame focus. Changing identity and reading it back remains in the owner checklist. |
| **Add a page**, **Restaurant page templates**, **Seasonal templates**, **Manage pages**, **Media library**, **Manage Specials** | The Codex route sweep saw the expected distinct native screens in both starters: restaurant patterns, seasonal collections and events, Pages, Media Library, and Specials. The earlier browser sweep reached the native block editor in both starters. The final Scratch package opened Add Page and displayed WordPress’s welcome modal. Exact block-editor interaction and adding content from each destination remain on the owner checklist. |
| **Edit Home page**, **Edit food menu**, **Edit About page**, **Edit Visit page** | On the final package, temporary Codex screenshots captured the named Elementor Home and Menu documents with their customer previews, About the bakery in the native block editor, and Visit in Elementor with **Come by the counter** visible in its customer preview. The final Visit capture resolved an inner preview load error seen on the earlier package. Scratch had none of the four Bakery controls. Editing the native controls and checking the result remains in the owner checklist. |
| **Set your homepage** | In blank Scratch, the sidebar selected Pages and showed **Publish a page first** and a create path. Bakery reached native Reading with **Home** selected. The Codex browser could read the dropdown through accessibility; attempts to change it through the nested locator and via keyboard failed at the frame boundary. The native integration test below exercises the mutation and readback. |
| **Edit header links** | Fresh Scratch opened the first-menu form with **Primary navigation** and actionable prerequisites. The earlier browser run opened Bakery’s assigned menu and verified that visiting Reading and the assigned menu leaves Scratch’s first-menu Undo intact. The native integration test covers the isolated unassigned and assigned states and real header output. |
| **Style your storefront** | Scratch opened the native **Storefront design** Customizer section. Earlier Bakery browser evidence applied a layout and checked the changed storefront. Separate palette, fonts, header and blank-to-published interaction checks are in the owner checklist. |
| **Preview my site** and **WordPress** | Both starters displayed the customer Page picker, **Preview / Inspect**, and width options. Scratch showed the blank business and returned to its native Add Page editor on the final package. Earlier owner evidence covered returning to the same screen after Preview and reload in both starters. |
| **Import content from a site**, **Export and handoff**, **Replay Tour**, **Reset** | Both starters opened the expected dialog or tour. Import showed **Public HTTPS address** and **Capture site**. Export exposed **Download ZIP** and **Pages and drafts**. Replay opened the walkthrough. Reset focused **Keep editing**. Each dismissed with Escape during the technical pass. |
| **Save** and **Undo** | Both clean starters showed **Saved to this browser**, with the actions disabled. Existing browser evidence verifies one Undo restores the previous real value and preserves unrelated saved work. Focused tests cover autosave, pending native work, save/restore, stale navigation and the absence of a false menu save. |
| **Phone drawer and keyboard** | At 390 × 844 in Scratch, Enter opened **Workspace menu** and focused the sidebar heading. Escape closed it and returned focus to **Menu**. Activating **Set your homepage** closed the drawer and the current selection remained correct after reopening. The owner should repeat the drawer and real native-field checks on both starters. |

The [BAG-149 baseline](BAG-149-sidebar-audit.md), [sidebar screenshots and prior live checks](BAG-153-assistant-parity.md#sidebar-and-contextual-guide-sweep), and [owner-verified save and editor return checks](BAG-134-135-manual-checklist.md#verify-editor-templates-and-navigation) provide the earlier evidence cited above.

### Fixes and regression checks

- The old native Bakery package reproduced a lost shortcut after unpublishing the Home fixture. Named Bakery shortcuts now keep editable draft and pending pages available. A click checks live WordPress state after checking pending edits. Missing pages route to **Manage pages** with recovery guidance. Refreshing a removed editor also selects **Manage pages**. Focused tests reproduced the stale selection and direct stale route before the fix.
- The scoped Node run passed 54 tests across editor routing, restore, native autosave, settings autosave and migration entry.
- `node tools/verify-editor.mjs --setup-destinations` passed both starters on the final package. Scratch verified blank, draft-only and published homepage routes, a changed storefront root and archive Undo, first-menu creation, unassigned and assigned-empty Primary locations, actual customer link order and labels, and restoring the previous menu while preserving the homepage and pages. Visits to Reading, Menus and Preview left the saved-content fingerprint unchanged. Bakery verified that replacing the root keeps the original Home shortcut, that draft Home and pending About still reach their correct editors, and that a trashed fixture is excluded.
- Paired native edits and the full owner review are still pending where marked in the checklist. The nested frame input limitation above leaves the precise browser homepage, menu and Customizer edit cycles to owner confirmation.

## Owner sign-off

- Bakery results and exceptions
- Scratch results and exceptions
- Phone and keyboard results and exceptions
- Decision and date

[BAG-150 ticket](../tickets/BAG-150-align-workspace-sidebar-destinations.md) · [BAG-149 baseline](BAG-149-sidebar-audit.md)
