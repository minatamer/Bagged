# BAG-077 Remove the hero video pause overlay

Remove the floating play and pause control from the landing’s demo film. Verify that the clean corner renders at desktop and phone widths and that the muted film loops in view. Retain visibility-based playback and the poster fallback.

## File-level plan

- `landing/index.html` removes the button. `landing/landing.css` removes its styling. `landing/landing.mjs` retains automatic playback and error handling.
- `tools/verify.mjs` checks that the release has the looping video and no overlay.
- Stage this ticket and the entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md` as `BAG-077 Remove the hero video pause overlay`.

## Local evidence

Verified the released landing at 1366×768 and 390×844 in Codex’s browser. The film played with a clear corner at both sizes. On phone, playback wrapped from 10.92 to 0.16 seconds, paused when scrolled offscreen, and resumed on return. Release `226ca30e8695b78f` passed the route verifier, including the new markup check.
