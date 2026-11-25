# BAG-105 Verify Undo across native autosave and publish

Two disposable Bakery checks exposed a mismatch after Bagged Undo. Undo of a pasted upload left its Media Library attachment present and disabled further Undo. Undo of a published Elementor Heading tag restored H1 in customer Preview but the native control reopened at H2 with Publish available. Regular image placement and its rollback still worked.

## Plan

1. Compare immediate native publish with a distinct autosave-before-publish sequence. Record the thumbnail or native field, the customer result, when the browser checkpoint settles, and what one visible Undo restores. For the upload comparison, verify the seeded Media Library and an initial checkpoint before adding the image.
2. Trace the previous saved state from the browser checkpoint through the reopened WordPress runtime. Confirm whether the difference comes from a genuine earlier native draft, checkpoint creation, or import into the restored runtime. Preserve native draft recovery and the separation between draft and published content.
3. If the controlled scenarios confirm a product defect, make a focused fix. Verify it in the Codex in-app browser through Preview, save, reopen and visible Undo. Keep separately saved edits independently reversible.

## Reproduction evidence

- Fresh upload copy: Media Library started with 12 seeded images and a completed browser save. The PNG paste in an empty WordPress draft generated a real upload URL. Native editor Undo removed the inserted draft block. After the browser checkpoint settled, visible Bagged Undo reported success, but Media Library still contained 13 attachments including the new PNG. Bagged disabled further Undo. This run invoked Bagged Undo before reopening the browser tab.
- Delayed Elementor publish: HTML tag H1 changed to H2. After visible Undo, the customer page restored H1, while Inspect reopened the native field at H2 and Elementor still offered Publish.
- Immediate Elementor publish: the Visit heading Blend Mode changed to Multiply and was published in the same interaction. Customer Preview showed Multiply. Visible Undo restored Normal in both the storefront and the native Elementor control.

Screenshots are in `.local/editor-native-ui/follow-up/` under the `104-01`, `104-02` and `105` prefixes.

## File-level commit plan

`BAG-105 Record the native Undo checkpoint mismatch` owns this ticket and its rows in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`. Record the specific source files and tests before staging any implementation fix.
