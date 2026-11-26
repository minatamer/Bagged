# BAG-145 Return to the last WordPress screen from Preview

## Diagnosis and plan

Both workspace toggles currently call `openNative('dashboard')`. The app already stores the last administrative location for refresh and Undo. Reuse that state in both toggles, retain a safe route and active shortcut across view changes, and fall back to the Pages list for a removed page or Dashboard for a fresh workspace.

- Capture native navigation before opening the customer frame and preserve the destination in the per-copy tab state. Cover editor routes, the seasonal chooser, Specials and the other workspace tools. Strip one-time form parameters and reject external or action routes.
- Verify Preview → WordPress on desktop and phone, repeated toggles, and refresh while Preview is visible. Verify actual screen and active navigation state. Apply the evidence rule to the validate routine and record evidence and any gaps in each ticket.

## File-level plan

`BAG-145 Return to the last WordPress screen` owns the editor memory hunks in `playground/guide.mjs` and `workspace.mjs`, the focused navigation checks in `tools/editor-inspect.test.mjs` and `tools/refresh.test.mjs`, and the local evidence instructions. The shared Validate skill is maintained outside the repository.

## Verification

- On desktop, WordPress returned from Preview to the seasonal chooser with its sidebar entry active. After opening Fall in Gutenberg, switching to Preview and reloading, WordPress reopened the same Fall page editor and retained the Seasonal templates selection. The native editor and customer screenshots show the result of those switches.
- At 390 × 844, the phone header toggled from Manage Specials to Preview and back to the Specials list. In Scratch, the same toggle reopened the Restaurant starter kit and displayed its existing Catering and Christmas edit links. The actual Visit shortcut opened Visit in Elementor, and switching to Preview selected **Visit** with the same page heading.
- The focused tests passed for restoring the per-copy WordPress destination from a Preview refresh, stripping temporary form parameters, and rejecting external and non-editor paths. The Validate skill now requires observed evidence tied to each material claim, temporary evidence cleanup by default, and a cleanup reminder when retained evidence is requested.
