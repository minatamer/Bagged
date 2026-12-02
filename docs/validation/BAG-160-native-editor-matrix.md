# BAG-160 native WordPress and Elementor control checklist

Run this sheet within [BAG-160 owner acceptance](../tickets/BAG-160-run-complete-owner-acceptance.md). Use the Codex in-app browser at [the Bagged workspace](http://127.0.0.1:46235/demo/). Use disposable Bakery and Scratch copies. Keep a distinct local test image for the logo, a square image at least 512 × 512 for the favicon, and a third image for page and media checks. Use distinctive test names and URLs so it is obvious which record changed.

Complete the startup, empty Scratch and first-use checks before populating Scratch. Complete the Bakery authoring checks before switching a named fixture’s editor. Do destructive checks on disposable items. In the table below, make a separate record for each starter, screen, device or state when a control behaves differently. Mark the box only after its result matches. Use **Blocked** in BAG-160 when a native panel, device, permission or file chooser prevents proof.

## 1. WordPress dashboard and admin controls

- [ ] Click **Dashboard** in each starter. The native Dashboard opens within the same private copy.
- [ ] Open **Pages** then go back to the Dashboard. Verify the WordPress admin nav and Bagged toolbar both remain usable.
- [ ] Click **Appearance → Themes**. The Food Site theme is active. Back returns to the same copy without altering theme settings.
- [ ] Click **Appearance → Customize**. The site's Customizer opens in the current copy.
- [ ] Click **Appearance → Menus**. The native menu screen matches the current navigation state.
- [ ] Click **Appearance → Restaurant page templates**. The same library opens as the Bagged shortcut.
- [ ] Click **Settings → General**, **Reading** and **Media** individually. Verify each opens its own native form and preserves the other settings.
- [ ] Click **Tools → Export**. The native export screen opens. In a disposable copy, review each available content choice and its filters. If you download a file, limit it to test data and verify it opens. Record this separately from the Bagged ZIP checks.
- [ ] Click **Elementor** and exercise each visible demo editing menu destination. Confirm Pages and the Elementor template workflow are still reachable.
- [ ] Click the site name in the WordPress admin bar and use **Visit Site**, if offered. It opens this copy with the current site title.
- [ ] Open the WordPress admin bar **New** menu. Use **Page**. The add-page screen opens a fresh draft editor instead of replacing an existing Page.
- [ ] Expand the WordPress **Help** and **Screen Options** controls where shown. Check that opening, changing a harmless display preference, closing and reopening them behaves normally.
- [ ] Collapse and re-expand the WordPress admin menu where available. Check the same native links remain usable and keyboard focus is visible.
- [ ] Open the account menu. Confirm **Log Out** is available and **Edit Profile** is absent in the embedded demo. Exercise Log Out only on a finished disposable copy, then check the documented way back into its editing flow.
- [ ] Verify Posts, Comments, Plugins, Users, Updates and Profile stay out of the embedded demo navigation. Check the full menu and its compact or collapsed state.
- [ ] Verify **Connectors**, **Writing**, **Discussion**, **Permalinks** and **Privacy** are absent from the embedded Settings menu. Check a working published Page slug and native Page-based privacy content independently.
- [ ] Verify native **Import**, **Site Health**, **Export Personal Data**, **Erase Personal Data** and **Theme File Editor** are absent from embedded navigation. Check that native Export and Bagged Import and Handoff are still reachable.
- [ ] In Elementor’s admin and Editor One navigation, check the account, Add-ons, upgrade and Connect Account entries are absent. In **Finder**, confirm editing destinations work and Add-ons is absent. A sign-in prompt surfaced by the cloud template library follows Elementor’s native behavior.

## 2. General, Reading and Media settings

### General Settings

- [ ] Change **Site Title**. The new title reads back in WordPress and appears in the customer header and footer.
- [ ] Change **Tagline**. The footer reflects it and the logo remains unchanged.
- [ ] Click **Change Site Icon** or its first-use equivalent. Choose the square test image from the library, complete any crop prompt, then verify the WordPress site favicon and reopen the setting. The outer Bagged tab keeps its own branding.
- [ ] Click **Remove Site Icon**. The WordPress tab icon falls back, and the storefront logo remains unchanged.
- [ ] Change **Site Language** where shown. Save and verify the selected language on reopening. Restore the original language before following the English control labels in this checklist.
- [ ] Change **Timezone** to a named zone. Reload and compare the displayed zone. Check its effect on the scheduled publication form.
- [ ] Change **Timezone** to a fixed UTC offset, if the selector offers it. Save, reopen, then restore the named zone.
- [ ] Select a **Date Format** preset. Verify the result on a published Special date.
- [ ] Select the custom **Date Format** and enter `Y-m-d`. Verify the example and the Special date.
- [ ] Select a **Time Format** preset. Check the selected format and its saved example.
- [ ] Select the custom **Time Format** and enter `H:i`. Save and check the reopened value.
- [ ] Change **Week Starts On** and verify the reopened selector.
- [ ] Click **Save Changes**. The native saved state and Bagged browser checkpoint reflect the current values.
- [ ] Change a scoped field and wait for autosave. Verify its persisted value after opening Preview and returning. Undo restores that setting while keeping an earlier saved edit.
- [ ] Tab through General Settings. Confirm **WordPress Address**, **Site Address**, **Administration Email Address**, **Membership** and **New User Default Role** are absent from both the embedded form and tab order.

### Reading

- [ ] Start with zero published Scratch Pages. **Set your homepage** opens Pages, explains the publication prerequisite, and **Create a page** opens the add editor.
- [ ] Save one draft without publishing. The same shortcut points to the draft and tells you to publish it. Preview continues to show the unset homepage.
- [ ] Publish the Page and reopen **Set your homepage**. It opens Reading with the actual selector. Inspect’s homepage setup reaches the same branch.
- [ ] Select **Your latest posts** where offered. Save, reopen and compare the root preview.
- [ ] Select **A static page**. The **Homepage** and **Posts page** controls become available. Check the static assignment is still incomplete until a page is selected and saved.
- [ ] Select a published **Homepage**. Save and verify that page is served at the storefront root. An unpublished page must stay unavailable as a public homepage.
- [ ] Select a separate **Posts page**, where the form offers it. Verify both assignments and that the two selectors do not accidentally claim the same page.
- [ ] Change **Blog pages show at most**. Save and reopen to read the count back.
- [ ] Change **Syndication feeds show the most recent**. Save and reopen to read the count back.
- [ ] Switch **For each post in a feed, include** between **Full text** and **Excerpt**. Verify the reopened selection.
- [ ] Confirm the private copy’s **Search engine visibility** boundary remains in force. Record whether the control is visible and protected, then leave the privacy setting as found.
- [ ] Click **Save Changes**, then test Bagged **Undo** on the homepage assignment. The earlier assignment returns while the Page remains published.

### Media Settings

- [ ] Change **Thumbnail size → Width**, save and reopen the form to verify it.
- [ ] Change **Thumbnail size → Height**, save and reopen the form to verify it.
- [ ] Toggle **Crop thumbnail to exact dimensions**, save, then upload a fresh image and check its thumbnail.
- [ ] Change **Medium size → Max Width** and read the new value back.
- [ ] Change **Medium size → Max Height** and read the new value back.
- [ ] Change **Large size → Max Width** and read the new value back.
- [ ] Change **Large size → Max Height** and read the new value back.
- [ ] Toggle **Organize my uploads into month- and year-based folders**. Check the saved option and the path of a new disposable upload.
- [ ] Click **Save Changes**, reopen Media Settings and verify the complete set. Undo the last checkpoint and verify a prior page edit survives.

## 3. WordPress Customizer and shared Site Identity

- [ ] Begin from Bagged **Logo, tagline and site icon**. The Customizer opens directly to **Site Identity** with the intended control highlighted.
- [ ] Select a **Logo** using the media picker and crop if offered. Check the header and footer lockup before and after publishing.
- [ ] Click **Change logo** and choose a different image. Verify the two branding placements update with the same image.
- [ ] Click **Remove** for the logo. The storefront title remains readable and the favicon stays assigned.
- [ ] Change **Site Title** in the Customizer. Compare it with General Settings and the customer output.
- [ ] Change **Tagline** in the Customizer. Watch the footer and read back the same value in General Settings.
- [ ] Use **Select site icon**, **Change image** and **Remove** for the favicon where offered. Check the logo assignment stays independent.
- [ ] Toggle **Display Site Title and Tagline** if offered. Compare the rendered theme output and restore the original setting.
- [ ] Click **Publish** or the available native save action. Reopen Site Identity and read back all four fields.
- [ ] Exercise the Customizer’s section back button, panel close control and native preview links. Reopen the same section and verify the saved values.
- [ ] Exercise the Customizer’s desktop, tablet and phone preview buttons if shown. Confirm the preview changes size and the editing controls remain reachable.
- [ ] Apply **Homepage layout → Counter** on a compatible homepage. Check the **Split headline and photo** description and the corresponding layout.
- [ ] Apply **Homepage layout → Editorial**. Check the **Centered headline, wide photo** description and the corresponding layout.
- [ ] Apply **Homepage layout → Market**. Check the **Framed card and inset photo** description and the corresponding layout.
- [ ] Apply **Color palette → Tomato & cream**. Verify the intended palette across the homepage.
- [ ] Apply **Color palette → Olive & linen**. Check the colors and legible text and buttons.
- [ ] Apply **Color palette → Ink & butter**. Check the change reaches the customer preview.
- [ ] Apply **Font pairing → Editorial serif**. Check heading and body appearance.
- [ ] Apply **Font pairing → Modern sans**. Compare the visibly different styles.
- [ ] Apply **Font pairing → Classic print**. Verify the setting and customer output.
- [ ] Apply **Navigation layout → Inline**. Check the position and usability of the Primary links.
- [ ] Apply **Navigation layout → Centered**. Check the centered header at wide and narrow widths.
- [ ] Apply **Navigation layout → Compact menu**. Open and close the customer **Site menu** via pointer and keyboard, and via touch when available. Inspect a revealed link and confirm it opens its own native menu item.
- [ ] Open Storefront Design on blank Scratch. Click its **create a page** helper, then return after publishing and assigning a supported Home page. Verify the layout works with starter markup.
- [ ] Apply a layout while a plain published Page is Home. Record how the preview presents the selected preset when that page lacks the relevant design markup.
- [ ] Change one visual choice, return to Bagged Preview, then Undo. The previous choice returns while the unrelated identity and menu values stay saved.
- [ ] In WordPress and Elementor Site Identity, separately check the title, description, logo and favicon against the same copy. Make one change per field in each direction. Reopen both editors after every write and compare the header, footer and WordPress favicon.
- [ ] With two editor tabs connected to the same disposable runtime, save a logo or favicon change in one, then save an unrelated field from the stale editor in the other. The newer image survives. Reverse the order and repeat. If tabs resumed isolated copies, record this check as blocked for same-runtime proof.

## 4. Restaurant templates and seasonal templates

Start on fresh Scratch when possible. Select each row individually, add the page, open its edit link and record the expected published label and usable customer page. Bakery's already-present core entries should offer their existing editor links.

- [ ] **Home** opens an editable homepage template.
- [ ] **Menu** opens an editable menu with categories.
- [ ] **About** opens an editable story page.
- [ ] **Visit** opens an editable location and hours page.
- [ ] **Catering** opens an editable catering page.
- [ ] **Events** opens an editable events page.
- [ ] **Valentine’s dinner** opens the corresponding editable seasonal page.
- [ ] **Mother’s Day brunch** opens the corresponding editable seasonal page.
- [ ] **Spring collection** opens the corresponding editable seasonal page.
- [ ] **Summer specials** opens the corresponding editable seasonal page.
- [ ] **Fall collection** opens the corresponding editable seasonal page.
- [ ] **Halloween special** opens the corresponding editable seasonal page.
- [ ] **Thanksgiving menu** opens the corresponding editable seasonal page.
- [ ] **Black Friday offer** opens the corresponding editable seasonal page.
- [ ] **Christmas menu** opens the corresponding editable seasonal page.
- [ ] **Winter and New Year special** opens the corresponding editable seasonal page.
- [ ] Submit **Add selected pages** with an empty selection in both libraries. Each shows its own helpful notice and leaves Pages unchanged.
- [ ] Select and deselect individual boxes before submitting. Add a mixed restaurant and seasonal selection from **Restaurant page templates** and verify only the selected pages appear.
- [ ] Use **Add the four core pages** on fresh Scratch. Home, Menu, About and Visit appear once. Use it again and check the existing-page notice and the absence of duplicates.
- [ ] In **Seasonal templates**, check every seasonal row appears under the correct collection or holiday group. Use **Add selected pages** and verify the result notices and that the new item belongs to Pages.
- [ ] Open **Restaurant page templates** after adding a season from the separate library. Its campaign row points to the same existing page.
- [ ] Click the status/edit link for an existing page. It opens the exact item. If it is a supported unadded draft, verify adding it publishes that draft. If it is already published, verify the checkbox cannot add a duplicate.
- [ ] Under **Make the site yours**, click **Set your site name**, **Style your storefront**, **Edit and publish your pages**, **Add your photos**, **Set your homepage**, **Edit header links** and **View your site** individually. Confirm General Settings, Storefront Design, Pages, Media, the current homepage branch, the current menu branch and the customer home respectively.

## 5. Pages, Specials and publication

- [ ] Click **Add Page** from the native list. Dismiss the WordPress welcome modal with **Close**, and check the editor’s patterns chooser, if offered, can be dismissed and reopened without a write.
- [ ] In the Pages list, use **All**, **Published**, **Drafts**, **Pending**, **Private**, **Scheduled** and **Trash** as their states exist. Each filter shows only the appropriate test items.
- [ ] Use **Search Pages**, then clear the search. Check matching content and an empty result.
- [ ] Use the visible page list filter and pagination controls after creating enough disposable items or record a blocked state until their prerequisites exist.
- [ ] Click a page’s title, **Edit**, **View** and **Preview** where each is offered. Check the correct item, editor and visibility state each time.
- [ ] Open **Quick Edit** on a test Page. Change **Title**, **Slug**, **Date**, **Parent**, **Order**, **Template** and **Status** where offered, one at a time. Use **Update**, reopen and compare each saved value.
- [ ] Click **Cancel** in Quick Edit after changing a field. Reopen and verify the prior value.
- [ ] Select one row and the list selection control where available. Use **Bulk actions → Edit** and **Apply** with harmless test edits. Reopen the selected rows to check scope.
- [ ] Click **Trash** on a disposable Page. The row disappears from the active view and its link disappears from the customer menu when appropriate.
- [ ] Click **Restore** from Trash. The correct Page returns in its expected publication state. Restore a separate disposable Special as well.
- [ ] Use **Delete Permanently** on a finished disposable item. Confirm the intended item is gone and other Pages and Specials remain.
- [ ] In a Page editor, change the title field. Verify the native title, list row and the rendered title where the theme displays it.
- [ ] Open the Page settings sidebar. Change **Slug** and verify the updated public route after publishing.
- [ ] Choose a published **Parent**. Verify the child path and parent listing. Switch to a top-level Page and check the recovered route.
- [ ] Set **Order** where offered and verify it in the native editor or Quick Edit. Make a distinct change on a sibling and check its order stays separate.
- [ ] Select a **Template** where offered. Verify the frontend behavior, then restore the original template.
- [ ] Add and remove **Featured image** with the WordPress media selector. Verify rendered output where the theme uses it. An ordinary Image block or Elementor Image widget retains its own image.
- [ ] Change **Excerpt** on a supported document and compare where the theme displays it, including a Special listing.
- [ ] Use **Save draft**. The copy can preview the unpublished Page or Special while the published customer listing omits it.
- [ ] Use **Pending Review** where the status selector offers it. Confirm pending state and check no public navigation or archive entry is created.
- [ ] Open **Publish** and cancel the confirmation. Verify the item remains unpublished.
- [ ] Confirm **Publish**. Check the native state and customer route, navigation and archive behavior appropriate to that record.
- [ ] Use the publication date and time controls to **Schedule** a disposable item. Check the local timezone and the saved date and scheduled state. Try **Publish immediately** and confirm it clears the future schedule.
- [ ] Set **Private** visibility and verify that the public customer view and menus exclude the item.
- [ ] Set **Password protected** with a disposable password. Check the protection indicator and the customer form, then remove the password. Keep any actual passwords out of the record.
- [ ] Switch a published item back to **Draft**. Check public menu and Specials visibility. Republish and verify its original relation or ordering where applicable.
- [ ] Use **Preview** or the native view menu before and after publication. Compare private draft visibility, the correct real customer route and the template.
- [ ] Change an existing published Page and use **Save** or **Update**. Reopen the editor, compare Preview and check the prior browser checkpoint with Undo.
- [ ] Open **Revisions** on an item with history. Navigate between revisions, compare the correct earlier edit and restore a disposable prior revision.
- [ ] Open **Add New Special**. Check its title, editor, Featured image, Excerpt, publication controls and revisions. Publish and check the corresponding archive card and Special detail.
- [ ] Use **Search Specials**, filter by each available status, then open a matching **Edit Special** or **View** row. Compare the correct Special with the same title in Preview.
- [ ] Inspect a Special’s archive title, item title, date, excerpt, image and body separately when visible. Each opens the corresponding Screen or post field. Compare this with an independent promo heading in Bakery Home or a seasonal Page.

## 6. Gutenberg canvas and native block controls

On disposable Pages, use the native context menu to repeat the placement and selection controls on a leaf block and a nested block. Test the special fields below where the pinned editor exposes them.

- [ ] Use the editor **Settings** toolbar button to open and close the inspector, then switch between **Page** and **Block**. The inspector shows the selected scope.
- [ ] Toggle **List View** and expand and collapse a nested parent. Select a nested Heading, Image and a list item. The toolbar and sidebar follow the exact block.
- [ ] Use **Outline** where shown. Select a heading listed there and check focus or selection moves to it.
- [ ] Open the editor-wide **+** inserter. Search for a Heading and insert it.
- [ ] Open the inline or block **+** inserter. Insert a Paragraph at that exact point and check its order in List View.
- [ ] Switch to **Patterns** in the inserter. Open **Restaurant pages** and insert **Home page**, **Menu page**, **About page**, **Visit page**, **Catering page** and **Events page** on separate test Pages. Check each initial layout and that its original text and images can be edited.
- [ ] In **Restaurant sections**, insert **Menu category section**, **Photo and story section**, **Location and hours section** and **Next step section** individually. Verify the intended layout and changes persist.
- [ ] Insert a **Restaurant campaigns** pattern from the native category. Compare the resulting editable blocks and customer page with the seasonal library flow.
- [ ] Insert each shipped block family during this pass. Check **Group**, **Columns**, **Column**, **Heading**, **Paragraph**, **Image**, **List**, **List item**, **Buttons** and **Button** by selecting its own toolbar and Block inspector.
- [ ] Use **Add before** and **Add after** or their native menu equivalents on a selected block. Confirm the inserted content lands at the intended position.
- [ ] Use the native **Move up** and **Move down** controls. Verify the block’s actual position in List View and after saving.
- [ ] Drag a block by its handle where shown. Check it lands in the intended order and parent. Check a nested block stays in the intended container.
- [ ] Use **Duplicate**. Confirm exactly one independent duplicate appears with its content retained. Change the duplicate and check the original stays unchanged.
- [ ] Use **Copy** and paste the test block into the same disposable Page. Verify the paste and edit target.
- [ ] Use **Remove** or **Delete** on a disposable block. Check the resulting tree and the correct block’s absence.
- [ ] Use native **Undo** after a local content change and **Redo** to reapply it. Compare with Bagged Undo after a successful browser checkpoint.
- [ ] Use the editor menu’s **Visual editor** and **Code editor** directions if available. Inspect a rendered block and confirm the visual editor can focus the intended block even after using code mode.
- [ ] Change a **Heading** from H2 to H3 and H4 with **Change level**. Verify heading semantics and appearance on the rendered page.
- [ ] Change heading or paragraph text, then add and remove **Bold** and **Italic** on a specific phrase. Save and compare the customer text.
- [ ] Use the inline **Link** control on selected text, then edit and remove it. Its formatting and adjacent text stay intact.
- [ ] Change **Text alignment** where available. Verify the selected block alone changes in Preview.
- [ ] Add or remove a block’s **HTML anchor** and follow a matching jump link. Verify the expected section receives the jump.
- [ ] Change a test block’s **Additional CSS class(es)** field. Verify the class applies only to that block and cleanup removes it.
- [ ] Where offered for a shipped block, change **Text color**, **Background**, **Typography**, spacing or border on a single block. Reopen each control and compare its frontend treatment without changing a neighboring block.
- [ ] On a **Group**, switch its offered layout and content alignment. On **Columns**, change the column count or additive control and exercise **Stack on mobile** where offered. Check the narrow and full previews.
- [ ] Add a **List** and two **List items**. Change text, nest one entry and unnest it. Reopen List View and check structure and customer indent.
- [ ] Use **Change list type** to alternate bulleted and numbered. Verify markers and the unchanged list content.
- [ ] Change the ordered **Marker style** where offered. Check the rendered marker style.
- [ ] Set and clear **Start value** and use **Reverse list numbering**. Verify numbers while unrelated nested lists retain their intended numbering.
- [ ] Add a **Button** to **Buttons**. Change label, destination and width or alignment where offered. Click it in Preview and verify the correct link.
- [ ] Open the Button’s **Edit link** and **Advanced** settings. Toggle **Open in new tab** and **Mark as nofollow** independently. Verify they read back on reopening.
- [ ] Use the Button’s **Unlink** or **Remove link** action. The label remains and the old link is absent.
- [ ] In an empty **Image** block, try **Upload** and **Media Library** independently. If **Insert from URL** is shown, exercise it with a permitted disposable image.
- [ ] Use **Replace** on a saved Image. Verify the new file and its aspect or size without overwriting a separate Image or altering the original Media Library file.
- [ ] Change the Image block’s **Alternative text**. Compare its value with Media Library’s attachment alt text to confirm the intended scope.
- [ ] Use the Image block’s decorative option where offered. Check the alternate-text behavior and verify the visible photo stays.
- [ ] Change Image alignment, **Resolution**, width, height or aspect ratio where shown. Check each setting is on the selected block and confirm the layout at narrow and wide sizes.
- [ ] Click **Add caption**, change the text and formatting, add an inline link, then click **Remove caption**. Verify the caption link and photo click link stay separate.
- [ ] Use the Image **Link** popover to add, change and remove a page or custom link. Check the clicked photo goes to the intended destination.
- [ ] In Image **Link settings**, try **Open in new tab**, **Link relation** and **Link CSS class** separately. Reopen and read back each value. Verify the caption and attachment details stay unchanged.
- [ ] Use **Enlarge on click** where offered and open the photo in Preview. Close the lightbox with its button and Escape, and check that focus returns.
- [ ] Mark a new Gutenberg body edit unsaved, then try Bagged Preview and a different sidebar shortcut separately. Confirm supported saves reach the same Page, or the pending-edit prompt preserves the unsaved work and offers a return path.

## 7. Media Library and file chooser

- [ ] Start with an empty Scratch library. Click **Add Media File** and verify the upload surface.
- [ ] Use the chooser’s **Select Files** action for one JPG or PNG. Verify an actual new attachment thumbnail and row.
- [ ] Repeat through native drag and drop where available. Confirm a valid test image arrives and an invalid file has a usable rejection.
- [ ] Click **List** and **Grid** view individually, then load both after adding files. Verify the same attachments are found.
- [ ] Use the media-type and date filters where available, then clear each. The unfiltered library returns.
- [ ] Use **Search media** for the exact test title and a missing title. Verify the corresponding match and empty state.
- [ ] Open an image’s attachment details. Use previous, next and close controls where visible. Verify focus and item identity.
- [ ] Change the attachment **Alt Text**, **Title**, **Caption** and **Description** separately. Reopen the attachment after saving and check each field.
- [ ] Use **Copy URL to clipboard** on a disposable attachment. Check that it identifies the same image in the current copy.
- [ ] Use **Edit Image** if offered. Test crop, rotate, flip, scale, and the native save or cancel path on an expendable image. Reopen it and compare the result.
- [ ] Open the chooser from **Featured image**, the Gutenberg Image block, Elementor Image, **Logo** and **Site Icon** individually. Exercise **Upload files**, **Media Library**, selecting an item and the final **Select**, **Insert** or **Set featured image** action. Verify each chooser targets its own field.
- [ ] Close one open picker with its **Close** button and another with Escape. The selection and underlying edited document stay intact.
- [ ] Try closing or replacing a selected upload before confirming. Verify only the confirmed selection appears in the field.
- [ ] Use **Bulk select** where offered. Cancel an incomplete selection, then select a disposable unused attachment and exercise **Delete Permanently** on that file. The other test media remains.
- [ ] Confirm Angie, upload AI, media optimizer and unrelated installer prompts stay out of the embedded editing path.

## 8. Menus and navigation

- [ ] On fresh Scratch without a menu, open **Edit header links**. Check the first-menu form and its helpful **Create a page** link when no page is published.
- [ ] Enter **Menu Name** and click **Create Menu**. Verify the created menu opens with the entered name.
- [ ] Use **create a new menu** if offered and make a second disposable menu. Switch menus with the selector and its **Select** button. Confirm each keeps its own items.
- [ ] Open **Manage Locations**, choose an unassigned menu under **Primary navigation**, and click **Save Changes**. Reopen **Edit header links** and confirm it opens the assigned menu directly.
- [ ] In **Menu Settings**, switch the **Primary navigation** checkbox and check it agrees with **Manage Locations**. Restore any intended assignment before other checklist steps.
- [ ] Toggle **Automatically add new top-level pages** in a disposable menu. Publish one test Page, verify the behavior and turn the option off again.
- [ ] Expand **Pages** and switch **Most Recent**, **View All** and **Search** where offered. Select one item and use **Add to Menu**. Confirm the expected Page is appended once.
- [ ] Expand **Custom Links**. Enter a disposable **URL** and **Link Text**, then click **Add to Menu**. Check the new label and destination in the menu and frontend.
- [ ] Open an individual menu item row. Edit **Navigation Label** and verify the visible text. Keep the underlying Page title distinct.
- [ ] Edit a custom menu item’s **URL**. Verify only that item’s destination changes.
- [ ] Use the visible menu item move controls and arrows where offered. Move an item up, down, beneath another item and back to top level. Check order and nesting in the customer header and footer.
- [ ] Drag a menu item to a different order and indent it under another item. Verify the same native structure after saving and returning to the menu.
- [ ] Expand **Screen Options** where available and reveal appropriate settings, such as **Link Target**, **Title Attribute**, **CSS Classes**, **Link Relationship** and **Description**. Check each available property can be edited and read back on a test item.
- [ ] Use a row’s **Cancel** action where shown. Verify the previous item value on reopening.
- [ ] Use a row’s **Remove** action. Click **Save Menu** and confirm the intended item disappears, preserving its source Page.
- [ ] Open **Bulk Select** where shown, cancel one selection, then remove a disposable selection and save. Verify untouched items remain.
- [ ] Click **Save Menu**. Check the same labels, order and nesting in the header, footer and phone menu. Exercise each actual link.
- [ ] Click **Delete Menu** only on the extra unassigned test menu. Verify the assigned Primary menu and links survive.
- [ ] With a saved menu change, return through the Bagged WordPress switch and reload. Verify the same menu and matching Inspect row return. Undo the latest edit while keeping the earlier homepage assignment.

## 9. Elementor canvas and document settings

Start with Bakery Home, Menu and Visit. Open Bakery About in blocks first. In Scratch, create one throwaway Page with Elementor, then add the same set of native widget types. Keep the initial Bakery fixtures unchanged until the switching checks below.

- [ ] Open the Bakery Home, Menu and Visit shortcuts individually. Record the document title and route. Each opens its named fixture in Elementor initially.
- [ ] Click **Site preview**. Interact with a customer menu item, a passage link or a dish dialog in the embedded preview. Compare the same route in Bagged Preview.
- [ ] Click **Editing canvas**. Verify the selected element is editable, the Elementor controls stay reachable and customer-only controls do not intercept the edit.
- [ ] On an available preview error or delayed load, use **Retry preview**. Check visible recovery and the same document after retry.
- [ ] Click the **Elementor main menu**. Visit **Site Settings** and return to the current page without an unexpected editor or copy change.
- [ ] Use the add widget launcher and widget search. Search independently for **Container**, **Heading**, **Text Editor**, **Image** and **Button**. Insert one of each onto a disposable Page.
- [ ] Click **Structure** or **Navigator** where offered. Expand and collapse a nested container, select a child, rename a disposable item if supported and reopen the navigator.
- [ ] Drag one widget earlier and later among siblings, then move it to a different container. Check the original disappears from its old location and its content survives.
- [ ] Open a widget’s context menu and use **Duplicate**. Verify an independent editable duplicate and its actual position.
- [ ] Use the widget **Copy/Paste** or editor paste controls where offered. Confirm locally copied content goes to the intended container. Exercise **Paste Style** only on disposable widgets and compare its scope.
- [ ] Use **Delete** on a disposable widget or empty section. Verify the exact selection is removed.
- [ ] Open **History**, then use available **Actions** and **Revisions** tabs. Undo one unsaved canvas edit and use redo. Reopen a saved revision on a disposable Page if available.
- [ ] Open **Responsive Mode**. Switch the editor’s **Desktop**, **Tablet** and **Mobile** controls independently. Compare to Bagged **Full**, **Tablet** and **Phone** views.
- [ ] Click **Preview Changes** if offered. It should preserve the current editor or hand off to the supported preview for this demo. Record whether Elementor hides the default action.
- [ ] Open **Page Settings**. Change **Title** in Elementor and compare the native WordPress editor and Pages list.
- [ ] Change **Status** with a disposable Page. Confirm draft, published and other exposed states agree in WordPress. Verify public visibility and draft preview.
- [ ] Change **Featured image** and **Excerpt** where exposed. Change them in both editors and verify shared readback. Check an ordinary widget and its caption separately.
- [ ] Switch **Hide Title** if available. Verify the Page title treatment and the independent Heading widget.
- [ ] Change **Page Layout** to **Elementor Canvas**. The theme header and footer are absent on that page. Restore the default layout and check the global header and footer return.
- [ ] Click **Publish**, **Update** or the current **Save** action on a draft and an existing published Page. Inspect any adjacent save or draft options that the active editor shows. Verify saved visibility and keep draft and published outcomes distinct.
- [ ] Make a supported canvas change and wait for Elementor autosave. Reload and check the visible content, current editor and Bagged saved state.
- [ ] Edit an existing draft several times and wait for autosave. Test an explicit Bagged **Save**, then publish, and verify the saved checkpoint and Undo behavior for the resulting single draft-to-publish step.
- [ ] Leave an incomplete or unsupported canvas change pending. Try another editor and Bagged Preview separately. Check the work stays available or reaches the intended document through its native save.
- [ ] Switch Bakery About to Elementor using **Edit with Elementor** from Manage Pages. Save a temporary Heading and confirm the About shortcut and Inspect now enter the Elementor document at that widget.
- [ ] Switch Bakery Home through **Edit with WordPress** from Manage Pages. Confirm the switch, save a disposable native block edit, then return through **Edit Home page**. Inspect routes back to the exact block.
- [ ] Reassign the storefront homepage in Reading, then use **Edit Home page**. Preview Home follows the new assignment while the named Bakery fixture still opens for editing.
- [ ] Make the named Bakery fixture a draft. Its shortcut still opens the correct document. Move it to Trash and verify the shortcut falls back to Manage Pages with a useful explanation. Restore it and verify the original route.

## 10. Elementor widgets, design and device controls

For each responsive control below, set visibly different Desktop, Tablet and Mobile values where that control exposes a device selector. Compare the active preview, change to another breakpoint and read back the neighboring values. Reopen the real editor after updating. Restore each test widget or revert the test checkpoint before moving on.

### Container

- [ ] Select a **Container** and change **Content Width**, **Width** or **Minimum Height** where available. Check one container independently of its neighbors.
- [ ] Change **Direction** through row, column and a reversed setting. The selected group’s content follows the new direction.
- [ ] Change **Justify Content** across the offered start, center, end and spacing options. Compare distributed children against the saved selection.
- [ ] Change **Align Items** across the offered start, center, end and stretch states. Confirm the selected device and check an unchanged sibling.
- [ ] Change **Gap** and **Wrap** where offered. Verify the appearance at a narrow width and check that the parent structure stays intact.
- [ ] Open **Advanced**. Change **Margin** and **Padding** independently, link and unlink the sides if offered, then check tablet and phone values.
- [ ] Try available **Background**, **Border** and **Box Shadow** controls on a disposable container. Toggle the available state tabs and verify the saved visual treatment in Preview.

### Heading and Text Editor

- [ ] Change a **Heading** widget’s text. Check the selected heading on the customer route and the unchanged underlying post title.
- [ ] Change the Heading **HTML Tag** among the offered heading levels and text tags. Check the resulting hierarchy and exact selected value.
- [ ] Set the Heading **Link** and use its options for **Open in new window** and **Add nofollow** where offered. Check the click route and independent toggle values on reopening.
- [ ] Switch the Heading’s available alignment controls between left, center and right. Check each device.
- [ ] Change Heading **Text Color** and the native **Text Shadow** independently. Check both in Preview.
- [ ] In **Text Editor**, update rich text and try **Visual** and **Text** editing modes where present. Compare line breaks, lists, link text, emphasis and preserved surrounding content.
- [ ] Try **Bold**, **Italic**, list formatting, and **Insert/edit link** in Text Editor. Save and compare actual customer rendering.
- [ ] Change the Text Editor alignment and text color independently. Set **Text Shadow** in native Style and confirm changing Typography does not erase it.
- [ ] Open **Typography** for a Heading, Text Editor and Button individually. Check **Family**, **Size**, **Weight**, **Transform**, **Style**, **Decoration**, **Line Height**, **Letter Spacing** and **Word Spacing** where shown. Change and read back each control on each applicable widget.
- [ ] On a local typography override, set a tablet size and a phone size separately. Clear an override and confirm its value inherits while the explicit value on the other device survives.
- [ ] Use an offered default or global typography choice, then compare it with a local override. Check that an inherited or dynamic binding stays in the intended scope after unrelated edits.

### Elementor Image

- [ ] Use **Choose Image** to select and replace an image in a saved widget. Reopen and verify its Media Library selection and the rendered asset.
- [ ] Change **Image Resolution** or the equivalent size setting. Check the actual rendition and proportions at full and phone widths.
- [ ] Change **Caption** to **None**, **Attachment Caption** and **Custom Caption**, checking each visible result. Edit the custom caption and confirm the independent original attachment caption remains unchanged.
- [ ] Set **Link** to the offered None, Media File or Custom URL branches. Check destination, native options and any available Lightbox control.
- [ ] Try **Alignment**, **Width**, **Max Width** and **Height** independently and compare their device settings and actual preview.
- [ ] Set a usable **Height** and cycle through the offered **Object Fit** values. Verify cropping or containment. Revert the height and check the Fit control’s native availability.
- [ ] Set a compatible Fit and change **Object Position**. Check the anchored crop at the intended device and confirm fallback on the other widths.
- [ ] Change **Normal → Opacity**. Save and verify the normal image appearance. Change **Hover → Opacity** separately and verify only the hovered effect.
- [ ] Open **CSS Filters** where available. Change Brightness, Contrast, Saturation, Blur or Hue on a test widget, check the normal and hover paths where present, and return to the original filter state.
- [ ] Change the native image **Border**, **Border Radius** and **Box Shadow** where shown. Compare each rendered result and retain the same image and caption.
- [ ] Set the native **Hover Animation** or transition where shown. Verify mouse preview, keyboard access and a usable narrow-width result.

### Button and shared Style and Advanced tabs

- [ ] Change the **Button** widget’s text, then set and clear its target **Link**. Verify the visible label and intended customer route.
- [ ] Open the Button link options and toggle **Open in new window** and **Add nofollow** independently. Reopen and compare their stored values and the original URL.
- [ ] Try the Button’s alignment, size, icon and icon-position controls where offered. Check text and icon on narrow and full views.
- [ ] Set **Normal** and **Hover** text or background colors for Button. Test the separate visible states and unchanged link.
- [ ] Adjust the Button’s available border, radius, padding and box shadow. Check the customer selection area and no clipping.
- [ ] Use the exact **Content**, **Style** and **Advanced** tabs on at least one of each shipped widget. Open each exposed section on the selected widget and check the correct controls appear.
- [ ] In **Advanced**, change a widget’s device-specific **Margin** and **Padding**. Test available linked and individual sides and check the saved values on each breakpoint.
- [ ] Change **CSS ID** and **CSS Classes** where available on a disposable widget. Check the intended customer element without changing a neighboring widget.
- [ ] Use each applicable device visibility control where offered. Verify the widget disappears on that device alone and return to the original visibility before leaving the copy.

### Bakery fixture values and Site Settings

- [ ] Change the Bakery Home headline, lead, main photo and a call-to-action in separate widget edits. Check hero layout, matching displayed text and target link.
- [ ] Change one Bakery Menu dish name, description and price. Reopen that dish’s customer detail and confirm all edited values agree. Verify adjacent dishes and prices.
- [ ] Change a Bakery Menu photo or detail field and a category jump link. Check the correct item and section in Site preview and customer Preview.
- [ ] Change Bakery Visit hours and address, then a directions or other visible action link. Confirm the correct text and destination.
- [ ] Open **Site Settings → Site Identity**. Change **Site Name** then **Site Description** separately and compare with WordPress and the customer header or footer.
- [ ] Select, replace and remove **Site Logo** using the native picker. Check the WordPress Customizer readback and header/footer result, keeping the favicon as a separate selection.
- [ ] Select, replace and remove **Site Favicon** using the native picker. Check the WordPress Site Icon readback and favicon on the in-app tab displaying WordPress output.
- [ ] Use **Global Colors** and **Global Fonts** where exposed in Site Settings. Change one token in a disposable copy. Verify a widget using that token changes and a separately styled widget or theme preset stays independent.
- [ ] Save the Site Settings changes, close the panel, reopen it and confirm the values. Use Undo on the last image change and check the other branding fields survive.
- [ ] Open Elementor’s native template insertion or library flow if the blank canvas provides it. Verify a local template can be previewed or inserted where available, and closing without insertion preserves the page and tab focus.

## 11. Native walkthroughs, contextual controls and final sweep

- [ ] In both starters, open first-use native guides for **Site name**, **Logo, tagline and site icon**, **Add a page**, **Restaurant page templates**, **Seasonal templates**, **Manage pages**, **Media library**, **Manage Specials**, **Set your homepage**, **Style your storefront** and **Edit header links**. On Bakery, also open the independent Home, Menu, About and Visit guides. At each step check the real control, highlight and explanation.
- [ ] In each distinct guide, use **Next**, **Back** and the final completion button. Confirm the highlight follows the active step and the guide alone can move the editor scroll while open.
- [ ] Dismiss a guide with **Skip tour** and another with Escape. Check original scrolling, focus and clickability return without a write or a new checkpoint.
- [ ] Reopen **Replay guidance**. Check it is available for the matching editor, then switch editors and repeat. Use **Replay Tour** independently for the overview.
- [ ] On phone and tablet widths, check keyboard Tab and Shift+Tab, wheel, trackpad, swipe and scrollbar dragging when available. A live guide keeps the underlying workspace and editor steady and keeps actions within reach.
- [ ] While a native popup, loading state, media picker or document is delayed, check the guide waits for its intended target and offers a usable dismissal. Reopen after loading and compare the latest highlighted control.
- [ ] Return from Preview, reload the same copy and use an Inspect deep link. Verify the remembered editor and appropriate focus without restarting an unrelated tour.
- [ ] Inspect a Gutenberg Image and its caption link, a Heading and its inline link, an ordinary Elementor Heading and Image, a dish price, an individual menu link and a Special’s featured image. Compare the selected document, widget, field and actual effect with the sidebar route.
- [ ] Reopen every shipped native screen on laptop, tablet and phone widths. Inventory its current buttons, linked menu items, tabs, disclosures, grids, row actions, checkboxes, toolbar icons and form controls. Open each visible menu and nested panel once, including options that appear only on hover, selection or keyboard focus.
- [ ] For any exposed native control absent from this sheet, add its visible label, editor or widget, prerequisite, starter, device and expected result in the BAG-160 findings table. Exercise it on disposable content, check whether it saves or is read-only, and verify the result after switching screens and returning. Record a permission or service prerequisite as blocked when the supported setup cannot exercise it.
- [ ] Revisit the state-dependent controls after publication, unpublishing, an attachment selection, a menu assignment, an editor switch and narrow viewport changes. Record any additional control against its actual prerequisite and retest functional or visual findings in BAG-160.

Expected routes and earlier evidence are recorded in the [sidebar acceptance audit](BAG-150-sidebar-acceptance.md), [native tour and editor scope audit](BAG-151-native-tour-and-editor-scope-audit.md), [assistant parity record](BAG-153-assistant-parity.md) and [sidebar and Inspect audit](BAG-155-editor-path-audit.md).
