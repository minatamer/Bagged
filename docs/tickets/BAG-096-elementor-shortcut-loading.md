# BAG-096 Keep Elementor shortcuts loading until the editor is ready

## Reproduction

In a cold Bakery workspace, open Menu in Elementor from the sidebar. The editor markup begins rendering, but the nested preview keeps loading. Bagged reports that WordPress could not open after 22 seconds. The Menu editor then finishes rendering behind the error.

## Plan

- Use a longer navigation deadline for WordPress routes with `action=elementor`. Keep the normal deadline for Preview, the block editor and the other admin screens.
- Keep the existing loading state active while Elementor opens. Clear it when navigation finishes, and retain recovery for a genuinely stalled editor.
- Reopen Home and Menu in a disposable Bakery workspace. Check the sidebar selection and editor canvas after navigation.

## Local evidence

Both Home and Menu finished loading in the rebuilt release. Bagged cleared its loading state and marked the selected shortcut current. The WordPress panes showed the corresponding Elementor editor and its customer preview. The Menu shortcut had produced a visible timeout before the fix.

## File-level commit plan

`BAG-096 Keep Elementor shortcuts loading until the editor is ready` owns the Elementor navigation timeout in `playground/guide.mjs` and the ticket records.
