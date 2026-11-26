# BAG-139 Remember the Undo confirmation preference

## Plan

Add a native checkbox with a full-width label to the existing Undo dialog. Use Bagged’s cream surfaces, primary blue, and visible keyboard focus. Leave the checkbox unchecked until the guest selects it.

Save the browser preference only when the guest confirms **Undo change** with the box checked. **Keep editing** and Escape leave the preference alone. A later Undo goes through the same restore routine directly. If browser storage is unavailable, the dialog remains the default and the confirmed Undo still works. Keep the preference separate from the two-hour WordPress copy and its Undo history.

## Acceptance

- A first Undo displays the dialog. Cancelling with the checkbox selected leaves it unchecked when reopened.
- A checked, confirmed Undo restores the previous saved version. A later Undo skips the confirmation, including after refreshing the workspace.
- The checkbox fits a phone viewport and can be changed with the keyboard. Existing pending-edit, restore, and error safeguards continue to apply.

## File-level commit plan

`BAG-139 Remember Undo confirmation preference` covers `playground/index.html`, `playground/guide.css`, `playground/guide.mjs`, the focused regression in `tools/editor-autosave.test.mjs`, and the related workflow, checklist, and ticket docs.

## Verification

All 52 Node tests passed, including blocked storage and cancellation. In the Codex browser, Space selected the checkbox, **Keep editing** left it unchecked on reopen, and the selected row fit the dialog at 390 px with a 44 px tap target. A checked, confirmed Undo restored the Bakery price to US$8.50. After another saved edit and a refresh, Undo skipped the dialog, restored US$8.50 again, and kept Menu selected.

Release `e0eec109ba82e0cd` passed the packaged HTTP checks and is running at the existing [QA URL](http://localhost:47445/demo/). The disposable browser fixture was stopped after verification.
