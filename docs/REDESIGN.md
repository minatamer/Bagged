# Bagged restaurant builder redesign

Bagged gives a restaurant owner a working WordPress site to make their own. Begin with the fictional Bakery, change the menu or the story, then see the result on the customer site. A portfolio reviewer should understand that journey from the first screen and experience it without creating an account.

[Product overview](REDESIGN.html) · [Design lessons from the portfolio](DESIGN_LESSONS.md) · [Design critique and benchmarks](REDESIGN_RESEARCH.md) · [Storefront layout research](STOREFRONT_DESIGN_RESEARCH.md) · [Original blueprint](WORDPRESS_DEMO.md)

## Current experience and user feedback

The original preview starts at the Bakery home. Its cream and burgundy palette, conventional serif headings, plain category links and static text rows create little hierarchy or interaction. The food photos read well, but the small crop and conservative layout give them limited impact. The Bagged wordmark is plain text. The walkthrough surfaces a checklist before it surfaces the workshop. On a phone, the first thing it asks visitors to do is move to a computer. Someone arriving from the portfolio has to infer that they are looking at a site builder and guess where to begin.

The owner asked for an eye-catching product landing, a real dashboard-led demo, a stronger restaurant design, responsive interactive menus, and page and navigation control. A browser-local copy should let visitors try their own photos and business story. Their existing constraints remain a fictional Bakery example with no invented business branding, prices in USD, and a simple Cloud Run release behind the existing Cloudflare/Turnstile setup.

## Three surfaces

| Audience | Route | Job |
| --- | --- | --- |
| Portfolio visitor or restaurant owner | / | Understand the offer and try a tiny menu edit in a live hero. Choose Open the demo or view the finished Bakery. |
| Demo editor | /demo/ | Edit the fictional Bakery or open a blank WordPress site. Take the optional tour, use native WordPress controls, preview the customer site, and save one copy in this browser. |
| Bakery customer | /demo/sample/ and its subpages | Discover the food, browse the menu by category, view Specials, read the story and plan a visit. This is the seeded public export. |

## The visitor journey

1. Open the landing and see an order-ticket-inspired editor next to the resulting customer menu. A real, labeled input changes the displayed price immediately. A compact change animation points at the exact customer-facing result. A food photograph and familiar menu layout make the context apparent even before interaction.
2. Open the dashboard. Start or resume one private WordPress copy. The dashboard keeps a stable workspace and useful progress feedback while WordPress boots. A failure offers retry and, where available, a temporary Playground fallback. The welcome view fits a phone and gives every visitor the same starting action.
3. Choose an entry point and make one successful change. The Bakery offers a guided menu edit with a real customer Menu, editable photos, the About story, and Specials. A blank copy starts without published business pages or sample content, and the tour points to the native controls for the business name, first page, homepage, navigation, and preview. Either visitor can use the full WordPress dashboard or revisit the tour later.
4. See the changed page in the same instance. Return to editing without a new startup. The public Bakery is always the original sample. Native WordPress remains the source of truth for these edits and for the custom navigation.
5. Save the current copy to the browser when ready. A visible status confirms successful storage or identifies a quota/private-mode failure while the current session remains usable. On reload, a saved compatible copy can be resumed. Reset confirms that it clears the local copy and returns to the seed.

## Product and visual system

### Bagged

Build an identity around a folded takeaway bag with a handle, a confident blue/ink key color and a warm paper base. Pair strong, compact display type with a highly legible interface sans. Borrow the language of restaurant order tickets for the hero proof, then carry the mark, interface tokens and control styles into the workspace. Use the photography to show the type of site the visitor can make. Keep the pitch short, with one primary action and a secondary Bakery link. A proof strip and short workflow after the hero should earn their place by showing a real edit, source of truth, or customer page.

### Bakery

Keep the simple Bakery name. Use warm cream, tomato/rust and dark text, with big editorial headings, cropped food photographs, and clear printed-menu rules. Compose the home around one decisive image. Give the Menu a sticky, compact category rail, visible prices and a clear active category. Desktop gets richer spatial composition while small screens keep the menu helpful and readable. Use restrained hover, section and preview transitions to acknowledge actions and show where a change landed. Preserve strong focus states and provide equivalent touch and keyboard behavior.

### WordPress content

| Content | Native owner surface |
| --- | --- |
| Home, Menu and Visit | Native Elementor widgets from the current authoring baseline. |
| About | WordPress blocks for origin, craft, a replaceable photo and a Visit link. The visitor can edit the text, image and title. |
| Specials | Continue using real WordPress creation, drafts, publication, featured images, archive and detail pages. |
| Storefront design | Three homepage layouts, with independently selectable palette, font pairing and header composition. The guide and Appearance → Customize use the same WordPress settings. |
| Custom page and navigation | Create a Home, Catering or Events draft from a prepared block pattern and edit it in WordPress Pages. Set Home in Settings → Reading. Add, label and arrange published pages in Appearance → Menus. |
| Images | Use WordPress attachments. Accept a bounded, useful set of photo formats and keep the upload inside Playground. Replaceable starter images and native Media remain available. |

Restaurant booking, checkout, payment, delivery tracking, email, AI, account sync and a hosted admin are outside this release. The curated local static export remains intentional. Browser-authored custom pages appear on that browser's site.

## Architecture and failure handling

- Keep the release on the existing Node HTTP server and Cloud Run container. Package the landing, seeded WordPress export and editor with one receipt. Map sample links to the Bakery namespace during packaging and keep temporary WordPress links scoped by Playground. Maintain known legacy customer URLs as redirects where needed.
- Reuse release-pinned WordPress, Elementor, the WordPress theme and the existing Start proof. Maintain exact-origin, action, timeout and concurrency checks. Keep landing and assets public and scope the editor's frame permissions and response headers to the editor.
- Guided writes use validated, finite operations on native content in the isolated runtime. Keep user values as data, use stable field identifiers, serialize conflicting actions, and render user text as text. Show previews from the same WordPress instance. Keep the browser flow functional when third-party storage is restricted.
- Prefer a first-party IndexedDB snapshot with a release version, one copy and a hard size budget. Use the pinned Playground import/export helpers and verify route and attachment URL remapping across scopes. Save explicitly after native edits. Keep any previous saved copy until a replacement succeeds. If restoration fails, provide a fresh-copy path and a clear reset. Do not add a server persistence endpoint.
- Package the existing food photography with the minimum set needed by each entry point. Serve fonts and artwork locally. Keep progress tied to real runtime milestones and provide separate empty, error, retry and successful save states.

## Acceptance

Validate in the Codex browser across a phone, a laptop and a desktop. Check the hero, click/touch/keyboard menu navigation, custom page navigation, native deep links, and customer pages both before and after an edit. Prove that a guided USD change and a custom image survive reload when saved, that reset returns to the seed, and that a separate browser context sees the untouched seed. Cover startup cancel/retry, storage failure, special archive empty state, long menu names and genuine HTTP 404. Check the file manifest, startup guard and local container. Capture portfolio images after the new experience is verified.

The front-page concept, typography, palette and examples are provisional design decisions based on the owner's feedback. A visual walkthrough and recorded test results will support review.
