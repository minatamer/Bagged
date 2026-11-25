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

Elementor uses the native autosave route for both its timer and Save Draft on an already published page. Keep that revision recoverable while it is open. When the same revision is published, group the two browser checkpoints only if the preceding archive contains the same WordPress state apart from that revision. An explicit Bagged Save, a separate WordPress draft, or any other change in that checkpoint keeps its own Undo step.

## Plan

1. Reproduce with a clean Bakery copy. Capture the published document and its native autosave separately before Publish, after Publish, and after Undo. Confirm which saved version Undo selected and compare independent manual draft saves, automatic drafts and unrelated edits on another page.
2. Choose the smallest change that makes the next native edit start from the intended restored state. Retain genuine earlier drafts and unrelated saved edits. Preserve existing stored copies and keep their expiry and history limits.
3. Re-run publish → Undo → reopen the same Elementor field → publish a different change → Undo. Verify that the original field stays reverted in customer Preview and in the editor. Also verify a separate native draft still survives reopening and unrelated Undo.
4. Save a native Home image crop as an autosave, reload Bagged, publish the recovered draft and Undo it. Verify Preview and the reopened Elementor image both return to the original crop. Compare the fingerprints across Playground scopes while preserving distinct local destinations, external links, and independent edits.

## Verification

The ordinary WordPress change ID is unchanged. For Undo, the checkpoint additionally records a fingerprint of the site apart from eligible Elementor autosaves, and compares each draft's content with the published Elementor document. The isolated WordPress test found that the first Elementor autosave also writes `default` to the parent page's template metadata. The Undo fingerprint treats that row and the implicit default as equivalent. Custom templates remain part of the comparison.

In the Codex in-app browser, release `93ded33938d07dba` saved a separate WordPress page draft, then waited for Elementor to autosave the Visit heading's 1.5 px tracking before Publish. Customer Preview showed 1.5 px after Publish. One Bagged Undo restored −2.27 px, and Inspect reopened the exact native field with its original empty value. A new 3 px horizontal shadow rendered with the original spacing intact. Undo removed the shadow, and reopening the saved copy still showed the independent draft in Preview's page picker and the original Visit heading. See screenshots `109-10` through `109-17` in `.local/editor-native-ui/follow-up/`.

The browser storage harness verified normal history and Bakery-sized archives, plus six cases covering promotion, explicit saves, independent content, a second native draft, a different published value, and archives stored before this change. The isolated WordPress test verified the native autosave and Publish signatures against the pinned Elementor release. All 24 repository Node tests passed.

The Home image follow-up on `93ded33938d07dba` recovered the 320 px Top Left crop in Elementor after refreshing Bagged. Publish rendered it at 320 px and 0% 0%. Undo restored 580.64 px and 50% 62% in Preview but reopened Elementor with the 320 px control still set. See screenshots `109-18` through `109-23`.

The isolated archive-import trace showed why. Playground rewrote the Menu links in both Elementor's widget JSON and its generated HTML for the new site address. The published document matched the imported autosave, but the originally saved signature still used the old address. The Undo comparison now normalizes the current site's absolute and scope-relative URLs, including JSON-escaped paths. The full change ID still uses the original rows. The fingerprint check confirmed that the same content matches across scopes and that changing a local destination or an external link still produces a distinct Undo signature.

On a fresh copy of `6edb22a845feb732`, the unpublished crop reopened in Elementor after a full refresh. Native Publish produced the expected 320 px Top Left crop in Preview. One Bagged Undo restored the same image to 580.64 px and 50% 62%. Inspect reopened the native Image widget with Height empty, Object Position hidden, and Publish disabled. Screenshots `109-24` through `109-29` cover the original crop, autosave, refresh, Publish, Undo, and reopened native controls.

## File-level commit plan

`BAG-109 Record the restored Elementor draft mismatch` owns this reproduction and the matching rows in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`. Add the implementation file list after tracing the checkpoint boundary.

`BAG-109 Verify Elementor autosave promotion` owns the isolated WordPress trace in this ticket. The diagnostic copy is local.

`BAG-109 Group a promoted Elementor autosave with Publish` owns the WordPress checkpoint signatures in `tools/workspace.php`, capture and history in `playground/guide.mjs` and `playground/storage.mjs`, the browser storage regressions in `tools/editor-browser-storage.mjs`, `docs/LOCAL_WORKFLOW.md`, and this ticket's verification, index, and commit plan.
