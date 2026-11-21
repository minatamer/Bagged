# BAG-014 Put a real guided WordPress workspace behind the main CTA

Read the [redesign brief](../REDESIGN.md) and [research](../REDESIGN_RESEARCH.md) for the product context.

## Dependencies

BAG-008; BAG-009 integration

## Implementation

Give the dashboard meaningful actions before startup, clear boot stages, task navigation and an obvious route from editing to the customer view. Reuse verified Start, cancel, reset and hosted fallback.

## File-level staging plan

playground/index.html, playground/guide.css, playground/guide.mjs

Use a BAG-014-prefixed commit after validation. List any additional exact files and why they belong to this ticket before staging.

## Acceptance

Phone and desktop can start and use the first guided edit. Native page opens its relevant screen. Pending, cancel, failed, retry, preview and reset states are visibly distinct.

## Status

Implemented. The dashboard offers mobile guided edits, progress/cancel, native shortcuts, customer preview widths and reset. The first real edit was completed at a narrow phone width. [Evidence](../validation/BAG-018.md)
