# Elementor autosave and preview verification

26 November 2026. Tested pinned Elementor 4.4.1 in the Codex in-app browser on an isolated Playground copy. Baseline release `e0eec109ba82e0cd`. Candidate release `b7e1740d98599660`. The screenshots are in the validation conversation in the order below.

| Check | Action and observed result |
| --- | --- |
| Reproduce autosave failure | Opened Bakery → Menu in Elementor and typed **The Bakery menu — baseline save check** into the native Heading Title. The Elementor canvas updated immediately. At the end of a further 13.5-second wait, **Editor changes pending** still showed and **Publish** was enabled. Capture shows the typed value and pending sidebar state. |
| Explain the original Menu difference | At a 1,280 px browser width, the baseline Elementor pane had 757 px available and the Desktop canvas was 1,025 px wide. The editor had horizontal overflow and clipped guest navigation and prices. The Elementor-mode document contained `elementor-preview=6` and `elementor-editor-active`. Its dish details were rendered inline as editable content. Capture shows the clipped canvas and inline image. |
| Verify the new customer pane | **Site preview** was selected by default beside the native Elementor controls. **View details for Country Sourdough** opened the visitor’s actual dish dialog with the photo and US$8.50. Capture shows the native panel, selected Site preview, and real customer dialog. |
| Preserve native controls | Switched to **Editing canvas** at 1,300 px. Both the available width and iframe width were 773 px, and the pane reported no horizontal overflow. Clicked the native Menu heading and verified **Edit Heading** and its **Title** control. The Scratch check below also created an actual widget from the native panel. |
| Autosave without pressing Publish or Save | Typed **The Bakery menu — fresh from the oven** into the native Title field and switched to **Site preview**, which does not trigger a save. No Publish, Bagged Save, or full Preview action was used while establishing this result. The same text appeared in the customer frame and the workspace reported **Saved to this browser**. The published page’s native Publish button was disabled and Bagged Undo was enabled. Capture shows the new text in both the editor and customer pane. |
| Match the full Bagged Preview | Clicked **Preview my site** after autosave settled. Menu stayed selected and rendered the identical heading. Both surfaces resolved to the same scoped `/menu/` path with an empty query and visitor details controls present. Capture shows the complete customer Preview. The wider viewport naturally wraps the text differently. |
| Refresh and Undo | Refreshed from Bagged Preview. The same test heading reopened on Menu and the workspace said **Saved to this browser**. Capture shows the restored heading. One Bagged Undo restored **The Bakery menu** and left Menu selected. |
| Preserve global Inspect routing | Used Tab to focus the Menu heading in Inspect and pressed Enter. Elementor opened the highlighted Heading Title control with **Site preview** selected. Pointer automation could not traverse the fractional y-offset of the full Preview iframe. The keyboard path exercised the real Inspect target. |
| Keep Scratch native edits private | Created a page from Scratch, opened **Edit with Elementor**, used **Editing canvas** to add a native Heading widget, and typed **Scratch draft — kitchen notes**. The side-by-side preview showed the edit at `page_id=6` with `preview=true` and no `elementor-preview` parameter. The native toolbar still labeled the page **Draft**. Full Bagged Preview selected the same page and showed **Draft preview**. The 390 px phone capture shows the heading, draft badge, and a 390 px customer frame within the viewport. |

All 54 Node tests, 42 JavaScript syntax checks, `git diff --check` and the packaged HTTP verifier passed. The fixture used free local WordPress and Elementor flows. No paid assistant requests were needed.

### Sources

- [Elementor’s editor, panel and canvas](https://elementor.com/help/explore-the-elementor-editor/)
- [Elementor’s published page versus editor preview](https://elementor.com/help/changes-dont-appear-online/)
- [Elementor’s native widget insertion](https://elementor.com/help/add-elements-to-a-page/)
- [WordPress draft preview behavior](https://developer.wordpress.org/reference/functions/post_preview/)
