# Bagged ticket queue

The [blueprint](../WORDPRESS_DEMO.md) owns product and acceptance decisions. Use this queue in dependency order. Each packet ends in something the next packet can verify or use. The build progress block in the blueprint owns the current phase and approval record. Track ticket results here only after checking the actual work.

For current work, see the [active queue](#active-work-queue), the [complete owner checklist](BAG-160-run-complete-owner-acceptance.md), and [deployment approval](#deployment-approval).

| Ticket | Outcome | Hard dependency | Status |
| --- | --- | --- | --- |
| [BAG-000](BAG-000-plan.md) | Review the planning allocation for an authorized local commit | Ticket plan review and separate Git permission | [Local plan committed](COMMIT_PLAN.md) |
| [BAG-001](BAG-001-feasibility.md) | Make one native Page and Special round-trip through authoring, export and a clean editor copy | None | [Native slice verified, remaining checks recorded](../validation/BAG-001.md) |
| [BAG-002](BAG-002-foundation.md) | Reproducible source sync, WordPress settings, Specials and fixtures | Runtime evidence from BAG-001 for version-specific execution | Clean setup, seed and preservation checked |
| [BAG-003](BAG-003-bakery.md) | Seven native customer pages, USD menu and styled 404 | Demonstrated native Page, Special, export and seed paths from BAG-001, plus BAG-002 | Bakery and native layouts checked |
| [BAG-004](BAG-004-editor-guide.md) | Guided Elementor and WordPress edits with real preview, recovery and reset | Tested temporary runtime from BAG-001 and BAG-003 starting content | Local guide and temporary saves checked |
| [BAG-005](BAG-005-release.md) | One local Cloud Run-shaped release with a verified Start path | BAG-003 and BAG-004 | Local HTTP and container checked |
| [BAG-006](BAG-006-rehearsal.md) | Reproducible local release and documented maintenance evidence | BAG-005 | [Rehearsal and open checks](../validation/BAG-006.md) |
| [BAG-007](BAG-007-post-deployment-and-pre-sharing.md) | Quality review, defensive audit and selected local fixes before sharing | BAG-006 and visual review | Local fixes verified, owner review provisional |

## How to sequence the work

BAG-001 keeps the experiment to one native Page and one published Special. If an approved runtime action needs OS consent, a persistent connector credential or a protected external action, record which acceptance item remains blocked. A proven native path can support work that is independent of an unavailable connector; the official same-page MCP authoring gate still requires evidence. Complete independent source work when possible and keep unmet implementation requirements visible.

BAG-002 through BAG-006 run inside Phase 07. Check each changed feature at its normal entry point and inspect the complete settled diff against its ticket. Retain receipts for native editor read-back, content parity, route behavior, browser states and the local package. Treat unverified behavior as pending. Keep reviews and local commit permissions separate.

After the build queue, Phase 08 checks measured bottlenecks and bounded failure paths in Playground and Start if still relevant. Phase 09 reviews the actual bakery and editor guide. Phase 10a handles functionality-preserving quality cleanup, Phase 10b records a defensive security audit and proposed checks, and Phase 11 handles selected local fixes. Phase 12 prepares handoff with the Bagged README cover and a separate exact 4:3 Upwork thumbnail from verified product visuals. Save artwork source, dimensions and small-card check in the handoff. The separate thumbnail is planned for final repo placement and Downloads delivery.

Finish the [Turnstile admission work](BAG-146-hosted-turnstile-admission.md) and [genuine local setup verification](BAG-148-verify-turnstile-env-setup.md) before the [authorized Cloud Run rollout](BAG-147-deploy-bagged-to-cloud-run.md). Local packaging and simulated admission can continue independently. Use the approved product scope and the [verification matrix](../WORDPRESS_DEMO.md#29-verification-strategy-and-acceptance-matrix) to settle acceptance.

## Restaurant builder redesign

The redesign starts from the existing local release and uses the [new product specification](../REDESIGN.md). Resolve dependencies before claiming integration. Disjoint implementation slices can run in parallel.

| Ticket | Scope | Depends on | State |
| --- | --- | --- | --- |
| [BAG-008](BAG-008-redesign-research.md) | Research and plan the restaurant builder redesign | Prior local release | Research recorded |
| [BAG-009](BAG-009-release-routes.md) | Publish the product, Bakery and workspace as separate routes | BAG-008 | Final route checks passed |
| [BAG-010](BAG-010-product-landing.md) | Make the product landing show a real menu interaction | BAG-008 plan; BAG-009 integration | Landing browser checks passed |
| [BAG-011](BAG-011-bakery-design.md) | Give the sample Bakery a distinctive restaurant design | BAG-008 plan; BAG-009 integration | Implemented and reviewed locally |
| [BAG-012](BAG-012-interactive-menu.md) | Make menu browsing quick and enjoyable | BAG-011 | Desktop and phone checks passed |
| [BAG-013](BAG-013-story-and-navigation.md) | Seed a native editable About page and preserve custom navigation | BAG-008 plan; BAG-011 visual layer | Native About and navigation checked |
| [BAG-014](BAG-014-guided-workspace.md) | Put a real guided WordPress workspace behind the main CTA | BAG-008; BAG-009 integration | Phone and desktop workspace checked |
| [BAG-015](BAG-015-native-edit-actions.md) | Connect guided actions to live WordPress content | BAG-013, BAG-014 | Native price and editor checked |
| [BAG-016](BAG-016-media.md) | Let a visitor use their own image | BAG-015 | Native upload passed. Browser picker pending |
| [BAG-017](BAG-017-browser-copy.md) | Save and resume a WordPress copy in this browser | BAG-015, BAG-016 | Save, reopen and reset passed |
| [BAG-018](BAG-018-browser-acceptance.md) | Rehearse the complete local visitor experience | BAG-009–017 | Local acceptance recorded |
| [BAG-019](BAG-019-release-quality.md) | Review performance, accessibility and defensive boundaries | BAG-018 | Local quality and safety checks passed |
| [BAG-020](BAG-020-portfolio-refresh.md) | Refresh the portfolio handoff from proved visuals | BAG-018, BAG-019 | Local handoff and artwork ready |
| [BAG-021](BAG-021-visual-polish.md) | Correct alignment, proportions, motion and the editing handoff | BAG-020 | Local browser and release checks passed |
| [BAG-022](BAG-022-full-motion.md) | Ship and verify full animations without preference branches | BAG-021 | Desktop, phone and release checks passed |
| [BAG-023](BAG-023-landing-tour.md) | Demonstrate real menu edits and explain the product in a six-section landing | BAG-022 | Desktop, phone and release checks passed |
| [BAG-024](BAG-024-business-starters.md) | Offer the Bakery and a blank WordPress starter with guided tours | BAG-023 | Both starters and tours checked locally |
| [BAG-025](BAG-025-hero-handoff-timing.md) | Keep hero cards readable and update the price on landing | BAG-023 | Desktop, phone and release checks passed |
| [BAG-026](BAG-026-bagged-blue.md) | Use a single primary blue across the landing and workspace | BAG-024, BAG-025 | Desktop, phone and release checks passed |
| [BAG-027](BAG-027-feature-chapter-anchors.md) | Keep feature chapter controls visible during navigation | BAG-023 | Desktop, phone, history and resize checks passed |
| [BAG-028](BAG-028-landing-review.md) | Consolidate the landing and let visitors swap a preview photo | BAG-024, BAG-027 | Desktop, phone and release checks passed |
| [BAG-029](BAG-029-clean-scroll-ctas.md) | Smooth-scroll all Bagged section controls without URL fragments | BAG-027, BAG-028 | Desktop, phone, WordPress, and release checks passed |
| [BAG-030](BAG-030-build-scroll-check.md) | Add the clean-scroll check to the installed build workflow | BAG-029 | Installed and validated |
| [BAG-031](BAG-031-scroll-regression-lesson.md) | Record the repeated bug and file-level staging plan | BAG-029, BAG-030 | Lesson and commit plan recorded |
| [BAG-032](BAG-032-responsive-review.md) | Check all public pages and the workspace across device sizes | BAG-024, BAG-029 | 77 page and viewport checks passed |
| [BAG-033](BAG-033-demo-routes.md) | Put both starters and the public sample under `/demo/` | BAG-024 | Canonical, legacy and release checks passed |
| [BAG-034](BAG-034-loading-and-empty-states.md) | Design animated startup, preview and empty states | BAG-024, BAG-032 | Live startup, preview, blank and recovery states checked |
| [BAG-035](BAG-035-storefront-design.md) | Choose the storefront layout, palette, typography and header | BAG-032 | Both editors, responsive layouts and release checked |
| [BAG-036](BAG-036-page-templates-and-design-workspace.md) | Apply the design and add prepared WordPress pages from the demo | BAG-035 | Draft, publish, navigation and browser resume checked |
| [BAG-037](BAG-037-workspace-acceptance-fixes.md) | Preserve native edits and protect the browser save during review | BAG-036 | [Local acceptance](../validation/BAG-037-038.md) |
| [BAG-038](BAG-038-storefront-acceptance-fixes.md) | Style failed media and dismiss compact navigation with Escape | BAG-034, BAG-035 | [Local acceptance](../validation/BAG-037-038.md) |
| [BAG-039](BAG-039-workspace-navigation.md) | Replace the boxed workspace with sidebar and full-height canvas | BAG-038 | [Launch, desktop and phone checked](../validation/BAG-039-041.md) |
| [BAG-040](BAG-040-wordpress-owned-editing.md) | Route all site edits into WordPress and Elementor | BAG-039 | [Native Customizer preview and Publish checked](../validation/BAG-039-041.md) |
| [BAG-041](BAG-041-live-draft-preview.md) | Preview private drafts and newly published pages | BAG-040 | [Live Catering draft and Bakery pages checked](../validation/BAG-039-041.md) |
| [BAG-042](BAG-042-restaurant-page-patterns.md) | Complete the optional native restaurant pattern library | BAG-040 | [Locally verified](../validation/BAG-042-046.md#bag-042) |
| [BAG-043](BAG-043-optional-restaurant-starter-kit.md) | Help visitors build from optional drafts and native setup steps | BAG-042 | [Locally verified](../validation/BAG-042-046.md#bag-043) |
| [BAG-044](BAG-044-vertical-workspace-switcher.md) | Group WordPress and Preview into an animated vertical switcher | BAG-039 | [Locally verified](../validation/BAG-042-046.md#bag-044) |
| [BAG-045](BAG-045-bagged-favicon.md) | Use the Bagged favicon throughout the browser experience and public search metadata | BAG-033 | [Locally verified](../validation/BAG-042-046.md#bag-045) |
| [BAG-046](BAG-046-elementor-tour.md) | Teach visitors how to make and preview a first Elementor edit | BAG-040 | [Locally verified](../validation/BAG-042-046.md#bag-046) |
| [BAG-047](BAG-047-startup-progress-handoff.md) | Integrate the setup count into the loader and clarify the handoff | BAG-034 | [Locally verified](BAG-047-startup-progress-handoff.md#local-evidence) |
| [BAG-048](BAG-048-preview-inspect-mode.md) | Select editable content in Preview and jump to the native WordPress control | BAG-039–046 | [Locally verified](BAG-048-preview-inspect-mode.md#local-evidence) |
| [BAG-049](BAG-049-browser-session-recovery.md) | Restore the local WordPress session within a fixed two-hour lifetime | BAG-017, BAG-037 | [Locally verified](BAG-049-browser-session-recovery.md#local-evidence) |
| [BAG-050](BAG-050-landing-starter-handoff.md) | Start WordPress with the starter selected on the landing | BAG-033, BAG-049 | [Locally verified](BAG-050-landing-starter-handoff.md#local-evidence) |
| [BAG-051](BAG-051-workspace-header-alignment.md) | Right-align the WordPress demo label on the workspace title row | BAG-039 | [Locally verified](BAG-051-workspace-header-alignment.md#local-evidence) |
| [BAG-052](BAG-052-customizer-preview-loading.md) | Show loading feedback while WordPress updates the dimmed Customizer preview | BAG-034, BAG-040 | [Locally verified](BAG-052-customizer-preview-loading.md#local-evidence) |
| [BAG-053](BAG-053-browser-save-toast.md) | Show manual browser-save feedback in a bottom-right toast | BAG-049 | [Locally verified](BAG-053-browser-save-toast.md#local-evidence) |
| [BAG-054](BAG-054-wordpress-autosave.md) | Recover native WordPress autosaves | BAG-049 | [Locally verified](BAG-054-wordpress-autosave.md#local-evidence) |
| [BAG-055](BAG-055-wordpress-undo.md) | Restore a previous saved version of the WordPress copy | BAG-054 | [Locally verified](BAG-055-wordpress-undo.md#local-evidence) |
| [BAG-056](BAG-056-save-and-undo-controls.md) | Design the save status and Save, Undo, Replay Tour, Reset grid | BAG-053–055 | [Locally verified](BAG-056-save-and-undo-controls.md#local-evidence) |
| [BAG-057](BAG-057-landing-product-film.md) | Show the real Bakery editing workflow in a short landing hero loop | BAG-035, BAG-040 | [Locally verified](BAG-057-landing-product-film.md#local-evidence) |
| [BAG-058](BAG-058-sample-bakery-editor-cta.md) | Link the sample Bakery to its editor | BAG-033, BAG-050 | [Locally verified](BAG-058-sample-bakery-editor-cta.md#local-evidence) |
| [BAG-059](BAG-059-wordpress-editing-assistant.md) | Plan, guide and apply reviewed WordPress edits from an AI conversation | BAG-048, BAG-054–056 | [Locally verified](BAG-059-wordpress-editing-assistant.md#local-evidence) |
| [BAG-060](BAG-060-wordpress-follow-up-ideas.md) | Research and plan optional WordPress portfolio follow-ups | BAG-059 | Approved ideas delivered in BAG-062–064 |
| [BAG-061](BAG-061-assistant-motion-and-dock.md) | Compact, expanded and minimized assistant states with motion | BAG-059 | [Locally verified](BAG-061-assistant-motion-and-dock.md#local-evidence) |
| [BAG-062](BAG-062-assistant-launch-review.md) | Read-only storefront review and grounded advice in chat | BAG-061 | [Locally verified](BAG-062-assistant-launch-review.md#local-evidence) |
| [BAG-063](BAG-063-seasonal-restaurant-campaigns.md) | Editable seasonal campaign drafts for eight occasions | BAG-043, BAG-059 | [Locally verified](BAG-063-seasonal-restaurant-campaigns.md#local-evidence) |
| [BAG-064](BAG-064-wordpress-owner-handoff.md) | Owner handoff and portable WordPress content download | BAG-059 | [Locally verified](BAG-064-wordpress-owner-handoff.md#local-evidence) |
| [BAG-065](BAG-065-secure-public-site-migration.md) | Public-site capture, screenshot review and optional WordPress draft import | BAG-059, BAG-062 | [Locally verified](BAG-065-secure-public-site-migration.md#local-evidence) |
| [BAG-066](BAG-066-shared-linen-background.md) | Share a subtle linen background across Bagged’s light surfaces | BAG-057, BAG-061 | [Locally verified](BAG-066-shared-linen-background.md#local-evidence) |
| [BAG-067](BAG-067-migration-conflicting-location-hours.md) | Omit conflicting location schedules from migration drafts | BAG-065 | [Locally verified](BAG-067-migration-conflicting-location-hours.md#local-evidence) |
| [BAG-068](BAG-068-literal-launch-review-evidence.md) | Preserve exact page evidence in Ask Bagged’s launch review | BAG-062 | [Locally verified](BAG-068-literal-launch-review-evidence.md#local-evidence) |
| [BAG-069](BAG-069-storefront-photo-recovery.md) | Recover loaded storefront photos | BAG-038 | [Locally verified](BAG-069-storefront-photo-recovery.md#local-evidence) |
| [BAG-070](BAG-070-assistant-review-hierarchy.md) | Make assistant decisions easy to see | BAG-061 | [Locally verified](BAG-070-assistant-review-hierarchy.md#local-evidence) |
| [BAG-071](BAG-071-migration-review-workspace.md) | Keep the migration decision in view | BAG-065 | [Locally verified](BAG-071-migration-review-workspace.md#local-evidence) |
| [BAG-072](BAG-072-owner-handoff-hierarchy.md) | Clarify the handoff options | BAG-064 | [Locally verified](BAG-072-owner-handoff-hierarchy.md#local-evidence) |
| [BAG-073](BAG-073-seasonal-campaign-hierarchy.md) | Give campaign drafts a clearer page lead | BAG-063 | [Locally verified](BAG-073-seasonal-campaign-hierarchy.md#local-evidence) |
| [BAG-074](BAG-074-elementor-section-gutters.md) | Align the Elementor storefront sections at every width | BAG-069 | [Locally verified](BAG-074-elementor-section-gutters.md#local-evidence) |
| [BAG-075](BAG-075-woven-cafe-tablecloth.md) | Use woven café tablecloth for the shared background | BAG-066 | [Locally verified](BAG-075-woven-cafe-tablecloth.md#local-evidence) |
| [BAG-076](BAG-076-landing-tablecloth-breeze.md) | Add a brief breeze to the landing cloth | BAG-075 | [Locally verified](BAG-076-landing-tablecloth-breeze.md#local-evidence) |
| [BAG-077](BAG-077-hero-video-overlay.md) | Remove the hero video pause overlay | BAG-057 | [Locally verified](BAG-077-hero-video-overlay.md#local-evidence) |
| [BAG-078](BAG-078-hero-film-menu-transformation.md) | Refine hero film framing and show a complete menu edit | BAG-057, BAG-077 | [Locally verified](BAG-078-hero-film-menu-transformation.md#capture-and-local-evidence) |
| [BAG-079](BAG-079-code-quality-review.md) | Consolidate repeated workspace UI and behavior | BAG-078 | [Locally verified](BAG-079-code-quality-review.md#local-evidence) |
| [BAG-080](BAG-080-security-review-refresh.md) | Refresh security and deployment risk review | BAG-079 | Audit documented |
| [BAG-081](BAG-081-minimize-launch-review-data.md) | Limit AI launch reviews to published evidence | BAG-080 | [Locally verified](BAG-081-minimize-launch-review-data.md#local-evidence) |
| [BAG-082](BAG-082-sitewide-synchronized-breeze.md) | Sync the text entrance and share the cloth breeze | BAG-076 | [Locally verified](BAG-082-sitewide-synchronized-breeze.md#local-evidence) |
| [BAG-083](BAG-083-hero-film-typing-and-photo-drop.md) | Show typing and photo drag-and-drop in the hero film | BAG-078 | [Locally verified](BAG-083-hero-film-typing-and-photo-drop.md#local-evidence) |
| [BAG-084](BAG-084-blue-bistro-stripe-background.md) | Try the blue bistro stripe background | BAG-075, BAG-082 | [Locally verified](BAG-084-blue-bistro-stripe-background.md#local-evidence) |
| [BAG-085](BAG-085-landing-hero-below-fold.md) | Keep Features below the first viewport | BAG-084 | [Locally verified](BAG-085-landing-hero-below-fold.md#local-evidence) |
| [BAG-086](BAG-086-honey-oak-landing-background.md) | Try honey oak beneath the landing linen | BAG-084, BAG-085 | [Locally verified](BAG-086-honey-oak-landing-background.md#local-evidence) |
| [BAG-087](BAG-087-persistent-sample-bakery-navigation.md) | Keep the Bakery sample navigation available | BAG-058 | [Locally verified](BAG-087-persistent-sample-bakery-navigation.md#local-evidence) |
| [BAG-088](BAG-088-menu-item-details.md) | Open a dish from the menu | BAG-012 | [Locally verified](BAG-088-menu-item-details.md#local-validation) |
| [BAG-089](BAG-089-shared-scrollbars.md) | Share a minimal scrollbar style | BAG-082 | [Locally verified](BAG-089-shared-scrollbars.md#local-evidence) |
| [BAG-090](BAG-090-assistant-introduction-and-shortcuts.md) | Introduce Ask Bagged and simplify chat shortcuts | BAG-046, BAG-061, BAG-062 | [Locally verified](BAG-090-assistant-introduction-and-shortcuts.md#local-evidence) |
| [BAG-091](BAG-091-faster-workspace-refresh.md) | Shorten saved workspace refresh | BAG-049, BAG-055 | [Locally verified](BAG-091-faster-workspace-refresh.md#local-evidence) |
| [BAG-092](BAG-092-steady-startup-progress-animation.md) | Keep the startup progress animation moving | BAG-047, BAG-091 | [Locally verified](BAG-092-steady-startup-progress-animation.md#local-evidence) |
| [BAG-093](BAG-093-editor-regression-matrix.md) | Automate the WordPress editor regression matrix | BAG-049, BAG-054, BAG-055, BAG-059 | [Automated matrix verified](BAG-093-editor-regression-matrix.md#follow-up-validation) |
| [BAG-094](BAG-094-preserve-title-with-logo.md) | Keep the storefront name visible with a custom logo | BAG-093 | [Locally verified](BAG-094-preserve-title-with-logo.md#local-evidence) |
| [BAG-095](BAG-095-autosave-retry.md) | Retry temporarily interrupted browser checkpoints | BAG-093, BAG-054 | [Locally verified](BAG-095-autosave-retry.md#local-evidence) |
| [BAG-096](BAG-096-elementor-shortcut-loading.md) | Keep Elementor shortcuts loading until the editor is ready | BAG-093 | [Locally verified](BAG-096-elementor-shortcut-loading.md#local-evidence) |
| [BAG-097](BAG-097-native-bakery-editor-ui.md) | Exercise the Bakery’s native WordPress controls | BAG-093 | [Live coverage and remaining cases](BAG-097-native-bakery-editor-ui.md#live-evidence) |
| [BAG-098](BAG-098-inspect-block-editor-welcome.md) | Keep Inspect focus through block-editor onboarding | BAG-097 | [Locally verified](BAG-098-inspect-block-editor-welcome.md#local-evidence) |
| [BAG-099](BAG-099-refresh-elementor-media-alt.md) | Refresh Elementor image text after a native Media edit | BAG-097 | [Locally verified](BAG-099-refresh-elementor-media-alt.md#local-evidence) |
| [BAG-100](BAG-100-keyboard-elementor-image-picker.md) | Make the inspected Elementor image picker keyboard-operable | BAG-097, BAG-098 | [Locally verified](BAG-100-keyboard-elementor-image-picker.md#local-evidence) |
| [BAG-101](BAG-101-inspect-menu-item-details.md) | Inspect individual fields in the Menu details dialog | BAG-088, BAG-097 | [Local evidence](BAG-101-inspect-menu-item-details.md#local-evidence) |
| [BAG-102](BAG-102-inspect-from-wordpress-code-mode.md) | Open the visual block editor for an inspected field | BAG-097, BAG-098 | [Local evidence](BAG-102-inspect-from-wordpress-code-mode.md#local-evidence) |
| [BAG-103](BAG-103-fresh-wordpress-media-upload.md) | Verify a fresh WordPress Media Library upload | BAG-097 | [Native paste, placement, recovery and Undo verified](BAG-103-fresh-wordpress-media-upload.md#outcome). In-app file chooser blocked |
| [BAG-104](BAG-104-remaining-bakery-widget-settings.md) | Verify remaining Bakery widget settings | BAG-097, BAG-103 | [118 live cases recorded and browser limits documented](BAG-104-remaining-bakery-widget-settings.md#outcome) |
| [BAG-105](BAG-105-verify-undo-checkpoint-boundaries.md) | Verify Undo across native autosave and publish | BAG-103, BAG-104 | [History retention verified](BAG-105-verify-undo-checkpoint-boundaries.md#checkpoint-retention-fix) |
| [BAG-106](BAG-106-elementor-hero-canvas-contrast.md) | Keep Elementor canvas colors aligned with the storefront | BAG-104 | [Browser verified](BAG-106-elementor-hero-canvas-contrast.md#verification) |
| [BAG-107](BAG-107-honor-native-about-image-crop.md) | Honor WordPress image crops in the About preview | BAG-104 | [Browser verified](BAG-107-honor-native-about-image-crop.md#verification) |
| [BAG-108](BAG-108-honor-native-about-button-outline.md) | Honor the WordPress About button's Outline style | BAG-104 | [Browser verified](BAG-108-honor-native-about-button-outline.md#verification) |
| [BAG-109](BAG-109-elementor-undo-retained-autosave.md) | Keep an undone Elementor edit from returning on the next publish | BAG-104, BAG-105 | [Browser verified](BAG-109-elementor-undo-retained-autosave.md#verification) |
| [BAG-110](BAG-110-elementor-preview-with-unpublished-changes.md) | Keep Preview usable when Elementor has unpublished changes | BAG-104 | [Browser verified](BAG-110-elementor-preview-with-unpublished-changes.md#verification) |
| [BAG-111](BAG-111-sync-preview-page-picker.md) | Keep the page picker aligned with customer Preview navigation | BAG-104 | [Browser verified](BAG-111-sync-preview-page-picker.md#verification) |
| [BAG-112](BAG-112-elementor-undo-autosave-series.md) | Undo all automatic checkpoints for a published Elementor edit | BAG-104, BAG-109 | [Browser verified](BAG-112-elementor-undo-autosave-series.md#verification) |
| [BAG-113](BAG-113-wordpress-block-preview-with-unsaved-changes.md) | Preserve unsaved WordPress block edits when opening Preview | BAG-104, BAG-110 | [Browser verified](BAG-113-wordpress-block-preview-with-unsaved-changes.md#verification) |
| [BAG-114](BAG-114-trace-intermittent-native-undo.md) | Reconnect after a transient WordPress Undo startup failure | BAG-104, BAG-105 | [Browser verified](BAG-114-trace-intermittent-native-undo.md#verification) |
| [BAG-115](BAG-115-elementor-undo-final-edit-after-autosave.md) | Undo an Elementor publish that finishes an autosaved edit | BAG-104, BAG-112 | [Browser verified](BAG-115-elementor-undo-final-edit-after-autosave.md#verification) |
| [BAG-116](BAG-116-restored-preview-photo-loading.md) | Verify the original Bakery photo on the first restored Preview render | BAG-069, BAG-104 | [Photo visually verified in both copies](BAG-116-restored-preview-photo-loading.md#verification) |
| [BAG-117](BAG-117-counter-hero-inline-link-contrast.md) | Keep inline links readable in the Bakery hero | BAG-104, BAG-106 | [Browser verified in Full and Phone](BAG-117-counter-hero-inline-link-contrast.md#verification) |
| [BAG-118](BAG-118-unsaved-wordpress-shortcut-navigation.md) | Keep unsaved native edits open when a WordPress shortcut is requested | BAG-104, BAG-110, BAG-113 | [Browser verified for both editors](BAG-118-unsaved-wordpress-shortcut-navigation.md#verification) |
| [BAG-119](BAG-119-undo-text-publish-after-native-shortcut.md) | Restore original text after native Publish and a clean shortcut | BAG-104, BAG-115, BAG-118 | [Single Undo browser verified](BAG-119-undo-text-publish-after-native-shortcut.md#verification) |
| [BAG-120](BAG-120-action-icons.md) | Use chevrons selectively in Bagged | BAG-087, BAG-089 | [Locally verified](BAG-120-action-icons.md#local-evidence) |
| [BAG-121](BAG-121-direct-hero-headline.md) | Say what Bagged does in the landing hero | BAG-010, BAG-120 | [Locally verified](BAG-121-direct-hero-headline.md#local-evidence) |
| [BAG-122](BAG-122-phone-landing-masthead.md) | Keep landing navigation readable on narrow phones | BAG-120, BAG-121 | [Locally verified](BAG-122-phone-landing-masthead.md#verification) |
| [BAG-123](BAG-123-bakery-touch-navigation.md) | Improve Bakery touch navigation and toolbar placement | BAG-032, BAG-120 | [Locally verified](BAG-123-bakery-touch-navigation.md#verification) |
| [BAG-124](BAG-124-responsive-workspace-controls.md) | Make editing and preview reachable on phones and tablets | BAG-039, BAG-048 | [Locally verified](BAG-124-responsive-workspace-controls.md#verification) |
| [BAG-125](BAG-125-short-screen-assistant.md) | Keep Ask Bagged usable on short screens | BAG-061, BAG-124 | [Locally verified](BAG-125-short-screen-assistant.md#verification) |
| [BAG-126](BAG-126-wordpress-brand-references.md) | Use the WordPress mark where it clarifies the interface | BAG-121, BAG-124 | [Locally verified](BAG-126-wordpress-brand-references.md#verification) |
| [BAG-127](BAG-127-undo-in-current-view.md) | Undo saved changes in the current view | BAG-055, BAG-114, BAG-119 | [Locally verified](BAG-127-undo-in-current-view.md#verification) |
| [BAG-128](BAG-128-fast-workspace-refresh.md) | Reopen the saved workspace faster on refresh | BAG-091, BAG-127 | [Locally verified](BAG-128-fast-workspace-refresh.md#verification) |
| [BAG-129](BAG-129-sync-editor-save-and-preview.md) | Sync WordPress edits with customer preview | BAG-118, BAG-119, BAG-128 | [Locally verified](BAG-129-sync-editor-save-and-preview.md#verification) |
| [BAG-130](BAG-130-hide-elementor-angie-installer.md) | Keep the Angie installer out of the demo editor | BAG-059, BAG-129 | [Locally verified](BAG-130-hide-elementor-angie-installer.md#verification) |
| [BAG-131](BAG-131-hide-elementor-preview-actions.md) | Keep customer preview in the Bagged workspace | BAG-129 | [Locally verified](BAG-131-hide-elementor-preview-actions.md#verification) |
| [BAG-132](BAG-132-simplify-wordpress-admin-navigation.md) | Simplify the WordPress demo menu | BAG-039, BAG-064 | [Locally verified](BAG-132-simplify-wordpress-admin-navigation.md#verification) |
| [BAG-133](BAG-133-autosave-native-site-settings.md) | Save native WordPress site settings automatically | BAG-054, BAG-129, BAG-132 | [Locally verified](BAG-133-autosave-native-site-settings.md#verification) |
| [BAG-134](BAG-134-reduce-undo-latency.md) | Reduce Undo latency in the open workspace | BAG-127, BAG-128 | [Fixed and locally verified](BAG-134-reduce-undo-latency.md#verification) |
| [BAG-135](BAG-135-remove-media-library-promotions.md) | Remove Elementor promotions from the demo Media Library | BAG-130, BAG-132 | [Fixed and locally verified](BAG-135-remove-media-library-promotions.md#verification) |
| [BAG-136](BAG-136-final-code-quality-audit.md) | Audit code quality before manual QA | BAG-079, BAG-134, BAG-135 | Verified locally |
| [BAG-137](BAG-137-final-security-audit.md) | Review Bagged before manual QA | BAG-080, BAG-081, BAG-136 | Audit documented |
| [BAG-138](BAG-138-release-stream-and-node-baseline.md) | Close interrupted downloads and use the patched Node runtime | BAG-137 | Fixed and verified locally |
| [BAG-139](BAG-139-remember-undo-confirmation.md) | Remember the Undo confirmation preference | BAG-134, BAG-136 | Verified locally |
| [BAG-140](BAG-140-elementor-autosaves-storefront-edits.md) | Save Elementor changes without pressing Publish | BAG-129, BAG-133 | [Owner verified](BAG-140-elementor-autosaves-storefront-edits.md#verification) |
| [BAG-141](BAG-141-elementor-customer-preview-pane.md) | Show the Bagged storefront beside Elementor controls | BAG-131, BAG-140 | [Owner verified](BAG-141-elementor-customer-preview-pane.md#verification) |
| [BAG-142](BAG-142-seasonal-templates-and-workspace-navigation.md) | Make seasonal templates easy to find | BAG-063, BAG-124, BAG-141 | [Verified locally](BAG-142-seasonal-templates-and-workspace-navigation.md#verification) |
| [BAG-143](BAG-143-bakery-template-design.md) | Design finished Bakery add-on pages | BAG-142 | [Owner verified](BAG-143-bakery-template-design.md#verification) |
| [BAG-144](BAG-144-save-template-pages-in-private-demo.md) | Save template pages automatically | BAG-142, BAG-143 | [Owner verified](BAG-144-save-template-pages-in-private-demo.md#verification) |
| [BAG-145](BAG-145-restore-last-wordpress-screen.md) | Return to the last WordPress screen | BAG-128, BAG-142 | [Owner verified](BAG-145-restore-last-wordpress-screen.md#verification) |
| [BAG-146](BAG-146-hosted-turnstile-admission.md) | Finish Turnstile admission on localhost and the hosted demo | BAG-005, BAG-128, BAG-137 | [Implemented and fixture-verified](BAG-146-hosted-turnstile-admission.md#verification). Live proof tracked in BAG-148. |
| [BAG-148](BAG-148-verify-turnstile-env-setup.md) | Align Turnstile setup and prove live local admission | BAG-146 | [Owner verified on the local demo](BAG-148-verify-turnstile-env-setup.md#owner-verification) |

## Latest local verification

[BAG-182](BAG-182-complete-delegated-browser-acceptance.md) records the completed two-tab, phone chat, native media picker and live Scratch export checks from owner acceptance.

[BAG-187](BAG-187-complete-remaining-delegated-owner-checks.md) records the latest delegated startup, editor, responsive, export and import checks and the owner-confirmed native file upload.

- [BAG-161](BAG-161-guide-site-setup-from-tour.md) and [BAG-162](BAG-162-keep-one-workspace-copy.md) cover the guided tour handoff and the single browser copy.
- [BAG-165](BAG-165-qa-scratch-to-bakery-with-assistant.md), [BAG-172](BAG-172-qa-adapt-the-sample-bakery-with-assistant.md) and [BAG-177](BAG-177-distinguish-draft-home-from-the-site-root.md) record the live beginner runs and corrected draft preview instructions.
- [BAG-178](BAG-178-audit-quality-after-beginner-qa.md) and [BAG-179](BAG-179-review-public-release-security.md) record the quality and defensive security reviews.
- [BAG-180](BAG-180-prepare-local-release-and-public-handoff.md) records the local Linux image, runtime, read-only cloud inventory, and portfolio handoff.
- [BAG-181](BAG-181-seed-seasonal-bakery-menus.md) records the five menu rotations in the Bakery starter.

## Owner acceptance

The [local predeployment checks in BAG-160](BAG-160-run-complete-owner-acceptance.md#local-predeployment-checklist) passed. The owner confirmed **Media library → Add Media File → Select Files** with a new thumbnail in WordPress. Both native upload handlers and live storefront logo rendering passed separately. [Retest evidence](BAG-189-verify-sidebar-and-native-identity.md#direct-upload-retest-on-2-december-2026)

| Ticket | Verification and reference |
| --- | --- |
| [BAG-149](BAG-149-audit-workspace-sidebar.md), [BAG-150](BAG-150-align-workspace-sidebar-destinations.md) and [BAG-151](BAG-151-guide-workspace-sidebar-in-native-editors.md) | Scratch and Bakery sidebar routes and guides were swept. Compact navigation and native dialog clearance have tablet and phone viewport evidence. [Sidebar and guide proof](BAG-189-verify-sidebar-and-native-identity.md) · [Compact controls](BAG-190-verify-save-undo-and-compact-controls.md) |
| [BAG-152](BAG-152-assistant-starter-onboarding.md), [BAG-153](BAG-153-verify-assistant-editor-parity.md) and [BAG-164](BAG-164-verify-openai-api-editor-parity.md) | Both starter handoffs and guided editing journeys have local evidence. Local OpenAI checks covered reviewed edits, WordPress writes and launch suggestions. See the control and prompt matrices for the exact tested scope. [Assistant parity](../validation/BAG-153-assistant-parity.md) · [Paid request record](BAG-164-verify-openai-api-editor-parity.md#paid-request-record) |
| [BAG-155](BAG-155-align-sidebar-and-inspect-editing-paths.md) | Bakery editor switches, shared identity readback and representative Inspect, Save, refresh and Undo flows have verification. [Editor path audit](../validation/BAG-155-editor-path-audit.md) · [Save retest](BAG-190-verify-save-undo-and-compact-controls.md) |
| [BAG-156](BAG-156-position-bagged-around-wordpress-customization.md) | The landing content and public Bakery controls remain available in the full regression reference. [Landing inventory](BAG-160-run-complete-owner-acceptance.md#1-landing-sample-and-startup) |
| [BAG-158](BAG-158-export-responsive-website-portfolio-pdf.md) and [BAG-163](BAG-163-reliable-website-portfolio-pdf.md) | Both actual PDF downloads were opened. Bakery included all 27 requested views. Long Scratch kept the photo and footer at all three widths. Native visibility filtering and cancel/restart passed separately. [Bakery PDF](BAG-163-reliable-website-portfolio-pdf.md#local-evidence) · [Scratch PDF](BAG-186-verify-scratch-export-downloads-and-restore.md) · [Export options](BAG-191-verify-export-options-and-handoff.md) |
| [BAG-159](BAG-159-verify-portable-wordpress-project-export.md) | The actual Scratch editable ZIP restored locally. Both editable ZIP visibility settings and the separate content ZIP were checked from actual downloads. [Restore proof](BAG-186-verify-scratch-export-downloads-and-restore.md) · [Archive checks](BAG-191-verify-export-options-and-handoff.md) |

## Export and import follow-up

- [BAG-193](BAG-193-unify-and-simplify-export.md) is verified locally. One dialog covers both formats, with actual PDF and ZIP download checks recorded in the ticket.
- [BAG-194](BAG-194-review-public-site-import-entry.md) records the Koffee Kulture feasibility benchmark and the decision to withdraw the earlier importer from the public release.
- [BAG-196](BAG-196-rebuild-editable-wordpress-sites-from-a-url.md) covers editable website import in the standard loopback workspace. Deployment is deferred. [Source benchmark](../validation/BAG-196-koffee-kulture-source-benchmark.md) · [Implementation evidence](../validation/BAG-196-import-validation.md)
- [BAG-197](BAG-197-harden-website-import-security.md) audits untrusted URLs, images, and drafts, and records the controls required before enabling import publicly.
- [BAG-198](BAG-198-improve-repeatable-website-imports.md) compares live imports across repeat runs and improves discovery, media recovery, and editable page fidelity using Seven Fortunes.
- [BAG-200](BAG-200-ignore-storefront-cart-content-in-import.md) follows up on Brown Nose Coffee, where the importer used the Shopify cart drawer instead of several pages’ actual content.
- [BAG-201](BAG-201-recover-public-import-header-links.md) recovers public header actions and adapts region-dependent storefront links to verified editable destinations.

## Storefront appearance

- [BAG-202](BAG-202-add-full-screen-hero-layout.md) adds a selectable full-screen homepage hero with navigation over the image.

## Workspace startup

- [BAG-195](BAG-195-carry-hero-backdrop-into-workspace-startup.md) carries the landing hero’s backdrop into the chooser and restore screens. Verified locally at desktop and phone widths.
- [BAG-199](BAG-199-canonical-demo-and-route-cleanup.md) implements the clean `/demo` entry, an internal starter handoff, and canonical routing for legacy workspace and public sample links. Local checks are recorded in the ticket.

## Deployment

[BAG-147](BAG-147-deploy-bagged-to-cloud-run.md) is the single rollout ticket. Bagged is public on Cloud Run HTTPS. Turnstile admission and same-browser reuse passed, both starters opened, and paid OpenAI returned a hosted edit proposal. [Release receipt](../validation/BAG-147.md#paid-openai-activation) · [BAG-157 hosted acceptance checklist](BAG-157-verify-cloud-run-wordpress-editor-parity.md)

## Optional maintenance

[BAG-154](BAG-154-clean-up-temporary-local-artifacts.md) documents disposable artifacts for a disk cleanup when requested.

[Bagged manual QA checklist](../validation/BAG-134-135-manual-checklist.md)
