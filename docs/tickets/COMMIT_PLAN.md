# Bagged local commit plan

Stage each group by its named paths after its checks pass. Inspect the staged file list and diff before committing. The build's local runtime, export, generated release folders, backups and credentials are ignored.

| Commit message | File allocation | Validation |
| --- | --- | --- |
| `BAG-000 Record the approved build scope and ticket plan` | `docs/WORDPRESS_DEMO.md`, `docs/WORDPRESS_DEMO.html`, `docs/LESSONS_LEARNED.md`, files under `docs/references/`, and Markdown under `docs/tickets/` | Check the product scope, ticket links, file allocation, and Git diff. |
| `BAG-001 Record the native WordPress feasibility checks` | `docs/validation/BAG-001.md` | Check the native page edit, WordPress Special, real export, and limits of the MCP and temporary copy evidence. |
| `BAG-002 Create the reproducible Bakery authoring site` | `.gitignore`, `package.json`, `package-lock.json`, `tools/wordpress.mjs`, `tools/wordpress-versions.json`, `tools/seed-site.php`, `tools/export-site.php`, files under `design/`, `elementor/`, `fixtures/`, and `wp-content/` | Review seed and authoring with the native layouts, fixtures and theme that they require. The release scripts in the manifest are supplied by BAG-005. |
| `BAG-004 Add the guided temporary WordPress editor` | `playground/index.html`, `playground/guide.css`, `playground/guide.mjs` | Check the packaged guide with the real browser runtime, visible status and reset. |
| `BAG-005 Package the Bakery and editor for Cloud Run` | `.dockerignore`, `.env.example`, `Dockerfile`, `tools/package.mjs`, `tools/serve.mjs`, `tools/verify.mjs`, `README.md`, `docs/LOCAL_WORKFLOW.md` | Build the package, check HTTP and release boundaries, then smoke-test the non-root image. |
| `BAG-006 Record verification and the build checkpoint` | Updated `docs/WORDPRESS_DEMO.md`, `docs/tickets/README.md` and the verified local release receipt under `docs/validation/` | Verify the record against the settled code, observed acceptance checks and remaining work. |
| `BAG-005 Reduce the public export to runtime assets` | `tools/package.mjs`, `tools/public-assets.mjs`, `tools/verify.mjs`, `docs/validation/BAG-005-performance.md`, this allocation and the progress record | Rebuild real exported HTML, verify the runtime dependency set and compare measured package bytes. |
| `BAG-003 Fit the Bakery hero on shorter screens` | `wp-content/themes/food-site/assets/bakery.css`, the visual verification receipt and the progress record | Compare the final native export on desktop, tablet and phone. |
| `BAG-005 Warm the anonymous export before starting the crawler` | `tools/wordpress.mjs`, `tools/export-site.php`, `docs/LOCAL_WORKFLOW.md` and this allocation | Verify the startup redirect and successful anonymous loopback read before the measured Simply Static crawl. |
| `BAG-007 Preserve the active release if publication fails` | `tools/package.mjs`, the post deployment and pre sharing ticket, its queue entry, this allocation and the progress record | Induce a disposable publication failure, verify the previous output is restored, then rebuild and exercise the release. |
| `BAG-007 Restrict seed archives and bound live verification` | `tools/package.mjs`, `tools/release-inputs.mjs`, `tools/serve.mjs`, `tools/verify.mjs`, both security reports under `docs/validation/`, the BAG-007 ticket, its queue entry, this allocation and the progress record | Check exact archive contents, real WordPress boot, live-mode saturation with the local stub, and the final non-root container. |
| `BAG-006 Add the portfolio assets and local handoff` | `README.md`, `docs/PORTFOLIO_HANDOFF.md`, `docs/assets/bagged-readme-cover.png`, `docs/assets/bagged-upwork-thumbnail.png`, `docs/assets/bagged-storefront.jpg`, `docs/assets/bagged-editor.jpg`, this allocation and the progress record | Verify exact artwork dimensions, the small-card preview, the matching Downloads copy and the final local release evidence. |

Later work uses a separate ticket-prefixed commit per validated concern. When the least remaining Codex usage window reaches 10%, stop feature work and record the exact checkpoint and remaining work in the canonical blueprint. Stage and commit the validated ticket groups with their receipts and the checkpoint.

## Restaurant builder redesign

| Commit message | Planned owned paths | Validation |
| --- | --- | --- |
| `BAG-008 Research and plan the restaurant builder redesign` | docs/REDESIGN.md, docs/REDESIGN.html, docs/DESIGN_LESSONS.md, docs/REDESIGN_RESEARCH.md, docs/WORDPRESS_DEMO.md, docs/tickets/README.md, docs/tickets/COMMIT_PLAN.md and the BAG-008–020 tickets | [Ticket acceptance](BAG-008-redesign-research.md) |
| `BAG-009 Publish the product, Bakery and workspace as separate routes` | tools/package.mjs, tools/release-inputs.mjs, tools/public-assets.mjs, tools/export-site.php, tools/wordpress.mjs, tools/serve.mjs, tools/verify.mjs | [Ticket acceptance](BAG-009-release-routes.md) |
| `BAG-010 Make the product landing show a real menu interaction` | landing/index.html, landing/landing.css, landing/landing.mjs and named landing assets | [Ticket acceptance](BAG-010-product-landing.md) |
| `BAG-011 Give the sample Bakery a distinctive restaurant design` | wp-content/themes/food-site/assets/bakery.css, header.php, footer.php, functions.php, Elementor layout and any named theme assets | [Ticket acceptance](BAG-011-bakery-design.md) |
| `BAG-012 Make menu browsing quick and enjoyable` | wp-content/themes/food-site/assets/bakery.css, assets/menu.js, functions.php, elementor/bakery.php | [Ticket acceptance](BAG-012-interactive-menu.md) |
| `BAG-013 Seed a native editable About page and preserve custom navigation` | fixtures/site.json, fixtures/bakery.json, tools/seed-site.php, wp-content/themes/food-site/page.php and related Bakery CSS | [Ticket acceptance](BAG-013-story-and-navigation.md) |
| `BAG-014 Put a real guided WordPress workspace behind the main CTA` | playground/index.html, playground/guide.css, playground/guide.mjs | [Ticket acceptance](BAG-014-guided-workspace.md) |
| `BAG-015 Connect guided actions to live WordPress content` | playground/guide.mjs, playground/workspace.mjs, tools/workspace.php | [Ticket acceptance](BAG-015-native-edit-actions.md) |
| `BAG-016 Let a visitor use their own image` | playground/workspace.mjs, playground/index.html, playground/guide.css, tools/workspace.php | [Ticket acceptance](BAG-016-media.md) |
| `BAG-017 Save and resume a WordPress copy in this browser` | playground/storage.mjs, playground/workspace.mjs, playground/guide.mjs, playground/index.html, playground/guide.css | [Ticket acceptance](BAG-017-browser-copy.md) |
| `BAG-018 Rehearse the complete local visitor experience` | docs/validation/BAG-018.md, targeted tools/verify.mjs changes | [Ticket acceptance](BAG-018-browser-acceptance.md) |
| `BAG-019 Review performance, accessibility and defensive boundaries` | docs/validation/BAG-019.md and exact scoped fix paths recorded before staging | [Ticket acceptance](BAG-019-release-quality.md) |
| `BAG-020 Refresh the portfolio handoff from proved visuals` | README.md, docs/PORTFOLIO_HANDOFF.md, docs/LOCAL_WORKFLOW.md, docs/assets/bagged-readme-cover.png, docs/assets/bagged-upwork-thumbnail.png, docs/assets/bagged-storefront.jpg, docs/assets/bagged-editor.jpg, docs/WORDPRESS_DEMO.md | [Ticket acceptance](BAG-020-portfolio-refresh.md) |

Keep the existing staging rules. When two tickets touch the same file, stage by settled concern or document an explicit shared implementation commit with both tickets linked.

