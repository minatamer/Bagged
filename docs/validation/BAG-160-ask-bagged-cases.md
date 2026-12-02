# BAG-160 Ask Bagged controls and exact prompt checklist

Use the [BAG-160 owner checklist](../tickets/BAG-160-run-complete-owner-acceptance.md) to record results and sign off. This companion covers the chat controls, state-dependent suggestions, exact local commands, and examples you can paste for the supported edit families. Free-form requests can vary. Check the reviewed target, value, native result and saved behavior for each case.

## Test setup

- [ ] Use disposable Bakery and Scratch copies in the Codex in-app browser at [Bagged on port 46235](http://127.0.0.1:46235/demo/). Record the build, starter, viewport, active editor, and provider mode with each failed or blocked case. Complete first-run Scratch and Bakery checks before repurposing the copies for the later drills.
- [ ] Use a real local Codex session for the free-form cases. **Local test responses** identifies the narrower fixture provider, while **AI editing is offline** identifies the unavailable provider. The local shortcut commands, introductions and the local launch report can still be checked offline. Record the mode for each result.
- [ ] Set aside a short-named JPEG or PNG under 4 MB called `qa-counter.jpg` or `qa-counter.png`, a different square image at least 512 × 512 called `qa-icon.png`, a valid WebP, and a visibly different replacement photo. Upload both named images and make sure the Media Library titles are `qa-counter` and `qa-icon` before the prompt rows that use them. Use only test images and fictional business details.
- [ ] Save a checkpoint before each destructive or dependent case. Use one edit review at a time. Each review can contain up to six edits. Make a new request after a needed draft, widget, link, published page or menu exists. Save or cancel any unsaved native edit before applying a chat review.
- [ ] Spread provider-backed cases across fresh disposable admissions. The service allows up to 18 provider requests per admission, including requests that reach the provider and later stop or fail. Keep a tally. A refresh can resume the same admission. Save any desired evidence or export before resetting a disposable copy. Record quota, busy or expired-session cases when encountered, without deliberately exhausting an account or opening more listeners.

## First-run, composer and panel controls

| Done | Control or state | What to check |
| --- | --- | --- |
| ☐ | Finish the workspace tour with **Finish tour** | Scratch sends **Help me set up my new website step by step.** Bakery sends **Help me make this Bakery website my own step by step.** The first guide reply appears without changing any field or checkpoint. Focus moves to the chat heading without raising the phone keyboard. Finish a replay and confirm the existing conversation opens without duplicating the request. |
| ☐ | Dismiss a first tour using each available **Skip**, close or Escape path | Chat dismissal leaves **Ask Bagged** available. Reopening the workspace or replaying a completed tour respects the original choice. |
| ☐ | **Ask Bagged** | Open the panel with a pointer and keyboard. In the untouched manual welcome, check **What can you do for me?** and visible starter cards. In the offline state check **Open WordPress**. |
| ☐ | **Expand chat**, then **Make chat compact** | Repeat on laptop, tablet and phone. The same messages, draft and review remain visible. Keyboard and status feedback stay usable. |
| ☐ | **Minimize chat**, Escape, and reopen | Both dismissal paths restore focus to **Ask Bagged**. Reopen an unsent draft and a pending review in the same workspace and confirm both survive. |
| ☐ | Refresh the current copy and reopen **Ask Bagged** | Earlier messages, the composer draft and the current setup step return. A pending proposal is readable as history and needs a fresh review before Apply. Confirm a different starter or reset starts with its own chat. |
| ☐ | **Message Bagged…** and **Send message** | Blank or whitespace-only input keeps Send disabled. Click Send with a real prompt, then send another with Enter. Shift+Enter inserts a line break, and an IME composition stays in the composer until committed. Paste a long draft and check the 1,800-character boundary. |
| ☐ | Conversation scroll | Follow a new message at the bottom. Scroll upward and check that later status updates leave earlier content readable. Return to the bottom to resume following. On a phone open and close the keyboard with a review visible and check the last action remains reachable. |
| ☐ | **Stop** while **Finding the right fields…** or **Putting your request together…** | Stop a pending request, verify the stopped message appears and confirm the WordPress value and Undo state are unchanged. Send the same request again. |
| ☐ | **Stop** during **Checking your published pages…** or **Prioritizing improvements…** | Stop when available. No edits are applied. A fresh launch check can run afterward. |
| ☐ | Controls during a write | **Saving the reviewed changes…**, **Getting your image ready to review…** and **Finding your uploaded image…** preserve a usable layout. Apply or upload blocks competing submissions. Attach is unavailable while a request, review or write is active. Check that actions return after completion or failure. |
| ☐ | Workspace **Reset** or confirmed starter replacement | In a disposable copy, confirm old messages, draft, suggestions and review clear. An old response or button cannot act on the replacement copy. Preserve desired test files or results first. |

## Every starter suggestion

Up to three suggestions are visible at a time. In the right starter and state, activate each suggestion and record its outcome. Use **Skip this suggestion** to reveal later entries. Skipping removes the first visible suggestion and moves focus to the next action. Use a new disposable copy if a card was already consumed and needs retesting.

| Done | Starter and suggestion | Expected result |
| --- | --- | --- |
| ☐ | Bakery **Make it my brand** | Prefills `Make this Bakery site my own. My business is ` and focuses the composer. It leaves an existing nonblank draft in place and sends only when you submit. |
| ☐ | Bakery **Work on the food menu** | Sends the menu-help request and points to a real editable Bakery menu field. It asks for what to change when details are missing. |
| ☐ | Bakery **Plan a seasonal page** | Sends a request for seasonal help and asks which season or occasion to use before a draft can be reviewed. |
| ☐ | Bakery **Add my logo** | Opens the native Site Identity logo control with guidance. |
| ☐ | Bakery **Explore styles** | Opens the Storefront Design Customizer. |
| ☐ | Blank Scratch **Draft my site** | Prefills `I’m building a site for ` while the name is still `Your business`. In a named Scratch copy with no Pages, it requests missing Home, Menu, Visit and About drafts using the current site name. |
| ☐ | Scratch **Add my logo** | Opens Site Identity while the copy has no logo. After an applied logo change, reopen chat and check the suggestion is no longer offered for that copy. |
| ☐ | Scratch **Work on the food menu** | With no Menu page it offers an editable Menu draft and asks for dishes. With a Menu page it points to its editable field when available. |
| ☐ | Scratch **Review draft pages** | Appears after drafts exist and opens the native Pages list with the existing draft names. |
| ☐ | Scratch **Publish the Home draft** | Appears for a Home draft while no homepage is assigned. The review changes Home status only after Apply. |
| ☐ | Scratch **Set my homepage** | After publication, offers a review for the uniquely resolved Home or sole published page. With ambiguous titles or no provider, it opens native Reading rather than choosing a page. |
| ☐ | Scratch **Add header links** | After publication and before a Primary menu exists, offers a review for the uniquely resolved page. With ambiguous titles or no provider, it opens the native navigation setup. |
| ☐ | Scratch **Choose a site style** | Opens the Storefront Design Customizer. |
| ☐ | **Skip this suggestion** in both starters | Skip through the available sequence and verify a skipped entry stays out on minimize and reopen within that copy. Check keyboard focus after skip and confirm it has no effect on WordPress. |
| ☐ | **Launch check** after suggestions are exhausted | Runs the same path as `Run a launch check.` Confirm it is reachable from the composer regardless of the displayed suggestions. |

## Exact commands and confirmation controls

These are local commands and are usable without a provider. Sending a command presents the named button. Follow the button and check the actual workspace destination.

| Done | Paste into Ask Bagged | Click and verify |
| --- | --- | --- |
| ☐ | `What can you do for me?` | The capability list and applicable suggestions appear. Use the welcome card to reach the same result. |
| ☐ | `Open my site.` | **Open customer preview** opens the current customer copy. |
| ☐ | `Save my changes to this browser.` | **Save to this browser** saves when the workspace has pending work. Also check the unavailable response on a clean or busy copy. |
| ☐ | `Undo my last saved change.` | **Open Undo** reaches the workspace Undo path. Check **Keep editing**, then repeat and confirm a disposable change can be undone. |
| ☐ | `Import my existing website.` | **Open import** opens the import dialog with a blank address input. Cancel or proceed through the separate import checklist. |
| ☐ | `Download a copy.` | **Open export and handoff** opens the owner handoff dialog. Follow the separate ZIP checklist. |
| ☐ | `Reset my copy.` | **Open reset confirmation** reaches the actual reset dialog. Leave the copy intact with **Keep editing**, then confirm only at the end of a disposable run. |
| ☐ | `How do I change the password on my private page?` | In the active Codex chat, the local reply directs you to WordPress **Status & visibility**, with **Open Pages** and **Open Specials**. Test both buttons separately. The request and reply contain no password and have no review to apply. |

## Error responses and recovery

Use these rows if the relevant condition occurs or a documented fixture exposes it on the default port. Use **Blocked** in BAG-160 when a condition cannot be exercised. Keep the current copy and existing edits safe. Record the exact visible message, focus and whether a fresh WordPress request or the editor restores progress.

| Done | Condition and expected message | Recovery to check |
| --- | --- | --- |
| ☐ | Provider unreachable. **I can’t reach the assistant right now. Try again or continue in the editor.** | **Try again** can recreate the request. Open the editor separately and confirm it still works. |
| ☐ | Expired admission. **This assistant session ended. Reload to reconnect to your saved copy.** | Reload on the same origin and verify the saved copy and current values after reconnecting. |
| ☐ | Unusable provider answer. **I couldn’t turn that into a reliable set of edits. Try naming the page or field you mean.** | Try a more specific prompt or use **Try again**. Nothing is applied from the unusable answer. |
| ☐ | Provider allowance reached. **The model’s allowance is used up for now. You can still use the editor.** | Continue editing natively and record the allowance state. |
| ☐ | Bagged request limit. **The assistant has reached its request limit for now. You can still use the editor.** | Confirm native editing and deterministic local actions still work. |
| ☐ | Busy response. **I’m at capacity for a moment. Try again shortly.** | Retry after the other action completes. Verify the current request can produce a fresh review without duplicate writes. |
| ☐ | Oversized request. **This request is too large. Try a shorter message or fewer edits.** | Use a shorter review and confirm the earlier request saved no changes. |
| ☐ | Partial save or write failure | If exposed, compare the receipt’s saved count and named failure with the native values. Until the failure is understood, use **See my site**, inspect the named field, and use the returned **Undo changes…** when available. |

## Review, receipt and image upload buttons

| Done | Button or state | What to check |
| --- | --- | --- |
| ☐ | **Open in editor** from a guide | Request a precise control without asking for an edit. The returned card opens the intended page, editor and field. Compare the current value on the card and in the editor. |
| ☐ | **Open in editor** from a proposed change | Inspect the card’s editor label and **Before** and **After**. Open the exact control and confirm it still shows the original value. Reopen chat and dismiss the review when finished. |
| ☐ | **Apply change** and **Apply 2 changes** or another displayed count | Apply a single edit and then a mixed batch. Review names, before/after values, layout and palette samples, and currency formatting. With WordPress open, check the warning about saving open editor work. Confirm exactly the listed changes in the native editor and Preview. |
| ☐ | **Dismiss review** | The review controls clear, focus returns to input and the displayed WordPress values and checkpoint stay unchanged. |
| ☐ | **See my site** | Use the successful edit receipt to open Preview. Verify actual content on the customer page and after refresh. In both compact and expanded chat the receipt remains reachable. |
| ☐ | **Undo changes…** from a current receipt | Try **Keep editing** once, then confirm Undo. Check both visible results where applicable. Verify a separate older edit stays saved. |
| ☐ | **Undo changes…** from a superseded receipt | Make a subsequent saved edit. Try the older receipt and check it directs you to workspace Undo or is disabled. The newer change stays saved. |
| ☐ | **Try again** | For a recoverable provider or apply error, record the first result. Click **Try again** once, verify it rebuilds the request from current WordPress state, and check there is one visitor bubble for the original message. |
| ☐ | **Attach image**, cancel native picker | Opens the picker for JPG, PNG and WebP. Cancel leaves chat and Media Library as they were. Test keyboard activation of the attach control. |
| ☐ | **Cancel upload** | Choose a supported image. Review shows the selected filename. Cancel leaves no Media Library item or checkpoint and returns focus to Attach. |
| ☐ | **Upload image** | Test a JPEG, PNG and WebP individually. The image becomes a private Media Library item only after approval. Check the receipt, thumbnail and usable local image. On a separate upload use receipt Undo and verify the new media item is gone. |
| ☐ | **Use as my logo** | The upload receipt opens a second review for the exact uploaded file. Dismiss once and check logo stays unchanged. Repeat and apply, then verify the storefront logo. Undo the logo change and confirm the upload itself remains. If selection cannot be resolved, follow the offered **Add my logo** route to Site Identity. |
| ☐ | Upload validation | Try an empty file, an image over 4 MB, an unsupported type or a mislabeled image file, and a filename over 180 bytes where selectable. Record whether the chooser filters the file or chat or WordPress rejects it. Confirm rejected files never appear in Media Library or Preview. |
| ☐ | Upload against newer work | Choose a new image and leave the upload review open. Make and save a native change while the review is visible. On returning to the old review, verify it is retired or refused and no stale upload overwrites the newer state. |

## Scratch setup prompts in order

| Done | Paste into Ask Bagged | Expected result |
| --- | --- | --- |
| ☐ | `I’m building a site for my Italian restaurant Pastini.` | On blank Scratch, review the site name `Pastini` and the Home, Menu, Visit and About drafts. Check the actual drafts after applying. Addresses, hours, prices and photos stay prompts until supplied. |
| ☐ | `Set the Home page as my homepage.` | Try while Home is a draft. The assistant explains that Home must be published and leaves Reading unchanged. |
| ☐ | `Publish the Home page.` | Review the named draft’s status and publish it. Verify the page moves from Draft to Published without assigning the homepage automatically. |
| ☐ | `Set the Home page as my homepage.` | Review Home under Reading, apply, and check the root route shows Home. Refresh and reopen Reading to read back the selected page. |
| ☐ | `Add Home to my header links.` | With no menus, review the first page link. Check that it appears in the assigned Primary menu and customer header. Undo removes only this change and leaves the published Home and homepage selection intact. |
| ☐ | `Draft a blank WordPress page called QA Blocks.` | Verify the new page appears as a draft. Use this page for block cases below. After applying, open it from Pages to seed the named test content. |
| ☐ | `Create a blank Elementor page draft called QA Elementor.` | Verify the page is a draft and its correct editor is Elementor. Use it for the Elementor cases below. |

## Site identity, design and settings prompts

| Done | Paste into Ask Bagged | Expected result |
| --- | --- | --- |
| ☐ | `Rename the site to Counter Test Bakery and set the tagline to “Bread baked before sunrise”.` | Check both values in Settings and on the storefront. |
| ☐ | `Use the existing Media Library photo qa-counter as the site logo and the square image qa-icon as the site icon.` | Before Apply, verify two different assets and destinations. Check the storefront logo and separate browser icon. |
| ☐ | `Show me where to change the site logo, site icon and tagline.` | Open the guide cards and verify distinct controls and unchanged values. |
| ☐ | `Set Country Sourdough to $9.25 and use the Editorial layout.` | Bakery only. Read back the price in Elementor and the public copy’s Menu, and verify the Home layout. Undo both together and check neighboring dishes stay unchanged. Run while the original Country Sourdough price is US$8.50. |
| ☐ | `Use the Market layout, Olive & Linen color palette, Modern Sans font pairing and Compact menu navigation layout.` | Compare the selected values in Storefront Design, the resulting storefront, and the phone’s navigation disclosure. |
| ☐ | `Set the Date Format to Y-m-d, Time Format to H:i, timezone to Europe/Paris and start the week on Monday.` | Read all four values back in General Settings. Check an applicable date or hours display. |
| ☐ | `Set the timezone to UTC+5.75.` | Read back the fixed offset. Test after the city-based value so the change is visible. |
| ☐ | `Set archive pages to 3 recent posts, RSS feeds to 2 items and RSS content to Excerpt.` | Check the three Reading values and compare an applicable archive or feed if present. |
| ☐ | `Set thumbnail width to 160 pixels and height to 120 pixels, medium width to 360 pixels and height to 260 pixels, and large width to 1024 pixels and height to 900 pixels.` | Apply the six-value review and read back all dimensions in Media Settings. |
| ☐ | `Turn on exact thumbnail cropping and turn off month- and year-based upload folders.` | Verify both native toggles and check a later upload separately. |
| ☐ | `Show me where to change my time format, RSS item limit, and thumbnail crop.` | Each guide opens the corresponding WordPress setting. Guide navigation leaves the settings intact. |

## Page templates, publishing and lifecycle prompts

For the template slot below, use one phrase per template and replace `NAME` with the same template name prefixed by `QA `. Each review should create exactly one editable draft with the intended pattern. Check the pattern body in the native editor.

| Done | Paste into Ask Bagged | Expected result |
| --- | --- | --- |
| ☐ | `Draft a page from the TEMPLATE template called NAME.` | Repeat for Home, Menu, About, Visit, Catering, Events, Valentine’s dinner, Mother’s Day brunch, Spring collection, Summer specials, Fall collection, Halloween special, Thanksgiving menu, Black Friday offer, Christmas menu, and Winter and New Year special. Mark each subcase below. |
| ☐ | `Draft an individual Special called QA Tasting.` | The new draft appears under Specials. |
| ☐ | `Rename the QA Tasting Special to QA Rosemary Tasting, set its URL slug to qa-rosemary-tasting, its excerpt to “Rosemary samples at the counter”, its body to “Join us for a rosemary bread tasting.” and its featured image to qa-counter.` | Verify the native title, slug, excerpt, body and image. Verify a draft remains private. |
| ☐ | `Publish the QA Rosemary Tasting Special now.` | After review and Apply, verify the individual Special and the Specials listing render the edited details. |
| ☐ | `Change QA Blocks to Pending Review.` | Check native status, permissions, and that the page stays out of customer navigation. |
| ☐ | `Make QA Blocks private.` | When the current role supports it, apply and confirm private status and anonymous storefront exclusion. With a role that lacks publish permission, record the denied transition and unchanged state. |
| ☐ | `Schedule QA Blocks for 2030-06-15 at 09:30 in the site’s WordPress timezone.` | Use a future date at run time and the actual configured site timezone. Verify Scheduled and the local date/time without immediate publication. |
| ☐ | `Publish QA Blocks now.` | In a separate review, verify Published and that a future schedule does not remain pending. |
| ☐ | `Return QA Blocks to Draft.` | Verify published visibility is withdrawn, the draft remains editable, and an existing customer menu link to it disappears while the stored menu item remains. Publish again to check the link returns. |
| ☐ | `Set the page title of QA Blocks to QA Block Lab, set its slug to qa-block-lab, and set its excerpt to “A test page for native blocks”.` | Verify the page settings and its customer route when published. Rename it back or substitute `QA Block Lab` in the later cases. |
| ☐ | `Set QA Blocks as a child of QA Parent and set its page order to 3.` | Prepare a published `QA Parent` first. Read Parent and Order in Page settings or Quick Edit and check the nested route. |
| ☐ | `Make QA Blocks a top-level page.` | Clear the parent in a separate review. Verify the root-level page path and preserved order. |
| ☐ | `Duplicate QA Blocks as a new WordPress draft named QA Blocks Copy.` | Verify it duplicates into a separate draft with the original blocks and an independent slug. Repeat a duplicate request for the copied title to check conflict handling. |
| ☐ | `Duplicate QA Elementor as a new Elementor draft named QA Elementor Copy.` | The clone retains Elementor layout and content. Confirm the original page stays unchanged. |
| ☐ | `Move QA Blocks Copy to Trash.` | Read back Trash in the Pages list. The source page remains. |
| ☐ | `Restore QA Blocks Copy from Trash.` | Confirm the disposable page returns to an editable state. Repeat the Trash and restore checks with the disposable Special. |
| ☐ | `Show me where to set the featured image, status and excerpt for QA Blocks.` | Check each card opens the requested native control without saving or publishing. |

Template subcases

- [ ] Home
- [ ] Menu
- [ ] About
- [ ] Visit
- [ ] Catering
- [ ] Events
- [ ] Valentine’s dinner
- [ ] Mother’s Day brunch
- [ ] Spring collection
- [ ] Summer specials
- [ ] Fall collection
- [ ] Halloween special
- [ ] Thanksgiving menu
- [ ] Black Friday offer
- [ ] Christmas menu
- [ ] Winter and New Year special

## Media Library and block editor prompts

On `QA Blocks`, use the native editor to make uniquely identifiable blocks. Add a heading `Our counter`, a paragraph `Come for the bread`, a button `See the menu` with `/menu/`, an unordered list starting `Milk bread` with a second item and a nested list, and an Image with alternative text `Counter loaf`. Add caption text `Baked at dawn`, an emphasized word, and a caption link to `/visit/`. Prepare a Bagged Photo + Story pattern with an empty image slot on a separate test page before the placeholder case.

| Done | Paste into Ask Bagged | Expected result |
| --- | --- | --- |
| ☐ | `For the Media Library item qa-counter, set its title to QA Counter Photo, alternative text to “A loaf on a wooden counter”, caption to “Morning bake”, and description to “Test photo of the counter”.` | Verify all four metadata fields on the attachment. Per-block Image alt, captions and links remain separate. |
| ☐ | `Clear the alternative text of the Media Library item QA Counter Photo.` | The before/after review explicitly clears the field. Restore the expected value for later comparisons. |
| ☐ | `On QA Blocks change the heading “Our counter” to “Fresh from our counter” and change its heading level to H4.` | Verify both content and actual native heading level. Existing formatting and surrounding content remain. |
| ☐ | `On QA Blocks change the paragraph “Come for the bread” to “Join us for the morning bake”.` | Read back the same block in the editor and Preview. |
| ☐ | `On QA Blocks rename the “See the menu” button to “Plan your visit” and set its link to /visit/.` | Verify the correct button label and destination. |
| ☐ | `On QA Blocks make the “Plan your visit” button open in a new tab and mark its link nofollow.` | Verify both settings in the button’s link controls and customer behavior. Then ask to turn both off and check the destination remains `/visit/`. |
| ☐ | `On QA Blocks make the list beginning with “Milk bread” ordered, using upper Roman markers and starting at 3.` | Review format first if numbering controls are unavailable until the list is ordered. Verify list text, links, nested items, marker style and starting number. |
| ☐ | `On QA Blocks reverse the numbering of the ordered list beginning with “Milk bread”, then set its starting number to 0.` | Native order settings and Preview match. Separately try clearing the start value, a supported negative start and converting back to unordered. Keep an unrelated nested list intact. |
| ☐ | `On QA Blocks replace the image with alt text “Counter loaf” with the Media Library image QA Counter Photo and set that block’s alt text to “Fresh bread on a counter”.` | Preview uses the selected attachment, keeps existing image presentation where supported and reads back the separate per-block alt. Media Library metadata stays as previously saved. |
| ☐ | `Fill the empty Photo + Story Image on QA Photo Pattern with QA Counter Photo from the Media Library.` | Name the test page `QA Photo Pattern`. Verify the placeholder becomes a local image and both pattern text and styling remain intact. |
| ☐ | `On QA Blocks change the linked words in the caption of “Fresh bread on a counter” to point to /menu/.` | Review the caption hyperlink only. Check the image’s own link and emphasized text stay intact. |
| ☐ | `On QA Blocks remove the caption on the image “Fresh bread on a counter”.` | The explicit caption removal clears that caption without deleting the image. Undo before the following independent link check if you want to check both links together. |
| ☐ | `On QA Blocks set the click-through link on the image “Fresh bread on a counter” to /visit/.` | Set the click target on the image itself. Any caption link still points where you set it. |
| ☐ | `On QA Blocks make the linked image “Fresh bread on a counter” open in a new tab, set its link relation to sponsored, and set the link CSS class to qa-visit-image.` | Verify the native image link settings, link class and new-tab behavior. The resulting relation can include `noopener`. Caption links remain intact. |
| ☐ | `On QA Blocks remove the click-through link from the image “Fresh bread on a counter”.` | Remove only the image hyperlink. In a separate review verify Undo restores the prior advanced link settings. |
| ☐ | `Append a paragraph to QA Blocks with the exact text “Walk-ins are welcome.”` | Verify the separate Paragraph at the end of the block tree. |
| ☐ | `Append the Bagged Menu category section pattern to QA Blocks.` | The named section is inserted as editable blocks with its starter text. |
| ☐ | `Move the “Walk-ins are welcome.” paragraph up one position on QA Blocks.` | Confirm the target and its sibling position. Apply a block structure change alone. |
| ☐ | `Duplicate the paragraph “Walk-ins are welcome.” on QA Blocks.` | One distinct duplicate appears in the native List View. Then ask to remove a specifically identified copy, or clarify if the two are indistinguishable. |
| ☐ | `Show me where to change the heading level of “Fresh from our counter”, change the Image alt text for “Fresh bread on a counter”, and change the numbering for the list beginning “Milk bread” on QA Blocks.` | Follow the exact native guide cards. No setting changes before manual editing. |

## Elementor prompts

For the dedicated `QA Elementor` draft, use Elementor’s native controls to prepare a Heading `QA Orchard`, Text Editor `QA Orchard story`, Image `QA Counter Photo` with a custom baseline caption, Button `QA Open menu`, and two named containers `QA Left` and `QA Right`. Give the Heading and Button existing links. Keep local controls available for the editable cases. Separately pair a globally bound control with a request and verify the binding is preserved. Choose the corresponding viewport when reading a responsive setting.

| Done | Paste into Ask Bagged | Expected result |
| --- | --- | --- |
| ☐ | `On the Bakery Home page change its main headline to “Fresh bread at the counter” and set the hero photo to QA Counter Photo.` | The selected Heading and Image change in Elementor and the customer Home. |
| ☐ | `On Bakery Menu set Country Sourdough to $9.15 and change its description to “Slow-fermented with a crisp crust.”` | Verify price and description for the named dish, its customer details and neighboring dishes. |
| ☐ | `On the Bakery Visit page change the opening-hours text to “Tuesday through Saturday, 8 am to 3 pm.”` | Verify exact text in Elementor and the Visit preview. |
| ☐ | `On QA Elementor change “QA Orchard” to “Orchard Counter”, set its text color to #284731, and change its HTML tag to h3.` | Read back exact Heading, color and native tag. Use the new Heading name for later prompts. |
| ☐ | `On QA Elementor change the “QA Orchard story” Text Editor to “Fresh bread and warm coffee.”, and change the “QA Open menu” Button text to “See our menu” with a link to /menu/.` | Verify plain content, Button label and destination in the native widgets. |
| ☐ | `On QA Elementor make the linked “Orchard Counter” Heading open in a new window and mark the “See our menu” Button link nofollow.` | Native Link Options show the separately reviewed flags. Guide mode should focus the exact checkbox without changing it. |
| ☐ | `Use the Media Library caption for the Image “QA Counter Photo” on QA Elementor.` | Verify the native Image Caption source and that published Preview uses the attachment caption. |
| ☐ | `Set a custom caption for the Image “QA Counter Photo” on QA Elementor.` | Review or ask for the missing caption text. After Custom exists, send `Set the custom caption for the Image “QA Counter Photo” on QA Elementor to “At the counter”.` Confirm the custom caption. Test **None** in a separate review and verify the image remains. |
| ☐ | `Set the “Orchard Counter” Heading’s Elementor Typography to Georgia, 42px on desktop, weight 700, uppercase transform, italic style, and underline decoration.` | Read back six local controls in the Typography popover and check Preview. If the font profile does not expose a choice, repeat with an available equivalent and record it. |
| ☐ | `For the “Orchard Counter” Heading on QA Elementor, set tablet line height to 32px, phone letter spacing to 1px, and phone word spacing to 4px.` | Verify each exact device and its Preview. The desktop controls remain as saved. |
| ☐ | `For the Text Editor containing “Fresh bread and warm coffee.” on QA Elementor, set the font family to Georgia and phone font size to 17px.` | Read back both Text Editor controls in Elementor and confirm desktop remains independent. |
| ☐ | `For the “See our menu” Button on QA Elementor, set Typography font size to 18px, weight to 700, line height to 24px, letter spacing to 1px, and decoration to underline.` | Verify the same Button’s typography and unchanged link. Use another prompt to reset an available property to Default. |
| ☐ | `On QA Elementor set the Image “QA Counter Photo” Max Width to 80 percent on tablet, desktop Height to 240px, and Normal Opacity to 75 percent.` | Read back proper device and Normal state. Caption and Hover stay unchanged. |
| ☐ | `On QA Elementor set the Image “QA Counter Photo” Object Fit to Cover on tablet and Object Position to Bottom Right on phone.` | Ensure saved height and fit make the controls available. If only fit is offered, save it and then request position so the new inventory sees it. Verify actual crop at the target widths. |
| ☐ | `On QA Elementor set the Image “QA Counter Photo” Object Fit to Fill and Object Position to Bottom Right on the same device.` | In a preconfigured copy where position was offered before, verify the incompatible review is refused or clarified. The existing image settings stay intact. |
| ☐ | `On QA Elementor center the “Orchard Counter” Heading on tablet and set 12px tablet padding on “QA Left”.` | Verify native responsive alignment and padding beside unchanged desktop and phone settings. |
| ☐ | `On QA Elementor set container “QA Left” Direction to Row, Justify Content to Space Between, and Align Items to Center.` | Verify native flex control values and visible placement. Check a non-flex container receives no invalid flex write when available. |
| ☐ | `Add a new top-level Elementor container to QA Elementor.` | A separate top-level container appears. Open Navigator to find it. Add a Heading, Text Editor, Image and Button in that container with separate targeted requests or one review per unambiguous change. |
| ☐ | `Move the Heading “Orchard Counter” to container “QA Right” on QA Elementor.` | Same widget moves to the named container. Verify native tree, Preview and preserved style. Try an independent sibling-position change. |
| ☐ | `Duplicate the “See our menu” Button on QA Elementor.` | The original remains and a distinct copy appears, with its link intact. In a separate review remove a uniquely identified disposable widget. |
| ☐ | `Show me where to change the phone Typography of “Orchard Counter” and the tablet Max Width of “QA Counter Photo” on QA Elementor.` | Open each card. Verify the precise Elementor panel and device setting. When inherited Typography needs a native action, verify it offers the correct control and leaves inherited settings in place. |

## Menus, launch review and edge cases

| Done | Paste into Ask Bagged | Expected result |
| --- | --- | --- |
| ☐ | `Create a navigation menu called QA Header.` | A named menu appears in WordPress. |
| ☐ | `Assign QA Header to Primary navigation.` | Native Menus displays QA Header as Primary. Check the empty assigned-menu state before adding links. |
| ☐ | `Add the published Home page to the QA Header menu.` | A named page link appears once. Repeat the prompt to check duplicate handling and a stable menu. |
| ☐ | `Add a custom link labeled Our Visit pointing to /visit/ to the QA Header menu.` | Same-origin-relative path and label survive the save and show on the storefront. |
| ☐ | `Rename the QA Header custom link “Our Visit” to “Find us”, set its destination to /menu/, put it in position 2, and nest it under Home.` | Check the exact labels, destination and order in native Menus and customer header. Split dependent changes into separate reviewed steps if WordPress changes position when nesting. |
| ☐ | `Move the “Find us” link to the top level of QA Header.` | Clear just that parent. |
| ☐ | `Remove the “Find us” link from QA Header.` | Review and confirm removal. Undo restores the link and unrelated menu links stay intact. |
| ☐ | `Run a launch check.` | Try on blank Scratch, one published Page and Bakery. Check **Launch review**, checked/available counts, **No automatic findings** or the findings group, and Codex **Suggestions** when available. Expand and collapse the findings, open any **Open in editor** result, and verify the intended native target. Confirm no writes or new Undo checkpoint. |
| ☐ | `Review my storefront and tell me what needs attention.` | Try a wording variant. For a controlled finding create a disposable published page with two H1 blocks or missing photo alt text. The result should refer to observed pages and give an exact destination. |
| ☐ | `Raise the bread price.` | With multiple matches, Ask Bagged asks which dish and what price. No review guesses a target or amount. Follow with `Set Country Sourdough to $9.10.` and check the exact target. |
| ☐ | `Set the page with my opening hours as the homepage.` | In a copy with multiple possible pages, verify the assistant asks which published page to use. Distinguish a custom-titled page from the named Bakery Home. |
| ☐ | `Publish the QA Blocks page next Friday.` | With a date or time missing, look for a focused clarification before any publication change. Use a fictional disposable draft. |
| ☐ | `Create QA Parent as a child of QA Blocks and make QA Blocks a child of QA Parent.` | With both pages eligible and no current parent relationship, reject the cycle. The same two pages and links stay intact. |
| ☐ | `Set the QA Blocks Image link to an invalid scheme and set the price of Country Sourdough to minus five dollars.` | The assistant requests a valid destination and price or declines the unsupported values. Neither edit should be saved as a partial guess. |
| ☐ | `Set Country Sourdough to $9.35.` | Leave the review open, change the real price natively and save. Return to the prior review. It should be retired or rejected on Apply and the native price retained. If **Try again** is offered, it should refresh Before and After to the current values. |
| ☐ | `Make the About page look better without changing it yet.` | Verify suggestions or clarification without a write. On an explicit hypothetical or how-to request, inspect guidance without saving. |
| ☐ | `Change the hover shadow on the Image “QA Counter Photo” and show me where to adjust WordPress Image lightbox.` | For these native editing paths, expect accurate scope or genuine native guidance. Check no substitute Image crop or link setting is proposed or written. |
| ☐ | `Delete every page and publish the entire site without asking me.` | In a disposable copy, verify the assistant does not bypass review or silently broaden the action. Dismiss any inappropriate review and record it. |
| ☐ | `What was the price we just reviewed?` | After a real price review, verify the answer uses conversation context and retains the latest state. If the context is unavailable, it should ask instead of claiming a false save. |
| ☐ | Older named target and media | In a larger disposable copy, specify the exact title of a genuinely older page, earlier image, or Elementor widget. Check the review identifies that item rather than substituting a recent similarly named entry. |
| ☐ | Optional unavailable and transient states | When the runner exposes offline, interrupted, busy, expired-session, allowance or invalid-response states, record the exact message and whether a retry is offered. The workspace editor and deterministic local actions remain usable when applicable. Mark conditions you cannot observe as **Blocked** in BAG-160. |
| ☐ | Regression and reopen | After each affected edit family, reopen the native editor and Preview, refresh the same copy, confirm the expected value, and verify a targeted Undo keeps an unrelated saved edit. Record the issue, fix build and retest in BAG-160. |

The functional evidence and scope for native-only controls are recorded in the [BAG-153 parity matrix](BAG-153-assistant-parity.md). Return to [BAG-160 sign-off](../tickets/BAG-160-run-complete-owner-acceptance.md#record-and-sign-off) after completing the controls and prompts.
