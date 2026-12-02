# BAG-165 · Test Scratch to a bakery site with Ask Bagged

**Status** Two browser journeys reached five published pages. Six product findings were fixed and retested. WordPress editor entry and readback passed. Direct native saves, activation of an Inspect target, and live Elementor remain open for browser acceptance. Live local Codex, desktop and phone-width checks, default port `46235`. Builds on [BAG-161](BAG-161-guide-site-setup-from-tour.md), [BAG-153](BAG-153-verify-assistant-editor-parity.md), and [BAG-160](BAG-160-run-complete-owner-acceptance.md).

## Acceptance

- Run the Scratch journey twice from a fresh copy in the Codex in-app browser. Use an invented bakery, real starter templates and repository sample images. Exercise actual assistant replies, review and Apply, and native edits reached from the guide. Compare each saved change against the correct customer page in Preview.
- Cover name and tagline, logo and browser icon, Home, Menu, Visit and About content, publishing, homepage and header links, storefront design, Inspect, seasonal content and launch review. Check WordPress and Elementor handoffs where the site uses them. Keep draft and publish states explicit.
- At each milestone, record the prompt, reply or review, user effort, action labels, and result. Look for two or three helpful answers or next actions grounded in current state. Check that Inspect opens the right editor and that phone-width chat controls remain usable. Keep temporary screenshots under `.local/bag165-qa/`.
- Reproduce each defect, record a linked fix ticket, fix and rerun the failed checkpoint, then continue the journey. Repeat on a clean copy before calling the flow verified. One bounded retry per failure, followed by a genuinely different verification method if needed. Record the actual gate if full evidence is unavailable.

## Checkpoints

| Pass | Verified | Current check | Next |
| --- | --- | --- | --- |
| 1 | Five published pages. Site identity, square browser icon, logo, prices and copy, Editorial layout, header links and seasonal page verified in Preview. | Closed the first pass at launch review. Native block handoff opened the named paragraph. Nested input and selection could not be completed by the in-app browser automation. | Start a new Scratch after the launch-check and picker fixes |
| 2 | Fresh Northstar Scratch through all six guide steps and five published routes. Responsive review and corrective verification passed. | Native WordPress and Elementor offline regressions passed. The browser could read embedded native editors, but could not enter text or activate their controls. | The remaining hands-on checks are recorded below. |

## First pass findings

| Ticket | Evidence and retest |
| --- | --- |
| [BAG-166](BAG-166-advance-after-business-name-review.md) | The new live reply asked for name approval first. Apply advanced to Logo and browser icon. The header and footer showed the new name. Screenshots `02` and `04`. |
| [BAG-167](BAG-167-update-setup-shortcuts-after-drafting.md) | After reload, the four saved drafts offered **Review my pages** and **Add dishes and prices**. Using the latter produced an exact Menu review, followed by correct prices in Preview. The later publication shortcut reviewed all four draft statuses. Screenshots `09`, `10`, `12`, `13` and `35`. |
| [BAG-168](BAG-168-report-starter-copy-in-launch-check.md) | Original launch review said **No automatic findings** with visible starter copy. The clean run reported starter instructions on three exact pages and acknowledged all three real header links. Screenshots `27` and `53`. |
| [BAG-169](BAG-169-distinguish-unassigned-homepage-preview.md) | Preview offered two published choices named **Home** before the homepage was assigned. Pass 2 showed **Site root (homepage not set)** alongside the real published Home, then the configured Home and **See my homepage** after Apply. Screenshots `45`–`47`. |
| [BAG-171](BAG-171-offer-contextual-clarification-replies.md) | Follow-up on the recorded clarification. Live Codex offered **Keep Editorial** and **Use Market**. The latter filled the composer. Sending it opened a separate change review. Dismissed the review. |

