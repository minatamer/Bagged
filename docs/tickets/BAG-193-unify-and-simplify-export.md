# BAG-193 · Unify and simplify workspace export

**Status** Implemented and verified locally on 3 December 2026. [Existing export checks](BAG-191-verify-export-options-and-handoff.md)

The Preview **Export** button opens one dialog with **Website PDF** and **WordPress ZIP** choices. [BAG-194](BAG-194-review-public-site-import-entry.md) brings Import alongside it in Preview and removes the duplicate sidebar links.

- PDF defaults to all published pages at Full, Tablet and Phone widths. Keep all/current page choices and a compact selection summary visible. Put individual page and width checkboxes under **Advanced options**. An empty selection disables download. Cancellation preserves the choices.
- WordPress ZIP leads with the editable project. Keep opt-in drafts and the content-only archive with its privacy disclosure under **Advanced options**. Remove the **Open in WordPress** shortcut menu at the owner's request. Editing shortcuts belong in the workspace sidebar.
- Switching formats or closing the dialog cancels the prior operation and clears stale download links. Keep loading, retry, partial PDF and re-download behaviors available. Verify the responsive layout, empty Scratch PDF state, and actual downloads.
- Use `playground/index.html`, `playground/guide.mjs`, `playground/guide.css`, `playground/portfolio-export.mjs`, and `playground/portfolio-export.css`. Preserve the file formats and export engines.

## Validation

- Codex in-app browser on `127.0.0.1:46235`, using the Codex local profile and WordPress bundle `50b43204afda78b4`. Checked dialog layouts at 390 × 740 and 1280 × 850. The sidebar opened WordPress ZIP from the editor, switching to PDF offered **Open Preview**, and a blank Scratch copy offered **Add a page**. The arrow key switched formats and Escape returned focus to the toolbar Export button.
- Bakery opened with all nine published pages and all three widths. Both quick choices updated the selection. Empty page and width selections each disabled Download. Cancelling a capture kept Home and Phone selected. Both the restarted Home/Phone export and the default full export downloaded successfully. The downloaded PDFs opened with four and 78 sheets respectively. The full index listed all nine pages at all three widths, the smaller export showed Home at 394 px, and the rendered final sheet of each export included the storefront footer.
- Switching from PDF removed its save link. Both Bakery WordPress ZIPs downloaded using the dialog. CRC checks passed for both archives and the two nested project archives. The editable ZIP contained the theme, plugin, settings, WXR, readme and restore script. The content ZIP contained WXR, the media map, and uploads. The existing restore and visibility evidence is linked above.
- `node --check` passed on both changed modules. `node --test tools/portfolio.test.mjs tools/frontend-watch.test.mjs` passed all 10 checks.
- After removing **Open in WordPress**, the Codex browser confirmed both entry points still open the shared dialog. WordPress ZIP showed only **Advanced options** and the editable-project action. Expanding it exposed the drafts checkbox and content ZIP. Switching to PDF and back reset the disclosure.
