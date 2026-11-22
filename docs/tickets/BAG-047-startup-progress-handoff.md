# BAG-047 Refine the WordPress startup progress

The setup count appeared as a loose caption beneath the bar. A full bar could also remain on screen while WordPress still had work to do before opening the workspace.

Keep a compact, readable count beside the progress bar while measured setup steps are in flight. Keep the row stable when the count appears. When the last measured step finishes, show **Opening your workspace** and use the indeterminate bar until the workspace is ready. Keep start, cancel, and retry behavior intact.

Check desktop and phone widths, the partial and final progress states, cancellation, and reopening. The native progress element should expose the full human-readable count during measured setup.

## File-level commit plan

`BAG-047 Refine WordPress startup progress` owns the loader markup in `playground/index.html`, styling in `playground/guide.css` and `playground/onboarding.css`, progress handoff in `playground/guide.mjs`, this ticket, the ticket index, and the commit plan.

## Local evidence

- The in-app browser showed the Bakery at 1280 pixels and Scratch at 320 pixels. The badge displayed real partial counts beside the track. The last measured step switched the heading to **Opening your workspace**, hid the badge, and restored the indeterminate animation. The track kept the same width across these states on each viewport. Both workspaces opened and the loader cleared.
- Cancel on the phone returned focus to **Start from scratch**. Starting again opened WordPress. Focused lifecycle checks also covered repeated step names, a ready signal without the final callback, and late callbacks after cancel.
- `node tools/package.mjs` and `node tools/verify.mjs` passed on release `72d2922d4405748b`.
