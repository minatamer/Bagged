# Manual checks remaining for BAG-151 and BAG-155

Use disposable Bakery and Scratch copies in the Codex browser. Start on a laptop, then use a tablet and a phone for the responsive checks. Record the build, starter, device, shortcut, expected result and actual result for each failure. Use two recognizably different test images for the logo and browser-tab icon. Save a checkpoint before changing an editor, testing Undo or switching a page layout.

The earlier isolated QA build was `4af464e2ad7a1d50`. Start Bagged on its default port before opening [Bakery](http://127.0.0.1:46235/demo/?starter=bakery) or [Scratch](http://127.0.0.1:46235/demo/?starter=scratch).

## BAG-151 guided tours

### Laptop shortcut sweep

For each applicable row, open the shortcut for the first time. Check that the guide points to the real control, explains what changes, and reaches the listed final step. Try **Next**, **Back**, then **Done**. Reopen the same shortcut and check that **Replay guidance** appears beside **Ask Bagged** and opens the guide again. On an empty list, verify that the guide points to the add action or explains the empty state. Scratch has no Bakery fixture shortcuts.

| Shortcut | First control and result to check | Last action to check | Bakery | Scratch |
| --- | --- | --- | --- | --- |
| Site name | Site Title changes the name at the top and bottom of the site. Tagline appears in the footer. Site Icon appears in the site's own browser tab. | Save Changes is brought into view. | ☐ | ☐ |
| Logo, tagline and site icon | Logo changes the image beside the business name. Site Title, Tagline and Site Icon are separate steps. | Publish applies the Site Identity changes. | ☐ | ☐ |
| Add a page | Dismiss WordPress's first-run guide or pattern picker. The Bagged guide then points to the page title and block inserter. | Draft and Publish controls are explained. | ☐ | ☐ |
| Restaurant page templates | A selection creates regular Pages with ready-made layouts. An existing page link opens that page. | Add selected pages is explained. | ☐ | ☐ |
| Seasonal templates | Select a holiday or event page. The guide distinguishes a campaign Page from an individual Special. | Add selected pages is explained. | ☐ | ☐ |
| Manage pages | Open a title to edit it. The filters show published pages and drafts. | Add Page opens a new editor. | ☐ | ☐ |
| Media library | Add Media File puts an image in the library. The guide explains alternative text when opening an attachment. | The empty library offers an upload path. The populated library offers an attachment. | ☐ | ☐ |
| Manage Specials | An offer title opens its editor. A published offer appears in Specials. | Add New Special is explained. | ☐ | ☐ |
| Edit Home page | Editing canvas lets you change the headline or opening photo. | Site preview shows the resulting Home page. | ☐ | — |
| Edit food menu | Editing canvas lets you change a dish name or price. | Site preview shows the dish on the Menu page. | ☐ | — |
| Edit About page | The block editor shows the title and story. | Save and open About in Preview. | ☐ | — |
| Edit Visit page | Editing canvas lets you change the address or hours. | Site preview shows the Visit page. | ☐ | — |
| Set your homepage | With no published page, the guide points to Pages and explains the prerequisite. With a published page, it shows A static page and Homepage. | Publish a page first or Save Changes in Reading. Check both states in Scratch. | ☐ | ☐ |
| Style your storefront | Homepage layout, Color palette, Font pairing and Navigation layout each explain what guests will see. | Publish and check Preview. | ☐ | ☐ |
| Edit header links | Name the first menu, assign an unassigned menu, or edit the assigned menu. Check all three states as Scratch gets set up. | Create Menu, Save Changes or Save Menu, as appropriate. | ☐ | ☐ |

### Tablet, phone and dismissal

- [ ] On a tablet and phone, use **Site name**, **Logo, tagline and site icon**, **Add a page**, and one Bakery Elementor shortcut. Verify that the card and highlight fit, text stays readable, and Back, Next and Skip remain reachable. Check a narrow phone viewport and physical touch where available.
- [ ] With a tour open, attempt wheel or trackpad scrolling, swiping, dragging the scrollbar, and Page Down in the editor and surrounding workspace. Only the tour should move the editor to a highlighted control. Confirm the last Site name step reveals **Save Changes**.
- [ ] Test **Skip tour**, **Done** and **Escape** separately. Each releases the backdrop and scroll lock. Tab and Shift+Tab stay within the guide while it is open. Dismiss a replay and confirm keyboard focus returns to **Replay guidance**. Check that the two bottom-right buttons stay separate and the dock clears the chat and mobile menu when either opens.
- [ ] Reopen the editor from Preview, use an Inspect deep link, and refresh while the native editor is open. These paths should keep the editor usable without starting a new guide. Activate another sidebar shortcut after dismissing the first guide and confirm its guidance matches the new screen.
- [ ] After one WordPress guide and one Elementor guide, make a reversible edit. Check native save or publish, Bagged **Saved to this browser**, the actual change in Preview, refresh and Undo. Opening or dismissing guidance alone should leave Undo history unchanged.
- [ ] In **Site name**, confirm the hidden account and infrastructure rows stay out of the tab order. Change the title or tagline and a display format, save normally, and reopen to confirm the values. Use **Export and handoff → Download ZIP** once on a disposable copy and confirm the download starts. The separate WordPress install and content fidelity study is tracked in [BAG-159](../tickets/BAG-159-verify-portable-wordpress-project-export.md).

## BAG-155 sidebar Inspect and shared edits

### Shared identity and save behavior

- [ ] In each starter, use **Site name** and **Logo, tagline and site icon** to set distinctive title and tagline text plus two different images. Save or publish. In Preview, verify the name and logo in the header and footer and the tagline in the footer. Open the native WordPress toolbar’s **Visit Site** link in a separate tab if available. Confirm it shows the same site title before checking the favicon. **Inspect → Site controls → Site logo** opens the Logo picker even before you add a logo.
- [ ] In each starter, open an Elementor page and go to **Site Settings → Site Identity**. Confirm the same fields read back. Change all four through Elementor, then confirm the new values in WordPress and Preview. Replace and remove each image through the other editor. Reopen Elementor and verify the picker shows the current image or empty value. Undo an image edit and confirm the earlier image returns while the other image stays separate.
- [ ] In a disposable WordPress test site with this theme, open Elementor Site Identity and WordPress settings in two tabs sharing the same running WordPress instance. Keep Elementor open, change the Logo or Site Icon in WordPress, then save an unrelated Elementor setting without touching the images. Reopen both editors and check that the newer WordPress image survives. Swap which editor saves first. Separately, two Bagged tabs may restore isolated copies. If they do, record checkpoint conflict behavior without treating that as same-instance verification.

### Named Bakery shortcuts and page fields

- [ ] In Bakery, confirm **Edit Home page**, **Edit food menu**, and **Edit Visit page** open Elementor, and **Edit About page** opens WordPress blocks on the fresh fixture. Record both page title and post ID in the native editor where visible.
- [ ] Use **Manage pages → About → Edit with Elementor**. Add a temporary heading in Editing canvas and publish or update. Return through **Edit About page**. It should open Elementor on the same page, with the Elementor guide. In Preview, Inspect the temporary heading and confirm it opens the same page and heading widget.
- [ ] On the disposable copy, open the original Bakery Home from **Manage pages → Edit**, choose **Edit with WordPress**, confirm the native switch, and save a small block edit. **Edit Home page** should now open the same named Home in the block editor, with a block-editor guide. Inspect the changed block in Preview and verify the same page opens at that block. Repeat after saving the fixture as a draft. Restore or reset the disposable copy afterward.
- [ ] Choose a different published page in **Set your homepage**. Preview **Home** should show that new page, while **Edit Home page** should still open the original named Bakery page. Then move the original fixture to Trash and verify the sidebar falls back to **Manage pages** with the explanation. Restore it from Trash and confirm the original shortcut works again.
- [ ] On a page or post that exposes them, change **Title**, **Status**, **Featured image** and **Excerpt** in Elementor Page Settings, then read them back in WordPress. Repeat in reverse. Edit a regular Elementor heading or image separately and verify Inspect goes to the widget. Edit the title or featured image rendered from the actual post field and verify Inspect reaches the underlying field. Check a local image replacement and alternative text in Media Library independently of the page's image selection.

### Storefront setup, phone and continuity

- [ ] On fresh Scratch, compare the sidebar and Inspect routes with no published page, a draft-only page, and a published page. Both routes should go to Pages while publication is needed, then to Reading. Assign the page and check Preview at Home. Undo the assignment and confirm the page itself remains published.
- [ ] In Scratch, compare **Edit header links** and **Inspect → Site controls → Header links** when no menu exists, after creating an unassigned menu, and after assigning it to **Primary navigation**. The expected targets are the first-menu form, Manage Locations, and the assigned menu. Add two links, rename and reorder one, then check both the header and footer. Inspect an individual link, return from Preview, refresh and Undo. Check that the matching menu item remains the editor target.
- [ ] Set **Navigation layout → Compact menu** on a disposable copy. In Phone preview, open **Site menu** with a pointer, keyboard and touch where available, then Inspect a revealed link. Check that the correct link opens in WordPress and that using the disclosure alone creates no checkpoint.
- [ ] Compare **Style your storefront** with Inspect’s **Layout**, **Palette**, **Fonts**, and **Header layout**. Verify each on a supported homepage and check a plain page for understandable layout guidance. On an Elementor page, set **Page Layout → Elementor Canvas** and verify that page's preview hides the theme header and footer. Restore the normal page layout afterward.
- [ ] On desktop and phone, open an exact Inspect target after using a sidebar shortcut. The previous shortcut should clear. Move among editors with an edit pending, then Save, Preview, refresh and Undo. Verify edits persist or the save prompt protects pending work. Compare the remaining surfaces in the [BAG-155 route audit](BAG-155-editor-path-audit.md), including a Special, an About block, a Bakery dish detail, and a newly added page.
