# BAG-076 Add a brief breeze to the landing cloth

Give the woven tablecloth a moment of motion as the landing opens. A shallow diagonal highlight and its neighboring soft shadow should read as a small fold passing through the cloth.

## Design and plan

Keep the shared texture anchored. Place one lighting layer behind the landing hero content and clip it to the hero. Use transform and opacity keyframes, with a soft vertical fade so the light fades into the canvas at the section edges. Each 14-second cycle gives the fold 4.2 seconds to travel and 9.8 seconds to rest completely invisible before the next sweep.

Check the beginning, middle, rest and restart with the real hero, video and controls in the viewport. Verify the fold has a visible direction on phone and desktop without shifting text, moving the cloth pattern or covering click and keyboard targets.

## File-level plan

- `landing/landing.css` owns the hero-only background layer and its keyframes.
- This ticket, `docs/tickets/README.md`, and `docs/tickets/COMMIT_PLAN.md` record the planned commit `BAG-076 Animate a brief breeze across the landing cloth`.

## Local evidence

On the original pass at 1366×768 and 390×844, the highlight moved left to right and returned to zero opacity. The headline kept the same size throughout and the breeze left its position steady after the existing hero entry finished. The landing had no horizontal overflow during the motion. Checked live navigation and keyboard focus with the layer present.

Verified two consecutive sweeps at both widths in release `4d95d40550eb2902`. Saw the fold moving by 1.3 seconds and again at 15.5 seconds. At 5.4, 9.7, and 13.5 seconds, the fold stayed offscreen at zero opacity. The title bounds stayed stable at all sampled times, and the layer continued to ignore pointer events.
