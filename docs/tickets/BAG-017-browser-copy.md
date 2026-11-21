# BAG-017 Save and resume a WordPress copy in this browser

Read the [redesign brief](../REDESIGN.md) and [research](../REDESIGN_RESEARCH.md) for the product context.

## Dependencies

BAG-015, BAG-016

## Implementation

Investigate the pinned Playground snapshot API for a bounded one-copy first-party IndexedDB archive. Confirm release compatibility, native URL remapping, reset and quota/error behavior. Preserve the previous copy if a replacement save fails.

## File-level staging plan

playground/storage.mjs, playground/workspace.mjs, playground/guide.mjs, playground/index.html, playground/guide.css

Use a BAG-017-prefixed commit after validation. List any additional exact files and why they belong to this ticket before staging.

## Acceptance

Save, reload and resume the copy with changed text and a custom image. Reset clears it. Another browser context shows the seed. A storage failure leaves the running site usable.

## Status

Implemented. Saved an edited price and image, reopened the demo in another tab and resumed. The image decoded in the new scope and the native admin opened without a login prompt. Reset cleared the test copy. [Evidence](../validation/BAG-018.md)
