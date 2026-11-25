# BAG-109 Keep an undone Elementor edit from returning on the next publish

In the packaged Bakery demo, WordPress published 1.5 px of letter spacing for the Visit heading. Bagged Undo returned customer Preview to its original spacing of approximately −2.27 px. A later publish of the heading's text shadow applied the requested shadow and brought back 1.5 px of letter spacing.

Undo of the shadow restored the published heading to −2.27 px with no shadow. Inspect then reopened the exact Elementor Heading and its native Letter Spacing field still contained `1.5`. Elementor loads its native autosave in the editor when one exists. Bagged restores a WordPress checkpoint that can include both the older published document and a newer native autosave.

## Evidence

- `104-28-heading-letter-spacing-after.jpg` and `104-28-heading-letter-spacing-undo.jpg` show the published spacing edit and the customer restore.
- `104-35-heading-text-shadow-before.jpg`, `104-35-heading-text-shadow-after.jpg` and `104-35-heading-text-shadow-undo.jpg` cover the later edit. The rendered stylesheet computed 1.5 px with the new shadow, followed by −2.27 px with no shadow after Undo.
- `109-01-native-spacing-after-undo.jpg` shows the retained value in the reopened native Elementor editor. Screenshots are in `.local/editor-native-ui/follow-up/`.
- A separate Home copy reproduced the draft mismatch. Undo restored the visible image to 580.64 px and its original 50% 62% position. Inspect reopened the image with 320 px and Top Left retained in the native controls. See `104-33-elementor-image-position-undo.jpg` and `109-02-native-image-after-undo.jpg`.

## Isolated WordPress trace

In packaged release `5e15355a0a5ee189`, Elementor's native autosave request left the published Visit document (post 7) intact and stored the altered widget data under its native autosave (revision 34). The editor resolved to revision 34. Publishing the same change copied the exact widget data to post 7, removed revision 34, and switched the editor back to post 7. The title, generated content and page settings were identical across those requests.

The affected checkpoint restores the state before Elementor consumed the autosave. A repair can use the matching autosave and published data to identify that promotion. It must verify that the older checkpoint can be skipped without also skipping an independent save.

## Plan

1. Reproduce with a clean Bakery copy. Capture the published document and its native autosave separately before Publish, after Publish, and after Undo. Confirm which saved version Undo selected and compare independent manual draft saves, automatic drafts and unrelated edits on another page.
2. Choose the smallest change that makes the next native edit start from the intended restored state. Retain genuine earlier drafts and unrelated saved edits. Preserve existing stored copies and keep their expiry and history limits.
3. Re-run publish → Undo → reopen the same Elementor field → publish a different change → Undo. Verify that the original field stays reverted in customer Preview and in the editor. Also verify a separate native draft still survives reopening and unrelated Undo.

## File-level commit plan

`BAG-109 Record the restored Elementor draft mismatch` owns this reproduction and the matching rows in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`. Add the implementation file list after tracing the checkpoint boundary.

`BAG-109 Verify Elementor autosave promotion` owns the isolated WordPress trace in this ticket. The diagnostic copy is local.