The first start used live Turnstile. Reopening after a server restart required manual verification, so subsequent browser checks used local test admission with the same live Codex provider and real WordPress runtime. The guided name, four drafts, two menu items, Visit and About copy, homepage and header links, design and seasonal publication used real Codex responses. The final Preview still had some visible starter copy, so the first site was a workflow proof and needed a content pass before launch.

### Pass 1 interaction record

| Milestone | Chat, approval and Preview readback | UX finding |
| --- | --- | --- |
| Tour and identity | **Finish tour** sent one starter message. The bare reply `Juniper Bakehouse` produced a name-only review. Applied and verified header and footer. Retested with `Juniper Bakehouse & Coffee`, with the corrected approval copy, before and after values, and automatic step transition. | The first response and the chips disagreed about what came next. Fixed in BAG-166. |
| Media | Attached repo sourdough photo. Approved upload, then separately approved `Use as my logo`. Header showed the new image. Asked for the same rectangular image as icon and a tagline. Codex held both changes and explained the 512 × 512 requirement. Uploaded a square QA icon and approved it alongside the exact tagline and Olive & Linen palette. Customer Preview contained the sourdough logo, square icon variants, tagline, and olive palette. | The separate upload and logo reviews were clear. The contextual reply correctly distinguished logo and browser icon. |
| Core draft pages | Asked for Home, Menu, Visit and About. Codex asked whether to use `Slow-fermented bread and fresh espresso` as the heading. Confirming produced four exact draft operations. Opened all four customers' draft routes and read the headings. | The initial receipt pointed generically to Preview and repeated the draft suggestion. BAG-167 changes both. |
| Menu | Used **Add dishes and prices**. Reviewed and applied Country Sourdough at US$9.50 and Butter Croissant at US$4.25. Codex named the remaining description placeholders. Reviewed the new short and long descriptions and confirmed the customer text. | Before and after text made otherwise similar paragraph cards distinguishable. The two paragraph cards use the same generic label. |
| Native and Inspect | `How do I use Inspect?` explained selecting a highlighted element and opened Inspect on the Menu draft. Saw the correct description highlight. A separate read-only guide named the exact paragraph, and **Open in editor** opened that Menu block canvas. | Nested pointer, key and clipboard actions failed in the in-app driver, including a fractional-iframe error. This prevented a manual save proof and an Inspect selection proof. |
| Visit and About | Reviewed and saved four paragraphs, including `18 Juniper Lane, Riverton.` and the weekend bread-stall story. Both exact values appeared in the relevant draft previews. | The cards were clear with author copy shown in full. |
| Publication and route assignment | **Review publishing pages** showed four exact status changes and warned about remaining placeholders. After Apply, all four were published. Reviewed homepage plus Menu link together, then added Visit and About. Preview showed the expected root headline and the three links. | The unassigned root and real Home shared a label until assignment. BAG-169 differentiates them. |
| Style and season | Applied Editorial without changing Olive & Linen. Checked the customer body classes and layout. Created `Winter at Juniper` separately as a Christmas draft. Dismissed a publish-only review after Codex pointed out placeholders. Then reviewed four copy changes plus publication. The published page displayed the bun price and holiday hours. | The assistant's warning helped prevent a premature publish. The design step now offers **Try Inspect**. |
| Launch | Checked five published pages. Existing header links were visible in Preview. The report missed the Home starter instructions and provided only the body-link sample. | BAG-168 adds deterministic starter-copy findings and separate header and body observations. |

### Pass 2 interaction record

The second copy began as a blank Scratch site named `Your business`, with no prior site content or chat transcript. Built through the same guide as **Northstar Bread & Coffee** on the watched frontend and WordPress packages `b1712351cf9e8bff` and `de411bacdde24d12`.

