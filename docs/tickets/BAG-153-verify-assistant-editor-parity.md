# BAG-153 — Prove assistant parity for the manual site editor

- **Status** In progress. Native checks cover Page and Special publication, page hierarchy and order, additional Reading and Media settings, Gutenberg Heading levels, List numbering, Button link options, Image selection, replacement, alt, captions and links, and Elementor link, image-caption and Typography controls. The Bakery palette passed paired chat, WordPress, Preview and Undo checks. Full in-app and live provider parity remains open. [Evidence and gaps](../validation/BAG-153-assistant-parity.md)
- **Depends on** [BAG-149](BAG-149-audit-workspace-sidebar.md), [BAG-150](BAG-150-align-workspace-sidebar-destinations.md), [BAG-151](BAG-151-guide-workspace-sidebar-in-native-editors.md), [BAG-152](BAG-152-assistant-starter-onboarding.md)

## What parity means

Use the manual editor as the inventory. For every site-editing task exposed in Bagged’s supported WordPress and Elementor workflows, the owner should be able to ask in plain language or use a suggested action, review the exact change, and have the assistant apply it to the same WordPress copy. **Show me where** is also supported and must land on the exact editable control with useful guidance. A guide link alone leaves an otherwise automatable edit incomplete.

Calls for an owner’s own asset, real business facts, identity, consent, or an external account require explicit input or a handoff to the owner. Keep these cases visible in the matrix, with the exact step the owner needs to take. After they supply the input, the assistant should continue the supported edit. Confirmations and native permissions apply to assistant actions as they do to the manual UI.

## Starting point from source review

The current assistant has typed writers for common identity and design settings, template drafts, eligible homepage and Primary navigation edits, and selected WordPress blocks and Elementor widgets. Other entries expose a guide or are absent. In particular, choosing a logo from the Media Library is a different operation from uploading a new file. Opening Pages or Menus does not establish that the assistant can duplicate a page or manage a nested menu. The catalog and response are bounded, so test that a late page, widget, or image still resolves when the workspace grows. [WordPress assistant catalog](../../tools/workspace-assistant.php) · [Assistant proposal validation](../../tools/assistant.mjs)

## Coverage to verify and close

| Manual workflow | Paired chat tests |
| --- | --- |
| Identity, design, and settings | Site name, tagline, logo, site icon, layout, colors, fonts, header appearance, homepage, and other site-affecting settings exposed in the demo. Cover blank, draft-only, and published-page prerequisites. |
| Pages, templates, and Specials | Create a blank or patterned page, insert a section, use restaurant and seasonal templates, edit title, slug, excerpt, media and blocks, duplicate, publish or unpublish, and move to Trash or restore where the native UI offers it. Include Specials and where they render. |
| Media | Supply a fresh test image from chat, upload through the supported flow, choose an existing asset, replace, remove or reuse it, and edit relevant alt text or media details. Include logo, site icon, featured images, menu photos and the Elementor image widget. |
| Gutenberg | Edit content and links. Test adding, moving, duplicating, removing and configuring the blocks and sections that ship in Bagged’s page templates. Check the resulting structure as well as the rendered preview. |
| Elementor | Cover supported canvas and panel edits on Bakery Home, Menu and Visit and editable Scratch Elementor pages. Include heading and body, menu items and prices, images, links, buttons, opening hours, widget or section changes, and exposed style or responsive controls. Confirm changes reflect the actual Elementor document and Bagged preview. |
| Header navigation | Create or select a menu, assign Primary navigation, add an eligible page or custom link, rename, reorder, nest and remove entries, and verify the customer header. |
| Workspace actions and tools | Account for Preview and Inspect, Save and Undo, migration, handoff/export and Reset separately in the inventory. Test a safe chat action or an explicit owner-confirmed continuation where appropriate. Label any step that occurs outside WordPress. |

## Execution and evidence

1. Produce `docs/validation/BAG-153-assistant-parity.md` from the BAG-149 sidebar inventory plus the controls within the native screens. Include every material change those controls can make, even when the assistant currently lacks a writer. Record starter, native surface and control, required input, manual result, natural-language request or action, chat result, and evidence. Classify each as **apply verified**, **owner step verified**, **guide only**, or **blocked**. Guide-only and blocked automation rows remain open until they have a ticket and verified resolution.
2. Run paired manual and chat edits in isolated Bakery and Scratch copies. Compare the same starting values or equivalent fixtures. Capture the native control and prior state, the chat review or guided CTA, the applied result in the real editor, and the customer preview where the change is visible. Record actual WordPress or Elementor readback for structured and non-visible settings. Reopen after refresh, use Undo where supported, and verify both the target and an unrelated saved edit. A plausible chat reply or a screenshot of a toast alone cannot pass.
3. Add typed, permission-checked operations to close the gaps. Reuse the native save path, target catalog, revision checks and checkpoint logic. Resolve targets by actual page or widget identity and editor state. Re-read after creation or publication so dependent actions use current IDs. If a request is ambiguous, ask one useful question with named choices. If a request combines tasks, keep their dependencies and exact destinations visible in the review.
4. Test approval, pending native edits, concurrent changes, permission rejection, duplicate items, partial failure, larger catalogs, invalid or malicious input and stale suggestions. Keep native capabilities, review gates, and user consent. Verify failure leaves work recoverable and the next action clear.
5. Use the Codex in-app browser for screenshots in both starters. Record release, viewport, file or screenshot reference, and provider mode next to the relevant result. Run deterministic checks and the actual configured provider separately. Include a small authorized set of live mixed, ambiguous and guided requests. Record unavailable provider paths as unverified. Keep screenshots temporary unless asked to retain them.

## Acceptance

- Every exposed manual editing task has a recorded equivalent and evidence. An operation counts as assistant-applied only when Apply changed the same WordPress state as the manual edit. Genuine owner-only steps must explain the precise handoff and show that the assistant continues afterward where applicable.
- A visitor can get started by choosing suggested actions and can ask for an exact native control without guessing the editor or terminology. Both starter onboarding paths in BAG-152 meet their evidence criteria.
- The matrix identifies any remaining guide-only editing gap and owns its follow-up. Full parity stays pending while an automatable row remains unverified.

## File-level plan

- `BAG-153 Expand and verify WordPress assistant editing coverage` owns the typed operation catalog and native adapters in `tools/workspace-assistant.php` and `tools/workspace.php`, proposal and provider contract changes in `tools/assistant.mjs` or `tools/assistant-provider.mjs`, plus necessary chat review, upload or precise navigation hunks in `playground/assistant.mjs` and `playground/guide.mjs`.
- Stage the integrated `tools/workspace-assistant-{blocks,elementor,media,settings}.php` files with their `tools/release-inputs.mjs` entries. Stage `playground/assistant-media.mjs`, the attachment control markup, styles and icon, and the exact native field-guide hunks under `wp-content/themes/food-site/`. Keep the shared route preservation in `playground/workspace.mjs` with its tests.
- Keep the scoped browser recovery fixes together under `BAG-153 Keep assistant Undo and retry at the saved edit`. Stage the fingerprint filter in `tools/workspace.php`, restore retry in `playground/guide.mjs`, the two matching verification files, and the native menu checkpoint fix in `settings-autosave.js` with `tools/settings-autosave.test.mjs`.
- Stage focused checks in `tools/assistant.test.mjs`, `tools/verify-editor.mjs` and the applicable native editor tests, plus the paired validation matrix, this ticket and the queue. Allocate larger independent native capability families to their own ticket-prefixed commits when the audit finds them.
