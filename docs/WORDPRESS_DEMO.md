# Bagged — product, engineering and learning blueprint

The [restaurant builder redesign](REDESIGN.md) updates the product entry, workspace, Bakery design and browser persistence described below. Earlier implementation and verification records remain as the baseline for the redesign.

The current workspace opens at `/demo` for both WordPress starters and browser recovery. The public Bakery lives at `/demo/sample/`. The [device review](tickets/BAG-032-responsive-review.md) records the phone, tablet and laptop checks for these surfaces.

The guided Scratch and Bakery walkthroughs, local quality and defensive reviews, and the isolated Linux preflight are recorded in the current handoff. The remaining local acceptance work is the owner’s manual pass and any fixes or retests it reveals. Approval for hosted deployment and public GitHub publication is separate. The sections below preserve the original implementation plan. [BAG-160 owner checklist](tickets/BAG-160-run-complete-owner-acceptance.md) · [BAG-180 preflight](tickets/BAG-180-prepare-local-release-and-public-handoff.md)

**Project brand:** Bagged. **Product:** a reusable WordPress site for independent food businesses. **Fictional example:** a bakery business with a plain **Bakery** label. **Sample currency:** USD only. **Repository:** `Bagged`. **Intended domain:** `trybagged.com` (registration pending). **Original planning revision:** 21 November 2026, Africa/Cairo.

**Current scope:** a food-business starter with a phone-friendly menu, visit details and seasonal specials. The fictional bakery is the public example. The owner's portfolio case study explains WordPress and Elementor Free and links to a separate desktop editing demo.

**Owner workflow:** the owner directs the local Codex desktop agent. Codex performs implementation, configuration, authoring, checks and packaging through repository files, local commands, official Elementor MCP and the Codex in-app browser. Runbook instructions are addressed to the agent; ordinary development must not be handed back as manual clicking, coding or terminal homework for the owner. Necessary OS consent, private account authorization and personal design decisions remain explicit exceptions.

**Companion:** [PM overview](WORDPRESS_DEMO.html). This Markdown owns product behavior, engineering decisions and setup. Keep the shorter overview aligned with it.

> The public website introduces a fictional bakery and helps customers plan a visit. From the portfolio case study, open a personal editing copy and try changing the menu or publishing a special.

## 01. The idea and the portfolio promise

### Start here: the plan in plain English

**Bagged** is a reusable WordPress website for food businesses that need a simple site quickly. A bakery, café or restaurant can start from the existing pages, replace the photos and food and drink menu, and keep visit details and seasonal announcements current. The public example is a fictional bakery business. Its header and page titles use **Bakery** as a plain label. The example's menu prices are all in USD.