| Milestone | Evidence |
| --- | --- |
| Name and branding | Natural bare name, review before Apply, and automatic branding transition verified at 390 × 760. Separate croissant logo and square icon assets, new tagline, and Editorial layout were applied together and read back in the customer page. `31` and `32`. |
| Core drafts | A precise request created four unpublished templates. The receipt pointed to **Draft pages**. Suggestions changed to **Review my pages** and **Add dishes and prices**. `35`. |
| First hero image | [BAG-170](BAG-170-support-the-empty-scratch-home-hero.md) was found on the clean pass. The original combined request held all changes because the empty hero field was missing. After rebuilding and restoring the same copy, the exact request returned a three-change review. The saved Home showed the decoded uploaded photo and both new paragraphs. `43`. |
| Menu and business details | Verified two dishes, both prices and descriptions, then exact Visit address, hours, and About copy. `39` and `41`. |
| Publish and connect | Verified four separate status changes, disambiguated root and Home before assignment, then verified the actual Home heading, Menu, Visit and About links, Editorial layout and Olive & Linen palette. `45` and `47`. |
| Seasonal content | Created the Christmas menu draft, checked the draft route, then applied four copy updates and explicit publication. The published preview showed the bun at US$5.25 and the holiday hours. `50` and `52`. |
| Launch | Five of five pages scanned. The report offered specific edit cards for remaining About, Menu and Visit starter copy. Codex explicitly confirmed all three header links and prioritized actual cleanup. `53`. |
| Native editing | Read WordPress General Settings and confirmed the exact existing title and tagline after the assistant edits. The in-app driver could not press **Skip tour** inside the nested native settings dialog. Earlier Inspect pointer and keyboard attempts could see the correct highlighted target but failed to activate it. `13` and `55`. |

## Validation and follow-through

### Fresh beginner follow-up

In build `929a43f37ef933f7`, two launches from the existing browser tab stalled in WordPress Playground preparation and recovered without overwriting the saved Bakery. Closing that test tab and starting Scratch in a clean Codex in-app tab opened a new blank copy. The visitor finished the tour, asked what to do first, typed only `Riverlight Bread & Coffee`, approved the name, and deferred the logo. The assistant asked for a short brief and prepared a single unpublished Home. [BAG-177](BAG-177-distinguish-draft-home-from-the-site-root.md) resolved the ambiguity between that draft and the unassigned root. On build `c5ec04764b2dc4bb`, the corrected guidance opened the real draft, two distinct approvals published and assigned only Home, and the customer root showed the requested headline. Evidence `fresh-24` through `fresh-31` in `.local/bag172-qa/`.

- All 18 assistant tests passed. The WordPress regression `node tools/verify-editor.mjs scratch --assistant-image-replacement` passed for the real shipped Home pattern, media replacement, and checkpoint restore. The Elementor regression `node tools/verify-editor.mjs scratch --assistant-elementor-image-style` passed for image size, Object Fit, Object Position, opacity, responsive output, and checkpoint recovery. The updated reply schema was exercised in live Codex and unit tests.
- The starter instructions identified by launch review are copy the fictional owner would finish before a public launch. The workflow verified that Bagged finds the remaining work. It did not certify either QA bakery as ready to publish publicly.
- Browser coverage includes desktop and a 390 × 760 emulated viewport. The next hands-on acceptance checks are activating a highlighted Inspect target, saving a native WordPress edit, and doing the corresponding edit and readback through Elementor in the browser. Neither an open editor nor an offline test substitutes for that interaction.
- Temporary screenshots and the synthetic icon are in `.local/bag165-qa/`. Normal live-admission Codex mode was restored on `127.0.0.1:46235` at build `de411bacdde24d12`.

### Remaining hands-on checks

1. In the disposable Scratch site, open **Menu** in Preview. Use **Try Inspect**, select the short Country Sourdough description, confirm WordPress focuses that paragraph, change it, and save. Return to Preview and verify the exact new text.
2. In a disposable sample Bakery copy, use Inspect on the Menu price for Country Sourdough and verify it opens the matching Elementor field. Change the price and save. Return to Preview and check the price and dish details at Full and Phone widths.
3. On a physical phone, repeat one review and Apply from the guide. Check that its confirmation, shortcuts, and composer remain operable with the keyboard open and after dismissal.
