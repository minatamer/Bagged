# BAG-153 — Prove assistant parity for the manual site editor

- **Status** The current Ask Bagged editing scope is implemented and has local verification. The remaining local work is the paired browser and authorized provider checks in [BAG-160](BAG-160-run-complete-owner-acceptance.md#5-ask-bagged-and-the-first-editing-session), plus fixes and retests for findings. [Validation evidence](../validation/BAG-153-assistant-parity.md)
- **Depends on** [BAG-149](BAG-149-audit-workspace-sidebar.md), [BAG-150](BAG-150-align-workspace-sidebar-destinations.md), [BAG-151](BAG-151-guide-workspace-sidebar-in-native-editors.md), [BAG-152](BAG-152-assistant-starter-onboarding.md)

## What parity means for this release

For each supported Ask Bagged edit, the owner should be able to ask in plain language or use a suggested action, review the exact change, and have the assistant apply it to the same WordPress copy. **Show me where** should land on the exact editable control for supported guidance. The matrix records whether a control supports Apply, guidance, or native editing. Controls such as Gutenberg’s lightbox toggle and Elementor’s Hover and Text Shadow are tested through their existing native editors in BAG-160. [Native editing paths](../validation/BAG-153-assistant-parity.md#additional-native-controls)

Calls for an owner’s own asset, real business facts, identity, consent, or an external account require explicit input or a handoff to the owner. Keep these cases visible in the matrix, with the exact step the owner needs to take. After they supply the input, the assistant should continue the supported edit. Confirmations and native permissions apply to assistant actions as they do to the manual UI.

## Starting point from source review

The current assistant has typed writers for common identity and design settings, template drafts, eligible homepage and Primary navigation edits, and selected WordPress blocks and Elementor widgets. Other entries expose a guide or are absent. In particular, choosing a logo from the Media Library is a different operation from uploading a new file. Opening Pages or Menus does not establish that the assistant can duplicate a page or manage a nested menu. The catalog and response are bounded, so test that a late page, widget, or image still resolves when the workspace grows. [WordPress assistant catalog](../../tools/workspace-assistant.php) · [Assistant proposal validation](../../tools/assistant.mjs)

## Local acceptance coverage

| Manual workflow | Acceptance checks |
| --- | --- |
| Identity, design, and settings | Site name, tagline, logo, site icon, layout, colors, fonts, header appearance, homepage, and other site-affecting settings exposed in the demo. Cover blank, draft-only, and published-page prerequisites. |
| Pages, templates, and Specials | Create a blank or patterned page, insert a section, use restaurant and seasonal templates, edit title, slug, excerpt, media and blocks, duplicate, publish or unpublish, and move to Trash or restore where the native UI offers it. Include Specials and where they render. |
| Media | Supply a fresh test image from chat, upload through the supported flow, choose an existing asset, replace, remove or reuse it, and edit relevant alt text or media details. Include logo, site icon, featured images, menu photos and the Elementor image widget. |
| Gutenberg | Edit content and links. Test adding, moving, duplicating, removing and configuring the blocks and sections that ship in Bagged’s page templates. Check the resulting structure as well as the rendered preview. |
| Elementor | Cover supported canvas and panel edits on Bakery Home, Menu and Visit and editable Scratch Elementor pages. Include heading and body, menu items and prices, images, links, buttons, opening hours, widget or section changes, and exposed style or responsive controls. Confirm changes reflect the actual Elementor document and Bagged preview. |
| Header navigation | Create or select a menu, assign Primary navigation, add an eligible page or custom link, rename, reorder, nest and remove entries, and verify the customer header. |
| Workspace actions and tools | Account for Preview and Inspect, Save and Undo, migration, handoff/export and Reset separately in the inventory. Test a safe chat action or an explicit owner-confirmed continuation where appropriate. Label any step that occurs outside WordPress. |

## Execution and evidence

1. Use the validation matrix as the record of available editing paths. For the checks in BAG-160, record the starter, native control, input, observed result and evidence. Record a working native editing path or an unavailable test condition where it applies.
2. Run paired manual and chat edits in isolated Bakery and Scratch copies. Compare the same starting values or equivalent fixtures. Capture the native control and prior state, the chat review or guided CTA, the applied result in the real editor, and the customer preview where the change is visible. Record actual WordPress or Elementor readback for structured and non-visible settings. Reopen after refresh, use Undo where supported, and verify both the target and an unrelated saved edit. A plausible chat reply or a screenshot of a toast alone cannot pass.
3. Fix functional defects and visual issues found in BAG-160, then repeat the affected checks on the fixed build. Preserve the native save path, permissions, target resolution, revision checks and checkpoint behavior. For ambiguous requests, check that the assistant asks for a named choice. For combined requests, check that the review shows the exact destinations and any dependencies.
4. Test approval, pending native edits, concurrent changes, permission rejection, duplicate items, partial failure, larger catalogs, invalid or malicious input and stale suggestions. Keep native capabilities, review gates, and user consent. Verify failure leaves work recoverable and the next action clear.
5. Use the Codex in-app browser for screenshots in both starters. Record release, viewport, file or screenshot reference, and provider mode next to the relevant result. Run deterministic checks and the actual configured provider separately. Include a small authorized set of live mixed, ambiguous and guided requests. Record unavailable provider paths as unverified. Keep screenshots temporary unless asked to retain them.

## Acceptance

- The BAG-160 checks verify the documented editing path. A supported Apply action must change the same WordPress state as its native equivalent. Owner-only steps must explain the handoff and show that the assistant continues afterward where applicable.
- A visitor can get started by choosing suggested actions and can ask for an exact native control without guessing the editor or terminology. Both starter onboarding paths in BAG-152 meet their evidence criteria.
- Record and retest functional or visual findings in BAG-160. Use that ticket for sign-off on the current scope.

## File-level plan

- `BAG-153 Expand and verify WordPress assistant editing coverage` owns the typed operation catalog and native adapters in `tools/workspace-assistant.php` and `tools/workspace.php`, proposal and provider contract changes in `tools/assistant.mjs` or `tools/assistant-provider.mjs`, plus necessary chat review, upload or precise navigation hunks in `playground/assistant.mjs` and `playground/guide.mjs`.
- Stage the integrated `tools/workspace-assistant-{blocks,elementor,media,settings}.php` files with their `tools/release-inputs.mjs` entries. Stage `playground/assistant-media.mjs`, the attachment control markup, styles and icon, and the exact native field-guide hunks under `wp-content/themes/food-site/`. Keep the shared route preservation in `playground/workspace.mjs` with its tests.
- Keep the scoped browser recovery fixes together under `BAG-153 Keep assistant Undo and retry at the saved edit`. Stage the fingerprint filter in `tools/workspace.php`, restore retry in `playground/guide.mjs`, the two matching verification files, and the native menu checkpoint fix in `settings-autosave.js` with `tools/settings-autosave.test.mjs`.
- Stage focused checks in `tools/assistant.test.mjs`, `tools/verify-editor.mjs` and the applicable native editor tests, plus the paired validation matrix, this ticket and the queue. Allocate larger independent native capability families to their own ticket-prefixed commits when the audit finds them.
- `BAG-153 Match native Image links and Elementor presentation controls` covers the block and Elementor adapters, typed catalog, exact native guide, routing checks and matching PHP-WASM verifier cases. Record supported controls and their device or binding limits in the matrix.