### Shared implementation files

- **BAG-010** stages `landing/index.html`, `landing/landing.css`, `landing/landing.mjs`, `landing/bagged-mark.svg`, `landing/inter.woff2`, `landing/inter-OFL.txt`, `landing/fraunces.woff2` and `landing/fraunces-OFL.txt`. The package reuses the two tracked fixture photographs.
- **BAG-011** stages the Bakery foundation in `design/tokens.json`, `elementor/bakery.php`, `fixtures/bakery.json`, and these files under `wp-content/themes/food-site/`: `assets/bakery.css`, `header.php`, `footer.php`, `parts/site-brand.php`, `assets/fonts/fraunces.woff2`, `assets/fonts/fraunces-OFL.txt`, `assets/fonts/dm-sans.woff2` and `assets/fonts/dm-sans-OFL.txt`. The shared Elementor document includes the Menu hooks, and the fixture also supplies About content.
- **BAG-012** stages `wp-content/themes/food-site/functions.php` and that theme’s `assets/menu.css` and `assets/menu.js`. **BAG-013** stages `fixtures/site.json`, `tools/seed-site.php` and `wp-content/themes/food-site/page.php`.
- The workspace commits group the native operations in `tools/workspace.php` and `playground/workspace.mjs` with **BAG-015** and **BAG-016**, the first-party archive module `playground/storage.mjs` with **BAG-017**, and the integrated guide in `playground/index.html`, `playground/guide.css` and `playground/guide.mjs` with **BAG-014**. The guide intentionally owns both the UI and lifecycle for photos and storage.
- **BAG-009** stages the named packaging and server files once the inputs are present. **BAG-018** stages `docs/validation/BAG-018.md` and the updated ticket records. **BAG-019** stages `docs/validation/BAG-019.md` and its ticket. **BAG-020** stages the named handoff, README, runbook, plan, blueprint and five portfolio assets including `docs/assets/bagged-landing.jpg`.
- **BAG-021** groups the landing, the Bakery layout and motion, and the workspace handoff as shown in its [file-level plan](BAG-021-visual-polish.md#file-level-commit-plan). Keep the audit and receipt with the ticket.
- **BAG-022** separates the full-motion runtime changes from the documentation and measured evidence. [File-level plan](BAG-022-full-motion.md#file-level-commit-plan)
- **BAG-023** groups the landing and release checks, then records browser evidence in a separate documentation commit. [File-level plan](BAG-023-landing-tour.md#file-level-commit-plan)
- **BAG-024** groups the private WordPress starters and tour, then records the landing copy, design references, and verification. [File-level plan](BAG-024-business-starters.md#file-level-commit-plan)

## Clean scroll navigation

| Ticket | Planned commit or file allocation |
| --- | --- |
| [BAG-029](BAG-029-clean-scroll-ctas.md) | `BAG-029 Smooth-scroll in-page controls with clean URLs`. Stage the landing, workspace, Bakery theme, shared scrolling, and release files named in the ticket. |
| [BAG-030](BAG-030-build-scroll-check.md) | Update `C:/Users/minat/.agents/skills/build/SKILL.md` at its installed path. Stage the repository ticket with BAG-031. |
| [BAG-031](BAG-031-scroll-regression-lesson.md) | `BAG-031 Record the clean scroll regression and ticket plan`. Stage the repo lesson, three tickets, ticket index, and this plan. |

## Responsive demo and loading states

| Ticket | Planned commit |
| --- | --- |
| [BAG-032](BAG-032-responsive-review.md) | `BAG-032 Improve the phone, tablet, and laptop layouts`. Use the layout and arrival hunks named in the ticket. |
| [BAG-033](BAG-033-demo-routes.md) | `BAG-033 Put both WordPress starters under the demo URL`. Use the route, export, verifier, and canonical-link hunks named in the ticket. |
| [BAG-034](BAG-034-loading-and-empty-states.md) | `BAG-034 Design loading and empty states around real work`. Use the progress, preview, blank-state, and photo media hunks named in the ticket. |
| BAG-032–034 records | `BAG-034 Record the demo device and loading checks`. Stage the three ticket Markdown files, `docs/tickets/README.md`, and this commit plan. |

The clean-scroll commit precedes the responsive, route, and loading commits. The shared `playground/index.html`, `playground/guide.mjs`, `assets/bakery.css`, `assets/motion.css`, and verifier changes are split by the purpose recorded in each ticket.

## Storefront customization

| Ticket | Planned commit |
| --- | --- |
| [BAG-035](BAG-035-storefront-design.md) | `BAG-035 Add responsive WordPress storefront design presets`. Stage theme design settings, header, shared layout styles and motion, and release inputs for these theme files. |
| [BAG-036](BAG-036-page-templates-and-design-workspace.md) | `BAG-036 Add a guided design picker and prepared WordPress pages`. Stage the workspace, native block patterns, any corresponding release inputs and the landing feature copy. |
| BAG-035–036 records | `BAG-036 Record design research and storefront verification`. Stage both tickets, research, spec, ticket index and this plan. |

## Manual-review acceptance fixes

| Ticket | Planned commit |
| --- | --- |
| [BAG-037](BAG-037-workspace-acceptance-fixes.md) | `BAG-037 Preserve WordPress edits during preview and save`. Stage `playground/guide.mjs`, `playground/storage.mjs`, and `tools/workspace.php`. |
| [BAG-038](BAG-038-storefront-acceptance-fixes.md) | `BAG-038 Improve storefront media recovery and keyboard navigation`. Stage `wp-content/themes/food-site/assets/motion.js` and `wp-content/themes/food-site/assets/motion.css`. |
| BAG-037–038 records | `BAG-038 Record manual-review acceptance`. Stage both tickets, the ticket index, this plan, `docs/PORTFOLIO_HANDOFF.md`, and `docs/validation/BAG-037-038.md`. |

## WordPress-first workspace

| Ticket | Planned commit |
| --- | --- |
| BAG-040 | `BAG-040 Add native WordPress layout choices`. Stage `wp-content/themes/food-site/design.php` and `wp-content/themes/food-site/assets/design.css` first. |
| BAG-039 | `BAG-039 Build a full-height demo workspace`. Stage `playground/index.html`, `playground/guide.css`, `playground/onboarding.css`, `playground/guide.mjs`, `playground/workspace.mjs` and `playground/workspace-tour.mjs`. Keep the sidebar markup, runtime and native shortcuts together. |
| BAG-041 | `BAG-041 Preview private WordPress drafts`. Stage `tools/workspace.php` and `tools/verify.mjs`. The read-only page state provides draft rows to the new picker and retires the old mutation routes. |
| BAG-039–041 records | `BAG-041 Record workspace redesign and validation`. Stage the three tickets, their index, this plan, `README.md`, `docs/LOCAL_WORKFLOW.md`, `docs/REDESIGN.md`, the review evidence and the build progress record. |

## Optional restaurant starter kit

| Ticket | Planned commit |
| --- | --- |
| BAG-042–043 plan | `BAG-042 Record starter kit plan and usage checkpoint`. Stage both new tickets, this plan, the ticket index, and the canonical build progress record. |
| BAG-042 | `BAG-042 Add native restaurant page and section patterns`. Stage `wp-content/themes/food-site/patterns/{menu,about,visit,section-menu-category,section-photo-story,section-visit-details,section-call-to-action}.php`, the category registration in theme `functions.php`, the corresponding archive entries in `tools/release-inputs.mjs`, and the ticket. |
| BAG-043 | `BAG-043 Add optional native restaurant setup guidance`. Stage theme `restaurant-starter.php` and `assets/restaurant-starter.css`, the require in theme `functions.php`, the matching entries in `tools/release-inputs.mjs`, the workspace shortcut and hint in `playground/index.html`, its route in `playground/workspace.mjs`, and the ticket. |

## Workspace view switcher

| Ticket | Planned commit |
| --- | --- |
| BAG-044 plan | `BAG-044 Record the workspace switcher request`. Stage the ticket, index and this plan. |
| BAG-044 | `BAG-044 Add a vertical WordPress and Preview switcher`. Stage the switcher markup in `playground/index.html`, its styling in `playground/guide.css`, the mode and tour integration in `playground/guide.mjs` and `playground/workspace-tour.mjs`, and the ticket. |

## Bagged favicon

| Ticket | Planned commit |
| --- | --- |
| BAG-045 plan | `BAG-045 Record Bagged favicon requirements`. Stage the ticket, ticket index and this plan. |
| BAG-045 | `BAG-045 Serve the Bagged favicon across the demo`. Stage theme `assets/favicon.png` and `header.php`, icon declarations in `landing/index.html` and `playground/index.html`, release wiring in `tools/release-inputs.mjs`, `tools/package.mjs`, and `tools/serve.mjs`, verification in `tools/verify.mjs`, and the ticket. |

## Elementor onboarding

| Ticket | Planned commit |
| --- | --- |
| BAG-046 plan | `BAG-046 Record the Elementor tour request`. Stage the ticket, index, and this plan. |
| BAG-046 | `BAG-046 Teach a first Elementor edit in the tour`. Stage both Elementor tour flows in `playground/workspace-tour.mjs`, the ticket, shared evidence in `docs/validation/BAG-042-046.md`, `docs/LOCAL_WORKFLOW.md`, the canonical build progress record, the ticket index, and this file-level plan. |

## WordPress startup progress

| Ticket | Planned commit |
| --- | --- |
| [BAG-047](BAG-047-startup-progress-handoff.md) | `BAG-047 Refine WordPress startup progress`. Stage `playground/index.html`, `playground/guide.css`, `playground/onboarding.css`, `playground/guide.mjs`, the ticket, the ticket index, and this plan. |
| [BAG-092](BAG-092-steady-startup-progress-animation.md) | `BAG-092 Keep the startup progress animation moving`. Stage the progress markup, decorative track, measured fill updates, release assertions, and ticket records. |

## Preview inspection

| Ticket | Planned commit |
| --- | --- |
| [BAG-048](BAG-048-preview-inspect-mode.md) | `BAG-048 Route preview inspection to native WordPress controls`. Stage the Inspect hunks in `playground/index.html`, `playground/guide.css` and `playground/guide.mjs`, `playground/workspace.mjs`, `tools/workspace.php`, `tools/release-inputs.mjs`, `tools/verify.mjs`, theme `inspect-preview.php`, `inspect-admin.php` and their four related assets, theme template markers in `functions.php`, `header.php`, `footer.php`, `parts/site-brand.php`, `index.php`, `page.php`, `archive-food_special.php` and `single-food_special.php`, plus the ticket and shared ticket records. |

## Browser session recovery

| Ticket | Planned commit |
| --- | --- |
| [BAG-049](BAG-049-browser-session-recovery.md) | `BAG-049 Restore WordPress demo sessions for two hours`. Stage `playground/storage.mjs`, `playground/session-changes.mjs`, the recovery hunks in `playground/guide.mjs`, copy status in `playground/index.html` and `playground/guide.css`, module delivery in `tools/release-inputs.mjs` and `tools/serve.mjs`, the ticket and index, `docs/LOCAL_WORKFLOW.md`, `docs/REDESIGN.md`, and this plan. |
| [BAG-091](BAG-091-faster-workspace-refresh.md) | `BAG-091 Shorten saved workspace refresh`. Stage the startup and restore hunks in `playground/guide.mjs`, the path and state response changes, and the ticket records. |
| [BAG-093](BAG-093-editor-regression-matrix.md) | `BAG-093 Automate the WordPress editor regression matrix`. Stage `tools/verify-editor.mjs`, `tools/editor-regression.php`, `tools/editor-browser-qa.mjs`, `tools/editor-browser-storage.mjs`, the `verify:editor` script in `package.json`, and the matrix and index entries. |
| [BAG-094](BAG-094-preserve-title-with-logo.md) | `BAG-094 Keep the storefront name visible with a custom logo`. Stage `wp-content/themes/food-site/parts/site-brand.php`, the brand styles in `wp-content/themes/food-site/assets/bakery.css`, and the ticket entries. |
| [BAG-095](BAG-095-autosave-retry.md) | `BAG-095 Retry temporarily interrupted browser checkpoints`. Stage the checkpoint retry hunks in `playground/guide.mjs`, `tools/editor-autosave.test.mjs`, and the ticket entries. |
| [BAG-096](BAG-096-elementor-shortcut-loading.md) | `BAG-096 Keep Elementor shortcuts loading until the editor is ready`. Stage the Elementor navigation deadline in `playground/guide.mjs` and the ticket entries. |
| [BAG-097](BAG-097-native-bakery-editor-ui.md) | `BAG-097 Record native Bakery editor UI checks`. Stage the UI matrix, its evidence, and the matching ticket entries. |
| [BAG-098](BAG-098-inspect-block-editor-welcome.md) | `BAG-098 Keep Inspect focus through block-editor onboarding`. Stage the theme Inspect script, `tools/editor-inspect.test.mjs`, and the matching ticket entries. |
| [BAG-099](BAG-099-refresh-elementor-media-alt.md) | `BAG-099 Refresh Elementor image text after a native Media edit`. Stage only the attachment alt-text cache hook in `wp-content/themes/food-site/functions.php` and the matching ticket entries. |
| [BAG-100](BAG-100-keyboard-elementor-image-picker.md) | `BAG-100 Make the inspected Elementor image picker keyboard-operable`. Stage the image action in `wp-content/themes/food-site/assets/inspect-admin.js` and its ticket entries. |
| [BAG-101](BAG-101-inspect-menu-item-details.md) | `BAG-101 Inspect individual fields in the Menu details dialog`. Stage `wp-content/themes/food-site/assets/inspect-preview.js` and its ticket entries. |
| [BAG-102](BAG-102-inspect-from-wordpress-code-mode.md) | `BAG-102 Inspect blocks from WordPress Code editor mode`. Stage the native block focus logic, its automated case, and its ticket entries. |
| [BAG-103](BAG-103-fresh-wordpress-media-upload.md) | `BAG-103 Plan the fresh WordPress media upload check`. Stage the upload handoff and its ticket entries. `BAG-103 Confirm fresh media can be undone`. Stage the live rollback record, ticket index and this plan. `BAG-103 Close the native media upload verification`. Stage the final outcome, ticket index and this plan. |
| [BAG-104](BAG-104-remaining-bakery-widget-settings.md) | `BAG-104 Plan the remaining Bakery widget checks`. Stage the widget handoff and its ticket entries. `BAG-104 Record native widget Preview and Undo checks`. Stage the live evidence, control inventory, index, and this plan. `BAG-104 Record extended native editor and Undo checks`. Stage cases 12–26, the updated inventory, index and this plan. `BAG-104 Record image and typography Preview checks`. Stage cases 27–35, the updated inventory, index and this plan. `BAG-104 Record image filters and block background checks`. Stage cases 36–38, the updated inventory, index and this plan. `BAG-104 Record line-height and paragraph typography checks`. Stage cases 39–41, the updated inventory, index, and this plan. `BAG-104 Record paragraph styling and native image checks`. Stage cases 42–47, the updated inventory, index, and this plan. `BAG-104 Record the image caption and link retests`. Stage case 48, the case 47 retests, the updated inventory, index, and this plan. `BAG-104 Record heading typography and paragraph gradient checks`. Stage cases 49–51, the updated inventory, index, and this plan. `BAG-104 Record the Menu text shadow check`. Stage case 52, the updated inventory, index, and this plan. `BAG-104 Record native media, button, and responsive checks`. Stage cases 53–65, the updated inventory, index, and this plan. `BAG-104 Record the heading anchor and native crop checks`. Stage cases 66–67, the updated inventory, index, and this plan. `BAG-104 Record interactive button and media link checks`. Stage cases 68–70, the case 64 retest, the updated inventory, index, and this plan. `BAG-104 Record native image and button typography checks`. Stage cases 71–75, the updated inventory, index, and this plan. `BAG-104 Record native image filters and Heading typography`. Stage cases 76–81, the updated inventory, index, and this plan. `BAG-104 Record image borders and Heading type controls`. Stage cases 82–85, the updated inventory, index, and this plan. `BAG-104 Record caption styles and Heading stroke`. Stage cases 86–88, the updated inventory, index, and this plan. `BAG-104 Record interactive Heading and image styles`. Stage cases 89–94, the linked issue in case 92, the updated inventory, index, and this plan. `BAG-104 Record inline links and widget classes`. Stage the case 92 retest, cases 95–96, the updated inventory, index, and this plan. `BAG-104 Record native placement and transform checks`. Stage cases 97–99, the updated inventory, index, and this plan. `BAG-104 Record native placement, masks, and Heading color`. Stage cases 100–104, the updated inventory, index, and this plan. `BAG-104 Record wrapper and native block style checks`. Stage cases 105–108, the case 100 retest, the updated inventory, index, and this plan. `BAG-104 Record Button borders and Heading stroke color`. Stage cases 109–111, the updated inventory, index, and this plan. `BAG-104 Close the native widget and Preview verification`. Stage cases 112–119, the final outcome and browser limits, the updated inventory, index, and this plan. |
| [BAG-105](BAG-105-verify-undo-checkpoint-boundaries.md) | `BAG-105 Record the native Undo checkpoint mismatch`. Stage the reproduction and its ticket records. `BAG-105 Retain Undo history for Bakery-sized checkpoints`. Stage the browser storage limit, storage regression, workflow and product specification, and the ticket update. `BAG-105 Verify packaged native Undo history`. Stage the live release evidence and this plan. |
| [BAG-106](BAG-106-elementor-hero-canvas-contrast.md) | `BAG-106 Align Elementor canvas colors with the storefront`. Stage the theme preference, ticket, index, and this plan. |
| [BAG-107](BAG-107-honor-native-about-image-crop.md) | `BAG-107 Honor WordPress image crops in the About preview`. Stage the About image CSS and the three ticket records. |
| [BAG-108](BAG-108-honor-native-about-button-outline.md) | `BAG-108 Honor the WordPress About button Outline style`. Stage the About button CSS and the three ticket records. |
| [BAG-109](BAG-109-elementor-undo-retained-autosave.md) | `BAG-109 Record the restored Elementor draft mismatch`. Stage the reproduction, index, and this plan. `BAG-109 Verify Elementor autosave promotion`. Stage the native WordPress trace in the ticket. `BAG-109 Group a promoted Elementor autosave with Publish`. Stage `tools/workspace.php`, `playground/guide.mjs`, `playground/storage.mjs`, `tools/editor-browser-storage.mjs`, `docs/LOCAL_WORKFLOW.md`, the ticket, the index, and this plan. |
| [BAG-110](BAG-110-elementor-preview-with-unpublished-changes.md) | `BAG-110 Record the unpublished Elementor Preview block`. Stage the reproduction, index, and this plan. `BAG-110 Guide Preview from unpublished Elementor changes`. Stage `playground/guide.mjs`, `playground/workspace.mjs`, `wp-content/themes/food-site/inspect-admin.php`, `wp-content/themes/food-site/assets/inspect-admin.js`, `tools/editor-inspect.test.mjs`, the ticket verification, index, and this plan. |
| [BAG-111](BAG-111-sync-preview-page-picker.md) | `BAG-111 Record the stale Preview page picker`. Stage the reproduction, index, and this plan. `BAG-111 Sync the Preview picker with WordPress navigation`. Stage `playground/guide.mjs`, the ticket's live evidence, the index, and this plan. |
| [BAG-112](BAG-112-elementor-undo-autosave-series.md) | `BAG-112 Record the retained earlier Elementor autosave`. Stage the reproduction, index, and this plan. `BAG-112 Group a series of native autosaves with Publish`. Stage `playground/storage.mjs`, `tools/editor-browser-storage.mjs`, `docs/LOCAL_WORKFLOW.md`, the ticket's live evidence, the index, and this plan. |
| [BAG-113](BAG-113-wordpress-block-preview-with-unsaved-changes.md) | `BAG-113 Record the unsaved block Preview timeout`. Stage the reproduction, index, and this plan. `BAG-113 Guide Preview from unsaved WordPress block edits`. Stage `playground/guide.mjs`, `playground/workspace.mjs`, `wp-content/themes/food-site/inspect-admin.php`, `wp-content/themes/food-site/assets/inspect-admin.js`, `tools/editor-inspect.test.mjs`, the ticket's live verification, index, and this plan. |
| [BAG-114](BAG-114-trace-intermittent-native-undo.md) | `BAG-114 Record the intermittent first-attempt Undo failures`. Stage the investigation, evidence references, index, and this plan. `BAG-114 Reconnect once when WordPress Undo startup fails`. Stage `playground/guide.mjs`, `tools/editor-autosave.test.mjs`, the ticket’s validation, the index, and this plan. |
| [BAG-115](BAG-115-elementor-undo-final-edit-after-autosave.md) | `BAG-115 Record the partial mobile width draft`. Stage the reproduction, index, and this plan. `BAG-115 Group a finished Elementor edit with its partial autosave`. Stage `playground/storage.mjs`, `tools/editor-browser-storage.mjs`, `docs/LOCAL_WORKFLOW.md`, the ticket's live evidence, index, and this plan. |
| [BAG-116](BAG-116-restored-preview-photo-loading.md) | `BAG-116 Record the restored Preview photo failure`. Stage the initial report, index and this plan. `BAG-116 Correct the restored Preview photo diagnosis`. Stage the visual verification, index and this plan. |
| [BAG-117](BAG-117-counter-hero-inline-link-contrast.md) | `BAG-117 Record the unreadable hero inline link`. Stage the reproduction, index, and this plan. `BAG-117 Keep hero prose links readable`. Stage `wp-content/themes/food-site/assets/bakery.css`, the ticket validation, index, and this plan. |
| [BAG-118](BAG-118-unsaved-wordpress-shortcut-navigation.md) | `BAG-118 Record the unsaved WordPress shortcut timeout`. Stage the reproduction, index, and this plan. `BAG-118 Protect unsaved edits when changing WordPress screens`. Stage `playground/guide.mjs`, `tools/editor-inspect.test.mjs`, the ticket validation, index, and this plan. |
| [BAG-119](BAG-119-undo-text-publish-after-native-shortcut.md) | `BAG-119 Record the published text Undo mismatch`. Stage the reproduction, index, and this plan. `BAG-119 Keep empty Customizer setup out of Undo history`. Stage `tools/workspace.php`, `tools/verify-editor.mjs`, the ticket validation, index, and this plan. |

## Starter handoff from the landing

| Ticket | Planned commit |
| --- | --- |
| [BAG-050](BAG-050-landing-starter-handoff.md) | `BAG-050 Carry the landing starter into the workspace`. Stage `playground/guide.mjs`, `playground/index.html`, `docs/LOCAL_WORKFLOW.md`, the BAG-049 follow-up, the BAG-050 ticket, the ticket index, and this plan. |
| [BAG-051](BAG-051-workspace-header-alignment.md) | `BAG-051 Align the WordPress demo label`. Stage the header markup hunk in `playground/index.html`, `playground/guide.css`, the BAG-051 ticket and its entries in the ticket index and this plan. Keep the preceding loader edits in BAG-050. |

## Customizer preview loading

| Ticket | Planned commit |
| --- | --- |
| [BAG-052](BAG-052-customizer-preview-loading.md) | `BAG-052 Show Customizer preview loading feedback`. Stage `design.php` and `assets/customize-loading.css` and `assets/customize-loading.js` under the Food Site theme, `tools/release-inputs.mjs`, and the BAG-052 ticket and shared ticket records. |

## Browser save toast

| Ticket | Planned commit |
| --- | --- |
| [BAG-053](BAG-053-browser-save-toast.md) | `BAG-053 Float browser save feedback in a toast`. Stage the toast hunks in `playground/index.html`, `playground/guide.css` and `playground/guide.mjs`, the BAG-053 ticket, and its entries in the ticket index and this plan. |

## WordPress autosave and Undo

| Ticket | Planned commit |
| --- | --- |
| [BAG-054](BAG-054-wordpress-autosave.md) | `BAG-054 Recover native WordPress autosaves`. Stage the Blueprint autosave setting in `tools/package.mjs`, change tracking in `tools/workspace.php` and `playground/guide.mjs`, its workflow note and ticket records. |
| [BAG-055](BAG-055-wordpress-undo.md) | `BAG-055 Undo saved WordPress changes`. Stage `playground/storage.mjs`, compact export in `tools/workspace.php` and `playground/workspace.mjs`, Undo startup and action hunks in `playground/guide.mjs`, the Undo control and confirmation markup, the history paragraph in `docs/LOCAL_WORKFLOW.md`, the recovery bullet in `docs/REDESIGN.md`, and its ticket records. |
| [BAG-056](BAG-056-save-and-undo-controls.md) | `BAG-056 Design the save and undo controls`. Stage the sidebar styling, copy status rendering and layout hunks in `playground/index.html`, `playground/guide.css` and `playground/guide.mjs`, the updated button labels in `docs/LOCAL_WORKFLOW.md`, and the ticket records. |

## Landing product film

| Ticket | Planned commit |
| --- | --- |
| [BAG-057](BAG-057-landing-product-film.md) | `BAG-057 Show the Bakery workflow in the landing hero`. Stage the hero HTML, CSS, playback module, film, poster and source captures under `landing/`, `tools/render-hero.py`, the media packaging and verifier hunks, and the BAG-057 ticket and shared ticket records. |

## Sample Bakery editor link

| Ticket | Planned commit |
| --- | --- |
| [BAG-058](BAG-058-sample-bakery-editor-cta.md) | `BAG-058 Link the sample Bakery directly to its editor`. Stage `landing/sample-editor-cta.css`, `landing/sample-editor-cta.mjs`, the public sample markup in `tools/package.mjs`, the new asset entries in `tools/release-inputs.mjs`, the sample-route checks in `tools/verify.mjs`, and the BAG-058 ticket and shared ticket records. |
| [BAG-087](BAG-087-persistent-sample-bakery-navigation.md) | `BAG-087 Keep the Bakery sample navigation available`. Stage the card markup and styles, dismissal module and release-entry removal, the sample-route checks, and the ticket records. |
| [BAG-088](BAG-088-menu-item-details.md) | `BAG-088 Open a dish from the menu`. Stage the Elementor and native menu rows, the menu assets and enqueue hunks, the Bakery fixtures and photo pairs, the local workflow, and the ticket records. |

## WordPress editing assistant

| Ticket | Planned commit |
| --- | --- |
| [BAG-090](BAG-090-assistant-introduction-and-shortcuts.md) | `BAG-090 Introduce Ask Bagged and simplify chat shortcuts`. Stage the chat and tour wiring, styles and markup, workspace verification, and ticket records. |
| [BAG-059](BAG-059-wordpress-editing-assistant.md) | `BAG-059 Add a reviewed WordPress editing assistant`. Stage `playground/assistant.css`, `playground/assistant.mjs`, assistant hunks in `playground/index.html` and `playground/guide.mjs`, `tools/workspace-assistant.php`, assistant bridge and packaging/server hunks, `tools/assistant*.mjs`, provider configuration, validation, workflow and BAG-059 ticket records. |
| [BAG-060](BAG-060-wordpress-follow-up-ideas.md) | `BAG-060 Document WordPress portfolio follow-ups`. Stage its planning document and its shared ticket records. |

## Assistant, campaigns, handoff and migration

| Ticket | Planned commit |
| --- | --- |
| [BAG-061](BAG-061-assistant-motion-and-dock.md) | `BAG-061 Refine the animated assistant dock`. Stage the dock structure in `playground/index.html`, animation and responsive layout in `playground/assistant.css`, interaction in `playground/assistant.mjs`, and toast clearance in `playground/guide.css`. |
| [BAG-062](BAG-062-assistant-launch-review.md) | `BAG-062 Add assistant-led storefront readiness review`. Stage `playground/launch-check.mjs`, its request and chat hunks in `playground/guide.mjs`, `playground/assistant.mjs` and `playground/index.html`, preview inventory in `tools/workspace.php`, and the read-only contract hunks in `tools/assistant.mjs`, `tools/assistant-provider.mjs` and `tools/assistant.test.mjs`. Include the scanner in `tools/release-inputs.mjs`. |
| [BAG-063](BAG-063-seasonal-restaurant-campaigns.md) | `BAG-063 Add seasonal WordPress campaign templates`. Stage `wp-content/themes/food-site/campaigns.php`, `wp-content/themes/food-site/assets/campaigns.css`, the registration and kit hunks in `wp-content/themes/food-site/restaurant-starter.php`, and the campaign fixture and checks in `tools/assistant-provider.mjs` and `tools/verify-content-handoff.mjs`. |
| [BAG-064](BAG-064-wordpress-owner-handoff.md) | `BAG-064 Export native WordPress content for handoff`. Stage `tools/workspace-handoff.php`, the handoff hunks in `tools/workspace.php`, `tools/release-inputs.mjs`, `tools/package.mjs`, `playground/workspace.mjs`, `playground/guide.mjs`, `playground/guide.css`, `playground/index.html` and `docs/LOCAL_WORKFLOW.md`, and the round-trip harness in `tools/verify-content-handoff.mjs`. |
| [BAG-065](BAG-065-secure-public-site-migration.md) | `BAG-065 Add reviewed public restaurant site migration`. Stage `tools/public-capture.mjs`, `tools/migration-capture.mjs`, `tools/migration-capture.test.mjs`, `tools/workspace-migration.php`, `playground/migration.mjs`, `playground/migration.css`, the migration hunks in the shared workspace and release files, the endpoint in `tools/serve.mjs`, route and release verification in `tools/verify.mjs`, and dependency and container wiring in `package.json`, `package-lock.json`, `Dockerfile` and `.dockerignore`. Include the migration hunks in `tools/verify-content-handoff.mjs` and `docs/LOCAL_WORKFLOW.md`. |

Stage each ticket document and its matching `docs/tickets/README.md` row with the feature. When a new file is introduced by one ticket and extended by a later ticket, stage the earlier implementation first and the later feature hunks in their own commit.

## Shared product background

| Ticket | Planned commit |
| --- | --- |
| [BAG-066](BAG-066-shared-linen-background.md) | `BAG-066 Share a subtle linen background across Bagged`. Stage the shared texture and its landing, workspace, chat and sample card uses, the linked stylesheet delivery in `tools/release-inputs.mjs` and `tools/package.mjs`, and the ticket records. |
| [BAG-075](BAG-075-woven-cafe-tablecloth.md) | `BAG-075 Use woven café tablecloth for the shared background`. Stage the cloth image and shared stylesheet, the fabric spacing and position hunks in `landing/landing.css`, the workspace and chat tint in `playground/guide.css` and `playground/assistant.css`, the entry in `tools/release-inputs.mjs`, and the ticket records. |
| [BAG-076](BAG-076-landing-tablecloth-breeze.md) | `BAG-076 Animate a brief breeze across the landing cloth`. Stage the hero background animation in `landing/landing.css` and the ticket records. |
| [BAG-077](BAG-077-hero-video-overlay.md) | `BAG-077 Remove the hero video pause overlay`. Stage the film button removal in `landing/index.html`, `landing/landing.css`, and `landing/landing.mjs`, the release assertion in `tools/verify.mjs`, and the ticket records. |
| [BAG-078](BAG-078-hero-film-menu-transformation.md) | `BAG-078 Show a complete menu edit in the hero film`. Stage the renderer and five new capture and photo inputs, the revised MP4, the film-description hunk in `landing/index.html`, and the ticket records. |
| [BAG-082](BAG-082-sitewide-synchronized-breeze.md) | `BAG-082 Synchronize and share the cloth breeze`. Stage the shared theme stylesheet and storefront wiring, both product entry pages and the landing copy timing, packaging and release checks, and the ticket records. |
| [BAG-083](BAG-083-hero-film-typing-and-photo-drop.md) | `BAG-083 Animate typing and photo upload in the hero film`. Stage the renderer, regenerated MP4, film-description hunk in `landing/index.html`, and the ticket records. |
| [BAG-084](BAG-084-blue-bistro-stripe-background.md) | `BAG-084 Try the blue bistro stripe background`. Stage both textile assets, the related shared and landing styles, the footer hunk in `landing/index.html`, the release input, and the ticket records. |
| [BAG-085](BAG-085-landing-hero-below-fold.md) | `BAG-085 Keep Features below the first viewport`. Stage the viewport sizing hunk in `landing/landing.css` and the ticket records. |
| [BAG-086](BAG-086-honey-oak-landing-background.md) | `BAG-086 Try honey oak beneath the landing linen`. Stage the hero image, hero and footer styling and markup, the release input and superseded ticking asset, and the ticket records. |
| [BAG-089](BAG-089-shared-scrollbars.md) | `BAG-089 Share a minimal scrollbar style`. Stage the shared stylesheet, document-root and theme wiring, assistant override removal, packaging and verification hunks, and the ticket records. |

## Quality and security refresh

| Ticket | Planned commit |
| --- | --- |
| [BAG-079](BAG-079-code-quality-review.md) | `BAG-079 Consolidate workspace UI and save lifecycle`. Stage the shared workspace UI, checkpoint ownership, message policy, checks and AFK progress record. |
| [BAG-080](BAG-080-security-review-refresh.md) | `BAG-080 Refresh the security review and release safeguards`. Stage the STRIDE report, PM summary, release checklist and audit ticket records. |
| [BAG-081](BAG-081-minimize-launch-review-data.md) | `BAG-081 Keep private fields out of launch reviews`. Stage request minimization on both sides, workspace disclosure, regression checks, final AFK evidence and ticket records. |

## Migration review corrections

| Ticket | Planned commit |
| --- | --- |
| [BAG-067](BAG-067-migration-conflicting-location-hours.md) | `BAG-067 Skip ambiguous hours during restaurant migration`. Stage the extraction and regression checks, the migration-specific UI hunk in `playground/index.html`, the review feedback in `playground/migration.mjs`, and the BAG-067 ticket records. |
| [BAG-068](BAG-068-literal-launch-review-evidence.md) | `BAG-068 Preserve exact launch review evidence`. Stage scanner observations, assistant prompt assembly and review guidance, the local provider update and focused regression, and the BAG-068 ticket records. |

## Workspace design review

| Ticket | Planned commit |
| --- | --- |
| [BAG-069](BAG-069-storefront-photo-recovery.md) | `BAG-069 Clear stale missing-photo states in the storefront`. Stage photo rendering and recovery in the theme, its lifecycle test, the workspace fixture photo hunks in the package files, and the four compact JPEGs with their media README. |
| [BAG-070](BAG-070-assistant-review-hierarchy.md) | `BAG-070 Keep assistant review actions visible`. Stage Assistant markup in `playground/index.html`, `playground/assistant.mjs` and `playground/assistant.css`. |
| [BAG-071](BAG-071-migration-review-workspace.md) | `BAG-071 Make migration review and completion actions visible`. Stage Migration markup in `playground/index.html`, `playground/migration.mjs`, `playground/migration.css`, and the related preview callback in `playground/guide.mjs`. |
| [BAG-072](BAG-072-owner-handoff-hierarchy.md) | `BAG-072 Give export and WordPress shortcuts distinct roles`. Stage The handoff markup in `playground/index.html`, styling in `playground/guide.css`, and export state in `playground/guide.mjs`. |
| [BAG-073](BAG-073-seasonal-campaign-hierarchy.md) | `BAG-073 Refine the seasonal campaign preview hierarchy`. Stage `wp-content/themes/food-site/campaigns.php` and `wp-content/themes/food-site/assets/campaigns.css`. |
| [BAG-074](BAG-074-elementor-section-gutters.md) | `BAG-074 Align Elementor storefront sections across widths`. Stage the theme’s authored container layout in `wp-content/themes/food-site/assets/bakery.css` and the ticket records. |

## Shared action icons

| Ticket | Planned commit |
| --- | --- |
| [BAG-120](BAG-120-action-icons.md) | `BAG-120 Use chevrons selectively in Bagged`. Stage the shared sprite and stylesheet, simplified landing and workspace actions, text-first Bakery toolbar, theme copy, packaged release checks, and ticket records. |
| [BAG-121](BAG-121-direct-hero-headline.md) | `BAG-121 State the restaurant website promise in the hero`. Stage the page title and hero copy in `landing/index.html`, the hero copy rules in `landing/landing.css`, `landing/wordpress-mark.svg`, its row in `tools/release-inputs.mjs`, and the ticket records. Keep BAG-120’s other hunks in their own commit. |

## Phone and tablet usability

| Ticket | Planned commit |
| --- | --- |
| [BAG-122](BAG-122-phone-landing-masthead.md) | `BAG-122 Keep landing navigation on one line on phones`. Stage the masthead-only CSS hunks and ticket records. |
| [BAG-123](BAG-123-bakery-touch-navigation.md) | `BAG-123 Improve touch navigation in the Bakery sample`. Stage the theme touch targets, sample toolbar responsive CSS, and ticket records. |
| [BAG-124](BAG-124-responsive-workspace-controls.md) | `BAG-124 Improve the compact WordPress workspace`. Stage the toolbar markup, workspace CSS and view and sizing wiring, and ticket records. |
| [BAG-125](BAG-125-short-screen-assistant.md) | `BAG-125 Give Ask Bagged room on short screens`. Stage the assistant viewport and sizing hunks and ticket records. |

## WordPress branding

| Ticket | Planned commit |
| --- | --- |
| [BAG-126](BAG-126-wordpress-brand-references.md) | `BAG-126 Pair WordPress references with the official mark`. Stage the shared reference styling and renderer, landing and workspace copy, release inputs and ticket records. |

## Undo

| Ticket | Planned commit |
| --- | --- |
| [BAG-127](BAG-127-undo-in-current-view.md) | `BAG-127 Keep Undo in the current WordPress view`. Stage the runtime restore, destination and pending UI, focused regressions and ticket records. |

## Saved workspace refresh

| Ticket | Planned commit |
| --- | --- |
| [BAG-128](BAG-128-fast-workspace-refresh.md) | `BAG-128 Reopen the saved workspace faster on refresh`. Stage the refresh implementation and ticket evidence. |

## Native editing and preview

| Ticket | Planned commit |
| --- | --- |
| [BAG-129](BAG-129-sync-editor-save-and-preview.md) | `BAG-129 Sync WordPress edits with customer preview`. Stage the workspace, WordPress bridge, focused tests and ticket records together. |
| [BAG-130](BAG-130-hide-elementor-angie-installer.md) | `BAG-130 Hide Elementor's Angie installer in the demo`. Stage the Angie module, toolbar and prompt hunks with focused evidence. |
| [BAG-131](BAG-131-hide-elementor-preview-actions.md) | `BAG-131 Keep customer preview in the Bagged workspace`. Stage the Elementor preview actions, relay removal, usage note and verification. |
| [BAG-132](BAG-132-simplify-wordpress-admin-navigation.md) | `BAG-132 Simplify the WordPress demo menu`. Stage the theme hooks, shared scoping, editing map and ticket evidence. |
| [BAG-133](BAG-133-autosave-native-site-settings.md) | `BAG-133 Autosave WordPress site settings`. Stage the form adapters, native bridge, package wiring, tests and ticket evidence by file. |
| [BAG-134](BAG-134-reduce-undo-latency.md) | `BAG-134 Speed up Undo in the current workspace`. Stage the workspace, SQLite bridge, Undo test hunks, workflow note and ticket evidence. |
| [BAG-135](BAG-135-remove-media-library-promotions.md) | `BAG-135 Remove Elementor promotions from demo media`. Stage the native media hooks, media test hunks and ticket evidence. |
| [BAG-136](BAG-136-final-code-quality-audit.md) | `BAG-136 Consolidate workspace recovery and bounded preview`. Stage the runtime, scan, test, and quality audit hunks by file. |
| [BAG-137](BAG-137-final-security-audit.md) | `BAG-137 Document pre-QA security review`. Stage the audit ticket, reports, index, plan and review decision hunks. |
| [BAG-138](BAG-138-release-stream-and-node-baseline.md) | `BAG-138 Close interrupted asset streams and update Node`. Stage the HTTP lifecycle, container/runtime metadata, and scoped implementation and handoff docs. |
| [BAG-139](BAG-139-remember-undo-confirmation.md) | `BAG-139 Remember Undo confirmation preference`. Stage the Undo dialog, styles, preference logic and regression tests, plus the related docs. |
| [BAG-140](BAG-140-elementor-autosaves-storefront-edits.md) | `BAG-140 Autosave native Elementor document changes`. Stage the native save coordinator, workspace status and tests. |
| [BAG-141](BAG-141-elementor-customer-preview-pane.md) | `BAG-141 Show Bagged customer preview in Elementor`. Stage the shared customer route, pane, integration styles, tests and evidence documentation. |
| [BAG-142](BAG-142-seasonal-templates-and-workspace-navigation.md) | `BAG-142 Surface seasonal templates in workspace navigation`. Stage workspace navigation, the WordPress chooser and patterns, assistant catalog ordering, scoped verification, and ticket docs. |
| [BAG-143](BAG-143-bakery-template-design.md) | `BAG-143 Design finished Bakery add-on pages`. Stage Bakery content, shared campaign styles, and visual proof notes. |
| [BAG-144](BAG-144-save-template-pages-in-private-demo.md) | `BAG-144 Save template additions in the private demo`. Stage form, publication and checkpoint changes and functional proof notes. |
| [BAG-145](BAG-145-restore-last-wordpress-screen.md) | `BAG-145 Return to the last WordPress screen`. Stage guide and route hunks, regression checks, and evidence workflow documentation. |

## Hosted release preparation

| Ticket | Documentation commit allocation | Execution allocation |
| --- | --- | --- |
| [BAG-146](BAG-146-hosted-turnstile-admission.md) | Stage the ticket, index entry, this row, and the Turnstile and env setup hunks with the implementation. The shared `$build` skill is outside this repository. | `BAG-146 Reuse verified Turnstile admission across workspace starts`. Stage `.env.example`, `README.md`, `playground/{guide.css,guide.mjs,index.html}`, and `tools/{serve.mjs,assistant.mjs,assistant.test.mjs,verify.mjs,verify-editor.mjs}`. |
| [BAG-147](BAG-147-deploy-bagged-to-cloud-run.md) | `BAG-147 Plan the Bagged Cloud Run rollout` with the ticket, index entry, this row and the local workflow's rollout note. | `BAG-147 Record the verified Bagged Cloud Run release`. Stage the release receipt, workflow and ticket statuses with any verified, necessary deployment changes. |
| [BAG-148](BAG-148-verify-turnstile-env-setup.md) | `BAG-148 Document Turnstile setup parity gaps`. Stage the ticket and index planning hunks, this row and the BAG-147 prerequisite. | `BAG-148 Align local Turnstile setup and verify admission`. Stage `.env.example`, `.env.local.example`, `.gitignore`, `.dockerignore`, `Dockerfile`, `package.json`, `README.md`, `docs/LOCAL_WORKFLOW.md`, `playground/guide.mjs`, `tools/check-local-config.mjs`, `tools/package.mjs`, `tools/runtime-config.mjs`, `tools/runtime-config.test.mjs`, `tools/serve.mjs`, `tools/verify.mjs`, and the ticket and index validation hunks. |

## Workspace sidebar usability

The planning commit `BAG-149 Plan the sidebar audit and editor guidance` groups the three new Markdown tickets, their queue rows and this section.

| Ticket | Execution commit and file allocation |
| --- | --- |
| [BAG-149](BAG-149-audit-workspace-sidebar.md) | `BAG-149 Audit workspace sidebar controls in both starters`. Stage the observed matrix in `docs/validation/BAG-149-sidebar-audit.md` and its ticket and queue updates. |
| [BAG-150](BAG-150-align-workspace-sidebar-destinations.md) | `BAG-150 Align sidebar labels and native editor destinations`. Stage the workspace label, route and native setup files, associated tests, and before-and-after verification as listed in the ticket. |
| [BAG-151](BAG-151-guide-workspace-sidebar-in-native-editors.md) | `BAG-151 Guide sidebar tasks inside WordPress and Elementor`. Stage the editor tour, scoped bridge, package inputs, focused checks and browser verification as listed in the ticket. |
| [BAG-151](BAG-151-guide-workspace-sidebar-in-native-editors.md#file-level-plan) | `BAG-151 Expand guided editor tours and scope demo settings`. Stage the follow-up guide, embedded General Settings restrictions, demo menu reductions, and the matching test and audit hunks. |

## Assistant onboarding and editor parity

Use `BAG-152 Plan assistant onboarding and editor parity` for the two planning tickets, the assistant handoff hunk in BAG-151, their queue rows and this section. Keep the sidebar planning hunks in their own allocation.

| Ticket | Execution commit and file allocation |
| --- | --- |
| [BAG-152](BAG-152-assistant-starter-onboarding.md) | `BAG-152 Guide both starters from the tour into Ask Bagged`. Stage the overview handoff, assistant greeting and suggestions, shared model instructions, tests, workflow and browser evidence by file as listed in the ticket. |
| [BAG-153](BAG-153-verify-assistant-editor-parity.md) | `BAG-153 Expand and verify WordPress assistant editing coverage`. Stage integrated typed operations, chat and editor bridge changes, real editor checks, and the paired manual-versus-chat evidence matrix. Use separate tickets for larger independent capability gaps. |
| [BAG-153](BAG-153-verify-assistant-editor-parity.md#file-level-plan) | `BAG-153 Keep assistant Undo and retry at the saved edit`. Stage `tools/workspace.php` fingerprint, `playground/guide.mjs` recovery, the corresponding `tools/verify-editor.mjs` and `tools/refresh.test.mjs` hunks, `settings-autosave.js`, `tools/settings-autosave.test.mjs`, and recorded evidence. |

## Optional local maintenance

| Ticket | Documentation commit and file allocation |
| --- | --- |
| [BAG-154](BAG-154-clean-up-temporary-local-artifacts.md) | `BAG-154 Plan optional local artifact cleanup`. Stage the ticket, its queue row and this entry. Record any later cleanup results in the ticket. |

## Native editor routes and shared values

| Ticket | Execution commit and file allocation |
| --- | --- |
| [BAG-155](BAG-155-align-sidebar-and-inspect-editing-paths.md) | `BAG-155 Align Inspect routes and sync shared site identity`. Use the file and hunk allocation in the ticket. |
| [BAG-155](BAG-155-align-sidebar-and-inspect-editing-paths.md#file-level-plan) | `BAG-155 Open Bakery shortcuts in the current editor`. Stage the live editor routing, matching tour, regression and acceptance hunks listed in the ticket. |

## Positioning, hosted verification and exports

| Ticket | Planning commit and file allocation |
| --- | --- |
| [BAG-156](BAG-156-position-bagged-around-wordpress-customization.md) | `BAG-156 Plan WordPress and Elementor positioning`. Stage the research ticket and its queue and plan entries. |
| [BAG-157](BAG-157-verify-cloud-run-wordpress-editor-parity.md) | `BAG-157 Plan hosted WordPress editor parity checks`. Stage the research ticket and its queue and plan entries. |
| [BAG-158](BAG-158-export-responsive-website-portfolio-pdf.md) | `BAG-158 Plan responsive website portfolio PDF`. Stage the design and feasibility brief and its queue and plan entries. |
| [BAG-159](BAG-159-verify-portable-wordpress-project-export.md) | `BAG-159 Research editable WordPress project handoff`. Stage the research ticket and its queue and plan entries. |

## Complete owner acceptance

| Ticket | Documentation commit and file allocation |
| --- | --- |
| [BAG-160](BAG-160-run-complete-owner-acceptance.md) | `BAG-160 Consolidate the local owner acceptance checklist`. Stage the ticket, its `docs/validation/BAG-160-*.md` checklists, ticket index, export acceptance cross-references, and this entry. |

## Guided starter setup

| Ticket | Commit scope |
| --- | --- |
| [BAG-161](BAG-161-guide-site-setup-from-tour.md) | `BAG-161 Start guided site setup from the workspace tour`. Include the workspace tour, assistant changes, focused checks, and the guided setup documentation updates. |

## Guided setup and Bakery follow-up

| Ticket | Source and proof |
| --- | --- |
| BAG-165–171 | Guided setup and Scratch state changes in `playground/assistant.mjs`, `playground/guide.mjs`, `playground/workspace-tour.mjs`, `playground/launch-check.mjs`, the provider and native field code, related tests, and the individual tickets. Review shared files by hunk. |
| BAG-172 | Bakery-specific guide and existing-site instructions in `playground/assistant.mjs`, `playground/guide.mjs`, and `tools/assistant.mjs`, with the walkthrough evidence. |
| BAG-173 | Price plural normalization in `tools/workspace-assistant.php`, catalog assertion in `tools/verify-editor.mjs`, and the regression ticket. |
| BAG-174 | Header observations in `playground/launch-check.mjs`, launch instructions in `tools/assistant.mjs`, focused test in `tools/assistant.test.mjs`, and the ticket. |
| BAG-175 | Customer preview direction in `playground/assistant.mjs` and `playground/guide.mjs`, workspace context in `tools/assistant.mjs`, focused test, and the ticket. |
| BAG-176 | Home photo aliases and targeted field ranking in `tools/workspace-assistant.php`, exact field guidance in `tools/assistant.mjs`, combined catalog assertion in `tools/verify-editor.mjs`, and the ticket. |
| BAG-177 | Scratch root and draft picker labels in `playground/guide.mjs`, exact draft preview directions in `tools/assistant.mjs`, and the rebuilt browser evidence. |

## Pre-release review and public handoff

| Ticket | Source and evidence |
| --- | --- |
| BAG-178 | Local watcher sources, `tools/refresh.test.mjs`, watcher regression, runner declaration and the quality ticket. |
| BAG-179 | Defensive audit ticket and focused HTML companion. No security code changes selected. |
| BAG-180 | Public README and cover, Upwork artwork, documentation index, hosting notes, preflight evidence, and reviewed workflow progress. |
| BAG-181 | Seasonal fixtures and media, the Bakery layout and theme campaign, seed and release packaging, and the HTTP verifier. The shared workspace and editor regression already landed with the related runtime tickets. |
| BAG-160 | Owner test plan and validation matrices, Blueprint acceptance summary, and cross-references to the PDF and editable project handoffs. |

## Editable URL import

| Ticket | Source and evidence |
| --- | --- |
| [BAG-196](BAG-196-rebuild-editable-wordpress-sites-from-a-url.md) | `BAG-196 Build and validate editable website import`. Stage the new reference discovery, rebuild, vision, worker, writer and replacement files with their focused tests. Include import-only hunks in the public fetcher, provider, workspace bridge, theme navigation, ZIP export/restore, guide, storage, release, runtime and HTTP verifier. Include the importer UI, candidate Docker inputs, source benchmark, validation record and applicable workflow docs. Keep adjacent export redesign, loading-screen and earlier deployment changes in their own ticket commits. |

## Workspace and import follow-up

| Ticket | Files and staging scope |
| --- | --- |
| [BAG-193](BAG-193-unify-and-simplify-export.md) | `playground/assistant.mjs`, `playground/guide.mjs`, both `playground/portfolio-export.*` files, the export hunks in `playground/index.html`, `playground/guide.css`, and `docs/LOCAL_WORKFLOW.md`, and the ticket. |
| [BAG-195](BAG-195-carry-hero-backdrop-into-workspace-startup.md) | `playground/onboarding.css`, the cloth animation rule in `playground/guide.css`, the two Food Site theme PHP files, `tools/release-inputs.mjs`, the native preview assertion in `tools/reference-import-writer.test.mjs`, and the ticket. |
| [BAG-197](BAG-197-harden-website-import-security.md) | The local import quota, renderer limits, fetch safety, raster checks, crawl-rule retry and error UI, and their focused tests. Include the security ticket and the post-hardening browser evidence in `docs/validation/BAG-196-import-validation.md`. |
| [BAG-198](BAG-198-improve-repeatable-website-imports.md) | The remaining discovery, rebuild and importer UI changes and tests, the editable WordPress writer and native replacement checks, the local Import paragraph in `README.md`, and the Seven Fortunes ticket and validation record. |
| [BAG-147](BAG-147-deploy-bagged-to-cloud-run.md) | The rollout ticket and `docs/validation/BAG-147.md`, the BAG-157 and BAG-180 cross-references, `docs/README.md`, and the release and default-port instructions in `README.md` and `docs/LOCAL_WORKFLOW.md`. |
| [BAG-160](BAG-160-run-complete-owner-acceptance.md) and [BAG-189](BAG-189-verify-sidebar-and-native-identity.md) | Owner and sidebar acceptance notes, the BAG-187 upload cross-reference, both BAG-160 validation files, ticket indexes, and the repository documentation practices in `AGENTS.md`. |

## Canonical routes and Shopify follow-up

### BAG-199 Canonicalize demo routes and fix chooser feedback

- Entry and handoff files are `landing/index.html`, `landing/landing.mjs`, `landing/starter-intent.mjs`, and `playground/guide.mjs`.
- Chooser feedback files are `playground/index.html`, `playground/guide.css`, and `playground/onboarding.css`.
- Server and release files are `tools/serve.mjs`, `tools/package.mjs`, `tools/release-inputs.mjs`, `tools/runtime-config.mjs`, `tools/frontend-watch.mjs`, and `tools/frontend-watch-client.mjs`.
- Checks belong in `tools/verify.mjs`, `tools/runtime-config.test.mjs`, `tools/frontend-watch.test.mjs`, and `tools/workspace-replacement.test.mjs`.
- Include `README.md`, `docs/LOCAL_WORKFLOW.md`, `docs/PORTFOLIO_HANDOFF.md`, `docs/WORDPRESS_DEMO.md`, the route references in `BAG-160-run-complete-owner-acceptance.md`, the BAG-199 ticket, its ticket-index line, and this allocation.

### BAG-200 Record the Shopify cart content import defect

- Include `BAG-200-ignore-storefront-cart-content-in-import.md`, its line in `docs/tickets/README.md`, and this allocation. The ticket remains open for implementation.
