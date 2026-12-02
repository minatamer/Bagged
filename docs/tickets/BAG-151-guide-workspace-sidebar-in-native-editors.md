# BAG-151 — Add contextual tours inside WordPress and Elementor

- **Status** Multi-step tours, embedded General Settings restrictions and demo navigation cleanup implemented. Scratch General Settings and Site Identity have browser evidence. [Owner acceptance checklist](BAG-160-run-complete-owner-acceptance.md) · [Editor scope audit](../validation/BAG-151-native-tour-and-editor-scope-audit.md)
- **Depends on** [BAG-150](BAG-150-align-workspace-sidebar-destinations.md)

## Tour flow

Selecting an editor shortcut for the first time opens the real WordPress or Elementor screen and starts a short tour inside it. The guide explains the task and highlights the native control the visitor can use. Later visits go straight to the control and offer **Replay guidance** next to **Ask Bagged**. Both buttons share the same bottom corner at all screen sizes. **Replay Tour** in the sidebar opens the workspace overview.

Use Back, Next, Skip tour or Done to move through the walkthrough. The tour highlights each control, dims the surrounding editor and scrolls to the control itself. Native editor and sidebar scrolling and interactions resume on dismissal. General Settings covers the visible business and regional fields and explains where to set the storefront logo.

Describe what the highlighted control changes and where the owner will see the result. Use the native label when it helps someone find the control after closing the tour. Site Icon sets the small picture in the website’s browser tab and bookmarks. Logo sets the picture beside the business name on the page.

| Editor shortcut group | In-editor guidance |
| --- | --- |
| Site name and identity | Show Site Title, logo, tagline, or site icon according to the selected shortcut. |
| Add a page, starter kit, seasonal templates, manage pages | Show the first editable field or relevant chooser, where to pick a template, and where to find the resulting Page. Distinguish these workflows. |
| Media and specials | Point to Upload or Add New, then show where to find or edit the item. |
| Homepage and header links | Explain the current prerequisite first, then highlight the actual static homepage selector, publish action, menu editor, or Primary navigation control reached by the shortcut. |
| Storefront appearance | Highlight the relevant Customizer settings and show how to check their result in Preview. |
| Bakery page shortcuts | Use the correct editor for each page. In Elementor, distinguish **Site preview** and **Editing canvas**, then show a page-specific editable control. In About, use the native block editor. |

## Execution plan

1. Define the explanation, relevant controls, missing-prerequisite guidance and ready signal for every editor shortcut in BAG-150. Cover the visible editing workflow through its save or publish action where applicable.
2. Render the guided card and highlight within the WordPress or Elementor document. Reuse Bagged typography, controls and tour motion. Wait for the current editor’s real controls to render, including delayed block and Elementor controls. Use the scoped editor bridge and an allowlisted shortcut ID so a late response cannot open help in a different screen.
3. Handle first visit, Back, Next, Done, Skip, and per-screen replay. Pause underlying interactions and scrolling while a guided step is visible. Avoid writes, saves, creation, or destructive actions from the tour. Keep Skip available during delayed steps. Coordinate with the pattern picker, Elementor panels and native dialogs. Mouse, touch, keyboard and Escape must all work.
4. Start help on a deliberate shortcut activation. Avoid surprise launches when restoring a page, returning from Preview or Undo, following a normal deep link from Inspect or the assistant, or opening an editor as part of the main overview. Let an explicit assistant action that promises editor guidance open the same tour at the verified control. Test quick switching, refresh, stale messages, slow controls, and repeated visits. [Assistant onboarding](BAG-152-assistant-starter-onboarding.md)
5. In the embedded demo, hide the address, administration email, member registration and default role fields. Keep business identity and supported public display settings editable. Apply the same scope in native General form writes and REST settings, and check the legacy All Settings path. Reduce unrelated default admin menu entries while preserving the existing owner handoff and standard WordPress settings outside the embedded demo.
6. Remove the temporary Profile shortcut and the Elementor administration entry points for account connection, Add-ons and upgrading in both embedded starters. Preserve WordPress logout and site shortcuts, the Elementor Finder and page actions, local media and template workflows, and the WordPress permissions that apply to direct routes.

## Acceptance and evidence

- In both starters, open each available native shortcut in the Codex in-app browser. Capture the card with its real control visible in the same editor and record one screenshot per applicable shortcut, with separate captures for distinct prerequisite states. Check editor-specific guidance for all four Bakery pages and verify that no Bakery-only tours appear in Scratch.
- Check first visit, replay, dismissal, keyboard focus and return, phone and tablet placement, scrolling, and tour teardown on navigation. Confirm cards stay usable without covering their target and that a slow editor shows normal loading feedback while it becomes ready.
- After dismissal, exercise the named native task and verify its result in Preview, autosave, Undo, and return to the same editor where applicable. Verify the main workspace overview and Inspect still work. Document any blocked proof before calling the ticket complete.
- Verify the embedded General field list and write restrictions through native Save, partial autosave, REST and All Settings. Verify a standard WordPress copy still exposes its normal fields. Keep the broader sidebar and native-editor audit current with the distinction between hidden navigation and enforced write boundaries.
- Confirm the scoped navigation in the embedded demo and ordinary WordPress. Verify that Pages, Specials, Customizer, Menus, Media Library, WordPress Export and Bagged ZIP handoff remain reachable.

## File-level plan

- `BAG-151 Guide sidebar tasks inside WordPress and Elementor` stages the shortcut trigger, replay entry point, bridge and matching overview copy in `playground/guide.mjs`, `playground/workspace-tour.mjs` and any replay markup or style changes in `playground/index.html` and `playground/guide.css`.
- Stage `wp-content/themes/food-site/editor-tours.php`, `functions.php`, `assets/editor-tours.js`, `assets/editor-tours.css` and their `tools/release-inputs.mjs` entries. Keep assistant-only field focusing and routing under BAG-153.
- Stage focused coverage in `tools/editor-inspect.test.mjs` and `tools/verify-editor.mjs` where appropriate, together with this ticket, its queue row and the browser verification record.
- `BAG-151 Expand guided editor tours and scope demo settings` covers the new guide and scoped settings hunks in `playground/guide.mjs`, `playground/guide.css`, `wp-content/themes/food-site/settings-autosave.php`, `functions.php`, `assets/editor-tours.js` and `assets/editor-tours.css`, the related checks, and the audit. Preserve other tickets’ hunks within shared files.
- `BAG-151 Trim embedded account and upgrade entry points` covers the navigation and Elementor filters in the theme’s `functions.php` and `inspect-admin.php`, this ticket and its scope audit.
