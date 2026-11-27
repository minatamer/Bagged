# BAG-149 — Audit every workspace sidebar control in both demos

- **Status** Sidebar destinations captured on 27 November 2026. [Browser baseline and input limitations](../validation/BAG-149-sidebar-audit.md).
- **Depends on** [BAG-142](BAG-142-seasonal-templates-and-workspace-navigation.md), [BAG-145](BAG-145-restore-last-wordpress-screen.md)
- **Precedes** [BAG-150](BAG-150-align-workspace-sidebar-destinations.md)

## Starting findings

- **Choose a homepage** opens the general WordPress Reading Settings screen. In the owner’s Scratch screenshot, the screen exposes post and feed settings without a homepage control. A fresh Scratch copy has no published Page, and the existing focus helper can fall back to the Reading Settings heading. Confirm the available controls before and after publishing an eligible Page.
- **Arrange navigation** opens WordPress Menus, where the screenshot shows an empty item list and an unchecked **Primary navigation** location. The storefront header renders the menu assigned to that location. The tab needs to explain that it manages the website’s header links and guide the visitor through creating, assigning, or editing that menu.
- **Storefront design** already deep-links to its Customizer section. Confirm which changes affect the site and which changes need a real homepage or an assigned menu to be visible. Check that this shortcut reads as site appearance, distinct from editing header links or a page in Elementor.

## Browser audit before implementation

1. Open fresh disposable copies of **Edit the Bakery** and **Start from scratch** in the Codex in-app browser. Record the release and viewport. Complete the desktop baseline in both starters, then check access and navigation through both phone drawers. Use the normal product path with existing verification behavior.
2. Click each control from Bagged’s real sidebar. For each row below, record the expected task, observed destination and its visible native label, data or state needed, and whether the intended task can be completed. Capture a screenshot of each distinct result in each applicable starter. Treat a loaded route, generic heading, or selected sidebar item as insufficient evidence of usability.
3. Use disposable edits to verify what the customer sees. For content or settings, check native save or autosave, preview, and Undo or replay the pre-edit fixture if the action uses an explicit creation or reset flow. Check destructive actions through their confirmation and only execute them on disposable copies. Record failures at the point they occur.
4. Repeat homepage and navigation checks with no pages, draft-only, and a published Page. Test navigation with no menu, an empty or unassigned menu, and an assigned Primary navigation menu. Compare the configured Bakery, including a changed homepage and a missing or removed fixture page. Capture the changed customer header or homepage as evidence.
5. Produce an observed-results matrix in `docs/validation/BAG-149-sidebar-audit.md`. Assign each row a **keep**, **relabel**, **redirect**, or **guide through setup** decision with a reason. Tie any remaining defect to its follow-up. Keep temporary screenshots outside Git and record their IDs or filenames next to their observations. Retain a copy only if requested.

## Inventory and intent to test

| Current control | Expected task and current source destination |
| --- | --- |
| Preview my site | Read the current customer page, select published or draft pages, switch widths, and enter Inspect in Bagged. |
| WordPress | Reopen the last native editor, with the WordPress dashboard available on first use. Check return after Preview, refresh, and a removed page. |
| Name your business | Change the business name in General Settings. Check whether the shortcut lands at Site Title and whether it duplicates Site Identity. |
| Logo and site identity | Use the Customizer’s Site Identity section to change the logo, title, tagline, and site icon. |
| Add a page | Open a new Page in the block editor and understand the optional pattern picker. |
| Restaurant starter kit | Choose editable restaurant page templates in the native WordPress chooser. |
| Seasonal templates | Choose seasonal and event page templates in the seasonal section of that chooser. |
| Manage pages | Find and open existing WordPress Pages and see their status. Check the empty list in Scratch. |
| Media library | Find and upload images in the WordPress Media Library. |
| Manage Specials | Create and edit specials in the native Specials list. Check where published items surface. |
| Home in Elementor | Edit the Bakery Home fixture in Elementor. Check what happens when another Page becomes the homepage. Bakery only. |
| Menu in Elementor | Edit the Bakery food menu and prices in Elementor. Check that its label is distinct from header navigation. Bakery only. |
| Edit the About story | Open the Bakery About Page in the WordPress block editor. Bakery only. |
| Visit in Elementor | Edit Bakery visit details in Elementor. Check that opening hours and location are discoverable. Bakery only. |
| Choose a homepage | Set a published Page as the homepage. Current destination is Reading Settings. |
| Storefront design | Change homepage layout, palette, fonts and header layout in the Customizer. |
| Arrange navigation | Add, rename and reorder header links and assign their menu to Primary navigation. Current destination is WordPress Menus. |
| Import a public site | Open Bagged’s migration dialog and see its scope and next action. Use an approved disposable example if testing a migration. |
| Owner handoff | Open Bagged’s handoff with edit locations and content export. |
| Save, Undo, Replay Tour, Reset | Check each private-copy action in Bagged, including disabled states, confirmations and how the existing overview tour starts. |

## Acceptance and file-level plan

- Record an observed outcome and screenshot reference or a concrete blocker for every applicable row in both starters. Mark the Bakery-only rows as absent in Scratch and verify that the menu hides them. Give each broken path a concrete change and expected storefront outcome.
- `BAG-149 Audit workspace sidebar controls in both starters` stages this ticket, the [queue](README.md), the [commit plan](COMMIT_PLAN.md#workspace-sidebar-usability) and the new audit record when evidence exists.
