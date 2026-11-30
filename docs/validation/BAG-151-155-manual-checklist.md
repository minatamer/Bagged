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