1. **Customers browse a finished bakery site.** They can read the menu on a phone, find example opening hours and visit information, and see what's seasonal.
2. **Portfolio visitors can try the owner workflow.** From the separate portfolio case study, desktop visitors open a temporary WordPress copy, update a menu item or the Home layout in Elementor Free, and publish a special. [S62](https://elementor.com/help/requirements/)
3. **A café or restaurant can start from the same structure.** Replace example groups with coffee and lunch or starters and mains, update the visit details, and review the result. The developer installs and releases the adapted site. The browser demo lets visitors try the same editing controls.
4. **You direct the build through local Codex.** WordPress Studio runs the local site, Elementor supplies editable page layouts, and Codex uses the official Elementor MCP alongside files, commands and the in-app browser. Visitors edit directly through WordPress and Elementor.

### How many pages will there be?

**The bakery starts with 7 customer pages.** Home introduces the bakery, Menu shows what it serves, Specials lists announcements, and Visit shows the story, hours and location. The Specials list opens **3 individual announcements**, each with its own page.

The bakery also has one custom **404 page** for broken links. The **editor guide** is on the portfolio side. It launches the personal copy, where the **WordPress dashboard** (`/wp-admin/`) opens as one admin area with its own editing and settings screens. The bakery’s seven ordinary pages are the entire customer navigation and content scope at launch.

**What can the dashboard change?** Open **Pages → Edit with Elementor** to change the Home heading, the food menu and USD prices, or the hours and location on Visit. Use **Specials** to draft and publish announcements, **Media** to upload photos, and **Appearance** to change the site title and navigation links. Publishing a new special adds a detail page and a card on the Specials list in that copy. The shared header and footer layouts and special page templates are built into the theme. See sections 08 and 12 for the route list and editing controls. [S57](https://wordpress.org/documentation/article/administration-screens/)

### The bakery and the reusable offer

The fictional bakery makes small batches of sourdough, pastries and simple lunch items. Its customers want to know what is on the counter, when they can stop by and what is new this week. The public site answers those questions through **Home, Menu, Specials and Visit**. The business story lives on Visit alongside practical details. Real food businesses commonly organize these details around menu sections and a visit page. The examples informed the information architecture. All sample content is original. [S69](https://www.tartine.nyc/menus) [S70](https://cafe-tartine.com/en/visit/)

Here, a **quick website** means a reviewed starter that a developer can adapt using the existing page bodies, menu sections and templates. The business owner can make routine changes afterward. The case study links to the bakery and a separate editing guide. The café and restaurant adaptations are verification examples using separate disposable copies. The service model is one WordPress site per business.

### Bagged brand and domain

**Bagged** is the owner-selected brand for the reusable starter, its repository, the portfolio case study and the portfolio editor guide. The name evokes a takeout order that is packed and ready. The public bakery and its preview inside the editor use generic bakery wording and the same customer-facing design.

`trybagged.com` is the intended Cloudflare Registrar domain for the Bagged demo. The static bakery is planned for the home page on Google Cloud Run. The portfolio case study links directly to the separate `/editor/` guide. The naming research recorded a quote of US$11.17 for registration and US$11.17/year for renewal on 21 November 2026. Registration, DNS and pricing at purchase are pending. [Bagged naming decision](references/naming/FOOD_SITE_NAMING_RESEARCH.md)

The [Bagged naming decision](references/naming/FOOD_SITE_NAMING_RESEARCH.md) records the choice and earlier research.

The Bagged portfolio case study shows a real WordPress and Elementor workflow with a food business a client can recognize. It links to **View the bakery site** and **Try the editor**. The first opens the customer website. The second opens the portfolio guide and, on desktop, a personal editing copy. A real business launch uses that business’s approved copy, hours, prices and links.

### Customer-facing design and copy

The bakery speaks to customers about the food, specials and visiting. Use actions such as **View menu**, **See specials** and **Plan a visit**. Carry the plain bakery label, customer wording and visual style through the navigation, footer, mobile menu, error and loading states, page titles, descriptions, accessible labels and social previews. Put a short disclosure in the footer. **Fictional bakery. Hours and location are illustrative.**

WordPress, Elementor, Codex, dashboard access, technology credits and editing instructions belong to the portfolio case study, its editing guide, the real admin and the developer documentation. Remove platform credits and editor links from the bakery theme and checked export. The storefront preview inside the personal copy uses the same bakery design. Keep the editing controls in the surrounding guide and suppress the admin toolbar on customer page previews where supported while keeping the real dashboard available.

## 02. What is real, what is free and what is being demonstrated

WordPress is the CMS: it supplies content storage, users, permissions and its administration interface. Elementor is a plugin adding a visual editor. Studio is the local runtime. Codex is the development agent operating those tools. MCP is one authorized tool connection used by that agent; it is not the website or a visitor feature. [S57](https://wordpress.org/documentation/article/administration-screens/) [S61](https://elementor.com/help/get-started-with-the-elementor-plugin/) [S49](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)

| Topic | Fact or boundary | Decision for this demo |
| --- | --- | --- |
| No database | Editable WordPress needs storage; Studio and Playground can use SQLite. | Persistent local SQLite for development; temporary browser-local SQLite for visitor sandboxes; no hosted DB service. |
| No visitor auth flow | WordPress still has real users and permissions. | Automatically log into a synthetic sandbox account; no visitor signup/password entry. |
| Existing dashboard | WordPress supplies Pages, Media, site settings and publishing controls. | Register a Specials content type in a small plugin. |
| Elementor editing | Free supports visual page composition; vendor editing support is desktop-only. | Build native Page elements; make the public site responsive and show honest phone/tablet guidance. |
| Local versus Pro | Local installation does not unlock paid features. | No Pro plugin/license selected; custom theme supplies non-Pro site structure. |
| Codex ownership | Files, commands, MCP and in-app-browser interaction can all serve one local build. | The agent performs routine work end to end; MCP coverage is tested rather than assumed. |
| Public publication | A static export is a separate artifact. | Publishing in a sandbox affects its own copy, never the shared public preview. |
| Free development | Studio local sites/CLI are free; optional AI and hosting have separate terms. | Use the existing Codex plan; no Studio AI or Elementor AI subscription. |
| Static limitations | PHP endpoints, ordinary forms, search and checkout do not become live services in exported HTML. | Ship readable bakery content and working customer navigation. The portfolio guide launches editing separately. |

Sources: [Studio pricing](https://wordpress.studio/pricing/), [Playground temporary storage](https://developer.wordpress.org/playground/developers/apis/query-api/), [Simply Static](https://github.com/Simply-Static/simply-static), [Elementor localhost licensing](https://elementor.com/help/i-use-elementor-with-a-localhost-can-the-license-be-transferred-to-the-real-server/).

The original pasted conversation's historical Upwork jobs/rates were not linked and remain unverified. The source register supports platform claims, not hiring statistics. The implementation remains a plan until the exact local/editor/export/sandbox combination passes its gates.

## 03. Scope, roles and boundaries

| Perspective | Goal | Surface |
| --- | --- | --- |
| Customer | See what is served, what is new and when to visit. | Public Home, Menu, Specials and Visit. |
| Owner or portfolio evaluator | Change page content and menu groups, then publish a special. | Personal WordPress and Elementor sandbox and its preview. |
| Developer, Mina | Direct the local build and learn how a site can be handed to a business. | Codex desktop app, source, local site and review evidence. |
| Development agent | Assemble, customize, verify and release a standalone site from the starter. | Repository, Studio/WP-CLI, official Elementor MCP and in-app browser. |

**V1 includes** a responsive fictional bakery example, an editable USD text menu with three groups and twelve items, a Visit page with example hours, seasonal announcements, reusable native Elementor components and core WordPress site title and navigation controls. Three Elementor Free Pages and a small theme and plugin supply the site. The portfolio links to the guided desktop sandbox. The starter includes a customization checklist and proves adaptation with a café and a restaurant scenario.

**Scope exclusions** include online ordering, reservations, payments, inventory, POS integrations, customer accounts, shared visitor changes, enquiry delivery, real-time opening or stock status, multiple locations, a business-type picker, one-click site generation, shared tenant administration, runtime AI, custom dashboard software and a custom page builder. Menus with extensive filters, item synchronizations, scheduled pricing or many locations need a separate scope.

## 04. Locked planning defaults and evidence status

| ID | Default | Purpose |
| --- | --- | --- |
| D01 | Real WordPress and Elementor Free. | Demonstrate platform use and native editable layouts. |
| D02 | Reusable food-business site with a complete fictional bakery. | Fit small restaurants, cafés and bakeries with a manageable menu and one location. |
| D03 | Home, Menu and Visit are Elementor Pages. | Main content, a text menu and practical visit details stay owner-editable. |
| D04 | Specials is a plugin-registered content type with native fields. | Demonstrate draft, publication and retirement with reusable archive/detail templates. |
| D05 | Lightweight classic PHP theme. | Supply header/footer and Special archive/detail templates without Pro Theme Builder. |
| D06 | Studio runs locally outside OneDrive. | Persistent PHP/SQLite environment with normal file and CLI access. |
| D07 | Local Codex agent owns the whole development workflow. | No routine manual developer work assigned to the owner. |
| D08 | Official Elementor MCP is a required local authoring path. | Prove native Free page creation and same-page editing. |
| D09 | Files, CLI and in-app-browser automation complement MCP. | Cover supported work without promising universal MCP control. |
| D10 | Static bakery site plus a portfolio-linked editing guide and temporary Playground. | Keep bakery browsing customer-focused and launch genuine editing from the portfolio. |
| D11 | Editable USD-only text prices, with ordering, reservations, payment and ACF outside V1. | Keep the starter focused on publishing and maintenance. |
| D12 | One public Google Cloud Run service, with Cloudflare Registrar and DNS for `trybagged.com`. | Serve the static bakery and the separate guide from one release. Keep WordPress and its database off the host. |
| D13 | Source, Elementor exports and content fixtures are release inputs. | Reproduce database-backed page changes, not only theme files. |
| D14 | A managed Cloudflare Turnstile widget gates hosted editor Start. | Verify it through one same-origin endpoint. Keep bakery browsing open and use the existing temporary browser runtime. |
| D15 | Elementor editing on desktop; phone/tablet browsing and guidance. | Match the vendor's device support rather than promise a mobile page builder. |
| D16 | Bagged is the project brand and GitHub repository name. `trybagged.com` is the intended domain. | Use Bagged in the portfolio and developer materials. Use a text-only **Bakery** label on the fictional storefront. |

All product choices are current defaults. A researched feature is not an integration pass. Section 30 defines the seven early gates; section 36 preserves the detailed MCP setup and capability proof.

## 05. The public customer journey

1. **Arrive at Home (`/`).** The header uses the plain **Bakery** label. The opening section says what it serves and shows **View menu** as the primary action with **Plan a visit** alongside it. Keep the label and these actions within the first phone and laptop viewport. Optional photos can load after the text and links.
2. **Choose what to eat (`/menu/`).** Jump to Bread, Pastries, or Lunch and coffee. Read each item's name, description and example USD price when supplied. The starting menu has twelve entries, and a row with no price remains readable. Photos add context.
3. **Check what's seasonal (`/specials/`).** Open an announcement for its story and then follow Menu or Visit. If none are published, the archive shows a clear empty message and a **View menu** link.
4. **Plan a visit (`/visit/`).** Read the bakery story, example address and regular opening hours. This page also owns any temporary notice. Mark the location and hours as fictional sample details.
5. **Recover from a stale link.** A missing page or a retired special returns a bakery-styled HTTP 404 with links to Home, Menu and Visit. Normal pages retain shared customer navigation and a footer that links to Visit.

On phones, a disclosed menu gives access to all four main pages. The Home actions, text menu and Visit details must work with images disabled or slow. Use the same bakery wording and styles for navigation, empty states and the 404. [S68](https://www.w3.org/WAI/WCAG21/Understanding/images-of-text.html)

## 06. The main demo: genuine WordPress and Elementor editing

### Start a personal copy

1. The case study's **Try the editor** link opens the separate `/editor/` guide. It explains the three tasks, where edits will appear and when they expire. The case study's **View the bakery site** link opens the public bakery directly.
2. On a phone or tablet, the guide shows desktop editing guidance and a copyable guide URL. It leaves the public bakery available to browse. On desktop, **Start** begins the launch. Loading the guide itself leaves WordPress and the verification widget idle.
3. As soon as **Start** is pressed, show that verification is in progress in the guide's reserved frame. Load Turnstile and allow for any required interaction. On acceptance, boot Playground and prepare the selected release's theme, plugin, Elementor and bakery content. Show the current stage only when the guide can observe it. Use measured progress when available and a branded indeterminate treatment otherwise.
4. Once the essential site and seed are usable, replace the preparation state with the real WordPress dashboard and a synthetic auto-login. Announce readiness once and move focus to the guide's next relevant control. Start opens one temporary copy. Its editable Home, Menu and Visit pages and three published Specials start from the same content as the bakery release.

### Edit, save and see the result

| Task | Visitor input and save action | Visible result in the active copy |
| --- | --- | --- |
| **A. Add a menu item** | In **Pages → Menu → Edit with Elementor**, duplicate the Citrus Morning Bun row. Rename it **Cardamom Morning Bun**, enter a short description and an editable USD price such as **US$4.50**, and save the published Menu page using Elementor's native control. | Open Menu in the copy and read the new name, description and USD price under Pastries. The menu grows from twelve to thirteen rows. |
| **B. Change Home** | In **Pages → Home → Edit with Elementor**, change the headline to **Something warm from the oven**, choose the included alternate hero photo and move Bakery favourites above the seasonal callout. Save the published Home page. | Open Home in the copy and check the new headline, photo and section order. |
| **C. Publish a Special** | In **Specials → Add New**, enter **Friday focaccia**, set a featured image, add body text in the block editor and save a draft. Check the archive before using **Publish**. | The draft is absent from the archive. Publishing adds the fourth card and its detail page. Moving it back to draft removes it from the archive. |

The guide offers **View site** and **Dashboard** controls for the active copy. Visitors can switch between the site and admin and see saved changes without starting over. The optional Visit exercise changes Saturday's closing time in Elementor and checks the saved hours on Visit. The exercises are independent. Use supported saved-state checks where available and otherwise ask the visitor to confirm the rendered result. Elementor's responsive preview is part of its desktop editor. [S62](https://elementor.com/help/requirements/)

### Reset the walkthrough

**Reset** asks before discarding edits. Dismissing the confirmation leaves the active copy intact. Confirming retires the copy and returns focus to **Start** after cleanup. The next Start verifies access on the hosted guide and recreates the reviewed seed. The visitor sees the original headline, photo, section order, twelve menu items, opening hours and three specials. The public bakery continues to serve the reviewed release.

## 07. Recovery, interruption and reset journeys

| Situation | Expected behavior |
| --- | --- |
| Verification is expired, unavailable or unsuccessful | Show a readable explanation with **Retry** and **View the bakery site**. Request a fresh challenge on retry. Playground stays idle. |
| Visitor cancels while verification, boot or seeding is pending | Retire the attempt, stop supported work, remove its frame and listeners, and return keyboard focus to **Start**. Ignore late results. |
| Download, plugin setup or seeding fails | Replace pending feedback with a distinct failure state. Give a short, safe explanation of the stage, **Retry** for a fresh attempt, and **View the bakery site**. Reveal the dashboard only after required setup passes. |
| The guide page refreshes or closes | The temporary copy ends. On refresh, show **Start** again and explain that the next copy begins with the original sample. |
| A WordPress page reloads within the running sandbox | Keep the same instance and its saved content. Use standard WordPress and Elementor behavior for any unsaved changes. |
| Two visitors or independent sessions open it | Copies remain isolated; neither changes the public preview. |
| Embedding is blocked | After Start verifies, offer a top-level Playground link and a bakery link. Say that the fallback opens a fresh copy from the same release. Agent testing stays inside the Codex in-app browser. |
| Image fails | Preserve reserved geometry, useful alternative text/caption and a designed failure surface. |
| The current copy is reset | Show feedback as soon as reset begins, clean up once and return to **Start**. The next launch restores the seed. |
| Elementor fails while native WordPress still works | Explain which editor is unavailable and leave the real dashboard and saved copy available. Retrying the editor inside that copy preserves its saved work. |

Use explicitly temporary storage. Verify the difference between reloading a page inside an active copy and refreshing the guide itself. Keep the branded panel stable through verification, partial setup and failure, and use concise status announcements. See [loading and recovery behavior](#22-loading-partial-content-errors-and-empty-states). [S07](https://developer.wordpress.org/playground/developers/apis/query-api/) [S33](https://developer.wordpress.org/playground/handbook/quick-start-guide/)

During feasibility, prove the embedded editor, clean reset and top-level fallback. Establish which exercises can be checked through supported APIs and which need the visitor to read the preview. The [product decisions](#product-decisions) define the public label and pricing for both copies.

## 08. Pages, routes and content hierarchy

The starting bakery has **4 main customer pages + 3 special detail pages = 7 customer pages**. The custom 404 is an additional error page. Every published special adds one detail page. The public count reflects the most recent static release, and the personal copy has its own count after editing.

| Route | WordPress owner | Content and actions |
| --- | --- | --- |
| / | Home Page, Elementor Free | Bakery label, hero, short introduction, selected food imagery, bakery favourites, seasonal callout and Menu/Visit links. Highlights use descriptions and links, with menu prices maintained on Menu. |
| /menu/ | Menu Page, Elementor Free | Text menu with anchor links to each group, descriptions and optional display prices. Optional short availability note. |
| /specials/ | food_special archive, classic theme | Published announcements, newest first, with a Menu link when empty. |
| /specials/{slug}/ | Special record and theme detail template | Title, excerpt, image, native block content, publication date and links to Menu and Visit. |
| /visit/ | Visit Page, Elementor Free | Sample story, weekly hours, example location, temporary notice when needed, service format and contact/directions fields that can be enabled with approved business details. |
| /404.html | Exported recovery page | Bakery-styled links back to Home, Menu and Visit. |

| Separate surface | Where it opens | Purpose |
| --- | --- | --- |
| Editor guide (`/editor/`) | Linked from the portfolio case study. | Desktop Start, three guided tasks, preview, reset and recovery. Phones and tablets get a shareable desktop link. |
| WordPress dashboard (`/wp-admin/`) | Inside the editor’s temporary instance or the owner’s local WordPress site. | Opens the real Pages, Specials, Media and Appearance screens. Selecting Start on desktop signs the portfolio visitor into the sample account in their personal copy. |

Use `food_special` with the `specials` archive and rewrite, `show_in_rest`, and title, editor, excerpt, thumbnail and revision support. Put it in the plugin so the records survive theme changes. Reserve `/specials/` for the archive. Seed the header and footer with native navigation links. On the sample release, the footer links to Visit for current hours and location instead of maintaining a second schedule. [S11](https://developer.wordpress.org/plugins/post-types/registering-custom-post-types/) [S67](https://developer.wordpress.org/reference/functions/register_post_type/)

Menu groups and rows are editable native Elementor elements. Give each group a heading, linked anchor and item rows with the name and price paired above the description. Keep the description next to its item in reading order. Let the name wrap and give prices their own line when space is tight. An item with no price or photo should still look finished. When duplicating a group, assign a new anchor and update its navigation link. Keep the top-level Menu route easy to find. In the bakery example, show an explicitly fictional location and example hours. When adapting for a real business, verify its address, hours, phone and directions URL before exposing live links. [S66](https://elementor.com/help/reusing-containers/) [S68](https://www.w3.org/WAI/WCAG21/Understanding/images-of-text.html)

## 09. Main user stories and observable acceptance

| ID | User story | Acceptance |
| --- | --- | --- |
| US01 | I can identify the bakery and find what I need. | Home identifies the business and exposes Menu and Visit before optional images load. |
| US02 | I can read the food and drink menu on my phone. | Twelve seed items and optional plain-text USD prices in three groups. Anchors and a long item name work at narrow widths. |
| US03 | I can plan a visit and recognize the bakery example. | Visit shows example hours and location. The text-only Bakery label, customer wording and visual style are consistent across pages. |
| US04 | From the portfolio, I can try the owner’s editor without signup. | The portfolio guide starts real WordPress with a synthetic logged-in user. |
| US05 | I can update a menu in Elementor Free. | Duplicate and edit an item with native controls, publish it and find the thirteenth row as text. |
| US06 | I can customize the look and layout. | Change Home headline and image, move a section and verify the preview in the same copy. |
| US07 | I can publish a special using WordPress. | Friday focaccia is absent while draft and then appears as the fourth published special with a detail route. |
| US08 | I switch between dashboard and site. | The same runtime and saved changes survive navigation. |
| US09 | I can start over. | Confirm reset, return to Start, and verify the next copy shows the sample headline, media, layout, twelve menu rows, original hours and three special records. |
| US10 | I recover from a startup failure. | A real failed resource/seed operation has readable error, Retry and public-site fallback. |
| US11 | My edits remain private to my copy. | Independent instances differ without changing each other or the static site. |
| US12 | I can browse the bakery on a phone and use desktop editing with a keyboard. | Check the bakery on a phone and the portfolio guide’s desktop notice separately. Check desktop task controls and the editor with a keyboard. |
| US13 | As developer, I build through local Codex. | The agent performs setup, page authoring, source changes, verification and packaging; handoffs list genuine consent/access blockers only. |
| US14 | Codex genuinely authors Elementor pages. | Official MCP creates a native Free page, then changes that same page with read-back and actual canvas verification. |
| US15 | My source can reproduce database-backed edits. | Reviewed layouts/kit/media/content exports recreate the intended local and sandbox site. |
| US16 | I understand Free versus Pro. | All required tasks pass without paid controls; custom theme work is identified separately from Elementor Theme Builder. |
| US17 | I can restore a local site. | A rehearsed full backup restores the known menu, Visit information, special count and usable editor. |
| US18 | The released preview matches its sandbox. | Content/release identity and starting pages/assets match, with visitor mutations isolated. |
| US19 | I can judge honest portfolio claims. | Case study maps real platform work to evidence and labels untested Pro/WooCommerce/production operations. |
| US20 | I can adapt this starter for a café. | A disposable café copy uses new visuals, menu groups, opening hours and a special through existing controls. |
| US21 | I can adapt this starter for a restaurant. | A disposable restaurant copy uses dinner content, has tested long menu items and can omit the Specials links and sample entries. |
| US22 | I can update practical details and retire a special. | Change Saturday hours and check Visit. Move one special back to draft and verify that the WordPress archive reflects the change. |

Acceptance is observable behavior. A mock dashboard, an upgrade-locked task, imported whole-page HTML or a connected badge without tool calls does not satisfy the editing proof.

## 10. Functions and ownership

| Function | Owner | Implementation boundary |
| --- | --- | --- |
| Pages, media, accounts, drafts and revisions | WordPress core | Standard dashboard and editors. |
| Home, Menu and Visit page bodies | Elementor Free | Use native heading, text, image, button and layout elements in the tested editor mode. |
| Menu editing and formatting | Elementor Free | Duplicate, move, rename or delete named groups and rows. Optional price is display text. Group links are ordinary anchors. |
| Visit, hours and contact details | Visit Page | Edit visible text, weekly hours and approved links in Elementor. Temporary notices are edited and removed by the owner. |
| Special announcements | Minimal food-site-core plugin and WordPress | Use regular drafts, publication, media and revisions. Move expired announcements back to draft and republish/export as appropriate. |
| Shell and special templates | food-site classic theme | Shared header/footer, archive/detail templates, responsive navigation and accessibility. |
| Site title, optional logo and navigation | WordPress Site Identity and registered theme menus | Change the label and links through core controls. Structural shell edits use theme code. |
| Source, seeding and release | Local Codex tools | Sync owned code, reconstruct from reviewed content exports, package a static site and its matching sandbox. |
| Sandbox lifecycle | Portfolio-side guide | One runtime per session with readiness, cancellation, retry, reset and cleanup. |

Keep `food-site-core` small. The special type uses native fields and blocks. Theme templates run the normal WordPress loop and hooks for Elementor documents. WordPress owns the data. The menu stays in Elementor for this site size, with no separate synchronized catalog, pricing engine or field framework. [S11](https://developer.wordpress.org/plugins/post-types/registering-custom-post-types/) [S42](https://developer.wordpress.org/themes/classic-themes/basics/template-files/)

## 11. Content model, fixture defaults and storage

| Content | Fields and working storage | Release input |
| --- | --- | --- |
| Home, Menu and Visit | Slugs and Elementor document data in WordPress. | Sanitized page exports, stable keys and a WordPress settings manifest. |
| Food menu | Named group, group anchor, item name, optional description and optional USD price. Native Elementor groups and rows in the Menu document. | The reviewed Menu export. Keep prices as editable display strings such as **US$4.50**. |
| Visit details | Sample address, weekly hours, optional temporary notice, short service notes and approved contact links. Elementor content in Visit. | The reviewed Visit export. Keep hours and notices here as the primary information. |
| Special | Stable fixture key, slug, title, excerpt, featured image and native block body. Database record of type `food_special`. | Allow-listed content fixtures and media mapping. |
| Site presentation | WP title, menu assignments, Elementor globals and neutral theme shell CSS. The fictional bakery supplies a text label. | WP settings, Elementor kit and versioned theme and token files. |
| Media | Photo/font assets, alternative text, licensing records and WordPress references. | Redistributable fixture assets with references remapped during import. |
| Connections and release identity | Private developer MCP configuration and separate public receipt of source/content versions and hashes. | Keep private configuration local. Distribute only public release metadata. |

**Home seed.** The initial headline is **Fresh bread, close to home.** Home includes the bakery introduction, Bakery favourites, a seasonal callout linking to Specials, and a Visit call to action. The season callout links to the archive and uses evergreen text so publishing a special need not also edit Home.

**Menu seed.** Use a small complete menu for which all names, descriptions and prices are editable. The initial groups are **Bread**, **Pastries** and **Lunch and coffee**. Fill each with four items. Use synthetic prices in USD throughout the bakery, editing exercises and reuse checks. Show them consistently as editable text such as **US$4.50**.

| Group | Four seed items |
| --- | --- |
| Bread | Country Sourdough, Seeded Rye, Olive Loaf, Rosemary Focaccia |
| Pastries | Butter Croissant, Citrus Morning Bun, Almond Croissant, Pear Danish |
| Lunch and coffee | Tomato Focaccia Sandwich, Soup of the Day, Filter Coffee, Iced Latte |

**Visit seed.** Example hours are Tuesday to Friday 7 am to 3 pm, Saturday and Sunday 8 am to 2 pm, and Monday closed. The location and hours are visibly example content. The bakery story explains counter service and takeaway. Use a blank or removed temporary notice by default, and avoid links or forms that suggest people can place a real order or contact the sample business.

| Stable key | Title and slug | Fictional content |
| --- | --- | --- |
| special-01 | Pear and almond weekend / pear-and-almond-weekend | A weekend pastry counter feature with a photo and short text. |
| special-02 | The autumn loaf / the-autumn-loaf | A featured seasonal bread and how it is served. |
| special-03 | Saturday tasting table / saturday-tasting-table | A small in-store tasting announcement. |

Seed the three published specials with known relative dates and deterministic order. Keep validity language editorial so the fixed sample cannot appear to offer a real event or live availability. Provide an alternate hero photograph and a focaccia photo for the walkthrough. **Friday focaccia** begins absent and is the visitor-created fourth record.

Use stable fixture keys, explicit slugs and reference remapping across installations. Ordinary startup leaves the database intact. Explicit seeding upserts owned records and shows the reviewer changes before replacing edited fixture content. A repeat seed preserves unrelated records and creates no duplicates. Codex promotes accepted Elementor, WordPress and media edits into reviewed exports because theme files alone cannot reproduce the database-backed site. Full local backups stay private.

## 12. Dashboard, modularity and the customization contract

The owner starts in the standard WordPress dashboard. Each section below leads to the controls for a different part of the site. [S57](https://wordpress.org/documentation/article/administration-screens/) [S58](https://learn.wordpress.org/lesson/custom-post-types/)

| Start here | What you can change | What happens on the site |
| --- | --- | --- |
| **Pages → Home → Edit with Elementor** | Headline, introduction, photos, buttons and section order. | The homepage shows the new content and layout after saving. |
| **Pages → Menu → Edit with Elementor** | Food and drink groups, item names, descriptions and display prices. Duplicate, remove or move a row. | The published text menu reflects the changes. After renaming a group, check its jump link. |
| **Pages → Visit → Edit with Elementor** | Story, opening hours, location, contact details and temporary notices. | Customers find the updated information on Visit. The owner removes expired notices. |
| **Elementor Site Settings** | Shared colors and type used by the editable Elementor content. | The new styles apply where the pages use those shared settings. |
| **Specials** | Draft, publish, revise or retire an announcement with text and a featured photo. | A published item gets an individual page and appears on the Specials list. Moving it to draft removes it from the WordPress list. |
| **Media** | Upload files, set alternative text and pick photos for use on pages and specials. | Photos appear where an editor selects them. Verify image descriptions and crops in context. |
| **Appearance** | Site title, optional logo through Site Identity and links through the theme’s menus. | Changes the label and links in the shared header and footer. The bakery example uses its plain text label. The theme defines their layout. |

Codex handles changes to the shared header and footer layout, the structure of Specials cards and detail pages, and new functionality through the theme and plugin. The 404 follows the bakery's visual style. The editor guide ships with the separate portfolio demo. [S42](https://developer.wordpress.org/themes/classic-themes/basics/template-files/)

**Example.** To change Saturday’s opening hours, open **Pages → Visit → Edit with Elementor**, edit the hours and save. The visitor sees the updated hours in that personal copy. Updating the shared portfolio site takes a fresh static export and deploy from the developer’s WordPress site.

### Adapt a fresh copy for another business

1. Create a fresh standalone WordPress site with the starter. Import the reviewed layout kit and starter content into the intended environment. Keep the original bakery fixture set available for the portfolio sandbox.
2. Replace the sample label, imagery and page copy. Use **Café** and **Restaurant** as the plain text labels for the two verification copies. Set the intended language, keep sample prices in USD, and check the theme shell and Elementor defaults. Update any business links and footer disclosure appropriate to the target.
3. Reuse the Home introduction, Menu group and item, Visit hours and optional notice layouts. Rename and rebuild groups in the Menu document. Remove unused rows, images, prices or calls to action and verify group links after renaming. Review duplicated fields before publication. [S66](https://elementor.com/help/reusing-containers/)
4. Set one verified location and weekly hours. If Specials is useful, replace bakery announcements with the new business's own stories. If it is omitted, remove promotional links, filter the starter records from the deployed copy and test the resulting navigation and empty archive. Retain sample disclosures on test variants.
5. Preview the site on phone and desktop, verify the links and confirm an owner can still edit the page bodies and publish an announcement. Hand over the approved content and repeatable release instructions. A live WordPress installation publishes to its own site. The portfolio's public static copy updates via export and redeploy from the developer's source.

For a practical handoff, request the business's display title, any logo it already uses, food photos and alternative text, menu groups and items, USD prices if shown, location, opening hours, service format, contact and directions links, and any opening announcement. The resulting site should have its own title, imagery, menu, hours and visitor-facing links. Search the rendered adaptation and release inputs for leftover bakery copy or example fixtures. Record time spent on setup separately from time spent on content collection and review.

| Verification copy | Example substitution | What proves reuse |
| --- | --- | --- |
| Café | Coffee, pastries and light lunch, early counter hours and a featured seasonal drink. | Update the label and imagery, rename groups, update Visit and publish one special using the existing controls. |
| Restaurant | Starters, mains and desserts, dinner hours and a seasonal dish. | Reshape a larger (but still one-page) menu with longer names, use the same templates, verify phone layout and demonstrate optional Specials removal from navigation. |

These disposable copies verify that both scenarios use the existing controls and reusable theme structure for ordinary content changes. If basic content changes require source edits, fix the ownership boundary and document any remaining developer configuration. The owner can skip optional photos and prices while keeping rows aligned and readable. Measure setup time during implementation.

## 13. Architecture: local development and two visitor experiences

```text
Mina -> Codex desktop app (local project / local executor)
          +-> files and local commands -> theme/plugin/fixtures + Studio
          +-> official Elementor MCP --> the SAME running local WP site
          +-> in-app browser ----------> its real admin/editor/site
                                            |
                              PHP + persistent local SQLite
                                   /                  \
                          frozen static export     guide + demo packages
                                  |                       |
                         bakery website            portfolio case study
                           Cloud Run at /            -> Cloud Run at /editor/
                           customer pages only       -> Turnstile at Start
                                                     -> opt-in Playground
                                                     -> real admin/editor
```

The bakery uses the static export. The portfolio case study links separately to the bakery and the guide. One Cloud Run service serves the two packages at `/` and `/editor/`. The guide owns its layout, assets and launch controls. After Start and verification, Playground boots and downloads the runtime and reviewed seed. Bakery pages never load the guide, Turnstile or Playground. [S06](https://developer.wordpress.org/playground/handbook/web-instance/)

The shared inputs are the reviewed Home, Menu and Visit layouts, WordPress settings and published Specials, and licensed media from the local Studio site. Codex freezes that revision into two release packages.

| Output | How it uses the reviewed revision | What people receive |
| --- | --- | --- |
| `dist/bakery/` | Simply Static exports the rendered customer pages and their assets. | The published bakery, including text menu, Visit and the published Specials. |
| `dist/portfolio-demo/` | The guide and Blueprint package sanitized Elementor exports, WordPress settings, content fixtures, and remapped media. | A fresh editable copy with the same starting state. Menu changes and new publications remain inside that temporary instance. |

The developer's persistent Studio site is the authoring source. Visitors receive clean copies from the reviewed release and use WordPress/Elementor directly. They need neither Codex, an AI account, an MCP connection nor our developer credentials. Their edits do not require API inference or a shared application server. After the static files and demo resources are deployed, the developer's PC, Studio and Codex app do not need to stay running for visitors. Public hosting and the runtime downloads must remain available.

A remotely hosted client WordPress site could separately authorize its own MCP connection for the developer's Codex app. That is a different target with real permissions and deployment consequences. The Cloud Run release has no PHP, WordPress admin or MCP endpoint. A visitor's browser-only Playground is not automatically reachable by desktop MCP.

WordPress supplies authoring in the local runtime and sandbox. A small HTTP server in one container can serve the two verified outputs and verify Start. The first release needs no frontend framework, separate backend, cloud database, bucket, worker, queue or persistent volume. A release freezes one reviewed content/layout revision for export and seed. For a public update, Codex changes the persistent local source, verifies it, packages both outputs and releases the new revision after authorization. Sandbox Publish affects only the copy.

## 14. Repository layout and source of truth

The **Bagged** GitHub repository has a local checkout at **C:/Users/minat/Work/Bagged**, outside OneDrive. Its `docs/` directory holds this plan, its HTML companion, the merged build lessons and their references. The tree below shows how the implementation is expected to grow around those documents.

```text
Bagged/
  README.md / AGENTS.md              # concise current operating instructions
  package.json / package-lock.json   # small packaging/lifecycle tooling
  docs/                             # plan, HTML companion, merged lessons, references and evidence
  design/tokens.json                # bakery theme and Elementor foundations
  elementor/                        # reviewed page/kit exports and reusable menu/visit layouts
  wp-content/
    themes/food-site/
      style.css / functions.php
      index.php / page.php
      header.php / footer.php
      archive-food_special.php / single-food_special.php
      404.php
      assets/                       # shared CSS, menu JS, licensed assets
    plugins/food-site-core/
      food-site-core.php                # Special registration, small helpers
  fixtures/                         # bakery content, business setup values, media, licenses
  playground/                       # Blueprint and portfolio-side guide source
  tools/                            # sync, seed, export, package, verify
  Dockerfile                        # one deployment image from the two public outputs and minimal server
  tests/                            # lifecycle/release risks, when needed
  .local/site/                      # ignored WordPress runtime + SQLite
  .local/backups/                    # ignored private backups
  .local/releases/                   # ignored tested release artifacts
  dist/bakery/                      # ignored customer-facing static release
  dist/portfolio-demo/              # ignored guide and public sandbox resources
```

Create directories only when a real file needs them. Version our theme/plugin, sanitized content/layout exports, fixtures, recipes and tools. Ignore core WordPress, installed third-party plugins, uploads/runtime DB, wp-config.php, logs, caches, secrets, private backups and generated releases. Include dependency/media licensing where redistributed.

The local sync tool copies only owned source into resolved matching theme/plugin paths under .local/site. Validate absolute source/destination ownership before replacement or recursive operations. It never owns WordPress core, installed Elementor, uploads or database state. Default to copy-based synchronization without requiring Windows symlink privileges.

## 15. What the local Codex agent installs and configures

The following is the agent's setup responsibility. Reuse working installations, verify versions, then install only missing prerequisites through current official instructions. Ask the owner only for a genuinely unavailable OS/account authorization; do not turn this table into owner homework.

| Tool | Purpose | Cost and boundary |
| --- | --- | --- |
| Existing Codex desktop app | Main development interface and local executor. | Existing account/usage terms; not free usage supplied by Elementor. |
| WordPress Studio desktop app and CLI | Local PHP/SQLite site and WordPress command access. | Local app/sites/CLI free; verify CLI separately. |
| Git | Source/content history. | Reuse current installation. |
| Supported Node.js LTS and npm | Small tooling and Playground packaging/checks. | Pin a compatible supported version. |
| Elementor Core Free | Native visual Page authoring and official MCP target. | No Pro/AI/paid template dependency. |
| Simply Static Free | Local public HTML export. | Leave it out of visitor copies unless actually needed. |
| Plugin Check | Optional local plugin review. | Not a visitor runtime dependency. |

Studio bundles the runtime. Separate PHP, MySQL, Docker and Composer are not prerequisites for the selected path. ACF and Carbon Fields are not installed for V1. [S02](https://wordpress.studio/pricing/) [S03](https://wordpress.studio/docs/) [S09](https://developer.wordpress.org/playground/developers/local-development/wp-playground-cli/)

Official setup references: [Studio download](https://wordpress.studio/download/), [Studio CLI](https://wordpress.studio/cli/), [Node.js](https://nodejs.org/en/download), [Git for Windows](https://git-scm.com/install/windows). Inspect the installed CLI's help instead of assuming the desktop installer exposed it. Direct-install and Microsoft Store builds may have different CLI installation routes. Local work does not require a WordPress.com hosting purchase.

Codex installs Elementor Core, skips optional account/cloud-template onboarding and builds original layouts. Use Codex's in-app browser exclusively. Avoid generic Open browser buttons that launch an external browser. [S44](https://elementor.com/help/find-install-wordpress-plugins/)

Studio AI, Elementor AI, Angie inference and third-party paid MCP products are not dependencies. Local describes where WordPress/files execute; it does not make the existing Codex service an offline model. If the running app needs an update or an OS trust prompt, name that concrete blocker and continue independent work.

## 16. First local setup: agent-operated runbook

These are instructions for the local Codex agent during future implementation, not commands the owner must run manually. No commands in this section were run as part of writing this packet. The current Studio CLI uses studio create; older studio site create forms are deprecated. Inspect installed --help output before executing commands against a different version. [S04](https://wordpress.studio/docs/cli/)

**A. Verify prerequisites and choose paths.** Keep the active SQLite runtime outside OneDrive. Check that an existing folder/site is really ours before reuse.

```powershell
Get-Command studio, git, node, npm -ErrorAction SilentlyContinue
studio --version
git --version
node --version
npm --version
studio list

$repoRoot = 'C:\Users\minat\Work\Bagged'
$siteRoot = Join-Path $repoRoot '.local\site'
```

**B. Create a local site without opening an external browser.** Run only after the source repository is intentionally initialized and the target is checked. Prefer a Studio-managed local domain; Simply Static's documentation expects a domain rather than a bare IP. A hosts/domain setup may need Windows privileges and must be handled explicitly if requested by the OS. [S17](https://docs.simplystatic.com/article/85-install-simply-static)

```powershell
New-Item -ItemType Directory -Path $siteRoot -Force
studio create --path "$siteRoot" --domain bagged.wp.local --https --skip-browser
studio status --path "$siteRoot"
studio wp core version --path "$siteRoot"
studio wp plugin list --path "$siteRoot"
```

Use the actual returned HTTPS site URL and port, not an assumed localhost:3000. Studio can set up a trusted local certificate; confirm both the in-app browser and Codex MCP transport trust the local site before sending application credentials. Section 36 covers the connection setup and certificate recovery. Record the site URL and confirmed HTTPS trust in the local operations note. Open both the site and its admin through Codex's in-app browser. Do not invoke Studio's generic Open browser action if it launches a different browser.

**C. Install only the free required plugins.** On the first feasibility pass resolve compatible stable versions, then record/pin them for repeatable setup. Later setups install the versions in the manifest, not floating latest versions.

```powershell
studio wp plugin install elementor --activate --path "$siteRoot"
studio wp plugin install simply-static --activate --path "$siteRoot"
```

**D. Synchronize the real source and activate our modules.** The sync script and custom seed command below are **planned project interfaces**; they do not exist in this two-document packet. Implement them before placing them in a run instruction as working commands.

```powershell
# Planned interfaces, available only after implementation:
npm run wp:sync
studio wp plugin activate food-site-core --path "$siteRoot"
studio wp theme activate food-site --path "$siteRoot"
npm run wp:seed
```

The full seed creates Home, Menu and Visit, assigns their navigation, imports the three reviewed Elementor layouts and creates three Specials with remapped media. The feasibility slice starts with one native Page that includes a menu row and one Special. Prove editing, rendering, export and Playground before authoring the complete fixture set.

The seed/configuration tool must also set Home as the static front page, select a readable post-name permalink structure, register the Specials rewrite, apply the **Bakery** text label and reviewed navigation, leave the example logo unset and remove only designated starter content. Reserve /specials/ for the archive. For the full seed, load /, /menu/, /visit/, /specials/ and /specials/pear-and-almond-weekend/ directly. Use the actual slice slug during feasibility and flush rewrites only when necessary. [S64](https://wordpress.org/documentation/article/settings-reading-screen/) [S65](https://wordpress.org/documentation/article/settings-permalinks-screen/)

Verify public permalink routes and native Special fields before styling the full site. During local testing, open the bakery and the portfolio guide at their own preview URLs. Use the guide’s controls to switch between the existing sandbox and its site preview. Test bakery navigation separately from the guide’s controls.

**E. Confirm the smallest complete editing loop.** Codex configures the official Elementor MCP through section 36, creates a native Free draft, edits that same page and verifies its real Elementor canvas. Publish a local Home heading/image change, add one Special, export the tiny site and boot its matching temporary Playground. Passing the actual editing/export loop is the gate; package installation alone is insufficient.

The Codex desktop app/config route remains usable without a working codex terminal launcher. Use available local command tools for Studio and browser tools for UI; do not tell the owner to rebuild the site manually when one command wrapper is unavailable.

## 17. Daily development entirely through the local Codex agent

**The default owner interaction is a request in the Codex app**, for example: Change the homepage hero, make it editable in Elementor Free, check phone layout and preserve the current content. The agent chooses the appropriate tool and completes the work. The normal outcome is an implemented and checked change, rather than a manual click sequence for the owner.

| Work | Agent action | Evidence |
| --- | --- | --- |
| Local startup/configuration | Identify the site, run Studio commands and verify its returned URL/versions. | Actual runtime and editor reachable. |
| PHP/CSS/JS or template change | Edit repository source and sync only owned files. | Rendered result and focused checks. |
| Elementor Page layout/content/style | Use official MCP for supported native Free elements. | Same page read-back plus actual editor/site inspection. |
| Unsupported editor action | Use a supported import/CLI path or Codex in-app-browser automation. | Document that bounded non-MCP operation accurately. |
| Special/media/navigation work | Use scoped WP-CLI/core tools or actual admin automation. | Saved content and public rendering agree. |
| Content promotion | Export reviewed layouts/kit/content/media references into sanitized release inputs. | Reconstruct from those inputs without private DB files. |
| Preview/QA | Run local preview and operate the in-app browser. | Relevant desktop/phone/pending/recovery observations. |
| Backup/update/package | Execute local scripts and Studio tooling against verified owned targets. | Restore result, hashes and artifact checks. |

Daily sequence: start the identified site; inspect current source/content status; make the requested change; verify saved and rendered state; promote intended demo content; run proportionate checks; update evidence/docs. Do not open one page body in competing editors. A small CSS fix does not justify resetting the site.

Elementor documents and global settings are database-backed. Generated CSS or cached URLs can be stale after import. Run supported migration/cache tasks for the installed version, then inspect actual rendering; a command's success message alone is insufficient. [S45](https://elementor.com/help/site-migration/)

Run studio wp help elementor to discover installed CLI capabilities. Use verified import/export paths and remap media/references; avoid blind serialized-metadata rewrites. [S43](https://developers.elementor.com/docs/cli/)

**Local Codex versus remote WordPress:** Codex's local executor can use this PC's project files and reachable Studio endpoint. The same app can separately connect to a hosted site's MCP when authorized. Hosting location and MCP transport are different questions. Cloud execution does not automatically inherit this PC's loopback services, browser login or filesystem. [S60](https://learn.chatgpt.com/docs/environments/modes) [S49](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)

**Human boundary:** the owner supplies direction/design judgment and any unavoidable private sign-in, OS consent or policy approval. The agent should first prepare the concrete result, complete independent work and identify why the remaining action needs the owner. No routine page assembly, terminal work or coding is delegated back by default. If a required tool is genuinely unavailable, report the exact capability and do all remaining authorized work; do not claim completion.

The owner should still learn what Pages, Specials, drafts, publishing, media, menus, themes and plugins mean. Agent operation does not require pretending the portfolio proves unobserved personal experience or every WordPress specialty.

## 18. Planned project commands and what they must do

These names are proposed contracts, not existing scripts. Keep the command set small and truthful. Each command must fail on an invalid state instead of printing a success message for a missing implementation.

| Planned command | Required behavior |
| --- | --- |
| npm run wp:sync | Copy only owned source to the configured, validated local site. |
| npm run wp:seed | Upsert owned synthetic fixtures idempotently, preserving unrelated records. |
| npm run wp:export-content | Produce a reviewed, sanitized fixture revision from intentional local edits; never export users/secrets. |
| npm test | Run meaningful wrapper lifecycle and release-tool checks; no pricing test suite. |
| npm run check:wordpress | Check Special registration/native field persistence, seed identity, draft exclusion and rendered content. |
| npm run build:public | Generate the bakery’s static site in dist/bakery and verify the route map. |
| npm run build:playground | Package the guide and its versioned theme, plugin and fixtures in dist/portfolio-demo. Validate the Blueprint. |
| npm run check:release | Check matching content revisions, routes, prohibited files, asset sizes, response headers, Start verification and surface-specific content. |
| npm run preview | Serve both roots on loopback with production-equivalent routing and a deterministic local verifier or official test keys. Use a checked available port and Codex’s in-app browser. |

Use native Node tests for small lifecycle/packaging logic if they suffice. Introduce a bundler or test framework only for an actual benefit. Record any PHP lint/check method that depends on Studio's bundled runtime; do not assume a global php executable exists just because Studio is installed.

All commands are executed by the local Codex agent during an authorized build. A command is documented as runnable only after its implementation exists and a real invocation succeeds. The owner can direct the workflow entirely from the Codex app.

## 19. Playground recipe, assets and lifecycle

Use a versioned Blueprint to select compatible WordPress/PHP versions, install our theme and plugin plus Elementor Free, seed the reviewed bakery content and Elementor layouts and log the synthetic admin in. The official JavaScript client supports initializing an iframe from a Blueprint, and the web Query API supports temporary storage and automatic login. [S05](https://developer.wordpress.org/playground/developers/apis/javascript-api/blueprint-json/) [S07](https://developer.wordpress.org/playground/developers/apis/query-api/)

**Preferred packaging:** public versioned theme ZIP, food-site-core ZIP with bounded demo seed resources, a pinned Elementor package and a small Blueprint. Fetch WordPress/PHP runtime resources through the supported Playground path. Measure each resource and the total cold download. Keep ordinary packages below Cloud Run's 32 MiB non-streamed HTTP/1 response limit and shrink an overlarge demo asset before adding infrastructure. [S20](https://docs.cloud.google.com/run/quotas)

The seed resources are synthetic and public. Their inclusion is a demo-packaging choice, not production sample installation on every plugin activation. Normal activation never overwrites website content. A seed entry point is restricted to the explicit local/demo tooling path, checks the target identity and never accepts an arbitrary public PHP command.

Serve versioned Blueprint and ZIP resources over HTTPS under `/editor/` with correct JSON and ZIP types. Allow the tested official Playground origin to read those public assets where needed. Scope CORS to the resources and keep Start same-origin. Cache immutable versioned resources, revalidate guide HTML, and permit the required Playground and Turnstile frames only on the guide. Verify this against the real browser runtime and top-level fallback. [S10](https://developer.wordpress.org/playground/blueprints/using-blueprints/) [S22](https://developers.cloudflare.com/turnstile/reference/content-security-policy/)

One guide controller owns idle, verification, preparation, ready, failure and reset. Every launch has a generation ID; callbacks must match the current launch. On cancel, reset or unmount, detach listeners, dispose of the runtime and frame according to the SDK, revoke temporary URLs and retire the old generation. When a browser operation has no hard abort, retire the instance and ignore its late completion.

Keep one instance while switching admin/site. Do not rely on reading a cross-origin iframe's DOM; use the supported client navigation APIs or actual site links. A direct top-level Playground link is the fallback when embedding is unavailable, and it must still use the same release resources and temporary lifecycle.

Browser-local WordPress is a demo environment. It is not an always-on server for incoming webhooks, shared bookings or real enquiries. Elementor's own repository uses Playground CLI for development/tests, which supports the choice of runtime; it does not certify our exact packaged versions, media imports or editor startup. The Elementor/theme/Special-seed combination and desktop startup/memory cost remain early test gates. Prefer tested Free Atomic/V4 layouts for MCP-authored main pages. A working native MCP create/edit proof is a required local gate; support for particular legacy widgets must be tested rather than assumed. Files/CLI/in-app-browser automation can cover an unsupported widget, but do not relabel that action as an MCP success. [S41](https://github.com/elementor/elementor/blob/main/package.json)

The sandbox omits developer MCP credentials and unnecessary external-agent access; it retains the normal WordPress/Elementor authoring permissions required by its tasks. Visitors edit with normal WordPress/Elementor controls and do not connect Codex. Guided tasks are contextual help, not an AI runtime. Persist saved changes only for the life of this explicitly temporary instance; record host-refresh versus inner-page-navigation behavior.

## 20. Static export and feature compatibility

Generate the bakery’s public HTML from the local WordPress and Elementor site with Simply Static Free in `dist/bakery/`. Package the guide and its reviewed Blueprint resources separately in `dist/portfolio-demo/`. Both outputs record the same source and content revision. [S17](https://docs.simplystatic.com/article/85-install-simply-static/)

| Feature | Static preview | Playground copy |
| --- | --- | --- |
| Elementor Pages, text menu and special archive/details | Exported HTML and local media. | The real WordPress site renders the same starting content. |
| Editing and publishing | Customer browsing, with the bakery’s own copy and calls to action. | The separate portfolio guide starts the copy. Elementor and the WordPress dashboard edit content in that instance. |
| WordPress search/comments/forms | Not shipped as misleading controls. | Not required for V1. |
| Server endpoints/cron | No PHP, REST backend or scheduled task. | Sandbox-specific WordPress behavior only. |

For Elementor, enable the free Elementor Assets crawler in Simply Static and verify that all required generated page/kit CSS, widget JS, fonts and media reach the export. Its fuller Elementor integration, direct editor Push and Static Search features require Simply Static Pro and are not part of this plan. Free support is therefore a tested basic-widget/export path, not a promise that every advanced Elementor feature exports for free. If an essential asset is missed, diagnose or narrowly package that public asset and recheck it before adding more pages. [S40](https://docs.simplystatic.com/article/207-set-up-elementor)

Keep admin, login and editor routes, guide assets, Blueprint files, PHP, backups and private config out of the bakery package. Check exported pages for development URLs, broken assets and remote runtime calls. Audit the rendered customer copy, credits, footer, mobile menu, accessibility text, metadata and 404 for WordPress, Elementor, Codex or demo instructions. Keep required generated asset files intact. Verify that the case study links separately to the bakery and the editor guide.

Test the generated route set through an actual local HTTP server and later the approved deployed URL. Opening a file:// URL is not release verification for imports, headers, trailing-slash routes or cross-origin resources.

Core .xml/WXR content export, Studio full-site backup, Playground snapshot and static HTML export are different formats. Do not relabel one as another. A Studio backup is a restore artifact; our public Blueprint is generated from the reviewed source/fixture recipe. Any conversion path must be demonstrated before being documented as working.

### Cloud Run release and domain

1. Build one small Linux container from the two reviewed outputs and the HTTP server. Bind to Cloud Run's `PORT` and use a non-root runtime. Copy only the files needed to serve the release. Use Artifact Registry and deploy the checked image by digest with the Google Cloud CLI. Record the source, content hash, image digest and revision together. Start with request-based billing, zero minimum instances and a one-instance maximum for portfolio traffic. Check the setting against the actual workload and keep a scoped billing alert. [S18](https://docs.cloud.google.com/run/docs/container-contract) [S19](https://cloud.google.com/run/pricing) [S74](https://docs.cloud.google.com/run/docs/configuring/max-instances) [S79](https://docs.cloud.google.com/run/docs/configuring/min-instances)
2. Serve reviewed public files from their respective release roots. Reserve `/editor/` for the guide and its assets. Match directory-style routes such as `/menu/` and use a consistent slash redirect where needed. Return the bakery-styled 404 with HTTP 404 for missing or retired customer pages. Revalidate HTML and use long caching for versioned assets. Guide pages carry `noindex`. Check the route table, headers and case-study destinations on a real server.
3. Verify the candidate on Cloud Run's managed HTTPS `run.app` URL first. For updates, test a tagged revision before moving traffic. Promote the pair of compatible outputs together and keep the previous known-good revision and image for traffic rollback. Verify rollback against both surfaces. [S73](https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration)
4. Follow the owner’s existing direct-domain workflow for this portfolio demo, subject to region support. After registration and ownership verification, create the direct mapping, enter the exact Google-provided DNS records as **DNS only** in Cloudflare, and wait for Google-managed HTTPS. Google documents direct Cloud Run mapping as Preview, with region and production-support limits. Confirm the Bagged project and region at release. Keep the managed HTTPS URL available for smoke checks. If the mapping cannot serve this demo reliably, bring the hostname decision back at release before adding a paid load balancer. [S71](https://docs.cloud.google.com/run/docs/mapping-custom-domains) [S78](https://developers.cloudflare.com/dns/proxy-status/)
5. Check DNS, HTTPS, status codes, public canonical URLs, links, and Turnstile host configuration before directing the case study to the custom domain. Exercise the editor gate on every advertised or reachable guide origin. After cutover, serve the same gate on an intentionally enabled origin or redirect to the configured canonical guide. Derive destinations from deployment configuration.

## 21. Visual direction and reusable foundations

### Recommended bakery direction

Open with one photograph of a sliced sourdough loaf on a flour-dusted bakery counter in natural light. Use the existing **Fresh bread, close to home.** headline, a short line about what the bakery serves and the two direct actions **View menu** and **Plan a visit**. This gives the bakery an identifiable subject and puts the useful links with the copy. On laptop widths, place the copy and actions beside the photo. On phones, put the text and actions first and crop the photo to fit below them. Keep labels off the image and give the photo its own reserved space.

Use warm paper for the page, plum for the primary action and deep ink for readable type. Limit ochre to small accents. Keep each menu item's name and optional price together, with its description below. Let long names and prices wrap at narrow widths. On Visit, put weekly hours, location and any temporary notice near the start and give the story space below. Keep the menu, links and practical details usable when a photo is slow or unavailable.

### Reference observations

Official pages reviewed on 21 November 2026. The right column records Bagged's design inference.

| Reference | What the site shows | How it informs Bagged |
| --- | --- | --- |
| [Starter Bakery](https://starterbakery.com/pages/about) | Its story uses photos of finished pastries and the baker preparing sourdough. | Give one specific food or bakery-work image enough room to establish the setting. Use original or redistributable Bagged assets. |
| [Breads Bakery](https://www.breadsbakery.com/menu/bakery/) | Categories group item names, prices and descriptions as page text. | Keep the three short groups and associate each price with its item through wrapped layouts and ordinary text. |
| [Pophams](https://pophamsbakery.com/pages/locations) | The locations page places each address with its weekly hours and has a direct bakery menu link in navigation. | Lead Visit with the address and hours for one location. Keep Menu and Visit directly reachable from Home and the header. |
| [Royal Botanic Gardens, Kew](https://www.kew.org/kew-gardens/visit-kew-gardens) | Key visitor actions, opening times and directions appear near the start of its visit page. | Put the bakery's most useful visit facts first so customers can plan without reading the story. |

### Shared foundations and editor guide

| Token/role | Proposed value or rule |
| --- | --- |
| Canvas | Warm paper #FAF4EA. |
| Surface | #FFFFFF or a closely related warm paper tone. |
| Main text | Deep ink #2F2228. |
| Secondary text | #65535A. Verify contrast on actual backgrounds. |
| Primary action | Dark cherry #682A42 with light text. |
| Accent | Ochre #AB6B38 for small accents alongside readable labels. |
| Typography | A headline-size serif with a local fallback for the bakery, and local/system sans for body, prices and interface labels. |
| Spacing | Shared 4/8/12/16/24/32/48/64 scale. |
| Corners | Modest 10–18 px controls/cards; avoid giving every section a heavy rounded panel. |
| Motion | Short opacity/transform transitions tied to actual interactions; no constant background movement. |

Use one versioned `design/tokens.json` manifest for the bakery theme and the initial Elementor kit values. The kit controls editable Page bodies, while the theme supplies the surrounding colors and styles. Validate both together in a reuse check. [S46](https://elementor.com/help/site-settings/)

Apply ScreenPilot's single walkthrough in the portfolio guide. Before **Start**, give each exercise one concrete cue, such as adding **Cardamom Morning Bun** to the Pastries group. After startup, keep the three exercises, **Dashboard**, **View site** and **Reset** in the same guide around the real WordPress frame. Keep the native controls as the place to make and save edits. Use the active copy's actual menu, Home or Special detail as the result, and let the visitor attempt any exercise without a prescribed sequence.

Use ClipBuilder's real readiness feedback and Roomedy's stable geometry and short-screen lessons for the guide panel. Give it portfolio styling throughout verification, preparation, partial, failed and ready states. Keep the primary action and recovery visible at narrow or short viewports, keep keyboard focus apparent, and use short transitions when a state actually changes. Use the same animation and progress information for every viewer. See [inherited lessons](#32-learned-experience-from-other-repositories) and [loading behavior](#22-loading-partial-content-errors-and-empty-states).

Keep headers visually continuous with their backgrounds, following the owner's documented rejection of full-width header separator lines. Use individual control borders/focus rings and purposeful internal card separators where useful.

Photography must have correct dimensions, responsive crops, useful alternative text and local optimized variants. If a hero image fails, retain its composition with a quiet warm surface and keep both actions available.

### Product decisions

| Owner decision | How the plan applies it | What to review |
| --- | --- | --- |
| Use a generic fictional bakery business for the public example. | Use the plain text label **Bakery**, keep the sample logo unset and use the existing visual direction. Reserve Bagged for the portfolio, guide and repository. | Header, footer, metadata, theme defaults and shared starting fixtures. |
| Use **USD** always and only. | Use editable USD display prices such as **US$4.50** in the bakery fixtures, walkthrough and both reuse checks. | Menu fixtures, the menu-edit exercise and the café and restaurant examples. |

The product review covers these choices with the browsing and editing scope and the visual direction above. Runtime and compatibility evidence remains pending in [section 30](#30-early-feasibility-gates-and-unresolved-risks). Choose the actual photos during implementation and review the finished interface at the visual checkpoint.

## 22. Loading, partial content, errors and empty states

This is a first-class product requirement inherited from the owner's global instructions and reinforced by ClipBuilder/Voyagenda. Loading presentation observes the operation; it never owns its readiness, invents percentages or inserts a minimum display timer.

| Surface/state | Designed feedback | Recovery/accessibility |
| --- | --- | --- |
| Public initial page | Immediately rendered heading/navigation and reserved media geometry. | Useful without waiting for optional assets. |
| Hero or Special image pending | Reserve the final crop on a warm surface with a restrained loading treatment. | Text and actions stay available while the image loads. |
| Hero or Special image failed | Use a distinct, quiet fallback in the same space. Keep any important image description or caption readable. | The heading, customer actions and Special text stay useful. |
| Sandbox not started | Portfolio-styled start panel with three editing tasks. | Focusable Start. |
| Editor verification | Stable branded panel while the challenge loads or submits, with a clear prompt if interaction is needed. | Announce changes, keep the challenge keyboard-reachable and offer retry after an expired proof or outage. |
| Sandbox starting | Stable frame with the current stage and genuine progress when the SDK supplies it. | Cancel while supported or return to the guide. |
| Sandbox partially prepared | Remain in preparation until essential theme/plugin/content checks pass. | Do not reveal a misleading half-configured admin as success. |
| Sandbox ready | Reveal actual frame; retire the loading surface. | Announce readiness once and move focus only after deliberate start. |
| Sandbox failed | Distinct error panel with a safe category, Retry and View public site. | Alert once; preserve keyboard reachability. |
| Sandbox resetting | Immediate real reset status in the stable frame. | Disable duplicate reset, ignore old callbacks and return focus to Start after cleanup. |
| No published specials | Explain that there are no current specials and link to the regular menu. | Empty state is distinct from loading. |
| Missing bakery page | Use the bakery's typography and palette with clear links to Home, Menu and Visit. | Return HTTP 404 and let the visitor continue browsing. |

Optional SDK totals that are not known stay indeterminate; avoid guessing percent-complete from an arbitrary list of steps.

Verify the desktop sandbox’s real pending, partial, ready and recovery transitions. On phones and tablets, verify bakery media loading and error states on the customer site and desktop editing guidance on the portfolio guide. Use a controlled delayed or failed resource or a supported hook, and label simulated transport conditions.

When testing agent-driven editor saves or page loading, observe the platform's actual pending/saved/error state. Do not add a fake saved badge or declare a publish successful before read-back and preview. Respect the existing WordPress/Elementor UI rather than painting our own readiness over it.

## 23. Accessibility and responsive behavior

The public site should work as a natural document from 320 px to wide desktop. Test at 320, 390, 768, 1024, 1440 and 1920 px, plus a short 1366×768 laptop and an intermediate resize. Width-only screenshots do not establish usability.

Use semantic headings, a skip link, landmark navigation, associated labels, visible keyboard focus, descriptive link text and meaningful image alternatives. Actions should provide at least 44×44 px practical touch targets. Our public site and wrapper must not require hover or drag. Announce concise lifecycle/status updates without repeating every keystroke. Inspect the real desktop editor's keyboard options for section movement; record upstream limitations rather than claiming control over its accessibility.

The bakery’s phone navigation uses a disclosed menu with Escape and focus return. Special cards become one column and food menu text wraps without squeezing prices. In the separate guide, keep desktop guidance and copyable-link actions easy to reach on phones. On desktop, keep the preview, editor and reset controls usable with long content, errors and keyboard navigation.

The desktop sandbox frame needs an accessible title, direct navigation controls and a way back to the public site. On phone/tablet, use a designed desktop-editing notice with a copyable public demo link; do not label an unsupported editor as ready. Avoid a keyboard trap around or inside the frame. WordPress admin is platform UI. Native Special editing on mobile is not a required substitute for the desktop Elementor experience.

Keep intentional motion brief, with stable controls and readable pending feedback. Check contrast, forced colors where practical, 200% zoom, focus after retry/reset, long menu-item names, descriptions and prices and expanded validation content.

## 24. Content, media and SEO

Author all twelve menu rows, the bakery story, clearly labeled hours and three complete seasonal announcements before visual review. Every special needs an excerpt, meaningful body text and a featured image. Keep food names, descriptions, prices and hours legible when fonts or images fail. Review optional fields and deliberate empty and long-text cases. For a real adaptation, food details and any ingredient or allergy language come from the business. [S68](https://www.w3.org/WAI/WCAG21/Understanding/images-of-text.html)

All distributed photos/fonts need source, license, attribution requirements and redistribution scope recorded in a fixture asset manifest. Use original/generated assets or licensed material that permits the planned distribution. Do not copy sibling-project media, private customer photos or a real business's photos, marketing copy or reviews.

Optimize the actual hero, food and special crops, declare image dimensions, lazy-load below-fold media and avoid huge uncompressed archives. A sample-image target of roughly 100–250 KB is a project budget, not a promise for every source; preserve necessary visual quality and measure final bytes.

Write page titles, descriptions and social previews in the bakery’s voice. Use bakery canonical URLs, descriptive customer links, accessible images and a sitemap of the intended bakery pages. Label the bakery as fictional in the footer and mark the sample details on Visit. Reserve guide and admin URLs for their own surfaces. Keep the fictional site off local business listings. Review address, hours and links with the business before a real launch.

No analytics is required for V1. If later added, do not collect sandbox content or visitor edits and do not treat a visit counter as a measured client result.

## 25. Security and privacy boundaries

Cloud Run serves the landing, public Bakery and guide from reviewed assets. Hosted Start validates Turnstile. Assistant planning and public-site capture use the grant from Start and have bounded request and concurrency limits. WordPress administration, visitor uploads and editing checkpoints stay in browser-owned Playground and IndexedDB. Provider secrets are injected server-side when enabled. Every downloadable seed and resource must be safe to publish in full. See the [current security review](validation/BAG-137-security.md).

### Hosted Start check

- Lazy-load managed Turnstile when a visitor starts the demo. Submit the proof to same-origin `POST /demo/start`. Validate the browser origin against the configured guide origin, restrict the method and content type, and enforce a small request bound before reading the token. Call Cloudflare Siteverify with a short deadline and a bounded response. Require success, the configured hostname and `editor_start` action. Refuse missing, expired, invalid or mismatched proofs. Return the release launch configuration and bounded workspace grant, and mark the response `no-store`. [S72](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- Turnstile expects fresh, single-use proofs. Let the visitor retry explicitly with a fresh challenge, use at most one verification per UI start, and ignore late results after cancel/reset. Show an accessible, branded problem state if the challenge fails. The one authorized start opens the current copy. In-guide reset repeats Start for a new hosted copy. Show the top-level Playground fallback after verification when embedding fails, using the same seed and temporary-storage settings.
- This check gates the hosted guide's launch. Seed files are public. The server keeps short-lived grants and request budgets in process memory. Keep the Bakery and guide readable during a verification outage. There are no hosted guest accounts or editing records. Verify actual provider limits before attaching a paid key. Turnstile and Cloud Run capacity settings do not cap the billing account.
- Bind a specific Secret Manager version at runtime and grant the service account access to that secret only. The site key may be public. Exclude tokens, secrets, raw provider responses and visitor content from logs and browser errors. Use official test keys or a deterministic verifier for local checks. The hosted release requires live configuration and fails closed for Start if it is unavailable. Give guide scripts and frames a scoped content policy and apply secure defaults such as `nosniff` and a referrer policy to both surfaces. [S22](https://developers.cloudflare.com/turnstile/reference/content-security-policy/) [S75](https://docs.cloud.google.com/run/docs/configuring/services/secrets) [S76](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)

The actual plugin still follows WordPress security practices: validate the content shape/ranges, sanitize stored inputs, escape each output context and use capabilities/nonces for custom administrative writes where needed. A nonce is not a replacement for a capability check. Reuse WordPress save behavior instead of creating a redundant public write API for native Special fields. [S23](https://developer.wordpress.org/plugins/security/) [S24](https://learn.wordpress.org/tutorial/introduction-to-securely-developing-plugins/)

The sandbox admin account is synthetic and confined to the visitor's temporary instance. Automatic login is not a production-admin security model. The plugin's seed/reset path cannot be activated by an arbitrary public request on a normal client site. Keep demo fixtures free of real personal information, tokens, local paths and private URLs.

Do not upload sensitive files into the demo. Temporary lifecycle controls remove our application access to a copy; they are not a certified secure-erasure guarantee for browser caches, downloaded files or third-party infrastructure. The host and runtime providers may observe ordinary network metadata.

Release checks reject database files, wp-config.php, .env files, private logs/backups and accidental Git metadata. Dependency and plugin vulnerabilities still matter even when the public preview is static, because development and the sandbox execute WordPress code.

Developer application passwords and the local Codex connection are separate from synthetic visitor auto-login. Strip application-password records, real users, tokens and private paths from public packages. Disable unnecessary MCP exposure in visitor copies where supported. A raw developer backup is never a release seed.

## 26. Free versus Pro: explicit feature and local licensing boundaries

The baseline uses WordPress, Elementor Core Free, our own theme/minimal plugin, Studio, Playground and Simply Static Free. It requires no Pro subscription, paid template kit, Studio AI or Elementor AI. Existing Codex usage remains separate.

| Capability | Free baseline | Paid boundary / our decision |
| --- | --- | --- |
| Page text/images/buttons and visual layout | Native Free Elementor elements. | Use tested original compositions. |
| Responsive spacing/style and global presentation | Supported Free controls/settings. | Verify the actual editor mode and selected elements. |
| Header/footer/archive visual template building | Supplied by our classic theme and WP controls. | Elementor Theme Builder requires an appropriate paid plan; our PHP equivalent is custom development. |
| Special titles, photos and content | Native WordPress fields, Media Library and blocks. | The Specials editor uses WordPress core features. |
| Elementor forms/popups/advanced marketing | Not used. | Paid feature availability varies by tier; no fake form is substituted. |
| Dynamic tags/loops/advanced integrations | Not a V1 requirement. | Do not assume every WordPress/ACF source is bindable in Free Elementor. |
| WooCommerce visual templates | Not used; ecommerce outside V1. | WooCommerce Builder belongs to relevant paid Elementor plans; core WooCommerce is a separate free plugin. |
| CSS/PHP/JS development | Codex writes our source files. | A paid per-widget Custom CSS interface is not needed to edit our own theme CSS. |
| Official Elementor MCP | Free/basic native page operations within supported schemas. | Pro elements retain their licensing limits; connection does not unlock paid features. |
| Elementor/Studio AI and Angie | Unused. | Separate optional tools/credit terms; do not activate them to make the free baseline work. |
| Simply Static | Free generator and Elementor asset crawler, to be verified with our selected pages. | Fuller Elementor integration, direct editor Push and Static Search are paid features. |
| ACF/Carbon Fields | Optional future learning only. | ACF Repeater/Gallery/Flexible Content/Blocks and other Pro features are not free; adding fields does not unlock Elementor dynamic integrations. |

Primary boundaries: [Elementor comparison](https://elementor.com/help/elementor-pro-vs-free/), [Theme Builder](https://elementor.com/help/the-elementor-theme-builder/), [MCP pricing](https://elementor.com/mcp/), [Simply Static Elementor support](https://docs.simplystatic.com/article/207-set-up-elementor), [ACF Pro](https://www.advancedcustomfields.com/pro/). Paid plan contents change; recheck the exact feature/tier before a later purchase. No paid feature is needed by the current user stories.

**Local installation does not make Pro free.** Elementor says localhost does not count as a normal production activation; that allowance presupposes legitimate access to Pro. It is not an entitlement to download/use all paid features without a license. Local authoring, MCP, WordPress Playground and custom code do not bypass licensing. We do not redistribute Elementor Pro in public visitor packages. [S59](https://elementor.com/help/i-use-elementor-with-a-localhost-can-the-license-be-transferred-to-the-real-server/)

**Device boundary:** the finished business site is responsive. Elementor's desktop editor can configure mobile layouts, but that does not make the editor itself supported on phones/tablets. This is an upstream platform boundary, not a Pro feature to purchase. [S62](https://elementor.com/help/requirements/)

**Agent completion versus MCP coverage:** Codex can own the whole proposed build using several local tools. No official connector exposes every plugin or arbitrary server operation. WordPress MCP Adapter and Studio MCP are separate optional interfaces, not automatically needed alongside Elementor. Additional abilities depend on actual installed implementations and permissions. [S27](https://github.com/WordPress/mcp-adapter) [S28](https://wordpress.studio/docs/mcp-on-studio/)

If a desired action hits an upgrade prompt, Codex first uses a supported Free primitive or implements the planned theme behavior. It must not silently buy Pro, substitute an opaque HTML page or ask the owner to do the blocked task manually. Report any true unsatisfied requirement and keep the resulting claim accurate.

WordPress publishes development skills; inspect relevant official theme/plugin/Playground guidance when useful, without installing every optional tool. [S29](https://github.com/WordPress/agent-skills)

## 27. Costs and limits

**Low-traffic target: US$0/month for hosting within available allowances**, plus annual domain registration and any existing Codex costs. One request-billed Cloud Run service with zero minimum instances has no planned idle compute charge. The billing account's remaining allowances, actual transfer, image storage and regional rates determine the bill. [S19](https://cloud.google.com/run/pricing) [S77](https://docs.cloud.google.com/free/docs/free-cloud-features)

| Item | Expected incremental cost | Boundary |
| --- | --- | --- |
| Studio/local WordPress | $0 | Local sites/CLI; optional Studio AI is unused. |
| Official Elementor MCP | $0 connection charge | Supported Free elements only; existing Codex plan/usage remains separate. |
| WordPress/Elementor Core Free/our theme and minimal plugin | $0 license cost | Paid builder features and AI/template subscriptions are outside V1; ACF is not required. |
| Simply Static Free | $0 license cost | Codex operates the free export path through available tools; no paid deployment integration or owner manual-export requirement. |
| Cloud Run request-based service | US$0 within available free tier | Google lists 2 million requests, 180,000 vCPU-seconds and 360,000 GiB-seconds monthly at the US Tier 1 basis. Outbound transfer is metered separately and allowance depends on source/destination. |
| Artifact Registry and Secret Manager | US$0 within available free tiers | One small image, retained rollback image and one pinned Turnstile secret version. Measure storage and budget for overages. |
| Cloudflare Turnstile | US$0 on the Free plan | One managed widget for hosted editor Start. Keep the provider secret server-side. [S81](https://developers.cloudflare.com/turnstile/plans/) |
| Visitor sandbox execution | No server compute bill in this design | Runs on visitor device; downloads/public-provider availability still matter. |
| Hosted application database | $0 | None is provisioned. |
| `trybagged.com` | US$11.17 first year and US$11.17/year renewal at the 21 November 2026 Cloudflare check | Registration is pending. Verify the managed `run.app` URL first and confirm the actual price when registering. [Cloudflare result](https://www.cloudflare.com/domains/search?q=trybagged.com) |
| Release builds | Local Docker build | The first release uses the checked local image and a manual, authorized CLI rollout. |

Illustrative monthly usage is 250 bakery visits at 2 MiB each plus 25 editor starts at 10 MiB of Cloud Run-hosted guide and seed files per start. That is about 0.73 GiB of transfer. At US$0.12/GiB for eligible destinations if all of that transfer were billable, egress would be about US$0.09. These sizes are planning assumptions. Measure the image, assets and cold downloads, and recalculate from the approved region, actual destination rates and remaining account allowances at release. Playground downloads served by its own runtime host are separate. [S19](https://cloud.google.com/run/pricing) [S80](https://cloud.google.com/vpc/pricing)

Keep the packages small, keep only necessary release images and use billing alerts to watch unexpected usage. An alert and an instance limit do not impose a monetary cutoff. Domain setup, region, actual bill, managed TLS and provider-account settings remain deployment checks.

## 28. Backup, restore and update practice

The maintenance proof is local and specific: preserve a complete site, update a component in a duplicate/rehearsal copy, verify the content workflow and restore if needed. It does not establish production operations experience.

Before a meaningful plugin/core update, record source identity, runtime/plugin versions, content fixture hash and the known Home heading/image and Special count. Export a full Studio site ZIP into the ignored backups location. Studio also supports database-only SQL exports; those are not a replacement for uploads/theme/plugin files. [S21](https://wordpress.studio/docs/import-export/)

Example backup after the site exists:

```powershell
$backupRoot = 'C:\Users\minat\Work\Bagged\.local\backups'
New-Item -ItemType Directory -Path $backupRoot -Force
Set-Location -LiteralPath 'C:\Users\minat\Work\Bagged\.local\site'
studio export 'C:\Users\minat\Work\Bagged\.local\backups\before-update.zip'
```

Rehearse restoration into a separate identified site first, inspect the imported media, Home heading/image, special count and real Elementor canvas, and record the result. Importing onto an existing site can overwrite it; never choose an ambiguous target or use a reset command as a general repair shortcut.

Update one dependency group at a time. Re-run the affected editor/render/export/sandbox checks, pin the new accepted versions and preserve the last known-good artifact until the new release passes. Avoid plugin auto-updates changing reproducible demo packages without review. WordPress editor overrides and content snapshots must be considered during rollback, not only theme files.

Local services belong to this repo. Before stopping/restarting anything, verify the process/site identity and its actual port. Never kill Node/PHP processes by executable name or assume a reused port belongs to this demo. Sibling services and browser tabs remain untouched.

Codex performs the backup, rehearsal import and verification locally. The owner directs the update and reviews results; a manual restore checklist alone is not completion. Do not restore over the active site until target ownership and the intended operation are clear.

## 29. Verification strategy and acceptance matrix

Focus verification on real Elementor edits, sandbox start and reset, repeatable seeding, matching imports and exports, and clean release artifacts. Inspect the menu and Visit page directly for formatting and readability.

| Layer | Meaningful evidence |
| --- | --- |
| Local agent workflow | Codex operates startup, files, CLI, MCP, browser and packaging; any owner handoff has a concrete access/consent reason. |
| Loaded WordPress | Special type/native fields save; drafts stay off archive; seed reruns do not duplicate/delete unrelated content; theme hooks render Elementor. |
| Native Elementor | Verify that owners can duplicate, rename or remove a menu row, reorder groups, edit hours and change Home content or layout. Confirm saves in the actual rendered site and check for required Pro prompts. |
| Official MCP | Callable tools, native Free page creation, same-page edit, read-back, actual canvas, reconnect/revocation and named fallbacks. |
| Database-to-source | Approved Page/kit/media/Special state reconstructs from sanitized exports; private runtime DB is not a public package. |
| Main demo | Tasks A/B/C save and render in the same sandbox. Check 12 → 13 menu rows and 3 → 4 specials, plus new Home content and original content after reset. |
| Customer design | Review all seven pages and the 404, including desktop and phone navigation, footer, visible copy, accessible labels and metadata. Check the plain Bakery label, fictional disclosure, USD price text and matching customer styles in both the public export and sandbox preview. Check that technology names, Bagged branding, platform credits and editor links stay on their intended portfolio or admin surfaces. |
| Portfolio journey | The Bagged case study links to the bakery and to the separate editor guide. Opening the bakery starts no editor or verification resources. Follow the other link and verify Start, desktop guidance, preview and reset. |
| Hosted Start | Verify valid proof, rejection of missing/invalid proof and wrong origin, hostname or action, timeout/retry, cancellation, and consistent behavior on the managed and custom URLs. Use local test proof or a stub before any authorized live check. |
| Reuse | Adapt a café and a restaurant in fresh copies. Verify the label, USD menu, Visit details and navigation. Check a price-free item, a long dish name, and the restaurant copy without Specials links or bakery announcements. |
| Lifecycle | Cold start, actual failure/retry, cancel, duplicate start, reset during boot, late completion, site/admin switch and host refresh. |
| Isolation | Independent copies differ and public static content remains unchanged. |
| Free/pro | Required tasks use Free controls; header/footer code ownership is documented; no paid plugin/artifact dependency. |
| Export/release | Compare menu, hours and specials between the static preview and the sandbox seed. Crawl all routes, assets and menu anchors. An unpublished special must disappear from the next clean export, including its old detail route. Check for development domains, private files and a live REST dependency. |
| Maintenance | Full backup/restore returns known content, media, versions and usable Elementor editing. |

Codex runs all three editing tasks on desktop using the in-app browser. On phones and tablets it checks the bakery’s path to Menu and Visit and the readability of food names and prices. Include short-height desktop, keyboard-only, 200% zoom and complete motion checks on both desktop and phone. Record any limitations of the platform’s editing controls.

Use controlled real delayed/failed resources to inspect loading/recovery; label simulated transport conditions. Browser viewport checks do not establish physical-device or screen-reader acceptance. Do not use an external browser to bypass the owner's preference.

Plugin Check is optional additional review where compatible, not a substitute for the actual content/editor story. [S30](https://github.com/WordPress/plugin-check)

Broaden to complete release checks at milestones or after relevant failures/dependency changes. Once sufficient checks pass, move toward delivery instead of endlessly rerunning them.

## 30. Early feasibility gates and unresolved risks

| Gate | Required proof before broad build | Bounded fallback |
| --- | --- | --- |
| F01 Local Studio/tooling | Codex creates/starts the intended site, operates CLI and saves one native Special. | Repair actual local setup; evaluate an alternative runtime only if incompatible. |
| F02 Official Elementor MCP | Codex creates and edits the same native Free Page; actual elements/canvas render correctly. | Diagnose transport, auth, version and schemas separately. Non-MCP tools cover individual gaps; no native MCP proof remains an explicit unmet requirement. |
| F03 Free static export | Tiny Elementor Page and Special/image export with needed CSS/JS/media and working routes. | Diagnose crawler/domain/cron; narrowly package missing public assets before expanding. |
| F04 Seeded Playground | Native Elementor opens; Page/layout/media imports work; Special publish appears in archive. | Supported top-level Playground if embedding fails; test actual editor compatibility. |
| F05 Temporary lifecycle/isolation | After guide refresh or reset, the next Start restores the seed. Inner site/admin navigation preserves the copy, and independent sessions differ. | Simplify wrapper while preserving one owner and explicit temp storage. |
| F06 Public packaging | Both build roots resolve in one local production-shaped server. Check routes and 404, guide resource headers and sizes, and the Start flow with a test verifier. | Reduce oversize resources or use the supported top-level Playground fallback. Verify Cloud Run, DNS and the production widget separately at release. |
| F07 Device/keyboard usability | Bakery browsing works on phone and tablet. The portfolio guide shows desktop guidance and all editor tasks work on desktop. | Simplify the affected surface and describe editor device limits in the portfolio guide. |

The [feasibility receipt](validation/BAG-001.md) records observed native WordPress authoring, a Free static export, an embedded seed and distinct temporary scopes. It identifies the remaining official Studio and Elementor MCP actions and the full-release checks.

Report failures by stage: local runtime, MCP transport/auth/tools, editor save, import/seed, assets, export, CORS, iframe or lifecycle. A failed Codex CLI launcher is separate from the functioning desktop agent. A fake dashboard or opaque HTML widget is not a fallback for the real editing requirement.

## 31. Implementation sequence after planning

Follow the usual docs → settled core flow → focused tickets → agent implementation/validation → visual review → release checks → publication sequence. Start implementation with the minimal feasibility slice.

| Phase | Agent work | Exit evidence |
| --- | --- | --- |
| P0 Feasibility | Tiny local/MCP/export/Playground slice for F01–F07. | Actual saved native Page and Special, MCP create/edit and isolated copy. |
| P1 Foundation | Runtime/source ownership, version pins, small theme/plugin, sync/seed and operating docs. | Clean reproducible startup and idempotent seed. |
| P2 Native pages/content | Elementor Home, Menu and Visit, twelve menu items, three specials and licensed photos. | Responsive sample with genuinely editable content. |
| P3 Editing and adaptation | Verify native site title, navigation and menu controls, reviewed exports and both reuse scenarios in section 12. | A café and restaurant can reuse the existing site structure. |
| P4 Portfolio editor guide | Three tasks, Turnstile-gated Start, real progress, same-instance navigation, reset/retry and cleanup. | Full editing and reset story from the portfolio, with verified admission, recovery and isolation. |
| P5 Export/release | Generate the two outputs from the same frozen content and build one Cloud Run image. Verify routing, headers and package sizes locally. | Bakery design passes the customer-copy review. The separate guide starts the matching sandbox. |
| P6 Maintenance/quality | Restore/update rehearsal and proportional accessibility/performance/responsive review. | Evidence and precise remaining limitations. |
| P7 Publication | Authorized Cloud Run release and separately verified Cloudflare domain cutover. | Verified routes, assets, editor admission, custom-domain HTTPS and rollback. |
| P8 Portfolio | Screenshots, optional screencast and honest case study. | Claims map to actual work and evidence. |

Codex owns execution in every phase, including export operations sometimes called manual in third-party plugin documentation. A ticket specifies objective, dependencies, files/ownership, behavior, acceptance, focused checks, docs and concrete blockers. Avoid excessive ticket forests, empty abstractions and extra app features to manufacture complexity. Publication authorization is handled at the concrete release stage, not invented as an extra confirmation for routine local work.

## 32. Learned experience from other repositories

These are specific adaptations of inspected local documents and representative source, not generic best-practice claims. Old source-project permissions, budgets, pauses, provider choices and checked acceptance do not transfer. Current owner instructions and this product's scope take precedence.

The [merged build lessons](LESSONS_LEARNED.md) connect these observations to Bagged's implementation and verification. The [source inventory](references/build-lessons/README.md) links to the original documents copied into this repository.

| ID | Observed source lesson | Application to this WordPress demo | Proof to collect |
| --- | --- | --- | --- |
| L01 | ScreenPilot's demo philosophy prioritizes one complete exceptional workflow over many screens. | Browse → edit real Elementor content/layout → publish a Special → preview → reset is the signature story. | An evaluator completes it alone. |
| L02 | Retrosum's playbook separates portfolio demo, commercial MVP and full product. | Keep booking, CRM, paid builders and production multi-user hosting out of V1. | Scope table and release match. |
| L03 | Retailor/Retrosum keep visible totals tied to one canonical model. | Use one reviewed WP content/layout revision for static export and sandbox seed; avoid duplicate page copies. | Compare initial Home/Menu/Visit and Specials across both outputs. |
| L04 | Retrosum separates proposed/accepted changes and preserves deterministic arithmetic. | Use WordPress draft/publish as the visible content boundary; drafts stay out of public special output. | Draft/published special and page-preview checks. |
| L05 | ClipBuilder CL-278 uses shared branded pending UI without invented progress/timers. | One branded wrapper preparation/error system with real runtime progress. | Actual delayed/failed resource transitions. |
| L06 | ClipBuilder's MediaLoadingOverlay observes existing media and never starts a duplicate fetch/retry. | Loading paint observes runtime/image readiness; the controller owns work. | No duplicate boot/download after rerender. |
| L07 | Voyagenda WorkInProgress explicitly leaves counts/cancellation with its caller. | Visual loading component receives state; it cannot mark WP ready. | Essential seed checks precede reveal. |
| L08 | Roomedy readiness corrections replace cosmetic waits with actual preparation. | Reveal the editor only after theme, editor and seed are usable; keep public copy visible immediately. | Cold boot and partial initialization review. |
| L09 | Roomedy's export corrections require output to reflect what the editor shows. | Public export and sandbox use the same frozen content/layout/media revision. | Content/hash/media parity and clean reconstruction checks. |
| L10 | Retrosum projection code cancels interrupted work instead of replaying it on restore. | Reset/refresh retires the sandbox generation; stale ready callbacks cannot revive it. | Late-completion and repeated-reset tests. |
| L11 | Voyagenda lessons distinguish useful samples from fake live outcomes. | Seeded records are clearly authored examples, but editing uses actual WordPress save/render behavior. | Normal admin publish test; no fake editor. |
| L12 | Choreograph lessons R-07/R-08 diagnose the failure stage and retest economically. | Separate CLI/export/CORS/seed failures; reuse local fixtures for repairs. | Specific diagnostic categories and focused rechecks. |
| L13 | Choreograph R-11 and Roomedy feedback expose short-height/tablet geometry failures. | Inspect the desktop editor and iframe controls; inspect our public content and guidance on phone/tablet. | Device-appropriate checks, including a short laptop. |
| L14 | Roomedy's owner rejects full-width header separators and conflicting surface palettes. | Keep headers continuous and give loading and error states the same styles as the surface they belong to. | Review the bakery’s states and the portfolio guide’s states separately. |
| L15 | Retrosum playbook maps each side effect to an owner/cleanup path and verifies proportionately. | One sandbox owner; release listeners and runtime/frame resources on teardown; test state risks, inspect simple CSS. | Cleanup checks and focused verification receipts. |
| L16 | Voyagenda merged lessons explicitly avoid importing SQL/queues/cloud architecture without a feature need. | Ship one Cloud Run service with the static outputs and one Start check. Keep WordPress and SQLite local or browser-local. | Demonstrate the loop with no extra application service or database. |
| L17 | Choreograph’s tokens.css shows generated shared semantic foundations. Roomedy tokens centralize warm surfaces. | One bakery token manifest sets the theme and initial Elementor global settings. The guide follows the portfolio’s visual style. | Check each surface against its own design. |
| L18 | Retrosum's playbook releases a verified artifact and qualifies unproved claims. | Package exact release ID/content hash; separate local, sandbox and hosted acceptance. | Deployment manifest and honest case study. |
| L19 | Voyagenda export projection assembles accepted data and licensed image references without initiating new research. | Release export consumes reviewed content and licensed assets; no inference/research is triggered by visitor editing. | Network inspection and artifact read-back. |
| L20 | The owner's Generic Repo Guide starts with detailed docs and a readable PM HTML companion before tickets. | Keep both editions together in `docs/` and use them to guide the upcoming feasibility slice and tickets. | Two complete documents, clear status and handoff. |
| L21 | ClipBuilder and Retrosum deployment records separate managed HTTPS, DNS and certificate checks from application acceptance. Retailor and Roomedy enforce the Turnstile hostname/action server-side with bounded requests. | Verify the candidate on `run.app`, check custom DNS/TLS before cutover and protect only editor Start. | Test real release routing plus scoped admission and rollback. |

These lessons should become acceptance conditions and code ownership decisions. Merely including this table is not evidence they have been implemented.

Apply these lessons to the food-business workflow. Keep menu rows and prices as editable page content. Use the native WordPress editor for specials. Roomedy contributes engineering and usability lessons for readiness, exports and responsive layout.

## 33. Inspected reference inventory and limits

Inspected on 16 November 2026, read-only. Current working-tree observations are not a clean-commit certification. Targeted sections were read from large living documents; not every historical amendment or source file was audited. No sibling source, environment file, database, service or Git state was changed; no sibling test/provider call was run.

The repository also includes [copies of the named lessons and playbooks](references/build-lessons/README.md). Original paths below identify the source checkouts and remain useful for locating linked tickets and representative code there.

| Ref | Local file inspected | Contribution |
| --- | --- | --- |
| R01 | C:/Users/minat/OneDrive/Desktop/GENERIC REPO GUIDE.html | The owner's docs-first sequence and Markdown/PM HTML convention. |
| R02 | C:/Users/minat/Work/screen-pilot/docs/SCREENPILOT_PROJECT_SPEC.md — Demo philosophy | One complete workflow and scope hierarchy. |
| R03 | C:/Users/minat/Work/Retrosum/docs/PORTFOLIO_DEMO_BUILD_PLAYBOOK.md — sections 1, 2, 8–10 | Portfolio contract, source/design authority, responsive rules, ticket shape and verification. |
| R04 | C:/Users/minat/Work/Retailor/docs/RETAILOR_DEMO_SOURCE_OF_TRUTH.md — opening product/authority sections | Working original architecture and honest current-versus-historical status. |
| R05 | C:/Users/minat/Work/Retailor/docs/references/LESSONS_LEARNED_FROM_RETROSUM.md — opening method and implementation sections | Shared data, complete guest outcomes and no automatic transfer of constraints. |
| R06 | C:/Users/minat/Work/Roomedy/docs/ROOMEDY.md — section 3 | Explicit inspected references and architecture tailored to actual responsibility. |
| R07 | C:/Users/minat/Work/Roomedy/docs/references/LESSONS_FROM_VISUAL_FEEDBACK.md — export, readiness, header and responsive entries | Accurate output, useful first paint and scoped owner feedback. |
| R08 | C:/Users/minat/Work/Choreograph/docs/CHOREOGRAPH.md — sections 1–3 | Concrete fictional business, complete journey and clear product/demo positioning. |
| R09 | C:/Users/minat/Work/Choreograph/docs/LESSONS_LEARNED.md — R-01–R-15 | Actual readiness, domain truth, stage diagnosis, snapshots and focused repair. |
| R10 | C:/Users/minat/Work/Voyagenda/docs/LESSONS_LEARNED.md — sections 1–15 and source inventory | Recency/authority, complete solo flow, async identity, proportionate testing and avoiding unnecessary services. |
| R11 | C:/Users/minat/Work/ClipBuilder/docs/CLIPBUILDER_DEMO_SOURCE_OF_TRUTH.md — CL-278 | Owner's app-wide loading-state standard. |
| R12 | C:/Users/minat/Work/ClipBuilder/apps/frontend/src/shared/ui/processing-state.tsx | Shared presentation accepts genuine progress and status. |
| R13 | C:/Users/minat/Work/ClipBuilder/apps/frontend/src/shared/ui/media-loading-overlay.tsx | Subscribe/unsubscribe to existing media readiness; no fetch ownership. |
| R14 | C:/Users/minat/Work/Retrosum/apps/frontend/src/features/session/projection.ts | Validated bounded projection and explicit interrupted-work cancellation. |
| R15 | C:/Users/minat/Work/Retrosum/apps/frontend/src/features/session/session-controller.ts and ownership.ts | Injected environment, generation/persistence state and explicit resource ownership. |
| R16 | C:/Users/minat/Work/Voyagenda/apps/frontend/src/shared/design/WorkInProgress.tsx | Presentation-only work indicator. |
| R17 | C:/Users/minat/Work/Voyagenda/apps/frontend/src/features/export/projection.ts | Accepted snapshot, validated projection and licensed asset references. |
| R18 | C:/Users/minat/Work/Roomedy/apps/frontend/src/styles/tokens.css | Centralized semantic surfaces; do not copy its exact visual identity. |
| R19 | C:/Users/minat/Work/Choreograph/apps/frontend/app/tokens.css | Shared generated semantic tokens and clear source ownership. |

Root repository guidance and documentation maps were inspected to locate these sources. Large HTML companions with embedded media were checked for their presentation structure, not copied as assets. Their current visual authority may differ from older embedded prototypes.

Phase 01 rechecked the following sibling source and documentation on 21 November 2026. Their ticket indexes establish project-prefixed ordering, dependency and evidence conventions. Bagged's prefix and queue belong to its ticket phase.

| Checkout | Actual files and applicable evidence |
| --- | --- |
| ScreenPilot (`screen-pilot`) | `docs/tickets/README.md`, `docs/operations/manual-google-cloud-deployment.md`, `apps/frontend/Dockerfile`, and `apps/backend/src/providers/turnstile/cloudflare-turnstile-verifier.ts`. Manual deployment, a non-root image and configured verification scope. |
| ClipBuilder | `docs/tickets/README.md`, `docs/operations/CLOUD_RUN_PUBLIC_DEPLOYMENT_2026-10-07.md`, `apps/backend/src/admission/turnstile.verifier.ts` and `apps/frontend/src/shared/ui/processing-state.tsx`. DNS-only cutover, a verifier deadline and measured loading feedback. |
| Retrosum | `docs/tickets/README.md`, `docs/operations/MANUAL-DEPLOYMENT.md`, `apps/frontend/Dockerfile` and `apps/frontend/src/features/session/ownership.ts`. Immutable release/rollback, clear runtime ownership and cleanup. |
| Retailor | `docs/tickets/README.md`, `docs/operations/RELEASE-STATUS.md` and `apps/backend/src/security/turnstile.ts`. Keep live origin changes aligned and constrain provider request, response and proof matching. |
| Roomedy | `docs/tickets/README.md`, `docs/operations/HOSTED_ACCEPTANCE.md`, `apps/backend/src/security/turnstile.ts` and `apps/frontend/src/styles/tokens.css`. Separate witnessed hosted results from pending checks, verify the expected host, and use shared semantic styles. |
| Choreograph | `docs/tickets/README.md`, `infra/Dockerfile.frontend` and `apps/frontend/app/tokens.css`. Limit image inputs to reviewed files and give design tokens a clear source. |
| Voyagenda | `docs/tickets/README.md`, `docs/LESSONS_LEARNED.md` and `apps/frontend/src/features/export/projection.ts`. Keep services proportionate and derive release materials from accepted data. |

## 34. Portfolio proof, learning outcome and demonstration script

Use **Bagged** as the case-study name with a descriptor such as **A reusable WordPress website for independent food businesses**. Show the starter and its scope, native Elementor layout and menu editing, the Specials plugin, local Codex/MCP workflow and static-plus-Playground release. The bakery screenshots and live pages use the plain Bakery label and customer-facing style.

Suggested short demonstration:

1. From the case study, open the bakery site. Show Home, the readable food menu, a seasonal special and Visit on mobile.
2. Return to the case study and select **Try the editor**. Start the personal WordPress copy from its separate guide and open Elementor.
3. Add Cardamom Morning Bun in Elementor. Change the Home headline, photo and section order. Publish and preview both Pages in the same instance.
4. Publish Friday focaccia, show the fourth special and reset to the original three, twelve menu rows and original Pages.
5. Show a redacted local Codex/MCP create/edit receipt and the theme/plugin/content ownership map.
6. Show evidence from the café and restaurant adaptations and the repeatable reconstruction and backup rehearsal.

The agent performs development and verification. The owner should be able to explain Pages versus Specials, database content versus files, theme versus plugin, native Elementor structure, draft versus publication, static export versus running WordPress and Free versus Pro. The portfolio should honestly describe how Codex assisted the build and which platform behaviors were verified.

Prepare the README cover and a separate exact 4:3 Upwork thumbnail during handoff after the product visuals are settled. Use verified screenshots or faithful approved artwork, a prominent Bagged name, and a short descriptor such as **WordPress Food Website Starter**. Confirm thumbnail dimensions and small-card legibility. Tie portfolio claims and labels to actual local or hosted evidence.

This can establish real Elementor Free design/responsive authoring, custom theme work, WordPress content modeling, agent-driven local development and isolated editing delivery. It does not prove Pro Theme Builder, premium dynamic integrations, WooCommerce, ACF, production MySQL tuning, live-server security or multi-client maintenance. Add those claims only after separately doing and verifying them.

## 35. Definition of done and future handoff

The implementation is complete when there is evidence for the four bakery destinations, all three editing tasks, the official Free MCP create and same-page edit, same-instance preview, reset, isolation, recovery, free export, clean setup and a successful restore. Verify that a café and a restaurant can reuse the starter through the documented controls. Verify the menu, hours and optional Specials behavior in those copies.

The agent must have performed the work through the local Codex workflow rather than handing the owner a manual implementation checklist. Document any unavoidable OS/account handoff, bounded non-MCP actions and exact platform limitations. No claim of universal MCP control or zero human consent is permitted.

Before publication, check both packages for private files, credentials and development URLs. Verify the bakery’s seven content pages, its 404, the customer-only design and absence of editor links. Follow the portfolio case study’s editor link and verify the Free editing controls and matching starting content.

The build progress record tracks the current review phase. Application work starts with the feasibility slice in section 30 after the product and ticket checkpoints. Hosted acceptance follows a reviewed release and separate publication authorization.

### Conversation-to-plan coverage

| Promise to preserve | Controlling documentation |
| --- | --- |
| A starter for food-business websites, with a fictional bakery as the example. | Sections 1, 3–6, 8–12 and 34. |
| Bagged is the project brand. `trybagged.com` is the intended domain. The public fictional example uses a plain Bakery label and USD-only prices. | Sections 1, 4, 11, 20–21, 27, 29 and 34. |
| Editable menus, visits and specials that work for cafés and restaurants. | Sections 8–12, 29 and 31. |
| Bakery design uses bakery content. WordPress credit and the editor entry live on the portfolio side. | Sections 1, 5–8, 13, 20, 24, 29 and 34. |
| Owner directs everything through the local Codex agent. | Sections 15–18 and 36.1/36.8/36.12. |
| WordPress supplies the dashboard; Elementor supplies visual page editing. | Sections 2, 10 and 12. |
| We choose useful editable parts; some structures remain code-owned. | Sections 10–12 and 26. |
| Local MCP serves the developer; visitors edit their own clean copies. | Sections 13, 19 and 36.11. |
| Free does not mean Pro unlocked locally, universal MCP control or free Codex usage. | Sections 26–27 and 36.9. |
| Responsive public site, desktop Elementor editor and honest phone/tablet guidance. | Sections 6, 23, 29–30 and source S62. |
| Temporary browser storage, public browsing without signup and the release costs for the food-business site. | Sections 2–4, 13 and 27. |
| Publish in the sandbox changes that copy; public updates require a new release. | Sections 6, 13 and 20. |

**Current evidence:** primary platform research and inherited repository lessons are documented. The two documents are revised and checked separately from future application acceptance. Local Elementor connectivity, app compatibility, hosting deployment and personal design approval remain unperformed.

## 36. Elementor MCP and the local Codex workflow: setup, proof and limits

### 36.1 The requirement and the honest automation promise

Codex is responsible for constructing the whole planned demo. Use the official Elementor MCP for supported native Elementor authoring, direct source editing for PHP/CSS/JS, Studio/WP-CLI for WordPress configuration/content operations, and Codex's in-app browser for real editor/front-end verification. All setup/runbook steps are addressed to Codex. Routine coding, terminal work, page assembly and browser verification must be carried out by the agent, not left as a list of manual tasks for the owner.

**This is a complete agent build workflow, not a promise that every operation is exposed through MCP.** The build must include a real MCP-created page and a subsequent MCP edit to that same page. A screenshot, imported static HTML or a server shown as connected is insufficient evidence. Anything completed through another tool must be described accurately.

There is no extra Elementor MCP connection charge for supported Free features. Codex usage is covered by the user's existing plan/usage terms, not by Elementor's free connector. Do not buy Elementor Pro, Elementor AI, Studio AI credits or a third-party paid MCP plugin to satisfy this baseline. [S54](https://elementor.com/mcp/)

### 36.2 Pick the official connector and compatible free features

Use the connector built into Elementor Core, reached from Elementor → Elementor MCP. Similar-looking third-party products, the standalone WordPress MCP Adapter, Studio MCP and Angie are separate tools. The official free path does not require installing all of them.

Elementor's MCP guides list Core 4.3.0+ and WordPress 6.8+. WordPress documents its built-in Abilities API from 6.9 onward. For this project choose a supported stable WordPress version at or above 6.9 with the required API available, plus a compatible stable Elementor release, and pin the pair that actually passes the gate. The published 6.8 floor alone is not evidence that a particular MCP installation works. [S63](https://developer.wordpress.org/apis/abilities-api/) One setup article mentions both Core and Pro, while the dedicated build guide and pricing explanation distinguish Core's basic tools from optional Pro features. Pro is not selected here. Older beta-launch instructions are historical and are not a reason to enable beta updates now. [S47](https://elementor.com/help/how-to-connect-elementor-to-an-ai-tool-using-mcp/) [S48](https://elementor.com/help/how-to-build-and-edit-your-site-using-elementor-mcp/)

Enable the Atomic/V4 editor where needed: Elementor → Editor → Settings → Atomic Editor → Activate, using the equivalent current label in the installed stable version. Prefer its supported free layout/text/image primitives for the agent-built main pages. Check the discovered schemas and the real Free editor before selecting a widget. Availability in a marketing example or Pro catalog does not establish free availability.

The vendor's 4.4 release notes add support for selected legacy widgets. Verify the native elements and operations used in Home, Menu and Visit on the pinned version. Record any coverage gaps. [S53](https://wordpress.org/plugins/elementor/)

### 36.3 Prepare the local site and HTTPS

Use the persistent local Studio instance as Codex's MCP target, with its actual HTTPS URL, required plugins active and a working native Elementor canvas. The fresh-site command in section 16 now includes --https and --skip-browser. For an existing site, enable the custom domain/HTTPS in Studio Settings rather than creating another site or wiping content.

Studio generates a local CA and provides Windows certificate-trust handling. Confirm the site opens without a certificate warning, then separately test the MCP client. Browser trust alone does not prove the client's HTTP stack trusts the same certificate. If transport trust fails, fix the supported certificate/runtime trust configuration and retry. Do not disable TLS verification, bypass a browser security interstitial or create a public tunnel just to hide a local problem. OS trust/hosts prompts may require the owner to complete the system action. [S52](https://wordpress.studio/docs/ssl-in-studio/)

Keep Studio running while Codex uses MCP. A local .wp.local address on this PC is not automatically reachable by an unrelated cloud runner. Use the local Codex executor for this workflow. No public WordPress hosting is needed for local authoring.

### 36.4 Enable Elementor MCP and obtain its actual connection details

Codex operates the local WordPress admin through the in-app browser, using the intended local development administrator. The synthetic visitor account is created separately by clean public fixtures:

1. Open Elementor → Elementor MCP, or the equivalent entry under Elementor → Editor.
2. Enable MCP access and select the Codex client tab.
3. Read the acknowledgment that generating the connection creates a WordPress application password, then generate the client setup details.
4. Use the exact endpoint, transport and authentication from that local site's generated setup. Do not invent an endpoint based on a third-party tutorial.
5. Record only redacted metadata in project docs: connector name, site identity, versions and accepted transport. Keep the actual credential in private local configuration.

These actions create developer access to the local site; this documentation task does not perform them. Generating the credential is not the same as purchasing a plugin or signing visitors into an external service. The connector operates with the authorizing user's permissions and does not grant capabilities the account lacks. [S47](https://elementor.com/help/how-to-connect-elementor-to-an-ai-tool-using-mcp/)

The generated prompt may contain a live application password or encoded Authorization header. Treat it as a secret. Do not commit it, add it to this public planning HTML, include it in screenshots or ship it in a Blueprint. Base64 encoding does not make a password safe to publish.

Creating persistent application-password access or accepting a security-sensitive authorization may require action-time confirmation or a user handoff under the active client/tool policy. Codex prepares the concrete settings, explains the exact required action and continues independent work. This consent boundary does not turn routine coding or page assembly into manual owner work.

### 36.5 Configure Codex through the desktop app or shared config

Prefer the desktop app's Settings → MCP servers / Add server route when available. Use the generated connection details and matching transport, then save and restart/reconnect the server as the app indicates. OpenAI documents shared Codex MCP configuration in config.toml; actual settings labels can vary by app build. [S49](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) [S55](https://learn.chatgpt.com/docs/developer-settings)

For file configuration, use the actual host's Codex configuration location, normally C:/Users/minat/.codex/config.toml, or a trusted project's .codex/config.toml. Preserve unrelated servers/settings. A portable project example must contain placeholders or environment references, never a real password.

The following is a **secret-free shape example**, not a working endpoint. Replace the entire placeholder URL with Elementor's generated URL. Use this HTTP form only when the generated connector uses HTTP; retain a documented STDIO setup if that is what the installed connector supplies.

```toml
[mcp_servers.elementor_local]
url = "https://bagged.wp.local/REPLACE_WITH_EXACT_GENERATED_MCP_PATH"
enabled = true
env_http_headers = { Authorization = "FOOD_SITE_ELEMENTOR_MCP_AUTH_HEADER" }
```

For an application-password Basic-auth route, the environment value must contain the **whole** header value: Basic followed by the Base64 encoding of username:application-password. Preserve the authentication scheme actually generated by Elementor. A bearer_token_env_var setting sends Bearer authentication and is not interchangeable with a Basic header. OpenAI supports explicit/static and environment-supplied HTTP headers; use its configuration reference for the installed client's accepted keys. [S50](https://learn.chatgpt.com/docs/config-file/config-reference) [S51](https://developer.wordpress.org/rest-api/using-the-rest-api/authentication/)

An environment reference works only when that variable reaches the actual Codex app/executor process. Setting $env: in an unrelated PowerShell tool shell does not update an already-running desktop process. Use the app's generated/private credential configuration, a supported credential helper, or a correctly supplied process environment; then reconnect and verify. If private static headers are used, keep that config private and outside Git. Do not publish a real connection entry as a supposedly reusable example.

OAuth login is only appropriate if the actual selected server supports it. Do not run codex mcp login as a universal fix for an application-password connection. Configuration is not complete until the tool catalog is callable in the intended chat/executor, including after any required restart or fresh chat.

### 36.6 The current PC's CLI limitation

A read-only check earlier in this planning chat on 16 November 2026 found C:/Users/minat/.local/bin/codex.cmd, but codex --version and codex mcp --help returned: **Codex Desktop CLI was not found. Open or update the Codex app.** This establishes a failing terminal launcher, not failure of the running desktop agent or a need to buy another plan.

Use the app/config-file route above. If a later implementation chooses the CLI route, first repair/install the supported launcher and successfully run its help; only then use its actual MCP subcommands. This packet neither repairs the launcher nor modifies the owner's Codex configuration. No Elementor MCP tools were available in this chat's current tool inventory at inspection, and no actual Elementor connection has been claimed.

### 36.7 Required real MCP smoke test

Perform the following on a disposable local draft after configuration, before broad page styling:

1. Discover the current tool/resource catalog. Record which real callable tools exist, not names guessed from a tutorial.
2. Read site identity and the supported element/schema information through those tools. Verify the target is the local demo.
3. Codex creates a small draft page through MCP using supported Free native elements: one container, a heading, short text and a button. No whole-page HTML-widget substitute.
4. Open that draft in the real Elementor canvas and confirm the individual elements are selectable/editable.
5. Codex changes that same page's heading and one style/layout value through MCP. Read it back through MCP and inspect the resulting canvas/front-end preview.
6. In the desktop editor, test a responsive breakpoint setting through the connector if exposed. This configures phone presentation; it is not editing from a phone. Record a non-MCP fallback where needed.
7. Reorder two native sections and replace an image through discovered Free operations if available. Codex uses a tested import/CLI/in-app-browser path for an unsupported bounded action and labels that fallback; native MCP creation and same-page editing remain mandatory.
8. Save a redacted receipt with versions, page ID, actual tools/actions, free elements, read-back evidence, any fallback and pass/fail. Inspect real pending/error/retry states while connecting and editing.

Draft generation is not public publication. After the actual local page is inspected, publish within the authorized local build scope using a supported tool or WP-CLI path. The static public site changes only after its separate release/export action.

Suggested safe first task for Codex:

```text
Use the configured official Elementor MCP on the local bakery demo site.
Discover its current tools and supported Free element schemas first.
Create a native editable draft called MCP Free Smoke with a container,
heading, paragraph and button. Read it back, then change that same heading
and one spacing value through MCP. Verify both edits in the real Elementor
canvas using Codex's in-app browser. Report exact tools, versions, free
elements and any missing capability. Do not buy/install Pro, call Elementor
AI, publish externally, or expose connection credentials.
```

This is a proposed future acceptance task, not an already-passed test. Failure of either native creation or same-page editing is an unmet requirement to report before proceeding; it cannot be replaced by an attractive static mockup.

### 36.8 How Codex completes the rest of the build

| Work | Primary path | Limitation / alternative |
| --- | --- | --- |
| Native Home/Menu/Visit layouts and supported styling | Official Elementor MCP using tested Free elements. | Element/schema/version coverage must be discovered; verify real canvas editability. |
| Theme header/footer, archives and PHP templates | Direct repository file edits and Studio synchronization. | This demonstrates custom theme development, not purchased Elementor Theme Builder. |
| Special registration and native content | Minimal plugin PHP plus Studio/WP-CLI or admin automation. | MCP does not automatically expose arbitrary plugin internals. |
| Ordinary content, layout and media edits | Supported Free native elements, WordPress tools and actual admin. | Edit menu prices as display text and check the rendered page. |
| Media, fixtures and reproducible content | Verified WP/Elementor import tools and scoped local scripting. | Remap IDs/URLs and check licenses, rather than rewriting arbitrary serialized data blindly. |
| Setup, activation, backups and release packaging | Studio/WP-CLI and local tools. | Requires actual command/file/network access; never invent a completed command. |
| Visual and responsive acceptance | Codex's in-app browser and actual editor/site. | MCP success alone does not prove desktop editing, accessibility or responsive site presentation. |

Codex should implement these alternatives itself where authorized. The owner may still need to handle an OS trust dialog, a service consent/credential action or personal visual review that cannot be delegated; those are identified tasks, not hidden development work.

### 36.9 Limits the owner must see before implementation

| Limit | Practical consequence |
| --- | --- |
| Free versus Pro | Paid forms/popups, advanced dynamic workflows, theme building and premium elements are not unlocked by MCP; paid tiers differ. Implement the selected functions with our own theme/plugin; do not copy or bypass paid code. |
| Atomic versus legacy | Prefer V4 for MCP pages. A published list of some supported legacy widgets is not support for every V3 widget, add-on or old client site. |
| Additional plugin abilities | Additional plugins, including optional ACF/WooCommerce, are not universally controlled just by installing Elementor. Angie can add tools/ability bridging, but it is optional; no Angie inference/AI-credit dependency is selected. |
| Local execution and trust | Local Studio must run, the endpoint must be reachable by the actual Codex host, and credentials/TLS must work. A cloud agent cannot be assumed to reach this PC's loopback site. |
| Desktop tool availability | A saved configuration or connected badge is not proof tools are usable in this chat. Verify the live catalog and an actual call. Managed app policy may also constrain custom servers. |
| Visitor sandbox | A browser-only Playground is not automatically an externally reachable desktop MCP server. Codex authors the persistent local source site; visitors edit their own isolated seeded copies. |
| Static public hosting | Cloud Run serves the static output and the editor guide's Start check. Codex changes the local source, then rebuilds and releases; the host has no WordPress MCP endpoint. |
| Free static export | Simply Static's free crawler is not its paid full Elementor integration. Test page assets and selected widgets as already required in section 20. |
| Cost meaning | Elementor MCP connection is free for supported Free work; development consumes the existing Codex plan/usage. Visitors trigger no AI calls in this design. |
| Permission and publishing | The agent inherits real WP permissions and cannot bypass OS/app restrictions. Draft creation, local publication and public deployment are distinct actions. |
| Reliability | Version bugs, edit conflicts, timeouts or an unsupported operation can require a code/CLI/IAB fallback. Do not promise unlimited, flawless or MCP-only control. |

### 36.10 Troubleshooting and credential cleanup

| Symptom | Investigate | Correct outcome |
| --- | --- | --- |
| MCP menu missing | Installed stable versions, active plugin, admin role, Atomic settings and required abilities/runtime. | Record the actual missing prerequisite; do not buy Pro or enable a beta reflexively. |
| Application password cannot be generated | WordPress feature availability, user role and local environment/HTTPS. | Restore the supported authentication path; no shared main-account password workaround. |
| 401 / 403 | Exact site/user/application password, complete Basic header, process environment and account permissions. | Fix only the matching connection; no automatic OAuth or privilege bypass. |
| TLS / connection refused | Studio/site status, URL/port, DNS/domain and client's certificate trust. | Correct local setup; preserve TLS verification. |
| Connected but no usable tools | Actual catalog, client server reload, chat/executor scope, version compatibility and app policy. | Prove a real tool call; otherwise report the remaining blocker. |
| Widget unsupported or requests upgrade | Installed Free catalog and MCP schema for that editor mode. | Use a permitted primitive or our code/CLI/IAB alternative; disclose the changed path. |
| Change seems absent | Target page ID, draft versus published status, edit conflict, actual read-back and generated CSS/cache. | Preserve work and fix the owning stage; do not rebuild unrelated pages. |

For disconnect, revoke the corresponding application password from WordPress Users → Profile → Application Passwords, or turn off MCP access from Elementor's MCP screen. Disable/remove the matching private Codex server entry as appropriate. Preserve unrelated application passwords and connectors. [S56](https://make.wordpress.org/core/2020/11/05/application-passwords-integration-guide/)

Never seed the local developer account, application-password records or Authorization values into the public visitor package. Build the sandbox from clean allow-listed fixtures, not a raw credential-bearing development backup; turn off unnecessary MCP access in visitor copies where supported. A full local backup stays private. Release scans must include this credential boundary.

**Planning evidence, 21 November 2026:** runbook researched and an earlier CLI launcher failure recorded. MCP setup, authentication and native page actions remain to be verified during the feasibility slice.

### 36.11 Local development, remote clients and visitors are different roles

| Role | Where WordPress runs | How editing happens | Required account/connection |
| --- | --- | --- | --- |
| Mina developing this demo | Persistent Studio site on this PC. | Mina asks in Codex; agent uses files, commands, local Elementor MCP and the in-app browser. | Existing Codex account plus private local WP/MCP authorization. |
| Developer maintaining a remote client site | Authorized hosted WordPress installation. | Same Codex app can use that site's MCP; source access/SSH/CLI require separately provided tools. | Client-authorized WP account/credentials and reachable endpoint. |
| Portfolio visitor trying our demo on desktop | Temporary browser-local Playground. | Direct WordPress/Elementor editing, guided by a few tasks. | Synthetic auto-login; no Codex, AI subscription or developer MCP credential. |
| Bakery customer on any supported device | Static Pages files. | Reads the menu, hours and specials on the customer website. | Public browsing. |

Codex does not need a remote production server to author local Elementor pages. MCP is the connection to the running target, and local HTTP is still HTTP. Keep the same local site identity across files, commands, MCP and preview. A cloud task cannot be assumed to reach `bagged.wp.local` on this computer. [S60](https://learn.chatgpt.com/docs/environments/modes)

No remote-user Codex/MCP product is being built. The visitor experience does not proxy our agent or credentials. For a future hosted client, permission to connect or edit is site-specific; this local demo authorization does not transfer to a live business installation.

### 36.12 Agent-first operating contract and completion evidence

Start from the owner's request in the Codex desktop app and carry it through implementation and verification. Prefer purpose-built commands/MCP where sufficient, then supported source/import paths, then actual in-app-browser automation for UI gaps. This is a tool-selection order, not a reason to stop when the first path lacks an operation.

For every finished change, record the affected site/page/source, actual tool path, saved/read-back result, relevant rendered checks and promoted release inputs. Describe a browser/CLI fallback accurately. Do not require the owner to drag elements, paste code, run shell commands or manually test as routine implementation.

If the remaining step needs OS elevation/trust, private consent/sign-in, unavailable tool access or the owner's design decision, complete independent work first and state the exact action/reason. Keep authorization proportionate to the task; avoid invented approval gates for ordinary local edits. Successful MCP calls alone do not certify responsiveness or accessibility.

The intended whole demo can be built using the local Codex app with this combination of tools. Exact machine/version compatibility and tool coverage remain acceptance gates; this is not a guarantee of flawless unlimited automation. Local Pro restrictions in section 26 apply equally to direct editing and MCP.

## 37. Primary research register

Platform references S01–S65 were researched on 16 November 2026. Sources S66–S70 were reviewed on 20 November 2026 for the food-business revision. Use supported WordPress and PHP versions and record the exact tested combination during feasibility. The example business, module names and milestone order are planning decisions.

| ID | Primary source | What it supports |
| --- | --- | --- |
| S01 | [WordPress requirements](https://wordpress.org/about/requirements/) | Conventional PHP/MySQL/MariaDB hosting differs from the selected SQLite demo path. |
| S02 | [Studio pricing](https://wordpress.studio/pricing/) | Free local app/CLI/sites and separate optional AI/hosting costs. |
| S03 | [Studio documentation](https://wordpress.studio/docs/) | Windows installation and local tools. |
| S04 | [Studio CLI reference](https://wordpress.studio/docs/cli/) | Current create/start/status/WP-CLI/export commands, skip-browser and deprecated site subcommands. |
| S05 | [Playground Blueprint initialization](https://developer.wordpress.org/playground/developers/apis/javascript-api/blueprint-json/) | Real iframe instance configured from a Blueprint. |
| S06 | [Playground web instance](https://developer.wordpress.org/playground/handbook/web-instance/) | Browser-local WordPress and editing tools. |
| S07 | [Playground Query API](https://developer.wordpress.org/playground/developers/apis/query-api/) | Login, storage=temp, Blueprint URLs and initial navigation. |
| S08 | [Playground limitations](https://developer.wordpress.org/playground/developers/limitations/) | Temporary lifecycle, browser/performance limitations and limited browser WP-CLI support. |
| S09 | [Playground CLI](https://developer.wordpress.org/playground/developers/local-development/wp-playground-cli/) | Local development, Node requirement, mounts, recipes and persistence distinctions. |
| S10 | [Using Blueprints](https://developer.wordpress.org/playground/blueprints/using-blueprints/) | URL/client initialization, resource packaging and CORS requirements. |
| S11 | [Register custom post types](https://developer.wordpress.org/plugins/post-types/registering-custom-post-types/) | Content types belong in a plugin. |
| S12 | [Block theme structure](https://developer.wordpress.org/themes/core-concepts/theme-structure/) | style.css, templates and block-theme file structure. |
| S13 | [Global settings/styles](https://developer.wordpress.org/themes/core-concepts/global-settings-and-styles/) | theme.json and user/database overrides. |
| S14 | [ACF Pro feature boundary](https://www.advancedcustomfields.com/pro/) | Repeater, Gallery, ACF Blocks and other paid features. |
| S15 | [Optional ACF register fields via PHP](https://www.advancedcustomfields.com/resources/register-fields-via-php/) | Optional later field-group definitions; not a V1 dependency. |
| S16 | [Carbon Fields documentation](https://docs.carbonfields.net/) | Code-defined custom fields and Composer installation. |
| S17 | [Simply Static installation](https://docs.simplystatic.com/article/85-install-simply-static) | Free generation, local prerequisites and separate paid integrations. |
| S18 | [Cloud Run container contract](https://docs.cloud.google.com/run/docs/container-contract) | Port binding and container runtime requirements. |
| S19 | [Cloud Run pricing](https://cloud.google.com/run/pricing) | Request-based billing, free tier and transfer charges. |
| S20 | [Cloud Run quotas and limits](https://docs.cloud.google.com/run/quotas) | HTTP response sizes and service limits. |
| S21 | [Studio import/export](https://wordpress.studio/docs/import-export/) | Full-site ZIP, SQL export and restore behavior. |
| S22 | [Turnstile content security policy](https://developers.cloudflare.com/turnstile/reference/content-security-policy/) | Script and frame allowances on the guide. |
| S23 | [WordPress plugin security](https://developer.wordpress.org/plugins/security/) | Validation, sanitization, escaping and permissions. |
| S24 | [Secure plugin development](https://learn.wordpress.org/tutorial/introduction-to-securely-developing-plugins/) | Capabilities and safe input/output handling. |
| S25 | [Carbon Fields FAQ](https://carbonfields.net/faq/) | Free/open-source model and Complex repeatable fields. |
| S26 | [Elementor MCP](https://elementor.com/blog/elementor-mcp-beta/) | Editor support and Free/Pro boundaries. |
| S27 | [WordPress MCP Adapter](https://github.com/WordPress/mcp-adapter) | Registered-ability access rather than universal plugin control. |
| S28 | [Studio MCP](https://wordpress.studio/docs/mcp-on-studio/) | Optional local agent connector. |
| S29 | [WordPress agent skills](https://github.com/WordPress/agent-skills) | Official development and Playground guidance. |
| S30 | [WordPress Plugin Check](https://github.com/WordPress/plugin-check) | Optional plugin review and CLI/runtime setup caveats. |
| S31 | [Studio preview lifecycle](https://wordpress.com/blog/2025/12/17/how-to-manage-multiple-client-sites/) | Free-account requirement and seven-day update-based expiry. |
| S32 | [Simply Static source](https://github.com/Simply-Static/simply-static) | Free export scope and limitations of server-dependent features. |
| S33 | [Playground quick start](https://developer.wordpress.org/playground/handbook/quick-start-guide/) | Autosave versus explicit temporary storage, export and restore concepts. |
| S34 | [Studio site tools](https://wordpress.studio/docs/sites/) | Site/admin access, configuration and local email capture. |
| S35 | [Native dynamic block rendering](https://developer.wordpress.org/block-editor/getting-started/fundamentals/static-dynamic-rendering/) | PHP-rendered WordPress blocks without the ACF Pro block framework. |
| S36 | [Elementor Free versus Pro](https://elementor.com/help/elementor-pro-vs-free/) | Free visual widgets/Shortcode and the premium feature boundaries. |
| S37 | [Elementor dynamic content](https://elementor.com/help/intro-to-dynamic-content/) | Native dynamic-tag/CPT theme-template workflow and its Pro boundary. |
| S38 | [Elementor Theme Builder](https://elementor.com/help/the-elementor-theme-builder/) | Header/footer/archive theme-building features require the appropriate Pro plan. |
| S39 | [Custom WordPress shortcodes in Elementor](https://elementor.com/blog/how-to-create-a-wordpress-shortcode/) | Optional shortcode integration background; not required in the baseline. |
| S40 | [Simply Static Elementor support](https://docs.simplystatic.com/article/207-set-up-elementor) | Free asset crawler versus the paid fuller integration, search and editor Push. |
| S41 | [Elementor development package](https://github.com/elementor/elementor/blob/main/package.json) | The official project uses Playground CLI; this is not our runtime compatibility certificate. |
| S42 | [Classic theme templates](https://developer.wordpress.org/themes/classic-themes/basics/template-files/) | PHP templates and standard WordPress content rendering. |
| S43 | [Elementor CLI](https://developers.elementor.com/docs/cli/) | Official CSS/library tasks; verify exact installed commands and import scope. |
| S44 | [Install Elementor Core](https://elementor.com/help/find-install-wordpress-plugins/) | Free plugin installation and skipping optional account creation. |
| S45 | [Elementor migration](https://elementor.com/help/site-migration/) | URL changes, generated CSS and cache checks after moving content. |
| S46 | [Elementor Site Settings](https://elementor.com/help/site-settings/) | Global color/type/layout settings and theme-style coordination. |
| S47 | [Connect the official Elementor MCP](https://elementor.com/help/how-to-connect-elementor-to-an-ai-tool-using-mcp/) | Dashboard/client selection, application-password setup, roles and disconnection. |
| S48 | [Build and edit with Elementor MCP](https://elementor.com/help/how-to-build-and-edit-your-site-using-elementor-mcp/) | Native Atomic authoring, free/basic support and optional Pro/Angie boundaries. |
| S49 | [Codex MCP configuration](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) | App/CLI/shared config, transports and reconnection/tool discovery. |
| S50 | [Codex configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference) | HTTP authentication/header/environment configuration keys. |
| S51 | [WordPress REST authentication](https://developer.wordpress.org/rest-api/using-the-rest-api/authentication/) | Application-password Basic authentication and user permissions. |
| S52 | [HTTPS in Studio](https://wordpress.studio/docs/ssl-in-studio/) | Local domains, certificates and Windows trust handling. |
| S53 | [Elementor Core plugin/changelog](https://wordpress.org/plugins/elementor/) | Stable free plugin and version-specific MCP/legacy-widget additions. |
| S54 | [Official Elementor MCP overview/FAQ](https://elementor.com/mcp/) | Free connection, Atomic scope, draft output and separate AI-tool cost. |
| S55 | [Codex desktop developer settings](https://learn.chatgpt.com/docs/developer-settings) | Desktop integration controls and shared Codex configuration. |
| S56 | [WordPress application-password guide](https://make.wordpress.org/core/2020/11/05/application-passwords-integration-guide/) | Credential lifecycle, storage and revocation concepts. |
| S57 | [WordPress administration screens](https://wordpress.org/documentation/article/administration-screens/) | Built-in dashboard, content/media/settings and theme controls. |
| S58 | [WordPress custom post types lesson](https://learn.wordpress.org/lesson/custom-post-types/) | Registering a type provides native admin management screens. |
| S59 | [Elementor localhost licensing](https://elementor.com/help/i-use-elementor-with-a-localhost-can-the-license-be-transferred-to-the-real-server/) | Localhost activation allowance does not unlock Pro for free. |
| S60 | [Codex execution environments](https://learn.chatgpt.com/docs/environments/modes) | Local/worktree execution versus cloud environment and local-service access. |
| S61 | [Get started with Elementor](https://elementor.com/help/get-started-with-the-elementor-plugin/) | Visual plugin editor within WordPress and optional paid upgrade. |
| S62 | [Elementor system requirements](https://elementor.com/help/requirements/) | Desktop-only editor support; responsive page design is a different capability. |
| S63 | [WordPress Abilities API](https://developer.wordpress.org/apis/abilities-api/) | Built-in API availability from WordPress 6.9; verify the actual connector runtime. |
| S64 | [WordPress Reading settings](https://wordpress.org/documentation/article/settings-reading-screen/) | Assigning a static Home Page separately from the Posts page. |
| S65 | [WordPress permalink settings](https://wordpress.org/documentation/article/settings-permalinks-screen/) | Readable route structure and saved permalink configuration. |
| S66 | [Reuse containers](https://elementor.com/help/reusing-containers/) | Native container duplication and reuse. Verify the exact installed editor mode. |
| S67 | [register_post_type reference](https://developer.wordpress.org/reference/functions/register_post_type/) | Rewrite, archive and block editor support for Specials. |
| S68 | [W3C images of text guidance](https://www.w3.org/WAI/WCAG21/Understanding/images-of-text.html) | Use real menu and hours text. |
| S69 | [Tartine NYC menus](https://www.tartine.nyc/menus) | Restaurant example of separate menu groups and service times. |
| S70 | [Café Tartine Visit](https://cafe-tartine.com/en/visit/) | Café example of hours, directions, contact and service information. |
| S71 | [Cloud Run custom domains](https://docs.cloud.google.com/run/docs/mapping-custom-domains) | Direct mapping availability, managed HTTPS and Preview limitations. |
| S72 | [Turnstile server-side validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) | Siteverify, proof shape, expiry, hostname and action. |
| S73 | [Cloud Run rollouts and rollbacks](https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration) | Testing a tagged revision and moving traffic to a known release. |
| S74 | [Cloud Run maximum instances](https://docs.cloud.google.com/run/docs/configuring/max-instances) | Scaling configuration and limits during traffic changes. |
| S75 | [Cloud Run secrets](https://docs.cloud.google.com/run/docs/configuring/services/secrets) | Runtime secret versions and service-account permissions. |
| S76 | [Turnstile testing](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) | Local and automated checks with dummy keys. |
| S77 | [Google Cloud Free Tier](https://docs.cloud.google.com/free/docs/free-cloud-features) | Billing-account allowances for Cloud Run, Artifact Registry and Secret Manager. |
| S78 | [Cloudflare DNS proxy status](https://developers.cloudflare.com/dns/proxy-status/) | DNS-only records for direct domain mapping and certificate provisioning. |
| S79 | [Cloud Run minimum instances](https://docs.cloud.google.com/run/docs/configuring/min-instances) | Starting at zero with request-based billing. |
| S80 | [Google Cloud network pricing](https://cloud.google.com/vpc/pricing) | Destination-dependent transfer charges. |
| S81 | [Turnstile plans](https://developers.cloudflare.com/turnstile/plans/) | Free widget allowance. |
| S82 | [Starter Bakery about page](https://starterbakery.com/pages/about) | Examples of photography showing food and bakery work. |
| S83 | [Breads Bakery menu](https://www.breadsbakery.com/menu/bakery/) | Text categories, item names, display prices and descriptions. |
| S84 | [Pophams locations](https://pophamsbakery.com/pages/locations) | Paired addresses and hours, and separate menu navigation. |
| S85 | [Visit Kew](https://www.kew.org/kew-gardens/visit-kew-gardens) | Prominent opening times, directions and visitor actions. |

**Source-use boundary:** primary docs support the factual platform claims. Local repository files support the inherited lessons. Validate Bagged’s own implementation, paid allowances and deployment independently of the source projects.

Sources about ACF, Carbon Fields, block themes and shortcodes retain their role as background. Use sections 1–4, 12, 20, 25 and 26 for current scope. WordPress and Elementor planning research began on 16 November 2026. Cloud Run, DNS and Turnstile documentation was checked on 21 November 2026.

The PM overview summarizes the current blueprint. Compatibility, app integration and hosted acceptance require the separate checks in sections 29 and 30.

Local ticket commits are authorized by the owner's later instruction on November 21, independently of the provisional ticket-plan review. The file allocation and 10% usage checkpoint are recorded in the [commit plan](tickets/COMMIT_PLAN.md) and AFK decision ledger.

On November 22 the owner resumed BAG-042 through BAG-046, lifted the usage cutoff for this work, and approved one local commit per ticket. The native restaurant patterns and setup kit, workspace switcher, Bagged favicon, and Elementor onboarding were verified in the local release. [Acceptance record](validation/BAG-042-046.md)

<!-- build-progress:start -->
## Build command progress

Current phase: **local workflow finished**
Next action: Keep local normal Codex on the default port. Resume the owner acceptance checklist when requested and hold hosted deployment and publication for explicit authorization.
Active ticket: none
Phase prompts: delegated during AFK
Local commits approved: no

AFK mode: AFK-SESSION-001
Provisional owner reviews: 04-decisions, 05-tickets, 09-visual-review, 10b-security-review

### AFK decisions

- **AFK-0001** (AFK-SESSION-001, 2026-11-21T15:02:07+00:00, 05-tickets): Use BAG ticket IDs and plan the smallest native WordPress slice before full authoring. Group the remaining build into source/seed, bakery, guide, and local release tickets with separate owned review phases.
  Reason: The approved prompt proposes BAG. Real Elementor, export and Playground compatibility are the largest unknowns, and the rest of the app is intentionally small.
  Consequence / reversibility: The queue and file ownership are reviewable and can be changed without history edits. Broader authoring stays dependent on real native-runtime evidence; record specific external checks.
  Owner review requested on return: yes. Evidence: docs/WORDPRESS_DEMO.md §§29–31, 34–36, Approved 05-tickets prompt SHA 98bbd5fe2f90e4b6780c973ca87641ff33cf3c68dbe74ecd8aa6769e509afd17
- **AFK-0002** (AFK-SESSION-001, 2026-11-21T15:04:19+00:00, 05-tickets): Proceed with the focused BAG-001–006 implementation queue.
  Reason: One WordPress feasibility slice precedes the reusable foundation, public site, editor guide and one-container release. The queue covers the approved scope and documents verification and permissions.
  Consequence / reversibility: Implementation can proceed in AFK mode. The plan remains reversible and the owner’s result review remains outstanding.
  Owner review requested on return: yes. Evidence: docs/tickets/README.md, docs/tickets/BAG-000-plan.md through BAG-006-rehearsal.md, Checked 28 local ticket links, the ordered dependencies and the linked acceptance references. Git index empty and git diff --check passed.
- **AFK-0003** (AFK-SESSION-001, 2026-11-21T15:04:37+00:00, 06-plan-commit): Defer BAG-000 and subsequent local Git staging and commits until specifically authorized.
  Reason: The Phase 05 approval and AFK activation authorize the workflow and ordinary decisions. No local Git permission is recorded.
  Consequence / reversibility: Work remains unstaged in the current worktree; a later authorized planning allocation and commits are possible.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-000-plan.md, git status, empty index, build progress git.local_commits_approved=false
- **AFK-0004** (AFK-SESSION-001, 2026-11-21T15:05:29+00:00, 07-build): Use the official standalone wp-studio npm CLI in an ignored Bagged tool directory for BAG-001.
  Reason: Studio and PHP are missing from PATH, while Node/npm and the official standalone distribution are available. A local prefix avoids a global install.
  Consequence / reversibility: The CLI can be replaced or removed within the workspace. Studio site metadata, local transport and native editor evidence still need verification.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-001-feasibility.md, https://wordpress.studio/docs/cli/, Node v24.22.1 and npm v10.9.9 found; studio, wp and php absent on PATH
- **AFK-0005** (AFK-SESSION-001, 2026-11-21T15:08:53+00:00, 07-build): Defer Studio first-run terms acknowledgment and persistent local Elementor MCP access in BAG-001. Use the official WordPress Playground CLI for an independent native WordPress round trip.
  Reason: Studio CLI 2.3.1 reached an explicit Automattic terms notice and an interactive site-creation prompt. The separate Elementor connector creates persistent application-password access and no such permission is recorded. Playground is the documented local alternative.
  Consequence / reversibility: No claim of a configured Studio site or an official MCP create/edit. Native Free pages, reading/saving, export and a browser editor can still be verified on the supported alternate runtime. Revisit the two deferred actions with the owner.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-001-feasibility.md, docs/WORDPRESS_DEMO.md §§15, 30 and 36, https://developer.wordpress.org/playground/developers/local-development/wp-playground-cli/
- **AFK-0006** (AFK-SESSION-001, 2026-11-21T15:28:50+00:00, 07-build): Proceed with BAG-002 runtime and source work while the export and browser proofs finish.
  Reason: Real WordPress 7.1.5, Elementor Free 4.4.1 and native Special publication were verified on the isolated authoring target.
  Consequence / reversibility: The native foundation can use the pinned official Playground CLI. Studio, official MCP, and any unfinished export or temporary browser items remain open until verified.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-001-feasibility.md, docs/tickets/BAG-002-foundation.md
- **AFK-0007** (AFK-SESSION-001, 2026-11-21T15:39:34+00:00, 07-build): Use the four newly generated bakery photographs as the BAG-003 fixtures.
  Reason: These images match the approved editorial setting and avoid a redistribution dependency. The checked Commons download endpoint returned HTTP 429.
  Consequence / reversibility: The photographs depict fictional food and can be bundled locally. The asset set will contain a counter hero, a second bread photo, pear and almond pastries, and rosemary focaccia.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-003-bakery.md
- **AFK-0008** (AFK-SESSION-001, 2026-11-21T16:13:23+00:00, 07-build): Replace the earlier local Git deferral with the owner’s explicit local staging and commit instruction. Check Codex usage at milestones and halt feature work at 10% remaining.
  Reason: The owner directly asked to “stage commit with file level plan, multiple logical commits with ticket prefix messages” in the latest user turn. This supplies independent permission for local Git work.
  Consequence / reversibility: Stage and inspect the reviewed, file-scoped groups in order. The earlier plan result review remains provisional. If usage reaches the threshold, commit the safe checkpoint and record exact remaining work.
  Owner review requested on return: yes. Evidence: Latest human message in this chat, docs/tickets/COMMIT_PLAN.md
- **AFK-0009** (AFK-SESSION-001, 2026-11-21T16:30:11+00:00, 07-build): Use official native browser-local save APIs for the BAG-004 full-recipe read-back alongside the in-app guide, reset and earlier native-canvas proof.
  Reason: The browser’s nested-frame input refused direct clicks, while the real WordPress and Elementor save APIs and rendered routes were verifiable in the same temporary scope.
  Consequence / reversibility: The evidence describes exactly which steps used the native APIs and leaves direct pointer input across all guide exercises for manual acceptance. The production guide has no automation controls.
  Owner review requested on return: yes. Evidence: docs/validation/BAG-001.md, docs/validation/BAG-006.md
- **AFK-0010** (AFK-SESSION-001, 2026-11-21T16:30:33+00:00, 08-performance): Package the public assets referenced by the rendered Bakery and styles instead of duplicating the entire Elementor asset crawl.
  Reason: The customer export includes tens of megabytes of editor-side assets. The official editor archive belongs to the separate Start flow and remains pinned.
  Consequence / reversibility: The release validator will check every retained customer asset from the HTML/CSS references. Previous package remains available for comparison and rollback.
  Owner review requested on return: yes. Evidence: docs/validation/BAG-006.md, docs/tickets/BAG-005-release.md
- **AFK-0011** (AFK-SESSION-001, 2026-11-21T16:35:45+00:00, 09-visual-review): Cap the hero photograph on short desktop viewports and reduce its phone crop slightly.
  Reason: At 1280 × 620, the call to action was visible but the photograph ended at 724 px. The 320 × 667 view cut off the last four pixels of the photo.
  Consequence / reversibility: Only the Bakery theme stylesheet changes. Keep the photo, section layout, buttons, loading surface and text. Re-export the real site and recheck responsive dimensions before recording the visual result.
  Owner review requested on return: yes. Evidence: Codex in-app viewport inspection at 1280 × 620, 768 × 1024, 390 × 844 and 320 × 667, docs/WORDPRESS_DEMO.md §§21–23
- **AFK-0012** (AFK-SESSION-001, 2026-11-21T16:52:07+00:00, 09-visual-review): Accept the corrected responsive design provisionally and proceed to quality and security.
  Reason: The native and static storefront fit at the measured viewport sizes. Image failure preserves the layout. Guide readiness, unavailability, reset and phone handoff were exercised.
  Consequence / reversibility: The owner's visual acceptance remains open. Keep the observed composition and behavior through the remaining local checks.
  Owner review requested on return: yes. Evidence: docs/validation/BAG-003-visual.md, Local release ef6eeae898bae053, Codex in-app desktop and phone screenshots
- **AFK-0013** (AFK-SESSION-001, 2026-11-21T16:56:58+00:00, 10b-security-review): Apply the exact public archive source list and the small live verification concurrency limit.
  Reason: These are the two substantial local findings with proportional fixes. They address accidental disclosure and verification saturation without adding accounts, a database or deploy-time work.
  Consequence / reversibility: Proceed with only the two scoped changes and keep manual hosted checks and owner review outstanding.
  Owner review requested on return: yes. Evidence: docs/validation/BAG-007-security.md, docs/validation/BAG-007-security.html, Audit artifact and Git index checked before review.
- **AFK-0014** (AFK-SESSION-001, 2026-11-21T17:02:10+00:00, 12-handoff): Use the actual Bakery screenshot and a simple Bagged typographic treatment for the two portfolio assets.
  Reason: The repository has no existing README cover or canonical graphic mark. The real storefront conveys the work and preserves the approved fictional bakery identity.
  Consequence / reversibility: Create separate wide and 4:3 compositions. The handoff will record the source, inspected dimensions, and the still-local verification scope.
  Owner review requested on return: yes. Evidence: README.md, docs/validation/BAG-003-visual.md, fixtures/media/README.md
- **AFK-0015** (AFK-SESSION-001, 2026-11-21T17:17:41+00:00, 03-product): Give Bagged a folded-bag identity in ink blue and warm paper, and use a real edit-to-menu hero. Give the fictional Bakery a separate editorial food treatment in tomato and cream.
  Reason: The owner asked for an eye-catching restaurant landing that markets the idea, stronger typography and colors, meaningful motion, and more interactive menu browsing.
  Consequence / reversibility: Two intentionally different experiences share responsive and accessibility standards. Design tokens remain easy to change after walkthrough.
  Owner review requested on return: yes. Evidence: docs/DESIGN_LESSONS.md, docs/REDESIGN.md#product-and-visual-system
- **AFK-0016** (AFK-SESSION-001, 2026-11-21T17:17:41+00:00, 04-decisions): Implement the route split, native authoring and first-party saved sandbox specified in the redesign brief.
  Reason: It addresses the missing product narrative and dashboard while demonstrating WordPress itself and retaining the static release architecture.
  Consequence / reversibility: Customer sample moves to /bakery/. Browser-native content can be resumed, and existing server design remains small. Smoke-test the pinned storage path before claiming persistence.
  Owner review requested on return: yes. Evidence: docs/REDESIGN.md, docs/REDESIGN.html, docs/DESIGN_LESSONS.md
- **AFK-0017** (AFK-SESSION-001, 2026-11-21T17:18:29+00:00, 05-tickets): Sequence BAG-008 to BAG-020 from research through integrated restaurant demo, audits and handoff, with explicitly owned commits.
  Reason: The queue covers every revision and reserves the manual guest and browser persistence evidence for separate acceptance.
  Consequence / reversibility: The ticket plan can proceed on the owner’s no-question instruction. Product and plan review remain provisional.
  Owner review requested on return: yes. Evidence: docs/tickets/README.md, docs/tickets/COMMIT_PLAN.md, docs/REDESIGN_RESEARCH.md, git diff --check
- **AFK-0018** (AFK-SESSION-001, 2026-11-21T18:49:38+00:00, 07-build): Keep the authoring copy intact and validate against an isolated seeded export. Stage validated slices using the owner’s independent Git instruction.
  Reason: The redesign changes seed layouts, and the existing authoring data should remain available. Direct Git permission applies independently of provisional ticket-plan review.
  Consequence / reversibility: The normal preview serves the redesigned release. The original local authoring database remains available. Local commits are grouped by ticket and no hosted mutation was made.
  Owner review requested on return: yes. Evidence: docs/validation/BAG-018.md, docs/tickets/COMMIT_PLAN.md, commit:ed896a0
- **AFK-0019** (AFK-SESSION-001, 2026-11-21T18:49:39+00:00, 09-visual-review): Use the verified Bagged landing, editorial Bakery and guided dashboard for the local handoff.
  Reason: Browser testing confirmed the result of a menu edit, first-screen proof on a 320px phone, a coherent storefront and a real editable private workspace.
  Consequence / reversibility: The portfolio captures represent the inspected release. Owner visual acceptance remains open.
  Owner review requested on return: yes. Evidence: docs/validation/BAG-018.md, docs/assets/bagged-landing.jpg, docs/assets/bagged-storefront.jpg, docs/assets/bagged-editor.jpg
- **AFK-0020** (AFK-SESSION-001, 2026-11-21T18:49:39+00:00, 10b-security-review): Keep the checked local defensive controls. Defer live verification to the actual release.
  Reason: The integrated file boundary, request origin/method checks, non-root image, fail-closed unconfigured Start and bounded provider recovery passed locally. No further source defect emerged from the scoped review.
  Consequence / reversibility: The local handoff can proceed. Production Cloudflare and publication still require their own evidence.
  Owner review requested on return: yes. Evidence: docs/validation/BAG-019.md, commit:b5753ec
- **AFK-0021** (AFK-SESSION-001, 2026-11-21T18:49:40+00:00, 12-handoff): Save a fresh 4:3 thumbnail in Downloads under a redesign-specific name.
  Reason: The new product screens and identity should be visible to portfolio reviewers while the earlier Downloads export remains available.
  Consequence / reversibility: The local and Downloads redraws match by SHA-256. Portfolio card publication and the live release were not part of the local validation.
  Owner review requested on return: yes. Evidence: docs/PORTFOLIO_HANDOFF.md#artwork, docs/assets/bagged-upwork-thumbnail.png
- **AFK-0022** (AFK-SESSION-001, 2026-11-21T20:27:19+00:00, 07-build): BAG-024 adds two private WordPress starts and an optional branch-specific tour after startup.
  Reason: The owner asked to keep the Bakery and be able to build a different business from scratch. The sibling demos keep starter choice separate from resume and teach real controls.
  Consequence / reversibility: Both branches reuse the local WordPress runtime and Start gate. A blank copy contains no sample content and can use the same one-copy browser save. Hosted and owner review remain separate.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-024-business-starters.md, docs/DESIGN_LESSONS.md
- **AFK-0023** (AFK-SESSION-001, 2026-11-21T20:40:43+00:00, 09-visual-review): Record BAG-024 as locally verified with both starters and their tours available.
  Reason: Codex browser checks covered both starters, desktop and phone spotlights, the live Bakery price, and browser save and resume. Pinned WordPress checks covered the blank seed and native edits.
  Consequence / reversibility: The local demo is ready to review. Owner visual acceptance and hosted verification remain open.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-024-business-starters.md#local-evidence, commit:7916825, commit:07ef2d7
- **AFK-0024** (AFK-SESSION-001, 2026-11-21T21:43:36+00:00, 07-build): Use three homepage compositions with independent palette, type and header presets, and give both private starters editable native page patterns in BAG-035 and BAG-036.
  Reason: Restaurant builder research supports a visual layout choice and global style controls. The existing WordPress theme and page editors already own the content and navigation.
  Consequence / reversibility: Switching design preserves native content and the public sample, and private settings save with the WordPress database. The owner can review the three visual directions locally.
  Owner review requested on return: yes. Evidence: docs/STOREFRONT_DESIGN_RESEARCH.md, docs/tickets/BAG-035-storefront-design.md, docs/tickets/BAG-036-page-templates-and-design-workspace.md
- **AFK-0025** (AFK-SESSION-001, 2026-11-22T09:46:13+00:00, 07-build): Use the Bagged sidebar as navigation into native WordPress and Elementor, and let WordPress supply the private, draft and published preview paths.
  Reason: The manual review showed that the pane was too small and overlay editing forms obscured the real WordPress workflow.
  Consequence / reversibility: The Bakery begins in customer preview. Scratch begins in WordPress. Both use one private instance, retain device previews, and keep WordPress as the authoring surface.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-039-workspace-navigation.md, docs/tickets/BAG-040-wordpress-owned-editing.md, docs/tickets/BAG-041-live-draft-preview.md
- **AFK-0026** (AFK-SESSION-001, 2026-11-22T10:09:55+00:00, 07-build): Pause implementation at the 10% usage threshold and preserve the optional restaurant starter kit plan.
  Reason: Current usage is at the cutoff set by the owner. The previous workspace release is verified and committed in the existing file-level groups.
  Consequence / reversibility: BAG-042 and BAG-043 are planning-only at this checkpoint. Scratch still starts empty, and release 5b783278484524b0 is the last verified local build.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-042-restaurant-page-patterns.md, docs/tickets/BAG-043-optional-restaurant-starter-kit.md#resume-checkpoint
- **AFK-0027** (AFK-SESSION-001, 2026-11-24T12:45:05+00:00, 10a-quality): Continue the existing AFK session and make separate, ticket-prefixed local commits under the owner's instruction to execute the security and code quality workflow “in AFK MODE, stage and committing everything”.
  Reason: The current human message delegates recommended decisions and expressly authorizes local Git staging and commits. The existing AFK session is active. BAG-075–078 are distinct tested pending changes.
  Consequence / reversibility: Reconcile and commit the four visual tickets by their file-level plans, then execute the new quality and security tickets. Browser capture remains deferred after the owner's prior stop instruction. Local tests and recorded browser evidence remain available. No paid calls, scanner export, push or rollout are authorized by this request.
  Owner review requested on return: yes. Evidence: human:Bagged chat, 2026-11-24, current AFK quality and security request, docs/tickets/COMMIT_PLAN.md, docs/tickets/BAG-078-hero-film-menu-transformation.md
- **AFK-0028** (AFK-SESSION-001, 2026-11-24T12:47:28+00:00, 10a-quality): Use the existing workspace as the shared boundary for pending rings, modal defaults, secondary buttons, safe WordPress messages and capture cleanup.
  Reason: These are genuinely repeated behaviors. Repo-wide CSS components or a rewritten save manager would introduce more scope than the repeated code warrants.
  Consequence / reversibility: Targeted local changes preserve native WordPress, source boundaries, visible timing and state. The prior browser stop instruction means new UI pixel evidence is deferred.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-079-code-quality-review.md, commit:60125c4, commit:3b28cf1, commit:c57f569, commit:525f117
- **AFK-0029** (AFK-SESSION-001, 2026-11-24T12:55:40+00:00, 10b-security-review): Fix BAG-SEC-03 locally. Keep BAG-SEC-04 as a hosted release check with the current lightweight in-memory limits.
  Reason: Read-only published review unnecessarily forwarded private drafts, media labels and past chat. Hosted quotas and spend policy cannot be confirmed from the repository and do not require a new stateful service for this demo.
  Consequence / reversibility: Published scan evidence alone goes to the provider for a launch review. Ordinary edits remain capable of using draft fields. Real hosted provider controls and owner acceptance remain open. No paid or hosted changes are authorized.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-080-security-review-refresh.md, docs/validation/BAG-080-security.md, docs/validation/BAG-080-security.html, docs/LOCAL_WORKFLOW.md
- **AFK-0030** (AFK-SESSION-001, 2026-11-26T09:54:40+00:00, 10a-quality): Continue AFK-SESSION-001 for the owner’s November 26 request to finish quality and security before manual QA.
  Reason: The owner explicitly requested the build workflow in AFK mode and asked for consequential findings without overengineering. BAG-134 and BAG-135 are the verified local baseline and their changes are still unstaged.
  Consequence / reversibility: Reopen quality, security review, selected security fixes, and local handoff only. Keep existing visual decisions and release evidence. Make reversible local fixes without staging, deployment, paid calls, private scanner exports, or changes to unrelated running services.
  Owner review requested on return: yes. Evidence: human:Bagged build chat/2026-11-26 pre-manual-test build and AFK instruction, docs/validation/BAG-134-135-manual-checklist.md, docs/tickets/BAG-079-code-quality-review.md, docs/validation/BAG-080-security.md
- **AFK-0031** (AFK-SESSION-001, 2026-11-26T09:56:12+00:00, 10a-quality): Execute BAG-136 against the existing uncommitted Undo/Media baseline. Centralize only matching recovery behavior and keep route lookup and launch scans bounded.
  Reason: The newly shared workspace behavior must preserve cancellation and genuine progress. The read-only scan repeatedly reparses URLs inside its bounded link loop, which can be removed without widening the scan.
  Consequence / reversibility: No policy, data format or visual change. Preserve native boundary checks and diagnostics. Leave prior and new code unstaged for a separate Git decision.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-136-final-code-quality-audit.md, playground/guide.mjs, playground/launch-check.mjs, docs/validation/BAG-134-135-manual-checklist.md
- **AFK-0032** (AFK-SESSION-001, 2026-11-26T10:05:38+00:00, 10b-security-review): Apply the static-stream lifecycle fix and use the November-patched Node 24 runtime. Keep BAG-SEC-04 as a hosted release check.
  Reason: The availability fix protects the single serving process and the runtime patch preserves the existing stack. The paid-provider controls need the actual deployment and provider account.
  Consequence / reversibility: One small server change and one verified runtime patch. No new services, paid requests, cloud changes, or Git staging. Owner review stays provisional.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-137-final-security-audit.md, docs/validation/BAG-137-security.md, docs/validation/BAG-137-security.html, docs/tickets/BAG-138-release-stream-and-node-baseline.md
- **AFK-0033** (AFK-SESSION-001, 2026-12-02T12:03:00+00:00, 07-build): Continue in AFK mode as the owner explicitly directed and finish a fresh beginner-led QA journey before any quality audit or release preparation.
  Reason: The owner asked to restart testing as a beginner and then explicitly said AFK MODE. The existing active AFK session is preserved; this is no approval of earlier test results.
  Consequence / reversibility: Use only normal Codex in-app browser controls for the user journey. Verified local fixes and browser evidence come first. No deployment, publication, or runtime approval is inferred.
  Owner review requested on return: yes. Evidence: human:01a21ea3-35e6-7fd1-82c5-a5f844ec442c/AFK MODE, docs/tickets/BAG-172-qa-adapt-the-sample-bakery-with-assistant.md
- **AFK-0034** (AFK-SESSION-001, 2026-12-02T12:38:11+00:00, 10b-security-review): No new local security changes. Retain the explicitly scoped hosted activation gate.
  Reason: Defensive source, public dependency and local credential checks did not identify a confirmed issue meeting the requested strongly recommended threshold. The one material outstanding risk is hosted paid use with per-process limits.
  Consequence / reversibility: Existing runtime and features are preserved. Actual service cap, active revision, canonical origin and provider controls must be verified before enabling hosted paid access.
  Owner review requested on return: yes. Evidence: docs/tickets/BAG-179-review-public-release-security.md, docs/validation/BAG-179-security.html, 128 Node tests passed, zero matches in targeted local credential scan

- [x] 01-docs — Documentation (complete)
- [x] 02-flow — Core flow (complete)
- [x] 03-product — Product and design (complete)
- [x] 04-decisions — Product decisions (provisional)
- [x] 05-tickets — Ticket plan (provisional)
- [x] 06-plan-commit — Planning commit (complete)
- [x] 07-build — Execute and validate tickets (complete_local)
- [x] 08-performance — Performance investigation (complete)
- [x] 09-visual-review — Frontend visual approval checkpoint (provisional)
- [x] 10a-quality — Quality audit and fixes (complete)
- [x] 10b-security-review — Security audit and manual review (provisional)
- [x] 11-security-fixes — Approved security fixes (skipped)
- [x] 12-handoff — Final local handoff (complete_local)

This checklist records local work. Human approvals and unresolved external checks are preserved below; it does not authorize paid calls or deployment.

```json
{
  "schema_version": 3,
  "repo_root": "C:\\Users\\minat\\Work\\Bagged",
  "main_document": "docs/WORDPRESS_DEMO.md",
  "updated_at": "2026-12-02T12:54:03+00:00",
  "context": {
    "PROJECT_NAME": {
      "value": "Bagged is the reusable starter, repository and portfolio name. The public example is a generic fictional bakery with the plain text label Bakery and the sample logo unset.",
      "source": "Owner’s Phase 04 reply, 21 November 2026. Exact wording is recorded in the 04-decisions phase prompt approval. docs/WORDPRESS_DEMO.md §§1, 4 and 21; docs/references/naming/FOOD_SITE_NAMING_RESEARCH.md",
      "confidence": "confirmed"
    },
    "DEMO_PURPOSE": {
      "value": "Demonstrate real WordPress and Elementor Free website construction and editing for a portfolio through a reusable starter for independent cafés, bakeries and restaurants.",
      "source": "Current Bagged build request, 21 November 2026; thread:01a1e3b7-fa49-7ca1-864f-77ef9f927765/01a1e47a-8e77-7c72-afd6-eb640958e4b3; docs/WORDPRESS_DEMO.md §§1–3",
      "confidence": "confirmed"
    },
    "OUT_OF_SCOPE": {
      "value": "Calculator and interior-design prototype, ordering, reservations, payments, POS/inventory, customer accounts, shared editing, enquiry delivery, live stock/hours, multiple locations, self-service generation, shared tenancy, runtime AI, bespoke dashboard/page builder, and premium plugin requirements.",
      "source": "thread:01a1e3b7-fa49-7ca1-864f-77ef9f927765/01a1e47a-8e77-7c72-afd6-eb640958e4b3; thread:01a1e3b7-fa49-7ca1-864f-77ef9f927765/01a1f831-a7b5-7283-bad3-7beda6976d79; docs/WORDPRESS_DEMO.md §§3, 26",
      "confidence": "confirmed"
    },
    "REFERENCE_REPOS": {
      "value": "Sibling checkouts screen-pilot, ClipBuilder, Retrosum, Retailor, Roomedy, Choreograph and Voyagenda. The named sample code and docs exist locally.",
      "source": "docs/WORDPRESS_DEMO.md §§32–33; docs/references/build-lessons/README.md; read-only sibling path checks",
      "confidence": "confirmed"
    },
    "MAIN_INPUT": {
      "value": "Reviewed fictional bakery copy, licensed media, Elementor layouts, twelve menu rows with editable USD-only prices, visit details and three seeded Specials. Visitors can save synthetic menu, Home and Specials edits in their own temporary copy.",
      "source": "Owner’s Phase 04 reply, 21 November 2026. Exact wording is recorded in the 04-decisions phase prompt approval. docs/WORDPRESS_DEMO.md §§6, 11, 19 and 21",
      "confidence": "confirmed"
    },
    "MAIN_OUTPUT": {
      "value": "Seven public bakery pages plus 404 in dist/bakery and a separate editor guide and Playground seed in dist/portfolio-demo. Saved visitor changes appear in the same isolated preview.",
      "source": "docs/WORDPRESS_DEMO.md §§6–8, 13, 19–20",
      "confidence": "confirmed"
    },
    "PRODUCT_IDEAS": {
      "value": "One generic fictional bakery, plain Bakery label and no sample logo, editable USD-only prices, and a separate native editing guide. Maintain the sourdough-counter photo direction, warm paper and plum styles, direct Menu and Visit actions, three exercises, real same-copy results, and restrained loading and recovery.",
      "source": "Owner’s Phase 04 reply, 21 November 2026. Exact wording is recorded in the 04-decisions phase prompt approval. docs/WORDPRESS_DEMO.md §§6, 21–23 and 32; revised PM overview",
      "confidence": "confirmed"
    },
    "WOW_FACTOR": {
      "value": "The visitor can open a genuine seeded WordPress and Elementor Free editor and see saved changes in a disposable copy, while the public bakery stays static.",
      "source": "docs/WORDPRESS_DEMO.md §§6, 13, 34",
      "confidence": "inferred"
    },
    "BEST_REFERENCE_PROJECT": {
      "value": "ClipBuilder for loading and readiness, Retrosum and Voyagenda for lifecycle/ownership and release evidence, ScreenPilot for the single walkthrough. Choose references per concern.",
      "source": "docs/WORDPRESS_DEMO.md §§32–33; docs/LESSONS_LEARNED.md",
      "confidence": "inferred"
    },
    "TARGET_AUDIENCE": {
      "value": "Bakery customers browsing on any supported device, food-business owners and portfolio evaluators using the guided desktop editor, and Mina as the local developer.",
      "source": "docs/WORDPRESS_DEMO.md §§1–3, 23",
      "confidence": "confirmed"
    },
    "NUMBERED_ANSWERS": {
      "value": "Mina confirmed USD always and only, and a generic fictional bakery without a custom name or branding. Mina explicitly approved the resulting integrated product scope for ticket planning.",
      "source": "Current owner reply to the Phase 04 product result review, 21 November 2026; exact choice and approval are in the Phase 04 record.",
      "confidence": "confirmed"
    },
    "TICKET_PREFIX": {
      "value": "BAG, with BAG-000 reserved for the planning commit",
      "source": "docs/tickets/README.md and approved 05-tickets prompt",
      "confidence": "confirmed"
    },
    "PERFORMANCE_AREA": {
      "value": "Cold Playground startup, desktop editor memory, asset/seed size, real readiness and cleanup on retry/reset. Measure the minimal compatibility slice first.",
      "source": "docs/WORDPRESS_DEMO.md §§19, 22, 29–30",
      "confidence": "inferred"
    },
    "PERFORMANCE_REFERENCE_REPO": {
      "value": "ClipBuilder for readiness and shared UI, Retrosum and Voyagenda for interrupted-work and resource ownership patterns.",
      "source": "docs/WORDPRESS_DEMO.md §§32–33; docs/LESSONS_LEARNED.md",
      "confidence": "inferred"
    },
    "RELEVANT_IMPLEMENTATION": {
      "value": "The repo contains planning docs only. Planned stack is WordPress Studio/local SQLite, Elementor Free/MCP, PHP theme and Specials plugin, Simply Static Free, browser-local Playground, and one Cloud Run image plus a stateless same-origin Start verifier.",
      "source": "Git inventory; docs/WORDPRESS_DEMO.md §§13, 19–20, 25, 30, 36",
      "confidence": "confirmed"
    },
    "VISUAL_FEEDBACK": {
      "value": "No built site and no frontend visual approval. Brand separation and loading quality are owner requirements.",
      "source": "Current AGENTS instructions; thread:01a1e3b7-fa49-7ca1-864f-77ef9f927765/01a1f837-09ce-7791-874f-e87a9bb5475b; Git and worktree inventory",
      "confidence": "unresolved"
    },
    "DEPLOYMENT_PLATFORM": {
      "value": "One Google Cloud Run service with request-based billing and scale-to-zero. Static bakery at / and a separate /editor/ guide with same-origin Turnstile Start. Cloudflare Registrar and DNS for intended trybagged.com. Direct mapping is a release candidate subject to region, domain, HTTPS and account checks. The service and path are settled planning choices; hosting and costs are unverified.",
      "source": "Current owner’s Phase 01 approval and hosting clarification, 21 November 2026; docs/WORDPRESS_DEMO.md §§13, 20, 25, 27",
      "confidence": "confirmed"
    },
    "SELECTED_SECURITY_FIXES": {
      "value": "No audit or owner finding selection exists yet.",
      "source": "Git and worktree inventory; $build normal mode",
      "confidence": "unresolved"
    },
    "OPEN_PRODUCT_DECISIONS": {
      "value": "Bakery presentation and sample currency are confirmed, and Mina approved the integrated product scope. Runtime feasibility, assets, physical-device checks, frontend visual review and hosted acceptance remain later evidence.",
      "source": "Current owner reply to the Phase 04 product result review, 21 November 2026; docs/WORDPRESS_DEMO.md §§21, 29–30.",
      "confidence": "confirmed"
    }
  },
  "afk": {
    "active_session": "AFK-SESSION-001",
    "sessions": [
      {
        "id": "AFK-SESSION-001",
        "started_at": "2026-11-21T15:02:06+00:00",
        "ended_at": null,
        "authorization": {
          "quote": "approve go ahead with the plan and CONTINEUE IN AFK MODE for the rest of the flow till i tell u to stop [$build](C:\\Users\\minat\\\\.agents\\skills\\build\\SKILL.md)",
          "source": "human:Bagged build chat/2026-11-21 explicit Phase 05 approval and AFK activation",
          "scope": "Continue Bagged’s assigned local build through the remaining workflow phases, with provisional owner reviews and existing protected-action permissions."
        }
      }
    ],
    "decisions": [
      {
        "id": "AFK-0001",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T15:02:07+00:00",
        "phase": "05-tickets",
        "choice": "Use BAG ticket IDs and plan the smallest native WordPress slice before full authoring. Group the remaining build into source/seed, bakery, guide, and local release tickets with separate owned review phases.",
        "rationale": "The approved prompt proposes BAG. Real Elementor, export and Playground compatibility are the largest unknowns, and the rest of the app is intentionally small.",
        "consequence": "The queue and file ownership are reviewable and can be changed without history edits. Broader authoring stays dependent on real native-runtime evidence; record specific external checks.",
        "review_needed": true,
        "evidence": [
          "docs/WORDPRESS_DEMO.md §§29–31, 34–36",
          "Approved 05-tickets prompt SHA 98bbd5fe2f90e4b6780c973ca87641ff33cf3c68dbe74ecd8aa6769e509afd17"
        ]
      },
      {
        "id": "AFK-0002",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T15:04:19+00:00",
        "phase": "05-tickets",
        "choice": "Proceed with the focused BAG-001–006 implementation queue.",
        "rationale": "One WordPress feasibility slice precedes the reusable foundation, public site, editor guide and one-container release. The queue covers the approved scope and documents verification and permissions.",
        "consequence": "Implementation can proceed in AFK mode. The plan remains reversible and the owner’s result review remains outstanding.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/README.md",
          "docs/tickets/BAG-000-plan.md through BAG-006-rehearsal.md",
          "Checked 28 local ticket links, the ordered dependencies and the linked acceptance references. Git index empty and git diff --check passed."
        ]
      },
      {
        "id": "AFK-0003",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T15:04:37+00:00",
        "phase": "06-plan-commit",
        "choice": "Defer BAG-000 and subsequent local Git staging and commits until specifically authorized.",
        "rationale": "The Phase 05 approval and AFK activation authorize the workflow and ordinary decisions. No local Git permission is recorded.",
        "consequence": "Work remains unstaged in the current worktree; a later authorized planning allocation and commits are possible.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-000-plan.md",
          "git status, empty index, build progress git.local_commits_approved=false"
        ]
      },
      {
        "id": "AFK-0004",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T15:05:29+00:00",
        "phase": "07-build",
        "choice": "Use the official standalone wp-studio npm CLI in an ignored Bagged tool directory for BAG-001.",
        "rationale": "Studio and PHP are missing from PATH, while Node/npm and the official standalone distribution are available. A local prefix avoids a global install.",
        "consequence": "The CLI can be replaced or removed within the workspace. Studio site metadata, local transport and native editor evidence still need verification.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-001-feasibility.md",
          "https://wordpress.studio/docs/cli/",
          "Node v24.22.1 and npm v10.9.9 found; studio, wp and php absent on PATH"
        ]
      },
      {
        "id": "AFK-0005",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T15:08:53+00:00",
        "phase": "07-build",
        "choice": "Defer Studio first-run terms acknowledgment and persistent local Elementor MCP access in BAG-001. Use the official WordPress Playground CLI for an independent native WordPress round trip.",
        "rationale": "Studio CLI 2.3.1 reached an explicit Automattic terms notice and an interactive site-creation prompt. The separate Elementor connector creates persistent application-password access and no such permission is recorded. Playground is the documented local alternative.",
        "consequence": "No claim of a configured Studio site or an official MCP create/edit. Native Free pages, reading/saving, export and a browser editor can still be verified on the supported alternate runtime. Revisit the two deferred actions with the owner.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-001-feasibility.md",
          "docs/WORDPRESS_DEMO.md §§15, 30 and 36",
          "https://developer.wordpress.org/playground/developers/local-development/wp-playground-cli/"
        ]
      },
      {
        "id": "AFK-0006",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T15:28:50+00:00",
        "phase": "07-build",
        "choice": "Proceed with BAG-002 runtime and source work while the export and browser proofs finish.",
        "rationale": "Real WordPress 7.1.5, Elementor Free 4.4.1 and native Special publication were verified on the isolated authoring target.",
        "consequence": "The native foundation can use the pinned official Playground CLI. Studio, official MCP, and any unfinished export or temporary browser items remain open until verified.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-001-feasibility.md",
          "docs/tickets/BAG-002-foundation.md"
        ]
      },
      {
        "id": "AFK-0007",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T15:39:34+00:00",
        "phase": "07-build",
        "choice": "Use the four newly generated bakery photographs as the BAG-003 fixtures.",
        "rationale": "These images match the approved editorial setting and avoid a redistribution dependency. The checked Commons download endpoint returned HTTP 429.",
        "consequence": "The photographs depict fictional food and can be bundled locally. The asset set will contain a counter hero, a second bread photo, pear and almond pastries, and rosemary focaccia.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-003-bakery.md"
        ]
      },
      {
        "id": "AFK-0008",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T16:13:23+00:00",
        "phase": "07-build",
        "choice": "Replace the earlier local Git deferral with the owner’s explicit local staging and commit instruction. Check Codex usage at milestones and halt feature work at 10% remaining.",
        "rationale": "The owner directly asked to “stage commit with file level plan, multiple logical commits with ticket prefix messages” in the latest user turn. This supplies independent permission for local Git work.",
        "consequence": "Stage and inspect the reviewed, file-scoped groups in order. The earlier plan result review remains provisional. If usage reaches the threshold, commit the safe checkpoint and record exact remaining work.",
        "review_needed": true,
        "evidence": [
          "Latest human message in this chat",
          "docs/tickets/COMMIT_PLAN.md"
        ]
      },
      {
        "id": "AFK-0009",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T16:30:11+00:00",
        "phase": "07-build",
        "choice": "Use official native browser-local save APIs for the BAG-004 full-recipe read-back alongside the in-app guide, reset and earlier native-canvas proof.",
        "rationale": "The browser’s nested-frame input refused direct clicks, while the real WordPress and Elementor save APIs and rendered routes were verifiable in the same temporary scope.",
        "consequence": "The evidence describes exactly which steps used the native APIs and leaves direct pointer input across all guide exercises for manual acceptance. The production guide has no automation controls.",
        "review_needed": true,
        "evidence": [
          "docs/validation/BAG-001.md",
          "docs/validation/BAG-006.md"
        ]
      },
      {
        "id": "AFK-0010",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T16:30:33+00:00",
        "phase": "08-performance",
        "choice": "Package the public assets referenced by the rendered Bakery and styles instead of duplicating the entire Elementor asset crawl.",
        "rationale": "The customer export includes tens of megabytes of editor-side assets. The official editor archive belongs to the separate Start flow and remains pinned.",
        "consequence": "The release validator will check every retained customer asset from the HTML/CSS references. Previous package remains available for comparison and rollback.",
        "review_needed": true,
        "evidence": [
          "docs/validation/BAG-006.md",
          "docs/tickets/BAG-005-release.md"
        ]
      },
      {
        "id": "AFK-0011",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T16:35:45+00:00",
        "phase": "09-visual-review",
        "choice": "Cap the hero photograph on short desktop viewports and reduce its phone crop slightly.",
        "rationale": "At 1280 × 620, the call to action was visible but the photograph ended at 724 px. The 320 × 667 view cut off the last four pixels of the photo.",
        "consequence": "Only the Bakery theme stylesheet changes. Keep the photo, section layout, buttons, loading surface and text. Re-export the real site and recheck responsive dimensions before recording the visual result.",
        "review_needed": true,
        "evidence": [
          "Codex in-app viewport inspection at 1280 × 620, 768 × 1024, 390 × 844 and 320 × 667",
          "docs/WORDPRESS_DEMO.md §§21–23"
        ]
      },
      {
        "id": "AFK-0012",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T16:52:07+00:00",
        "phase": "09-visual-review",
        "choice": "Accept the corrected responsive design provisionally and proceed to quality and security.",
        "rationale": "The native and static storefront fit at the measured viewport sizes. Image failure preserves the layout. Guide readiness, unavailability, reset and phone handoff were exercised.",
        "consequence": "The owner's visual acceptance remains open. Keep the observed composition and behavior through the remaining local checks.",
        "review_needed": true,
        "evidence": [
          "docs/validation/BAG-003-visual.md",
          "Local release ef6eeae898bae053",
          "Codex in-app desktop and phone screenshots"
        ]
      },
      {
        "id": "AFK-0013",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T16:56:58+00:00",
        "phase": "10b-security-review",
        "choice": "Apply the exact public archive source list and the small live verification concurrency limit.",
        "rationale": "These are the two substantial local findings with proportional fixes. They address accidental disclosure and verification saturation without adding accounts, a database or deploy-time work.",
        "consequence": "Proceed with only the two scoped changes and keep manual hosted checks and owner review outstanding.",
        "review_needed": true,
        "evidence": [
          "docs/validation/BAG-007-security.md",
          "docs/validation/BAG-007-security.html",
          "Audit artifact and Git index checked before review."
        ]
      },
      {
        "id": "AFK-0014",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T17:02:10+00:00",
        "phase": "12-handoff",
        "choice": "Use the actual Bakery screenshot and a simple Bagged typographic treatment for the two portfolio assets.",
        "rationale": "The repository has no existing README cover or canonical graphic mark. The real storefront conveys the work and preserves the approved fictional bakery identity.",
        "consequence": "Create separate wide and 4:3 compositions. The handoff will record the source, inspected dimensions, and the still-local verification scope.",
        "review_needed": true,
        "evidence": [
          "README.md",
          "docs/validation/BAG-003-visual.md",
          "fixtures/media/README.md"
        ]
      },
      {
        "id": "AFK-0015",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T17:17:41+00:00",
        "phase": "03-product",
        "choice": "Give Bagged a folded-bag identity in ink blue and warm paper, and use a real edit-to-menu hero. Give the fictional Bakery a separate editorial food treatment in tomato and cream.",
        "rationale": "The owner asked for an eye-catching restaurant landing that markets the idea, stronger typography and colors, meaningful motion, and more interactive menu browsing.",
        "consequence": "Two intentionally different experiences share responsive and accessibility standards. Design tokens remain easy to change after walkthrough.",
        "review_needed": true,
        "evidence": [
          "docs/DESIGN_LESSONS.md",
          "docs/REDESIGN.md#product-and-visual-system"
        ]
      },
      {
        "id": "AFK-0016",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T17:17:41+00:00",
        "phase": "04-decisions",
        "choice": "Implement the route split, native authoring and first-party saved sandbox specified in the redesign brief.",
        "rationale": "It addresses the missing product narrative and dashboard while demonstrating WordPress itself and retaining the static release architecture.",
        "consequence": "Customer sample moves to /bakery/. Browser-native content can be resumed, and existing server design remains small. Smoke-test the pinned storage path before claiming persistence.",
        "review_needed": true,
        "evidence": [
          "docs/REDESIGN.md",
          "docs/REDESIGN.html",
          "docs/DESIGN_LESSONS.md"
        ]
      },
      {
        "id": "AFK-0017",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T17:18:29+00:00",
        "phase": "05-tickets",
        "choice": "Sequence BAG-008 to BAG-020 from research through integrated restaurant demo, audits and handoff, with explicitly owned commits.",
        "rationale": "The queue covers every revision and reserves the manual guest and browser persistence evidence for separate acceptance.",
        "consequence": "The ticket plan can proceed on the owner’s no-question instruction. Product and plan review remain provisional.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/README.md",
          "docs/tickets/COMMIT_PLAN.md",
          "docs/REDESIGN_RESEARCH.md",
          "git diff --check"
        ]
      },
      {
        "id": "AFK-0018",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T18:49:38+00:00",
        "phase": "07-build",
        "choice": "Keep the authoring copy intact and validate against an isolated seeded export. Stage validated slices using the owner’s independent Git instruction.",
        "rationale": "The redesign changes seed layouts, and the existing authoring data should remain available. Direct Git permission applies independently of provisional ticket-plan review.",
        "consequence": "The normal preview serves the redesigned release. The original local authoring database remains available. Local commits are grouped by ticket and no hosted mutation was made.",
        "review_needed": true,
        "evidence": [
          "docs/validation/BAG-018.md",
          "docs/tickets/COMMIT_PLAN.md",
          "commit:ed896a0"
        ]
      },
      {
        "id": "AFK-0019",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T18:49:39+00:00",
        "phase": "09-visual-review",
        "choice": "Use the verified Bagged landing, editorial Bakery and guided dashboard for the local handoff.",
        "rationale": "Browser testing confirmed the result of a menu edit, first-screen proof on a 320px phone, a coherent storefront and a real editable private workspace.",
        "consequence": "The portfolio captures represent the inspected release. Owner visual acceptance remains open.",
        "review_needed": true,
        "evidence": [
          "docs/validation/BAG-018.md",
          "docs/assets/bagged-landing.jpg",
          "docs/assets/bagged-storefront.jpg",
          "docs/assets/bagged-editor.jpg"
        ]
      },
      {
        "id": "AFK-0020",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T18:49:39+00:00",
        "phase": "10b-security-review",
        "choice": "Keep the checked local defensive controls. Defer live verification to the actual release.",
        "rationale": "The integrated file boundary, request origin/method checks, non-root image, fail-closed unconfigured Start and bounded provider recovery passed locally. No further source defect emerged from the scoped review.",
        "consequence": "The local handoff can proceed. Production Cloudflare and publication still require their own evidence.",
        "review_needed": true,
        "evidence": [
          "docs/validation/BAG-019.md",
          "commit:b5753ec"
        ]
      },
      {
        "id": "AFK-0021",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T18:49:40+00:00",
        "phase": "12-handoff",
        "choice": "Save a fresh 4:3 thumbnail in Downloads under a redesign-specific name.",
        "rationale": "The new product screens and identity should be visible to portfolio reviewers while the earlier Downloads export remains available.",
        "consequence": "The local and Downloads redraws match by SHA-256. Portfolio card publication and the live release were not part of the local validation.",
        "review_needed": true,
        "evidence": [
          "docs/PORTFOLIO_HANDOFF.md#artwork",
          "docs/assets/bagged-upwork-thumbnail.png"
        ]
      },
      {
        "id": "AFK-0022",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T20:27:19+00:00",
        "phase": "07-build",
        "choice": "BAG-024 adds two private WordPress starts and an optional branch-specific tour after startup.",
        "rationale": "The owner asked to keep the Bakery and be able to build a different business from scratch. The sibling demos keep starter choice separate from resume and teach real controls.",
        "consequence": "Both branches reuse the local WordPress runtime and Start gate. A blank copy contains no sample content and can use the same one-copy browser save. Hosted and owner review remain separate.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-024-business-starters.md",
          "docs/DESIGN_LESSONS.md"
        ]
      },
      {
        "id": "AFK-0023",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T20:40:43+00:00",
        "phase": "09-visual-review",
        "choice": "Record BAG-024 as locally verified with both starters and their tours available.",
        "rationale": "Codex browser checks covered both starters, desktop and phone spotlights, the live Bakery price, and browser save and resume. Pinned WordPress checks covered the blank seed and native edits.",
        "consequence": "The local demo is ready to review. Owner visual acceptance and hosted verification remain open.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-024-business-starters.md#local-evidence",
          "commit:7916825",
          "commit:07ef2d7"
        ]
      },
      {
        "id": "AFK-0024",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-21T21:43:36+00:00",
        "phase": "07-build",
        "choice": "Use three homepage compositions with independent palette, type and header presets, and give both private starters editable native page patterns in BAG-035 and BAG-036.",
        "rationale": "Restaurant builder research supports a visual layout choice and global style controls. The existing WordPress theme and page editors already own the content and navigation.",
        "consequence": "Switching design preserves native content and the public sample, and private settings save with the WordPress database. The owner can review the three visual directions locally.",
        "review_needed": true,
        "evidence": [
          "docs/STOREFRONT_DESIGN_RESEARCH.md",
          "docs/tickets/BAG-035-storefront-design.md",
          "docs/tickets/BAG-036-page-templates-and-design-workspace.md"
        ]
      },
      {
        "id": "AFK-0025",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-22T09:46:13+00:00",
        "phase": "07-build",
        "choice": "Use the Bagged sidebar as navigation into native WordPress and Elementor, and let WordPress supply the private, draft and published preview paths.",
        "rationale": "The manual review showed that the pane was too small and overlay editing forms obscured the real WordPress workflow.",
        "consequence": "The Bakery begins in customer preview. Scratch begins in WordPress. Both use one private instance, retain device previews, and keep WordPress as the authoring surface.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-039-workspace-navigation.md",
          "docs/tickets/BAG-040-wordpress-owned-editing.md",
          "docs/tickets/BAG-041-live-draft-preview.md"
        ]
      },
      {
        "id": "AFK-0026",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-22T10:09:55+00:00",
        "phase": "07-build",
        "choice": "Pause implementation at the 10% usage threshold and preserve the optional restaurant starter kit plan.",
        "rationale": "Current usage is at the cutoff set by the owner. The previous workspace release is verified and committed in the existing file-level groups.",
        "consequence": "BAG-042 and BAG-043 are planning-only at this checkpoint. Scratch still starts empty, and release 5b783278484524b0 is the last verified local build.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-042-restaurant-page-patterns.md",
          "docs/tickets/BAG-043-optional-restaurant-starter-kit.md#resume-checkpoint"
        ]
      },
      {
        "id": "AFK-0027",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-24T12:45:05+00:00",
        "phase": "10a-quality",
        "choice": "Continue the existing AFK session and make separate, ticket-prefixed local commits under the owner's instruction to execute the security and code quality workflow “in AFK MODE, stage and committing everything”.",
        "rationale": "The current human message delegates recommended decisions and expressly authorizes local Git staging and commits. The existing AFK session is active. BAG-075–078 are distinct tested pending changes.",
        "consequence": "Reconcile and commit the four visual tickets by their file-level plans, then execute the new quality and security tickets. Browser capture remains deferred after the owner's prior stop instruction. Local tests and recorded browser evidence remain available. No paid calls, scanner export, push or rollout are authorized by this request.",
        "review_needed": true,
        "evidence": [
          "human:Bagged chat, 2026-11-24, current AFK quality and security request",
          "docs/tickets/COMMIT_PLAN.md",
          "docs/tickets/BAG-078-hero-film-menu-transformation.md"
        ]
      },
      {
        "id": "AFK-0028",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-24T12:47:28+00:00",
        "phase": "10a-quality",
        "choice": "Use the existing workspace as the shared boundary for pending rings, modal defaults, secondary buttons, safe WordPress messages and capture cleanup.",
        "rationale": "These are genuinely repeated behaviors. Repo-wide CSS components or a rewritten save manager would introduce more scope than the repeated code warrants.",
        "consequence": "Targeted local changes preserve native WordPress, source boundaries, visible timing and state. The prior browser stop instruction means new UI pixel evidence is deferred.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-079-code-quality-review.md",
          "commit:60125c4",
          "commit:3b28cf1",
          "commit:c57f569",
          "commit:525f117"
        ]
      },
      {
        "id": "AFK-0029",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-24T12:55:40+00:00",
        "phase": "10b-security-review",
        "choice": "Fix BAG-SEC-03 locally. Keep BAG-SEC-04 as a hosted release check with the current lightweight in-memory limits.",
        "rationale": "Read-only published review unnecessarily forwarded private drafts, media labels and past chat. Hosted quotas and spend policy cannot be confirmed from the repository and do not require a new stateful service for this demo.",
        "consequence": "Published scan evidence alone goes to the provider for a launch review. Ordinary edits remain capable of using draft fields. Real hosted provider controls and owner acceptance remain open. No paid or hosted changes are authorized.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-080-security-review-refresh.md",
          "docs/validation/BAG-080-security.md",
          "docs/validation/BAG-080-security.html",
          "docs/LOCAL_WORKFLOW.md"
        ]
      },
      {
        "id": "AFK-0030",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-26T09:54:40+00:00",
        "phase": "10a-quality",
        "choice": "Continue AFK-SESSION-001 for the owner’s November 26 request to finish quality and security before manual QA.",
        "rationale": "The owner explicitly requested the build workflow in AFK mode and asked for consequential findings without overengineering. BAG-134 and BAG-135 are the verified local baseline and their changes are still unstaged.",
        "consequence": "Reopen quality, security review, selected security fixes, and local handoff only. Keep existing visual decisions and release evidence. Make reversible local fixes without staging, deployment, paid calls, private scanner exports, or changes to unrelated running services.",
        "review_needed": true,
        "evidence": [
          "human:Bagged build chat/2026-11-26 pre-manual-test build and AFK instruction",
          "docs/validation/BAG-134-135-manual-checklist.md",
          "docs/tickets/BAG-079-code-quality-review.md",
          "docs/validation/BAG-080-security.md"
        ]
      },
      {
        "id": "AFK-0031",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-26T09:56:12+00:00",
        "phase": "10a-quality",
        "choice": "Execute BAG-136 against the existing uncommitted Undo/Media baseline. Centralize only matching recovery behavior and keep route lookup and launch scans bounded.",
        "rationale": "The newly shared workspace behavior must preserve cancellation and genuine progress. The read-only scan repeatedly reparses URLs inside its bounded link loop, which can be removed without widening the scan.",
        "consequence": "No policy, data format or visual change. Preserve native boundary checks and diagnostics. Leave prior and new code unstaged for a separate Git decision.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-136-final-code-quality-audit.md",
          "playground/guide.mjs",
          "playground/launch-check.mjs",
          "docs/validation/BAG-134-135-manual-checklist.md"
        ]
      },
      {
        "id": "AFK-0032",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-11-26T10:05:38+00:00",
        "phase": "10b-security-review",
        "choice": "Apply the static-stream lifecycle fix and use the November-patched Node 24 runtime. Keep BAG-SEC-04 as a hosted release check.",
        "rationale": "The availability fix protects the single serving process and the runtime patch preserves the existing stack. The paid-provider controls need the actual deployment and provider account.",
        "consequence": "One small server change and one verified runtime patch. No new services, paid requests, cloud changes, or Git staging. Owner review stays provisional.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-137-final-security-audit.md",
          "docs/validation/BAG-137-security.md",
          "docs/validation/BAG-137-security.html",
          "docs/tickets/BAG-138-release-stream-and-node-baseline.md"
        ]
      },
      {
        "id": "AFK-0033",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-12-02T12:03:00+00:00",
        "phase": "07-build",
        "choice": "Continue in AFK mode as the owner explicitly directed and finish a fresh beginner-led QA journey before any quality audit or release preparation.",
        "rationale": "The owner asked to restart testing as a beginner and then explicitly said AFK MODE. The existing active AFK session is preserved; this is no approval of earlier test results.",
        "consequence": "Use only normal Codex in-app browser controls for the user journey. Verified local fixes and browser evidence come first. No deployment, publication, or runtime approval is inferred.",
        "review_needed": true,
        "evidence": [
          "human:01a21ea3-35e6-7fd1-82c5-a5f844ec442c/AFK MODE",
          "docs/tickets/BAG-172-qa-adapt-the-sample-bakery-with-assistant.md"
        ]
      },
      {
        "id": "AFK-0034",
        "session_id": "AFK-SESSION-001",
        "recorded_at": "2026-12-02T12:38:11+00:00",
        "phase": "10b-security-review",
        "choice": "No new local security changes. Retain the explicitly scoped hosted activation gate.",
        "rationale": "Defensive source, public dependency and local credential checks did not identify a confirmed issue meeting the requested strongly recommended threshold. The one material outstanding risk is hosted paid use with per-process limits.",
        "consequence": "Existing runtime and features are preserved. Actual service cap, active revision, canonical origin and provider controls must be verified before enabling hosted paid access.",
        "review_needed": true,
        "evidence": [
          "docs/tickets/BAG-179-review-public-release-security.md",
          "docs/validation/BAG-179-security.html",
          "128 Node tests passed",
          "zero matches in targeted local credential scan"
        ]
      }
    ]
  },
  "prompt_preapproval": null,
  "prompt_mode_history": [],
  "git": {
    "local_commits_approved": false,
    "approval_source": null
  },
  "active_ticket": null,
  "next_action": "Keep local normal Codex on the default port. Resume the owner acceptance checklist when requested and hold hosted deployment and publication for explicit authorization.",
  "phases": [
    {
      "id": "01-docs",
      "name": "Documentation",
      "gate": null,
      "status": "complete",
      "prompt": {
        "text": "Research the existing Bagged site and the owner’s portfolio repos and documented visual feedback. Compare current Bakery and editor UX with known restaurant content patterns and native WordPress capabilities. Preserve the existing blueprint and publish a linked redesign specification and PM-friendly HTML overview. Explain the marketing landing, dashboard journey, editor/site preview, editable restaurant story, custom pages/navigation and browser-local persistence. Keep Bagged a restaurant portfolio demo, USD-only, with an unbranded fictional Bakery, no hosted WordPress database, and the existing Google Cloud Run, Cloudflare Registrar and gated Start approach. Capture source evidence, assumptions, feature boundaries and verification expectations. Complete documentation before drafting tickets.",
        "sha256": "97254a75b42de97eb799cec34f4af65d6d978124095532a2290d5da0acec8a96",
        "context_sources": [
          "Owner redesign feedback in this chat",
          "docs/WORDPRESS_DEMO.md",
          "docs/LESSONS_LEARNED.md",
          "Current local in-app landing, menu and walkthrough"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "docs/REDESIGN.md",
        "docs/REDESIGN.html",
        "docs/DESIGN_LESSONS.md",
        "In-app review of original Bakery Home, Menu and phone editor."
      ],
      "blockers": [],
      "approval": null,
      "decision": null,
      "reviews": [
        {
          "prompt_replaced_at": "2026-11-21T14:00:32+00:00",
          "prior_prompt": {
            "text": "1. Review and reconcile Bagged’s existing documentation. Bagged is a reusable WordPress starter for independent bakeries, cafés and restaurants. The fictional Neighborhood Bakery is the finished customer example. The portfolio goal is to show real WordPress site construction, native Elementor Free editing, and routine content maintenance. Preserve the existing product decisions and research in `docs/WORDPRESS_DEMO.md`, the canonical specification, and use `docs/LESSONS_LEARNED.md` and the naming decision as supporting references.\n\n2. Document the two journeys. The mobile-friendly bakery opens with the business identity and clear paths to Menu and Visit. It has Home, Menu, Specials and Visit, three starter Special detail pages, and a branded 404. The bakery’s copy, metadata and sandbox storefront preview use the fictional business’s identity. Keep Bagged and technology credits on the portfolio, guide, and developer side. From the case study, a desktop visitor can start an isolated WordPress Playground copy, add a native Elementor menu row, edit Home, publish a WordPress Special, preview the saved changes, and reset. On phones and tablets show the documented desktop guidance. Keep café and restaurant adaptations as reuse checks. Scope exclusions include the old calculator and interior design concepts, ordering, reservations, payments, visitor accounts, shared editing, runtime AI, and a custom dashboard or page builder.\n\n3. Explain the runtime and content boundaries. Use local WordPress Studio, Elementor Free, the official Elementor MCP, native Pages and Specials, a lightweight PHP theme, and a small content plugin. Define what lives in files, Elementor exports, fixtures, and local SQLite. Preserve Simply Static Free and the separate bakery export and editor guide/seed packages from a single reviewed revision. Describe the version and compatibility checks, including native Free MCP create and same-page edit, seed/export parity, same-instance edits, isolation and reset, and backup/restore. Keep the feasibility gates marked as pending until tested. Document branded loading, partial progress, and recovery using real readiness, stable geometry, and retry/cancel where supported. Keep routine authoring and testing in local Codex, with any browser checks in the Codex in-app browser.\n\n4. Reconcile the hosting plan with Mina’s current direction. Use Google Cloud as the target for the static bakery and retain Cloudflare Registrar for the intended `trybagged.com` domain. Replace the inherited Cloudflare Pages assumptions throughout the current plan and overview. Use official provider docs to assess the smallest fitting Google Cloud setup, estimate low-traffic and fixed costs, and record the recommended service and any decisions still open. Cover custom-domain HTTPS, directory routes, the branded 404, preview and rollback, and the separate guide host’s Blueprint and ZIP URLs, MIME, CORS, framing, caching, and asset limits. Treat the Google Cloud service, the guide’s exact host/path, and live deployment costs as unresolved until supported. Keep the public release static and the visitor WordPress database browser-local.\n\n5. Inspect actual source code and docs read-only in the sibling checkouts `screen-pilot`, `ClipBuilder`, `Retrosum`, `Retailor`, `Roomedy`, `Choreograph`, and `Voyagenda`, following the plan’s reference inventory. Use their documentation authority, ticket conventions, readiness UI, lifecycle ownership, release verification, and responsive practices where they fit. Keep Bagged’s WordPress-native architecture and document the rationale for differences. Record what was inspected and what evidence remains pending.\n\n6. Update the detailed canonical Markdown in place and turn `docs/WORDPRESS_DEMO.html` into a concise, accessible PM overview of the bakery, editing walkthrough, scope, hosting direction and open feasibility checks. Link to the technical plan and its MCP setup rather than repeating all 37 sections. Keep README navigation accurate and plan a README cover and separate 4:3 Upwork thumbnail for handoff using verified product visuals. Check internal links, Markdown/HTML agreement, scope and evidence labels. Limit this phase to documentation and document verification. Defer ticket creation and implementation to their workflow phases.",
            "sha256": "34b38092d2278353723f93e091879c3eeebfcf959aa9bbeb112cfe40da9dc08d",
            "context_sources": [
              "Current Bagged build request, 21 November 2026",
              "thread:01a1e3b7-fa49-7ca1-864f-77ef9f927765",
              "README.md",
              "docs/WORDPRESS_DEMO.md §§1–4, 6–8, 13–14, 19–20, 22, 27, 29–36",
              "docs/WORDPRESS_DEMO.html",
              "docs/LESSONS_LEARNED.md",
              "docs/references/build-lessons/README.md",
              "docs/references/naming/FOOD_SITE_NAMING_RESEARCH.md",
              "git:44d42cc and worktree inventory",
              "$build references/prompts.md §01 and references/portfolio-thumbnails.md"
            ],
            "status": "awaiting_approval",
            "approval": null
          }
        },
        {
          "reopened_at": "2026-11-21T17:16:32+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "complete",
          "prior_prompt": {
            "text": "1. Review and reconcile Bagged’s existing documentation. Bagged is a reusable WordPress starter for independent bakeries, cafés and restaurants. The fictional Neighborhood Bakery is the finished customer example. The portfolio goal is to show real WordPress site construction, native Elementor Free editing, and routine content maintenance. Preserve the existing product decisions and research in `docs/WORDPRESS_DEMO.md`, the canonical specification, and use `docs/LESSONS_LEARNED.md` and the naming decision as supporting references.\n\n2. Document the two journeys. The mobile-friendly bakery opens with the business identity and clear paths to Menu and Visit. It has Home, Menu, Specials and Visit, three starter Special detail pages, and a branded 404. The bakery’s copy, metadata and sandbox storefront preview use the fictional business’s identity. Keep Bagged and technology credits on the portfolio, guide, and developer side. From the case study, a desktop visitor can start an isolated WordPress Playground copy, add a native Elementor menu row, edit Home, publish a WordPress Special, preview the saved changes, and reset. On phones and tablets show the documented desktop guidance. Keep café and restaurant adaptations as reuse checks. Scope exclusions include the old calculator and interior design concepts, ordering, reservations, payments, visitor accounts, shared editing, runtime AI, and a custom dashboard or page builder.\n\n3. Explain the runtime and content boundaries. Use local WordPress Studio, Elementor Free, the official Elementor MCP, native Pages and Specials, a lightweight PHP theme, and a small content plugin. Define what lives in files, Elementor exports, fixtures, and local SQLite. Preserve Simply Static Free and the separate bakery export and editor guide/seed packages from a single reviewed revision. Describe the version and compatibility checks, including native Free MCP create and same-page edit, seed/export parity, same-instance edits, isolation and reset, and backup/restore. Keep the feasibility gates marked as pending until tested. Document branded loading, partial progress, and recovery using real readiness, stable geometry, and retry/cancel where supported. Keep routine authoring and testing in local Codex, with any browser checks in the Codex in-app browser.\n\n4. Reconcile the hosting plan with Mina’s current direction. Use Google Cloud as the target for the static bakery and retain Cloudflare Registrar for the intended `trybagged.com` domain. Replace the inherited Cloudflare Pages assumptions throughout the current plan and overview. Use official provider docs to assess the smallest fitting Google Cloud setup, estimate low-traffic and fixed costs, and record the recommended service and any decisions still open. Cover custom-domain HTTPS, directory routes, the branded 404, preview and rollback, and the separate guide host’s Blueprint and ZIP URLs, MIME, CORS, framing, caching, and asset limits. Treat the Google Cloud service, the guide’s exact host/path, and live deployment costs as unresolved until supported. Keep the public release static and the visitor WordPress database browser-local.\n\n5. Inspect actual source code and docs read-only in the sibling checkouts `screen-pilot`, `ClipBuilder`, `Retrosum`, `Retailor`, `Roomedy`, `Choreograph`, and `Voyagenda`, following the plan’s reference inventory. Use their documentation authority, ticket conventions, readiness UI, lifecycle ownership, release verification, and responsive practices where they fit. Keep Bagged’s WordPress-native architecture and document the rationale for differences. Record what was inspected and what evidence remains pending.\n\n6. Update the detailed canonical Markdown in place and turn `docs/WORDPRESS_DEMO.html` into a concise, accessible PM overview of the bakery, editing walkthrough, scope, hosting direction and open feasibility checks. Link to the technical plan and its MCP setup for implementation details. Update historical documentation-only language to reflect the current build and date any prior feasibility evidence. Keep README navigation accurate and plan a README cover and separate 4:3 Upwork thumbnail for handoff using verified product visuals. Check internal links, Markdown/HTML agreement, scope and evidence labels. Limit this phase to documentation and document verification. Defer ticket creation and implementation to their workflow phases.",
            "sha256": "cee734f46b12781ebdce48e14ed3861a9aa7808d9ac2e05f39fddef4345e346b",
            "context_sources": [
              "Current Bagged build request, 21 November 2026",
              "thread:01a1e3b7-fa49-7ca1-864f-77ef9f927765",
              "README.md",
              "docs/WORDPRESS_DEMO.md §§1–4, 6–8, 13–14, 19–20, 22, 27, 29–36",
              "docs/WORDPRESS_DEMO.html",
              "docs/LESSONS_LEARNED.md",
              "docs/references/build-lessons/README.md",
              "docs/references/naming/FOOD_SITE_NAMING_RESEARCH.md",
              "git:44d42cc and worktree inventory",
              "$build references/prompts.md §01 and references/portfolio-thumbnails.md"
            ],
            "status": "approved",
            "approval": {
              "quote": "yeah approved, go ahead with phase 1. keep the existing docs as the base and update the hosting plan for Google Cloud with Cloudflare Registrar for the domain.\n\nfor hosting with gcloud check the other repos we do it very simple on cloud run no database style with turnstile for anti botting and some security stuff that u will learn especialyl from the \"experience\" files in our docs\n\nagain most improtant thing here is to not overengineer this repo or over-feature this repo keep the idea intact",
              "source": "human:Bagged build chat/phase 01 approval and hosting clarification on 2026-11-21",
              "scope": "The exact Phase 01 documentation prompt displayed in the prior reply. Keep the existing docs as the base, select simple Cloud Run and Cloudflare Registrar, document Turnstile and applicable protections, and preserve product scope."
            }
          },
          "prior_approval": null,
          "prior_decision": null
        }
      ]
    },
    {
      "id": "02-flow",
      "name": "Core flow",
      "gate": null,
      "status": "complete",
      "prompt": {
        "text": "Describe Bagged’s core flow step by step for restaurant owners and portfolio visitors. Show how a visitor goes from changing a menu price in the landing proof to opening a temporary real WordPress site, writing restaurant content, previewing it, saving photos and content in browser storage, and resuming or resetting. Describe where customer browsing separates, how a native custom Page and primary navigation are edited, and which parts use Elementor versus WordPress blocks. Keep the smallest reversible path and document mobile, failure and first use.",
        "sha256": "81c009fc180daaec54826c96a2663de0a162184e4589db9a5d758fd4262eaac9",
        "context_sources": [
          "docs/REDESIGN.md",
          "Original native release validation in docs/validation/BAG-006.md"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "docs/REDESIGN.md#the-visitor-journey",
        "docs/REDESIGN.md#three-surfaces",
        "Native Menu, Pages and Playground archive API spike in the current chat."
      ],
      "blockers": [],
      "approval": null,
      "decision": null,
      "reviews": [
        {
          "reopened_at": "2026-11-21T17:16:32+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "complete",
          "prior_prompt": {
            "text": "Describe Bagged’s core flow step by step in the existing blueprint. The public path starts at the fictional Neighborhood Bakery’s Home page. Show how a customer reaches Menu, Visit and Specials to get readable menu items and prices, sample hours and location, and current announcements. Identify the first-screen action, the page destinations, and the empty and 404 states. Keep the bakery under its own identity and keep editing access on the portfolio path.\n\nFor the main portfolio demo, start from the case study’s **Try the editor** link. Show the desktop guide at `/editor/`, the phone and tablet handoff, and what happens on desktop from **Start** through Turnstile verification and a ready temporary WordPress Playground copy. The visitor’s inputs are a new menu row and Home changes in native Elementor Free controls, plus a seasonal Special in the WordPress editor. For each task, show where they enter it, how they save or publish it, and what visible result they get in the same copy. Include draft versus published behavior, switching between the dashboard and preview, and a reset that restores the original content.\n\nTrace the shared starting inputs from the reviewed local WordPress layout, content and media through the two release packages. Explain what visitors see while verification, booting or seeding is in progress, and what they can do if any step fails or is cancelled. Keep the walkthrough within the existing scope of one Cloud Run service, no hosted database, and one temporary copy per launch. Update the PM overview if needed for consistency. This phase delivers the flow and its open decisions for later review.",
            "sha256": "4df1f46fe5b2655dec975aeaa6dc1a689e86a795a29b6399629d31619f131828",
            "context_sources": [
              "$build references/prompts.md §02",
              "docs/WORDPRESS_DEMO.md §§1, 5–8, 11–13, 19–20, 22, 25, 29–30",
              "docs/WORDPRESS_DEMO.html",
              "Current owner’s Phase 01 approval and hosting clarification, 21 November 2026"
            ],
            "status": "approved",
            "approval": {
              "quote": "approve",
              "source": "human:Bagged build chat/2026-11-21 reply to the repeated Phase 02 approval question",
              "scope": "The exact saved 02-flow prompt for Bagged, SHA-256 4df1f46fe5b2655dec975aeaa6dc1a689e86a795a29b6399629d31619f131828.",
              "question_context": "Approve the Phase 02 prompt as written, or what should change?"
            }
          },
          "prior_approval": null,
          "prior_decision": null
        }
      ]
    },
    {
      "id": "03-product",
      "name": "Product and design",
      "gate": null,
      "status": "complete",
      "prompt": {
        "text": "Develop Bagged’s product and design direction from actual sibling-repo feedback and restaurant patterns. Define a first-screen restaurant-specific interaction, memorable Bagged identity, distinct editorial storefront, useful motion, consumer menu navigation and guided app workspace. Use real WordPress-backed controls, let the visitor explore an editable Story and custom pages, and make the first meaningful change available on phones. Serve the visual system locally. Describe real progress, responsive states and design acceptance. Choose reversible defaults using the owner’s no-question instruction and record them for review.",
        "sha256": "5fc40e64b2ec4640d99443d42f4efa99200527e1ff3dbaf988fc355f223a6e11",
        "context_sources": [
          "docs/DESIGN_LESSONS.md",
          "docs/REDESIGN.md",
          "Owner critique in this chat"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "docs/REDESIGN.md#product-and-visual-system",
        "docs/DESIGN_LESSONS.md"
      ],
      "blockers": [],
      "approval": null,
      "decision": null,
      "reviews": [
        {
          "reopened_at": "2026-11-21T17:16:33+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "complete",
          "prior_prompt": {
            "text": "Refine Bagged’s product and visual direction in the existing blueprint and concise PM overview. Preserve the current scope. Bagged demonstrates a reusable WordPress starter for independent bakeries, cafés and restaurants. Its strongest proof is a visitor making real Elementor Free and WordPress edits in a disposable copy, then seeing the saved result. The fictional bakery remains a complete, phone-friendly example with Home, Menu, Specials and Visit. The portfolio case study remains the entry to the separate desktop guide. Keep the existing one-service Cloud Run plan, Turnstile at hosted Start and browser-local WordPress.\n\nResearch a small set of current bakery or restaurant sites and one or two relevant examples outside that category. Record what works for food photography, readable menu prices, finding hours, and a clear first-screen action. Use ScreenPilot’s single walkthrough, ClipBuilder’s real readiness feedback and Roomedy’s responsive lessons where they fit. Recommend one distinctive, achievable direction for the bakery’s opening section, with **View menu** and **Plan a visit** easy to find. Keep the bakery’s warm paper and plum foundations as the starting point and explain any proposed refinements.\n\nKeep Start, the three exercises, preview, recovery and reset in one clear guide where practical. Use a useful example or a real same-copy preview where it helps visitors choose what to edit. Preserve native Elementor and WordPress controls and keep the bakery’s own brand on every customer surface. Design verification, loading, partial, error and empty states with the same care as the ready views. Use real readiness and restrained motion while keeping the current accessibility requirements. Keep product work focused on the documented editing and browsing paths.\n\nUpdate the existing Markdown and PM HTML with the recommended direction and cited examples. List only unresolved decisions that would affect scope, content or design before tickets, including whether to keep the bakery’s working name and which sample currency to use. Bring those decisions to the product review. Limit this phase to research and documentation.",
            "sha256": "0e7382731e5a00befdc03366bf28e0150889b71547fa2f6518aedd5715ac5ea8",
            "context_sources": [
              "$build references/prompts.md §03",
              "docs/WORDPRESS_DEMO.md §§1–7, 11–13, 20–24, 29–34",
              "docs/WORDPRESS_DEMO.html",
              "docs/LESSONS_LEARNED.md",
              "Owner’s Phase 01 scope and hosting clarification, 21 November 2026"
            ],
            "status": "approved",
            "approval": {
              "quote": "approve",
              "source": "human:Bagged build chat/2026-11-21 reply to the Phase 03 approval question",
              "scope": "The exact saved 03-product prompt for Bagged, SHA-256 0e7382731e5a00befdc03366bf28e0150889b71547fa2f6518aedd5715ac5ea8.",
              "question_context": "Approve this filled prompt, or what should change?"
            }
          },
          "prior_approval": null,
          "prior_decision": null
        }
      ]
    },
    {
      "id": "04-decisions",
      "name": "Product decisions",
      "gate": "product",
      "status": "provisional",
      "prompt": {
        "text": "Reflect the owner’s design and experience correction throughout the redesigned Bagged specification and PM overview. Adopt a landing, guided dashboard, browser-local WordPress copy, editable About, native custom Pages and Appearance menus, interactive restaurant menu, and a fictional Bakery sample. Keep prices USD only and existing Cloud Run, Cloudflare Registrar and Turnstile boundaries. Record application choices and feasibility checks without implying owner approval.",
        "sha256": "16cdb65d79c138f84a39bc52182fe46cc70527d39fdc3de7ea0a300f76709d53",
        "context_sources": [
          "docs/REDESIGN.md",
          "docs/REDESIGN.html",
          "Owner’s redesign and earlier approved Bakery/hosting scope"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "docs/REDESIGN.md",
        "docs/REDESIGN.html",
        "docs/DESIGN_LESSONS.md"
      ],
      "blockers": [],
      "approval": null,
      "decision": "recommended",
      "reviews": [
        {
          "prompt_replaced_at": "2026-11-21T14:35:44+00:00",
          "prior_prompt": {
            "text": "Finalize Bagged’s product decisions in the existing Markdown blueprint and PM overview. Carry forward Mina’s confirmed scope: a reusable WordPress starter for bakeries, cafés and restaurants, one fictional bakery as the public example, and genuine Elementor Free and WordPress editing as the separate portfolio walkthrough. Preserve local Codex authoring, one Cloud Run service, Cloudflare Registrar for the planned domain, Turnstile at hosted editor Start, and browser-local WordPress with no hosted database.\n\nConfirm the two remaining fixture choices. The recommendations are to keep **Neighborhood Bakery** as the fictional storefront name and use **USD** for the example menu prices. Record any direct answers from Mina and use the recommendations as review defaults for any unanswered choices. The bakery name must agree across customer copy, metadata and fixture notes. The sample currency must agree across menu examples and the editing exercise, with prices staying editable as display text.\n\nReconcile the name and currency with the flow and proposed visual direction: a warm paper and plum palette, one sourdough-counter photograph, **View menu** and **Plan a visit** visible on the first screen, and one focused desktop guide showing real saved results. Reflect accepted choices consistently in both docs. Keep runtime feasibility, photographic asset selection, physical-device checks and eventual frontend visual approval pending until there is evidence. Present the resulting product scope and decisions for explicit product approval before preparing tickets.",
            "sha256": "eefb0496bdcddd418dce8796622e2192bf40d36a96d09b163aec71b26b734f04",
            "context_sources": [
              "$build references/prompts.md §04",
              "docs/WORDPRESS_DEMO.md §§1–7, 11, 13, 21–24, 29–30",
              "docs/WORDPRESS_DEMO.html",
              "Owner’s approved Phase 01 scope and Cloud Run clarification, 21 November 2026",
              "Saved Phase 03 design proposal and open product decisions"
            ],
            "status": "awaiting_approval",
            "approval": null
          }
        },
        {
          "decision": "approved",
          "approval": {
            "quote": "yes i approve the updated product scope, go ahead with ticket planning",
            "source": "human:Bagged build chat/2026-11-21 reply to the Phase 04 product result review",
            "scope": "Updated Phase 04 product scope, generic fictional Bakery label and USD-only pricing. Reviewed blueprint body SHA-256 5e8c86d037f51c62d429a5e9c1697d306182e50501bbcae6ae9e9a251f58438a and review overview SHA-256 c4873edd629b62d4b5b57129abcf9f95b239d77da8efba58cf2b4ac7ef9b2933, normalized as recorded in the phase evidence.",
            "question_context": "Do you approve this updated product scope for ticket planning?",
            "recorded_at": "2026-11-21T14:52:27+00:00"
          }
        },
        {
          "reopened_at": "2026-11-21T17:16:33+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "complete",
          "prior_prompt": {
            "text": "Finalize Bagged’s product decisions in the existing Markdown blueprint and PM overview. Carry forward Mina’s confirmed scope for a reusable WordPress starter for bakeries, cafés and restaurants. Use one fictional bakery as the public example and genuine Elementor Free and WordPress editing for the separate portfolio walkthrough. Preserve local Codex authoring, one Cloud Run service, Cloudflare Registrar for the planned domain, Turnstile at hosted editor Start, and browser-local WordPress with no hosted database.\n\nConfirm the two remaining fixture choices. The recommendations are to keep **Neighborhood Bakery** as the fictional storefront name and use **USD** for the example menu prices. Record any direct answers from Mina and use the recommendations as review defaults for any unanswered choices. The bakery name must agree across customer copy, metadata and fixture notes. The sample currency must agree across menu examples and the editing exercise, with prices staying editable as display text.\n\nReconcile the name and currency with the existing flow and proposed visual direction. Use a warm paper and plum palette, one sourdough-counter photograph, **View menu** and **Plan a visit** visible on the first screen, and one focused desktop guide showing real saved results. Reflect accepted choices consistently in both docs. Keep runtime feasibility, photographic asset selection, physical-device checks and eventual frontend visual approval pending until there is evidence. Present the resulting product scope and decisions for explicit product approval before preparing tickets.",
            "sha256": "f93d2dfe84ed0e640009532bc50a3bf1ede762fedf4692068536961298812a7c",
            "context_sources": [
              "$build references/prompts.md §04",
              "docs/WORDPRESS_DEMO.md §§1–7, 11, 13, 21–24, 29–30",
              "docs/WORDPRESS_DEMO.html",
              "Owner’s approved Phase 01 scope and Cloud Run clarification, 21 November 2026",
              "Saved Phase 03 design proposal and open product decisions"
            ],
            "status": "approved",
            "approval": {
              "quote": "yes usd always and only\ni do approve of a demo for a bakery but u dont have to name it or give it branding we can always just say fictional bakery buiness for demo purposes\n\nother than that i approve",
              "source": "human:Bagged build chat/2026-11-21 reply to the Phase 04 approval question",
              "scope": "The saved 04-decisions prompt for Bagged. The reply confirms USD only and replaces the working bakery name and branding with a generic fictional bakery example.",
              "question_context": "Approve this filled prompt, or what should change?"
            }
          },
          "prior_approval": {
            "quote": "yes i approve the updated product scope, go ahead with ticket planning",
            "source": "human:Bagged build chat/2026-11-21 reply to the Phase 04 product result review",
            "scope": "Updated Phase 04 product scope, generic fictional Bakery label and USD-only pricing. Reviewed blueprint body SHA-256 5e8c86d037f51c62d429a5e9c1697d306182e50501bbcae6ae9e9a251f58438a and review overview SHA-256 c4873edd629b62d4b5b57129abcf9f95b239d77da8efba58cf2b4ac7ef9b2933, normalized as recorded in the phase evidence.",
            "question_context": "Do you approve this updated product scope for ticket planning?",
            "recorded_at": "2026-11-21T14:52:27+00:00"
          },
          "prior_decision": "approved"
        },
        {
          "afk_review": {
            "session_id": "AFK-SESSION-001",
            "decision_id": "AFK-0016",
            "recorded_at": "2026-11-21T17:17:41+00:00"
          },
          "decision": "recommended"
        }
      ],
      "afk_review": {
        "session_id": "AFK-SESSION-001",
        "decision_id": "AFK-0016",
        "recorded_at": "2026-11-21T17:17:41+00:00"
      }
    },
    {
      "id": "05-tickets",
      "name": "Ticket plan",
      "gate": "tickets",
      "status": "provisional",
      "prompt": {
        "text": "Write detailed Bagged follow-up tickets from BAG-008 onward. Cover product/design research, restaurant storefront, About and native navigation, public routing, hero interaction, workspace, native editing bridge, browser-local images and persistence, accessibility/motion, full release and safety checks, and later capture the portfolio assets from actual visuals. Give each ticket scope, dependency, files, implementation boundary and observable acceptance tests. Plan several ticket-prefixed local commits with explicit filenames and record any incomplete checkpoint.",
        "sha256": "5aba216b7b68133db55c8eb01c1d5b6783e11ae0beec92603aa1cc470342ce10",
        "context_sources": [
          "docs/REDESIGN.md",
          "docs/tickets/README.md",
          "docs/tickets/COMMIT_PLAN.md"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "docs/tickets/README.md",
        "docs/tickets/COMMIT_PLAN.md",
        "docs/REDESIGN_RESEARCH.md",
        "git diff --check"
      ],
      "blockers": [],
      "approval": null,
      "decision": "recommended",
      "reviews": [
        {
          "afk_review": {
            "session_id": "AFK-SESSION-001",
            "decision_id": "AFK-0002",
            "recorded_at": "2026-11-21T15:04:19+00:00"
          },
          "decision": "recommended"
        },
        {
          "reopened_at": "2026-11-21T17:16:33+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "provisional",
          "prior_prompt": {
            "text": "Create Bagged’s dependency-ordered ticket plan in `docs/tickets/`, with a queue in `docs/tickets/README.md` and a Markdown file for each implementation ticket. Use `BAG` as the proposed prefix and reserve `BAG-000` for the planning commit if local commits are authorized. Review the Retrosum, Roomedy and Choreograph ticket examples for structure. For each ticket, state the outcome, why it matters, where it fits in the flow, dependencies, expected file ownership, acceptance criteria, focused verification, and any evidence that depends on an external service or owner action.\n\nStart with a minimal feasibility slice. Plan for Codex to run WordPress Studio locally, create and edit the same native Elementor Free page through official MCP, save a real Special, export both with Simply Static Free, and load the matching seed in temporary WordPress Playground. Include a small routing and Start check with a test verifier. Specify what evidence lets the broader build proceed and what to do if a capability fails.\n\nThen cover reproducible setup and release inputs, the customer site, native editing and reuse, and the separate desktop guide. Preserve the fictional business’s plain **Bakery** label, USD-only editable prices, seven customer pages and 404, and the agreed visual direction. The guide must demonstrate a menu edit, a Home edit, and publishing a Special, with real same-copy preview, verification and startup feedback, cancellation, recovery, isolation, and reset. Include desktop and phone checks in Codex’s in-app browser and scoped accessibility, quality, security, performance and backup/restore checks.\n\nPlan the local release files and checks for one Cloud Run container, the bakery export at `/` and the separate guide at `/editor/`. Cover public asset headers, the Turnstile Start check, secret handling, and route, package and rollback verification. Record the planned Cloudflare Registrar and TLS checks separately for an authorized hosted release. Include the Bagged README cover and a separate exact 4:3 Upwork thumbnail after the product visuals are settled, following the portfolio thumbnail standard.\n\nKeep the queue small enough to run in order without rebuilding earlier work. Deliver the ticket plan and a compact review summary. At the ticket-plan checkpoint, ask for approval to implement the plan and for explicit permission to stage and make ticket-prefixed local commits.",
            "sha256": "98bbd5fe2f90e4b6780c973ca87641ff33cf3c68dbe74ecd8aa6769e509afd17",
            "context_sources": [
              "$build references/prompts.md §05",
              "$build references/portfolio-thumbnails.md",
              "docs/WORDPRESS_DEMO.md §§3–9, 11–14, 19–25, 29–35",
              "docs/LESSONS_LEARNED.md",
              "Retrosum, Roomedy and Choreograph docs/tickets/README.md",
              "Owner-approved Phase 04 product scope, 21 November 2026"
            ],
            "status": "approved",
            "approval": {
              "quote": "approve go ahead with the plan and CONTINEUE IN AFK MODE for the rest of the flow till i tell u to stop [$build](C:\\Users\\minat\\\\.agents\\skills\\build\\SKILL.md)",
              "source": "human:Bagged build chat/2026-11-21 explicit Phase 05 approval and AFK activation",
              "scope": "Approve the exact displayed BAG Phase 05 ticket-planning prompt.",
              "question_context": "Approve this filled prompt, or what should change?"
            }
          },
          "prior_approval": null,
          "prior_decision": "recommended"
        },
        {
          "afk_review": {
            "session_id": "AFK-SESSION-001",
            "decision_id": "AFK-0017",
            "recorded_at": "2026-11-21T17:18:29+00:00"
          },
          "decision": "recommended"
        }
      ],
      "afk_review": {
        "session_id": "AFK-SESSION-001",
        "decision_id": "AFK-0017",
        "recorded_at": "2026-11-21T17:18:29+00:00"
      }
    },
    {
      "id": "06-plan-commit",
      "name": "Planning commit",
      "gate": null,
      "status": "complete",
      "prompt": {
        "text": "Review and stage only Bagged redesign documentation, research, the canonical progress record, the ticket queue and explicit file-level commit plan, and the thirteen BAG-008 through BAG-020 tickets. Use the owner’s direct instruction to stage and commit with a file-level plan and ticket-prefixed logical commits. Make the local BAG-008 planning commit after inspecting the index. Leave unrelated files and externally published state alone.",
        "sha256": "fdd6ea6ac275556df7136157cf3b061932e3914ae78f23553a968ab90b9a5316",
        "context_sources": [
          "Owner instruction to stage and commit using ticket-prefixed logical commits",
          "docs/tickets/COMMIT_PLAN.md",
          "docs/tickets/BAG-008-redesign-research.md"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "commit:6b2d5d3",
        "git diff --cached --check"
      ],
      "blockers": [],
      "approval": null,
      "decision": null,
      "reviews": [
        {
          "reopened_at": "2026-11-21T17:16:33+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "skipped",
          "prior_prompt": {
            "text": "Review README.md and the owned Bagged planning files, including the BAG ticket queue. Verify scope, links, Git status and explicit local Git approval. If authorized, stage only the checked planning allocation and make a cohesive BAG-000 initial documentation commit. Current permission state is empty, so retain the validated plan unstaged and record the deferred planning commit. Continue to local implementation.",
            "sha256": "b40d5608bc99bd8d478d0a1cdfaeb4db756d9c59240efd05c8808729633657fa",
            "context_sources": [
              "docs/tickets/BAG-000-plan.md",
              "docs/tickets/README.md",
              "$build references/prompts.md §06",
              "Git status and verified user authorization"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        }
      ],
      "skip_reason": "No explicit local Git staging or commit authorization. Verified plan stays unstaged."
    },
    {
      "id": "07-build",
      "name": "Execute and validate tickets",
      "gate": null,
      "status": "complete_local",
      "prompt": {
        "text": "Execute and validate BAG-009 through BAG-018 in dependency order, with disjoint implementation slices in parallel. Make Bagged a compelling product landing at /, a responsive guided real WordPress workspace at /editor/, and a lively native restaurant sample at /bakery/. Reuse real Elementor and native WordPress settings, preserve editable seeded content, allow a guided menu change, editable About and custom Pages and Menus, a personal photo, a private saved browser copy and reset. Use high-quality imagery and typography, meaningful motion, keyboard/touch layout, honest progress updates and no hosted database. Verify ticket behavior at normal entry points, review findings, fix concrete defects, and validate the settled release in the Codex browser. Commit authorized validated work by exact ticket paths, watch account usage, stop feature work at 10% and save the precise checkpoint. Keep live deployment, purchase and publication out of the local run.",
        "sha256": "e8f8cdceb5c62fb4650fd9953ede133ba151fd86bde6053c914e7056d8bbacf6",
        "context_sources": [
          "docs/REDESIGN.md",
          "docs/DESIGN_LESSONS.md",
          "docs/REDESIGN_RESEARCH.md",
          "docs/tickets/README.md",
          "docs/tickets/COMMIT_PLAN.md",
          "Owner’s AFK, commit and redesign instructions"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "commit:8f6969c",
        "docs/validation/BAG-018.md",
        "Local release cfc5fb42c0933771"
      ],
      "blockers": [
        {
          "kind": "external",
          "reason": "The current Codex in-app browser automation stalled at the host file chooser and rejected pointer input in the nested native block editor. The surrounding guest workflow and native integration passed separately.",
          "reference": "docs/validation/BAG-018.md"
        }
      ],
      "approval": null,
      "decision": null,
      "reviews": [
        {
          "reopened_at": "2026-11-21T17:16:33+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "complete_local",
          "prior_prompt": {
            "text": "Execute the Bagged queue BAG-001 through BAG-006 with the execute and validate skills. For each ticket, read its blueprint references, allocate owned files first, implement one eligible slice, run focused evidence checks, review the settled diff read-only, independently confirm and fix actionable findings, and revalidate. Preserve ticket dependencies and document external blockers, remaining independent work and exact handoffs. Use no Git staging or commits under current permissions. Start with a real local WordPress, native Elementor Free Page, official connector same-page create/edit proof where authorized, one Special, Simply Static export and temporary Playground. Then build the documented generic fictional Bakery with USD-only editable prices, real phone and desktop browsing, and a separate portfolio editor guide with one isolated copy, responsive recovery and a real readiness indicator. Verify actual operation at supported desktop, tablet and phone widths in Codex’s in-app browser. Prepare both release outputs and one local Cloud Run-shaped container. Use scoped loopback listeners, leave sibling services and files untouched, and use deterministic test verification locally. Document live Turnstile, Google Cloud, domain and hosted acceptance as external where unavailable. No paid calls or external publication. Preserve scoped defensive checks, bounded work, readable code and honest results throughout.",
            "sha256": "73993adeb49b5c2502585b0a0906c39e4a79f6488e2aebd8fbeffb437be8143f",
            "context_sources": [
              "docs/tickets/README.md and BAG-001–006",
              "docs/WORDPRESS_DEMO.md §§14–25, 29–31 and 36",
              "$build references/prompts.md §07",
              "execute and validate skills"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        }
      ]
    },
    {
      "id": "08-performance",
      "name": "Performance investigation",
      "gate": null,
      "status": "complete",
      "prompt": {
        "text": "Review the redesigned Bagged release by measuring package sections, checking that the product and restaurant remain independent of editor boot, and validating the browser runtime’s real progress, cancellation, archive and image bounds. Use actual timings or counts where measured. Check that fixes preserve the phone menu and guest restore behavior, and record the full build and any remaining external performance evidence.",
        "sha256": "7b54ebef4f79f59f0c36001139384f43552903da8729741508f27be7779c3542",
        "context_sources": [
          "docs/validation/BAG-018.md",
          "docs/validation/BAG-019.md",
          "dist/release.json"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "docs/validation/BAG-019.md#performance-and-interaction",
        "Release cfc5fb42c0933771 receipt and smoke checks"
      ],
      "blockers": [],
      "approval": null,
      "decision": null,
      "reviews": [
        {
          "reopened_at": "2026-11-21T17:16:34+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "complete",
          "prior_prompt": {
            "text": "Explore the measured Bakery release overhead and temporary WordPress startup. The first Bakery artifact held 68,680,004 bytes because the Free export finds Elementor admin/editor assets alongside customer resources. The editor ZIP is a separate 24,810,482-byte download after the visitor selects Start and the published recipe still needs the pinned full Elementor plugin. Use the ClipBuilder Experience Quality Matrix for its bounded, visible loading approach. Use Bagged’s real export and native browser checks for concrete asset decisions, because the reference does not package WordPress. Inspect the exported page, CSS and first-party runtime asset references. Plan and document the smallest safe static-package reduction in BAG-005. Preserve the native HTML, generated styles, media variants, customer JavaScript, the temporary guide and the Start guards. Measure before and after using real file counts and bytes, verify HTTP and browser behavior across both roots, and keep the prior compatible package available. Record any measured startup timings accurately and avoid changing the editor runtime or removing checks to improve the numbers.",
            "sha256": "16b8ced550aeda46b65fcbc4ecb0ebd600da7d3e4788ab336501ff05c9203077",
            "context_sources": [
              "docs/validation/BAG-006.md",
              "docs/tickets/BAG-005-release.md",
              "docs/references/build-lessons/ClipBuilder/EXPERIENCE_QUALITY_MATRIX.md"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        }
      ]
    },
    {
      "id": "09-visual-review",
      "name": "Frontend visual approval checkpoint",
      "gate": "visual",
      "status": "provisional",
      "prompt": {
        "text": "Review the actual Bagged landing, guest workspace and Bakery in the Codex in-app browser. Check the builder promise and animated price proof in the first viewport, real progress and guided actions, editorial imagery, active Menu rail, desktop and phone controls, and the revised thumbnail at card size. Compare the final results with the owner’s design feedback and sibling research. Record an AFK self-review as provisional and preserve the owner’s final design judgment.",
        "sha256": "b26860c9746cdb6def7c76ab5285bde46f52aeeb6085fe1d046d75ff5aea0e9e",
        "context_sources": [
          "docs/DESIGN_LESSONS.md",
          "docs/REDESIGN.md",
          "docs/validation/BAG-018.md",
          "docs/assets/bagged-landing.jpg"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "docs/validation/BAG-018.md",
        "docs/assets/bagged-landing.jpg",
        "docs/assets/bagged-storefront.jpg",
        "docs/assets/bagged-editor.jpg"
      ],
      "blockers": [],
      "approval": null,
      "decision": "self-reviewed",
      "reviews": [
        {
          "afk_review": {
            "session_id": "AFK-SESSION-001",
            "decision_id": "AFK-0012",
            "recorded_at": "2026-11-21T16:52:07+00:00"
          },
          "decision": "self-reviewed"
        },
        {
          "reopened_at": "2026-11-21T17:16:34+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "provisional",
          "prior_prompt": {
            "text": "Review the actual Bagged release in the Codex in-app browser. No owner visual feedback has arrived during AFK. Inspect the fictional Bakery and the separately branded editor guide on desktop, a short laptop, tablet and phone. Check the opening photo crop, readable actions and USD menu, headers without full-width rules, keyboard focus, phone handoff, and the real idle, pending, ready, error and recovery states. Preserve the approved warm-paper, ink and plum direction and the build's behavior. If the current result meets these goals, document the observed screens and provisionally self-review the result as-is. If a concrete visual requirement fails, identify the smallest correction and its file allocation, use the execute and validate loop, and retest the affected devices and state before recording a provisional result. Automatic tests and AFK self-review leave owner visual acceptance outstanding.",
            "sha256": "b7e6d5e721617e090c4f3ffe61490d10392a84457520eef48e8b095289480e7f",
            "context_sources": [
              "docs/WORDPRESS_DEMO.md sections 21–24",
              "docs/validation/BAG-006.md",
              "docs/validation/BAG-005-performance.md",
              "Owner loading-state and browser instructions"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": "self-reviewed"
        },
        {
          "afk_review": {
            "session_id": "AFK-SESSION-001",
            "decision_id": "AFK-0019",
            "recorded_at": "2026-11-21T18:49:39+00:00"
          },
          "decision": "self-reviewed"
        }
      ],
      "afk_review": {
        "session_id": "AFK-SESSION-001",
        "decision_id": "AFK-0019",
        "recorded_at": "2026-11-21T18:49:39+00:00"
      }
    },
    {
      "id": "10a-quality",
      "name": "Quality audit and fixes",
      "gate": null,
      "status": "complete",
      "prompt": {
        "text": "Audit Bagged's current WordPress and Elementor demo for confirmed issues in code quality, efficiency, maintainability and guest error handling. The baseline is local release c5ec04764b2dc4bb after the Scratch and Bakery beginner walkthroughs. Inspect the landing, tour, assistant, recovery and native editor bridge, preview/export and importer flows, local frontend watcher, package and HTTP service relative to earlier BAG-136. Check if existing safeguards address apparent duplication or failure before changing code. Document a file-level plan for demonstrated defects, keep useful server diagnostics and user-readable error states, keep the single documented port 46235, and preserve all guest workflows and paid controls. Validate chosen local changes with the relevant regression suite and the Codex in-app browser, documenting any nested-native or hosted gaps. Stage the named files individually and make the local ticket-prefixed commit. Start the separate defensive security audit after settling quality. Deployment, pushes, public release, cloud mutations and paid requests are outside this phase.",
        "sha256": "8bcf23c129453c0b2d5e667ff9dda43b92333e2aaf3caa7ac8eb6876b6b23e11",
        "context_sources": [
          "docs/tickets/BAG-136-final-code-quality-audit.md",
          "docs/tickets/BAG-165-qa-scratch-to-bakery-with-assistant.md",
          "docs/tickets/BAG-172-qa-adapt-the-sample-bakery-with-assistant.md",
          "docs/tickets/BAG-177-distinguish-draft-home-from-the-site-root.md",
          "human:AFK MODE and finish testing before the audit"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "docs/tickets/BAG-178-audit-quality-after-beginner-qa.md",
        "128 Node tests passed",
        "Codex in-app landing hot reload on port 46235"
      ],
      "blockers": [],
      "approval": null,
      "decision": null,
      "reviews": [
        {
          "reopened_at": "2026-11-21T17:16:34+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "complete",
          "prior_prompt": {
            "text": "Create the Bagged post deployment and pre sharing ticket, then plan and execute the quality portion. Review authoring setup and seed ownership, native layouts, the Free export, both release roots, temporary guide lifecycle, asset packaging, verification and operator docs for fragile sequencing, duplicate work, dead code, user-facing technical errors and scope drift. Keep useful private backend logs, the seven Bakery pages, real WordPress editing, USD fixtures, visual behavior and all admission checks. Record a detailed, file-level quality plan before edits. Keep existing logic that works; correct the confirmed output replacement gap so a failed package publish restores the prior compatible release. Verify the real normal entry points, exercise the rollback branch with a disposable test and use the execute/validate loop. Review the exact local Git allocation before committing. The subsequent STRIDE audit starts only after this quality work has settled.",
            "sha256": "f5a129d91a910043547f1b4ceaa5cfedc7fadf1ec88a5ad6d9b2afb3a60687cd",
            "context_sources": [
              "docs/WORDPRESS_DEMO.md",
              "docs/LOCAL_WORKFLOW.md",
              "docs/validation/BAG-006.md",
              "docs/validation/BAG-005-performance.md",
              "docs/tickets/COMMIT_PLAN.md"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        },
        {
          "reopened_at": "2026-11-24T12:45:04+00:00",
          "reason": "The owner requested a current quality audit after BAG-059–078, with priority on duplicate code and reusable UI.",
          "prior_status": "complete",
          "prior_prompt": {
            "text": "Check the settled Bagged implementation for broken entry points, stale state, unhandled failures, unintended feature differences, performance regressions, and barriers to keyboard and narrow-screen use. Use the focused execute and validate evidence for BAG-009–018. Record the scoped fixes for layout overflow, selection, conflicting controls, browser storage and restored native admin, then verify the release and Docker behavior.",
            "sha256": "16657fd4461c560bfe01fb566d27181c858d05c233e61121a591b15b8da036fe",
            "context_sources": [
              "docs/validation/BAG-018.md",
              "docs/validation/BAG-019.md",
              "commit:8f6969c"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        },
        {
          "reopened_at": "2026-11-26T09:54:40+00:00",
          "reason": "Owner requested a fresh full quality audit before manual QA, after BAG-081 through BAG-135 changed the guest runtime, storage, and native editor.",
          "prior_status": "complete_local",
          "prior_prompt": {
            "text": "Execute Bagged’s local code quality, efficiency, and structure review for the settled restaurant-site builder. Bagged has a product landing, a static WordPress Bakery sample, and private WordPress Playground starters with native Elementor, preview and inspection, optional browser save and undo, an editing assistant, owner export and reviewed public-site migration. It is intended for one Google Cloud Run service with Cloudflare Registrar, DNS and Turnstile. Establish a clean baseline by committing verified BAG-075 through BAG-078 with their exact ticket hunks. Inventory runtime modules and visual patterns, trace normal and failure paths, identify repeated logic, repeated classes and designs, and write a dependency-ordered quality ticket with concrete file allocations before implementing. Prioritize direct consolidation of the same behavior and removal of dead rules or branches. Preserve the intended motion, responsive hierarchy, WordPress-native editing, save/undo and session semantics, request bounds, the static release boundary, and private operator logs. Keep technical errors out of the application UI and browser-console logging. Identify any change deliberately deferred to avoid a larger rewrite. Run focused checks, review the settled patch without edits, confirm and correct findings, then run local acceptance and commit by ticket. Respect the earlier instruction to stop opening the browser or file picker. Use existing browser evidence and local route, fixture and source checks. Use no paid calls, cloud deploy, push or external scanner uploads. Move on to a separate audit-only 10b security prompt after the quality ticket validates.",
            "sha256": "556a50c34fb41e872ff902da04faa2ef4184fd795429d59568937b8b0d71e44c",
            "context_sources": [
              "README.md",
              "docs/WORDPRESS_DEMO.md",
              "docs/REDESIGN.md",
              "docs/tickets/COMMIT_PLAN.md",
              "docs/tickets/BAG-007-post-deployment-and-pre-sharing.md",
              "human:current AFK audit request"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        },
        {
          "reopened_at": "2026-12-02T12:31:44+00:00",
          "reason": "The owner explicitly requested a new AFK quality and defensive audit after the Scratch and Bakery walkthroughs. Reopen the quality checkpoint from the completed earlier baseline.",
          "prior_status": "complete",
          "prior_prompt": {
            "text": "Audit code quality, structure, and efficiency across Bagged for owners evaluating the fictional Bakery or Scratch WordPress and Elementor starters. Bagged also offers a static Bakery, customer Preview and Inspect, browser checkpoints and Undo, Ask Bagged, and the reviewed import/export paths. The production design is one Google Cloud Run service with the public sample, release bundles, and bounded HTTP helpers, plus a private browser Playground per guest. Preserve behavior, visuals, motion, navigation, native editor data, checkpoint recovery, resource bounds, and private logs. Review the actual landing, theme and WordPress plugin, editor shell, storage and native bridge, provider/migration helpers, static packaging and checks. Document a detailed BAG-136 review and file-level plan before implementing any chosen change. Fix demonstrated duplication, dead code, costly repeated work or poor failure handling where there is real maintenance or guest impact. Leave separate trust-boundary checks intact. Keep guest errors concise and keep diagnostic details private. Use the execute and read-only validate routines, confirm findings independently, and run affected automated and in-app browser checks. Keep prior BAG-134 and BAG-135 edits and manual-test limitations intact. Keep modifications unstaged without verified permission for this audit. Move to audit-only security review after settling the quality changes.",
            "sha256": "a54307518ba77bd8de45f97418962af22ab4d56b4497af203a643d6de21af73a",
            "context_sources": [
              "docs/WORDPRESS_DEMO.md",
              "docs/REDESIGN.md",
              "docs/LOCAL_WORKFLOW.md",
              "docs/tickets/BAG-079-code-quality-review.md",
              "docs/validation/BAG-134-135-manual-checklist.md",
              "human:Bagged build chat/2026-11-26 pre-manual-test audit"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        }
      ]
    },
    {
      "id": "10b-security-review",
      "name": "Security audit and manual review",
      "gate": "security",
      "status": "provisional",
      "prompt": {
        "text": "Perform an audit-only, defensive STRIDE review of the actual Bagged code after BAG-178, before deployment to a database-free Google Cloud Run service. Inspect the browser/private WordPress boundary, request and Turnstile admission, OpenAI spend and limits, sandboxed editor messages, storage and transcript privacy, the public importer, release fixture and archive contents, and dependencies/runtime against public vendor information when relevant. Identify only substantial, strongly supported findings and proportionate local fixes. Keep useful diagnostics private. Document the risk, evidence, and preserve-behavior verification for each selected issue in a detailed Markdown report and concise severity-ranked HTML owner summary. Do not exercise offensive workflows, deploy, push, spend, change cloud configuration, expose credentials or send repository metadata to an external scanner. Record only the scoped provisional AFK decision after the report, and implement selected changes in the next phase.",
        "sha256": "5e08a21c2c99e32c41ffeb909e9b13445b4d7d1a97d757bd3098e4dc32811b67",
        "context_sources": [
          "docs/tickets/BAG-137-final-security-audit.md",
          "docs/tickets/BAG-147-deploy-bagged-to-cloud-run.md",
          "docs/tickets/BAG-164-verify-openai-api-editor-parity.md",
          "docs/tickets/BAG-178-audit-quality-after-beginner-qa.md",
          "human:AFK MODE and only strongly recommended security improvements"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "docs/tickets/BAG-179-review-public-release-security.md",
        "docs/validation/BAG-179-security.html",
        "128 Node tests passed",
        "zero matches in targeted local credential scan"
      ],
      "blockers": [],
      "approval": null,
      "decision": "no-fixes",
      "reviews": [
        {
          "afk_review": {
            "session_id": "AFK-SESSION-001",
            "decision_id": "AFK-0013",
            "recorded_at": "2026-11-21T16:56:58+00:00"
          },
          "decision": "selected-fixes"
        },
        {
          "reopened_at": "2026-11-21T17:16:34+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "provisional",
          "prior_prompt": {
            "text": "Perform the read-only security portion of BAG-007, post deployment and pre sharing. Audit the real Bakery build, local authoring boundaries, public Blueprint archives, WordPress and Elementor dependency pins, same-origin Start, Turnstile, one-service Google Cloud Run release and Cloudflare Registrar/DNS plan. Apply STRIDE and assess substantial credential, data-boundary, provider abuse, rate, release integrity and availability risks. Check relevant public primary vendor guidance and keep unknown provider or advisory details explicit. Do not transmit repository or dependency metadata to a scanner or use paid or production resources. Preserve the quality and visual work and existing private diagnostics. Write a full Markdown audit, exact file-level fix plans with validation and a severity-ranked PM HTML. Complete the artifact and an initial Git index check before recording an AFK provisional security selection. Execute fixes only in the next phase after that selection. Keep Studio consent, Elementor MCP credentials and live cloud verification with the owner.",
            "sha256": "ec189e9ef7d7125cb77e42c7ba8e466f3368162811ef37ddf98fa5aa7adeb9b4",
            "context_sources": [
              "docs/tickets/BAG-007-post-deployment-and-pre-sharing.md",
              "docs/WORDPRESS_DEMO.md §§19–20 and 25",
              "tools/serve.mjs",
              "tools/package.mjs",
              "tools/verify.mjs",
              "Dockerfile"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": "selected-fixes"
        },
        {
          "afk_review": {
            "session_id": "AFK-SESSION-001",
            "decision_id": "AFK-0020",
            "recorded_at": "2026-11-21T18:49:39+00:00"
          },
          "decision": "no-fixes"
        },
        {
          "reopened_at": "2026-11-24T12:45:04+00:00",
          "reason": "Paid-capable assistant, launch review, content export and outbound migration were added after the previous audit.",
          "prior_status": "provisional",
          "prior_prompt": {
            "text": "Review manifest publication, separation of public assets from native admin and archived personal data, exact Start origins and action, concurrency and provider failures, and bounded guest upload and IndexedDB storage. Audit final local code and use the existing synthetic provider. Record actual findings and select the smallest justified fixes or no further changes while preserving owner review. Treat real hosted behavior as outstanding.",
            "sha256": "4d754ec1cc920c346f38ad9e344493f22264a736fc2d27dabbaadc546f56f713",
            "context_sources": [
              "docs/validation/BAG-019.md",
              "tools/serve.mjs",
              "playground/storage.mjs",
              "tools/workspace.php"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": "no-fixes"
        },
        {
          "afk_review": {
            "session_id": "AFK-SESSION-001",
            "decision_id": "AFK-0029",
            "recorded_at": "2026-11-24T12:55:40+00:00"
          },
          "decision": "selected-fixes"
        },
        {
          "reopened_at": "2026-11-26T09:54:40+00:00",
          "reason": "Owner requested a fresh proportionate security audit of the final manual-QA candidate, including the security-sensitive changes since BAG-080.",
          "prior_status": "provisional",
          "prior_prompt": {
            "text": "Perform an audit-only, proportionate STRIDE security review of Bagged after BAG-079. Identify only substantial risks for the current private Playground editor, public static Bakery and Node server intended to run on Google Cloud Run with Cloudflare DNS and Turnstile. Inspect Start/Turnstile origin, host and action binding, admission and shared and per-session bounds for AI and outbound migration, OpenAI/Codex provider separation, private WordPress mutations and nonces, assistant proposal trust, outbound URL/DNS/redirect/asset constraints, secret sources, response headers, and release/archive allowlists. Check public maintainer advisories for deployed package and WordPress pins without transmitting the lockfile or repository metadata. Distinguish threat, likelihood, severity, boundary, concrete source evidence, proportionate fix and validation, and owner-only hosted/paid evidence. Write a detailed Markdown report and severity-ranked PM HTML and a ticket with a file-level plan. Complete review before code changes. Under AFK select only confirmed, reversible local fixes and record them provisionally in the main ledger. Run local fixtures only. Continue to 11-security-fixes for the exact selected findings, then commit the audit and any validated fixes using their ticket prefixes. Do not push, deploy, provision services, run paid calls or export scan metadata.",
            "sha256": "93c6415da586eaa49e1430237538a86dd2c6ea4962083b17626d75a0857882ea",
            "context_sources": [
              "docs/validation/BAG-007-security.md",
              "docs/tickets/BAG-079-code-quality-review.md",
              "tools/wordpress-versions.json",
              "package-lock.json",
              "tools/serve.mjs",
              "human:current AFK audit request"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": "selected-fixes"
        },
        {
          "afk_review": {
            "session_id": "AFK-SESSION-001",
            "decision_id": "AFK-0032",
            "recorded_at": "2026-11-26T10:05:38+00:00"
          },
          "decision": "selected-fixes"
        },
        {
          "reopened_at": "2026-12-02T12:34:12+00:00",
          "reason": "The owner requested a current defensive review after beginner QA and after the prior production review baseline.",
          "prior_status": "provisional",
          "prior_prompt": {
            "text": "Perform an audit-only STRIDE review of the current Bagged release before owner manual QA. Cover the public static sample and packaged artifacts, Turnstile and request budgets, private WordPress Playground with Bakery and Scratch, browser checkpoints and message boundaries, assistant provider exposure and confirmed edits, launch review, public-site capture, host/Cloud Run deployment configuration, dependencies, and operator versus guest diagnostics. Verify public vendor advisories for shipped pins and record the scope of unverified items. Verify source, policy tests, and packaged release contracts. Document only substantial findings with impact, evidence, and proportional fix plans in BAG-137, plus an easy-to-read HTML report. Preserve all guest functionality and the completed quality work. Record a provisional AFK decision based on the reviewed evidence before implementing any selected fix. Keep hosted checks and local-only limitations explicit, and leave protected actions for their separate authorization.",
            "sha256": "98cf7ad878c4e6a32a7a5b78541a640a1f962099efa2f96f34a35320ac0e59b3",
            "context_sources": [
              "docs/WORDPRESS_DEMO.md",
              "docs/LOCAL_WORKFLOW.md",
              "docs/validation/BAG-080-security.md",
              "docs/tickets/BAG-136-final-code-quality-audit.md",
              "human:Bagged build chat/2026-11-26 pre-manual-test audit"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": "selected-fixes"
        },
        {
          "afk_review": {
            "session_id": "AFK-SESSION-001",
            "decision_id": "AFK-0034",
            "recorded_at": "2026-12-02T12:38:11+00:00"
          },
          "decision": "no-fixes"
        }
      ],
      "selected_findings": [],
      "afk_review": {
        "session_id": "AFK-SESSION-001",
        "decision_id": "AFK-0034",
        "recorded_at": "2026-12-02T12:38:11+00:00"
      }
    },
    {
      "id": "11-security-fixes",
      "name": "Approved security fixes",
      "gate": null,
      "status": "skipped",
      "prompt": {
        "text": "Apply no speculative or unsupported security changes to Bagged. The current BAG-179 provisional AFK review selected no local code changes. Retain the tested provider, protected host actions and public import bounds. Recheck the focused defensive and runtime suite and record the paid-hosting gate for the later authorized Cloud Run rollout. Prepare the explicitly scoped local release preflight afterward, with no paid requests, deployment or publication.",
        "sha256": "3f222db9cfbd7999b62c41ce39a63ffde1bb9523e10d6ee30a67981a8142b0c1",
        "context_sources": [
          "docs/tickets/BAG-179-review-public-release-security.md",
          "docs/validation/BAG-179-security.html"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "docs/tickets/BAG-179-review-public-release-security.md",
        "local focused tests for runtime configuration, assistant limits, capture and native editor boundary passed"
      ],
      "blockers": [],
      "approval": null,
      "decision": null,
      "reviews": [
        {
          "reopened_at": "2026-11-21T17:16:34+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "complete",
          "prior_prompt": {
            "text": "Execute only BAG-SEC-01 and BAG-SEC-02 from the completed BAG-007 review. Narrow the release archives and guide sources to reviewed files and verify the actual ZIP members, with a synthetic stray-file test. Limit the single hosted Start route to eight simultaneous live Siteverify calls, preserve all token, origin, hostname, action, timeout and body checks, and verify saturation and recovery using a local stub for the fixed provider URL. Confirm both roots, normal deterministic local Start, native temporary WordPress startup and the non-root container after changing the release. Keep existing UI and private diagnostics. Scope commits to these selected fixes and their validated evidence. The owner review stays provisional during AFK, and live hosting, paid actions and credentials remain separate.",
            "sha256": "6b9bacad233b06c80b2245dc99bc9155a5294ce88efbafaae2ddc6b22d0a5e95",
            "context_sources": [
              "docs/validation/BAG-007-security.md",
              "docs/validation/BAG-007-security.html",
              "docs/tickets/BAG-007-post-deployment-and-pre-sharing.md"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        },
        {
          "reopened_at": "2026-11-24T12:45:05+00:00",
          "reason": "The refreshed security review needs its own finding selection and evidence.",
          "prior_status": "skipped",
          "prior_prompt": {
            "text": "Apply only security changes selected by the prior audit, then check the changed behavior. The previous result selected no additional fixes because the relevant protections were already in the settled release. Preserve the audit evidence, leave live checks pending, and record this phase as skipped.",
            "sha256": "735cce6f5c22bfad70316c4b3d769b44e4986e1ab65439b89950ea323ffde1b1",
            "context_sources": [
              "docs/validation/BAG-019.md",
              "Provisional 10b decision"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        },
        {
          "reopened_at": "2026-11-26T09:54:41+00:00",
          "reason": "Any justified findings from the refreshed audit require a new provisional AFK selection and validated local dispositions.",
          "prior_status": "complete_local",
          "prior_prompt": {
            "text": "Execute only BAG-SEC-03 in Bagged. Write a compatibility regression showing that a launch check using the previous request shape cannot send draft fields, editing choices or past conversation to the provider. Keep the local WordPress scan and its control links. Send the current request and the bounded published observations and findings. Enforce at the Node boundary that a launch review only returns recommendations and cannot include edits or guide IDs. Preserve the existing signed grant, budgets, safety checks, ordinary assistant edits, private backend logs, motion, and deployment topology. Update the editor disclosure and local workflow, exercise provider behavior with mocks, run the local release verifier, and review settled changes. Commit the audit as BAG-080 and the selected fix as BAG-081 with their precise files and updated progress. Keep external hosted and paid checks as explicit release work and respect the owner's prior instruction to stop opening the browser.",
            "sha256": "73e97bdc5a9226dbe275ab535dbcae5c1075d5cc20c65175f07772e1a59eb9c8",
            "context_sources": [
              "docs/tickets/BAG-081-minimize-launch-review-data.md",
              "docs/validation/BAG-080-security.md",
              "docs/validation/BAG-080-security.html"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        },
        {
          "reopened_at": "2026-12-02T12:38:12+00:00",
          "reason": "Record the implementation decision for the fresh BAG-179 security review independently of the earlier remediation cycle.",
          "prior_status": "complete",
          "prior_prompt": {
            "text": "Execute BAG-138 for selected findings BAG-SEC-05 and BAG-SEC-06. Couple public file source and response lifetimes for full and partial asset reads. Keep public HTTP behavior and existing generic errors. Use the current patched 24.22.3 Alpine image and verify the official local executable with its release checksum. Update the runtime floor and handoff docs. Preserve private diagnostics and all BAG-134 to BAG-136 behavior. Run full automated checks, packaged GET, HEAD, range and streamed archive checks, and in-app starter smoke tests. Record actual evidence and external release limits. Keep cloud deployment, paid provider work and Git staging outside this AFK scope.",
            "sha256": "e1767091e643cd5cfc5619ecad297168e9dee46b4b93c2fa3a08f96b4eb603b5",
            "context_sources": [
              "docs/tickets/BAG-138-release-stream-and-node-baseline.md",
              "docs/validation/BAG-137-security.md",
              "docs/LOCAL_WORKFLOW.md"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        }
      ],
      "skip_reason": "The current owner-authorized AFK decision selected no new strongly supported code changes."
    },
    {
      "id": "12-handoff",
      "name": "Final local handoff",
      "gate": null,
      "status": "complete_local",
      "prompt": {
        "text": "Prepare Bagged for an owner-approved future public release. Review actual local release inputs and the existing databaseless Cloud Run plan. Record the owner-created Google project, budget and Secret Manager entries for Turnstile and OpenAI without storing secret values or private cloud identifiers in public docs. Use only optional read-only Google Cloud metadata inspection. The owner has no custom domain yet. Package the same three surfaces and build the Docker image for local validation only. Verify the normal entry point, architecture, runtime user, key exclusions, packaged files and routes, 404 and ranges. Use an isolated container test with no additional host listener and make no paid requests. Prepare the repository for public review: current README, organized documentation and acceptance gates, confirmed local credential hygiene, known feature limits and portfolio links. Create distinct wide README and exact 4:3 Upwork images based on Bagged's real interface and current branding. Inspect them at their original size and at small-card scale, record dimensions and evidence, and stage reviewed files individually under BAG ticket prefixes. Do not deploy, push, change repository visibility or mutate Google Cloud, DNS, IAM, accounts or budgets.",
        "sha256": "3d7a0e09a25c684c8c35998ab345694d1abc67be987f15c0961bae53689ff8bb",
        "context_sources": [
          "docs/tickets/BAG-147-deploy-bagged-to-cloud-run.md",
          "docs/tickets/BAG-157-verify-cloud-run-wordpress-editor-parity.md",
          "docs/tickets/BAG-179-review-public-release-security.md",
          "docs/PORTFOLIO_HANDOFF.md",
          "human:predeployment only, existing GCP setup, no custom domain, separate Upwork and README assets"
        ],
        "status": "afk",
        "approval": null,
        "afk_session": "AFK-SESSION-001"
      },
      "evidence": [
        "docs/tickets/BAG-180-prepare-local-release-and-public-handoff.md",
        "docs/PORTFOLIO_HANDOFF.md",
        "docs/assets/bagged-wordpress-cover.png",
        "docs/assets/bagged-wordpress-upwork.png",
        "128 Node tests passed",
        "Linux amd64 isolated container and full fixture HTTP verifier passed",
        "native WordPress seasonal menus and blank Scratch passed"
      ],
      "blockers": [
        {
          "kind": "external",
          "reason": "Owner-only native editor and physical touch acceptance remains separate from live automated guidance.",
          "reference": "docs/tickets/BAG-160-run-complete-owner-acceptance.md"
        },
        {
          "kind": "external",
          "reason": "Hosted provisioning, Cloud Run editor and Turnstile checks, paid activation, domain setup and public publishing need separate approval.",
          "reference": "docs/tickets/BAG-147-deploy-bagged-to-cloud-run.md"
        }
      ],
      "approval": null,
      "decision": null,
      "reviews": [
        {
          "reopened_at": "2026-11-21T17:16:35+00:00",
          "reason": "The owner requested a product and visual redesign after reviewing the local release, including branded product entry, guided dashboard, persistent browser edits, editable Story and pages/navigation, and a new storefront design.",
          "prior_status": "complete_local",
          "prior_prompt": {
            "text": "Prepare Bagged's final local handoff from the actual tested release 8e1ae577dbe9c590. Inspect the README and available brand/artwork and use the real Bakery and WordPress guide screens. Bagged has a plain typographic name and the fictional Bakery has its plain customer label. Create a wide README cover and a separate exact 4:3 Upwork thumbnail, with Bagged as the largest text, the short label WordPress site starter, the warm paper and plum identity, and a large authentic storefront view. Recompose for each format, preserve the UI screenshot fidelity, inspect the full images and a 200 × 150 thumbnail, and verify PNG dimensions. Save both in docs/assets, add the cover to the README, and copy the selected portfolio PNG to Downloads as bagged-upwork-thumbnail.png if the destination is available and unoccupied. Keep the artwork brief, sources, validation, final release ID, Git state, usage checkpoint and external/provisional work in the handoff. Stage and commit the explicitly planned local files. The owner handles live hosting, regular portfolio publication and any external credential or terms acceptance.",
            "sha256": "018a5df47cc91324ba1330970914c739c62fc2e85c01b80a0df91ee810850a1d",
            "context_sources": [
              "README.md",
              "docs/validation/BAG-006.md",
              "docs/validation/BAG-003-visual.md",
              "docs/validation/BAG-007-security.md",
              "fixtures/media/README.md",
              "Build portfolio thumbnail standard"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        },
        {
          "reopened_at": "2026-11-24T12:59:26+00:00",
          "reason": "Reconcile the local handoff with the refreshed quality and security result. The user requested audit work rather than new portfolio artwork.",
          "prior_status": "complete_local",
          "prior_prompt": {
            "text": "Prepare Bagged’s final local handoff from release cfc5fb42c0933771. Confirm the product landing, sample Bakery and private WordPress workspace URLs, browser restore and native admin evidence, Docker and hosting notes, and committed ticket history. Inspect the real portfolio captures, verify the 1600 × 900 cover, 1200 × 900 thumbnail, 200 × 150 readability and matching Downloads copy. Record owner-only, browser tooling and live hosted checks accurately. Finish with the explicit file-level BAG-020 commit and report current usage.",
            "sha256": "4f5867bd59c8862fee38e564287998385e8af1c6af36a531ccdaa030e12e2903",
            "context_sources": [
              "docs/PORTFOLIO_HANDOFF.md",
              "docs/validation/BAG-018.md",
              "docs/validation/BAG-019.md",
              "docs/tickets/COMMIT_PLAN.md"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        },
        {
          "reopened_at": "2026-11-26T09:54:41+00:00",
          "reason": "The current manual QA URL serves the pre-audit release and needs verification against the locally finalized build.",
          "prior_status": "complete_local",
          "prior_prompt": {
            "text": "Update the existing Bagged local handoff with the verified quality, STRIDE audit, scoped security fix and ticket-prefixed Git record. Bagged is a native WordPress restaurant demo with a static fictional Bakery and a private Playground workspace. Reuse the established README cover and separate Upwork thumbnail and their existing recorded evidence. No artwork refresh, Downloads replacement, publishing, push or deployment is in this quality/security request. Record the current local release, real focused and fixture checks, browser stop and hosted limits, and the provisional AFK decision with owner review outstanding. Keep the existing Cloud Run, Turnstile, registered-domain, real provider and owner-only prerequisites as pending. Read the main progress record back and leave a clean local checkout.",
            "sha256": "1837ce2af8e5620cc4c5afd81772d8efe78ba4587e6e4bd05114363372375571",
            "context_sources": [
              "docs/PORTFOLIO_HANDOFF.md",
              "docs/tickets/BAG-079-code-quality-review.md",
              "docs/validation/BAG-080-security.md",
              "docs/tickets/BAG-081-minimize-launch-review-data.md"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        },
        {
          "reopened_at": "2026-12-02T12:39:04+00:00",
          "reason": "The owner requested a fresh predeployment rehearsal and public GitHub and portfolio preparation after the completed beginner QA and scoped local audits.",
          "prior_status": "complete_local",
          "prior_prompt": {
            "text": "Refresh Bagged's local manual QA handoff for the audited release. Use the existing brand and portfolio materials. Verify the actual release ID, isolated loopback server, Node runtime, completed quality and security verification, and current manual checklist. Keep the earlier user copies intact and report the separate Git state. Record provisional AFK review and the hosted requirements for image verification, Cloud Run, Cloudflare DNS and Turnstile, plus paid provider controls. This is a local audit handoff, with no changes to portfolio artwork, provider accounts, Git index, or deployment.",
            "sha256": "6e64cbe6871985a607f37f4f476264c2f272d64131b52a91f33d158e54de9f4e",
            "context_sources": [
              "README.md",
              "docs/LOCAL_WORKFLOW.md",
              "docs/validation/BAG-134-135-manual-checklist.md",
              "docs/tickets/BAG-136-final-code-quality-audit.md",
              "docs/validation/BAG-137-security.md",
              "docs/tickets/BAG-138-release-stream-and-node-baseline.md"
            ],
            "status": "afk",
            "approval": null,
            "afk_session": "AFK-SESSION-001"
          },
          "prior_approval": null,
          "prior_decision": null
        }
      ]
    }
  ]
}
```
<!-- build-progress:end -->
