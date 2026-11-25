# BAG-124 Make editing and preview reachable on phones and tablets

## Audit

At 390 px, Full, Tablet, and Phone each rendered an identical 390 px iframe. Switching between Preview and WordPress requires opening the drawer on a phone. At 740 × 360, the drawer left only 28 px for the actual shortcuts because the view switch and copy controls stayed pinned. At 1024 × 768, the permanent sidebar took 216 px from the native editor and preview.

## Plan and acceptance

- Use a drawer through landscape tablet width. Add a compact top-bar action for switching between WordPress and Preview with the same underlying actions and pending-edit safeguards as the sidebar. Keep the full sidebar and tour links accessible. At short landscape heights, let the entire drawer scroll so the shortcuts and copy actions remain reachable.
- Offer a preview size only when it is narrower than the available canvas. Collapse the size group when Full is the only distinct choice. Let rotation fall back to Full if necessary and restore the visitor's selected size when space returns. Keep native WordPress full width.
- Fit the published-page picker and Preview/Inspect switch on one row on narrow phones. Give the draft indicator space to wrap onto a dedicated row when needed. Leave clearance for focus rings at 320 px.
- Check 390 px phone, 740 × 360 landscape, 768 px portrait tablet, 1024 px landscape tablet, and the desktop sidebar. Verify both view transitions, drawer navigation, different preview widths, and keyboard access.

## File-level commit plan

`BAG-124 Improve the compact WordPress workspace` owns `playground/index.html`, the workspace and preview rules in `playground/guide.css`, the view and sizing behavior in `playground/guide.mjs`, and this ticket and its index and plan entries.

## Verification

- At 390 px, opened WordPress and returned to Preview with the compact header actions, including keyboard activation. The canvas was 390 px and the size group was hidden because Full was the only distinct size.
- At 768 px, Preview offered Full and Phone. At 1024 px, the full canvas increased from 808 to 1024 px. Tablet selected a 768 px frame. Rotating to a phone fell back to Full, and returning to 1024 px restored the Tablet selection. The desktop sidebar and full mode controls remained usable.
- At 740 × 360, the drawer scrollport held 1140 px of content, including 869 px of shortcuts, in a 299 px visible area. The screenshot showed several visible shortcuts in place of the previous 28 px strip. Escape closed the drawer and returned focus to its toggle.
- Ran the first two steps of the Scratch tour and opened its blank preview. At 390 and 320 px, the published page picker and Preview/Inspect controls shared the same row with a 65 px toolbar. Final 320 px screenshot confirmed a 12 px right inset for the header actions and fully visible keyboard focus. The migration and handoff dialogs opened and fit their tested phone layouts.
- The eight focused editor navigation and Inspect tests and final packaged release `4c8f5369bf75949c` passed.
