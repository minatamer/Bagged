# BAG-150 — Match sidebar labels, setup states, and destinations

- **Status** Implemented. The technical audit and full manual checklist are recorded. Owner acceptance is pending for both starters, including the native browser interactions called out in the audit. [Audit and owner checklist](../validation/BAG-150-sidebar-acceptance.md)
- **Depends on** [BAG-149](BAG-149-audit-workspace-sidebar.md)
- **Precedes** [BAG-151](BAG-151-guide-workspace-sidebar-in-native-editors.md)
- **Owner finding** The Scratch screenshot shows Site Icon set in General Settings. Retest the separate Logo picker in Site Identity. The cross-editor sync defect and the wider sidebar and Inspect audit are tracked in [BAG-155](BAG-155-align-sidebar-and-inspect-editing-paths.md).

## Intended behavior

The sidebar should name work in the owner’s terms and place them at the native control that can do it. When something is missing, explain what to create and take them to the next useful control. Page, site, and menu edits stay in WordPress or Elementor.

| Area | Proposed treatment |
| --- | --- |
| Homepage | Use **Set your homepage**. With no eligible published Page, show the prerequisite and route to creating or finishing a Page. With eligible pages, open and focus WordPress’s static-homepage controls. Show the chosen Page if one is already set. Changing it updates the actual storefront root. |
| Header navigation | Use **Edit header links**. Guide a fresh workspace toward its first pages and the appropriate native menu setup. Open an existing Primary navigation menu directly. When a menu exists but is unassigned, make the assignment step clear. Preserve menu labels and ordering until the user changes them. |
| Storefront appearance | Use a label such as **Style your storefront** if it makes the scope clearer. Keep the Customizer deep link to layout, palette, fonts, and header appearance. Explain any missing prerequisite beside the related control. |
| Business identity | Compare **Site name** and **Logo and site identity**. Keep separate shortcuts only where they take the user directly to meaningfully different work. Verify title and logo changes in the header and the site icon in the native control. |
| Content and templates | Clarify the difference between a new blank or patterned page, a restaurant page template, seasonal pages, the existing Pages list, media, and specials. Name each action by what the user can do immediately. |
| Bakery pages | Use page and task names that separate the food menu from header links. Confirm the actual editor on Home, Menu, About, and Visit. Treat the Bakery Home fixture shortcut as editing that named page even when another page becomes the homepage, while the page and its editor remain available. Show the appropriate fallback for missing content. |
| Preview, editor, and utilities | Keep navigation between Bagged Preview and the last native editor clear. Review **Import a public site**, **Owner handoff**, and the private-copy actions for accurate names and outcomes on their own surfaces. Update onboarding and related WordPress entry points that refer to renamed tasks. |

## Execution plan

1. Use the BAG-149 result for each row to lock its label, purpose, destination, and prerequisite state. Keep shortcuts that already match and supply a clear route for each gap.
2. Resolve homepage eligibility and Primary navigation state from actual WordPress data. Use the explicit Page status and menu-location assignment. The preview page picker includes a synthetic Home entry, so its presence does not establish that a published homepage exists.
3. Reuse the existing native routing, focus and settings save behavior. Focus Site Title, the real homepage setting, the active Primary menu or the correct setup action after it renders. Share the corrected targets with the starter-kit quick links and existing in-app instructions where they offer the same task. Preserve safe query parameters needed by Preview return, refresh, and Undo.
4. Keep entry and guidance free of automatic writes. Keep native creation actions explicit. Autosave only complete, valid edits and preserve the user’s existing media, Pages, active homepage, and menu assignments when entering or leaving any screen.
5. Reopen every audited control in both starters in the Codex browser. Record the observed native controls and outcomes against the baseline. Capture before and after evidence for changes and one current screenshot per kept route if the final screen changed indirectly.

## Acceptance

- Blank and draft-only Scratch give a clear path to creating or publishing a homepage. With a published page, the shortcut takes the user to the controls to set it. The chosen page becomes the storefront root, persists after refresh, and can be undone.
- The header-links shortcut explains what to do for missing pages, no menu, an unassigned menu, and an assigned menu. Verify adding published pages, assignment to Primary navigation, relabeling or reordering, and the resulting live header in the customer preview. Verify Save and Undo at the actual edit boundary.
- Storefront design visibly changes the intended layout, theme palette, fonts, or header appearance using the Customizer. Confirm the distinction among that shortcut, header links, and editing the food menu in Elementor.
- All native entries lead to their intended WordPress or Elementor control, with no Bakery-only rows in Scratch. Verify active sidebar state, keyboard focus, phone drawer close and reopen, Preview return, refresh, and no loss of pending work. Account for the workspace and utility controls in the final evidence matrix.

## File-level plan

- `BAG-150 Align sidebar labels and native editor destinations` stages labels, routing and state handling in `playground/index.html`, `playground/guide.mjs`, `playground/workspace.mjs` and overview copy in `playground/workspace-tour.mjs`.
- Stage task-related WordPress state, setup and focus hunks in `tools/workspace.php`, `wp-content/themes/food-site/restaurant-starter.php`, `inspect-admin.php` and its `assets/inspect-admin.js` where needed. Add focused styles or enqueue wiring only if the settled native screens need them.
- Stage route and native regression coverage in `tools/editor-inspect.test.mjs`, `tools/settings-autosave.test.mjs` and `tools/verify-editor.mjs` as applicable. Stage workflow notes, this ticket, the queue and the before-and-after verification record with the change.
- `BAG-150 Keep Bakery shortcuts on the correct editor` covers the route and fallback changes in `playground/guide.mjs` and `tools/workspace.php`, the focused `tools/editor-inspect.test.mjs`, `tools/refresh.test.mjs` and `tools/verify-editor.mjs` regressions, and the owner checklist and ticket status.
