# BAG-057 Show the Bakery editing workflow in the landing hero

## Research and production guide

- **Lead with the customer outcome.** ClipBuilder’s product film uses real captures, a shared camera, and an opening still that matches the live player. Its walkthrough has eleven beats at about 36 seconds. Bagged’s smaller hero can get to the product faster with the Bakery already visible, a short sequence of edits, and the finished storefront as the payoff. Local references are ClipBuilder’s `product-film/film-timeline.ts`, `film-camera.ts`, and `product-film-hero.tsx`.
- **Use a motivated close-up.** Show one control at a time at a size that reads on a phone. Move the pointer once, pace the click, and show the effect in the adjacent preview. Keep the same anchor between related shots. Practitioner comments recommend click-led zoom with easing, clean source captures, and trimming empty screen time. They are craft feedback rather than conversion evidence. [Reddit SaaS recording discussion](https://www.reddit.com/r/SaaS/comments/1irmykp/how_do_you_guys_create_those_good_product_demo/) · [Reddit MotionDesign critique](https://www.reddit.com/r/MotionDesign/comments/1ojs6ig/i_animated_a_saas_product_demo_focusing_on/)
- **Cut from action to result.** A legible workflow carries more information than a busy cursor or a tilted dashboard. Let small text hold still while the bigger shapes settle. Use a short ease-out for entrances and one directional move between related views. The software and result should be recognizable at every stop. [Reddit SaaS comparison](https://www.reddit.com/r/SaaS/comments/1s8t9co/how_do_you_showcase_your_saas_scrappy_demo_video/) · [Google Design on meaningful motion](https://design.google/library/making-motion-meaningful) · [Adobe on easing in motion graphics](https://www.adobe.com/learn/after-effects/web/create-fluid-text-animations)
- **Shoot for the smallest final frame.** Crop to actual controls and working output, keep text large and separate from the photo, and check the muted cut at normal speed. Compose the first and last frames together so the loop has no black frame or jump. Keep on-film text brief and the landing CTAs outside the player.
- **Ship the film as native media.** Use a matching poster, silent inline playback, and an explicit Pause/Play button. Pause offscreen, keep the fallback useful when autoplay fails, and limit the transfer. [web.dev video performance](https://web.dev/learn/performance/video-performance) · [W3C Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)

## Storyboard and implementation plan

1. **Open on the Bakery.** Use the real storefront as the opening image. Move into the Bagged and WordPress controls immediately.
2. **Change the look.** Use the real Storefront design panel to show a layout change, then the palette and font pairing changing the page.
3. **Swap the photo.** Use the real Elementor image controls and a Bakery photo from the demo library. Show the replacement in context.
4. **Change the price.** Use the real Bakery Menu editor and show the published USD price in its menu row.
5. **Close on the storefront.** Resolve back onto the opening composition using a matched camera move. Aim for about 11 seconds at 30 fps, with edge-to-edge artwork in the existing rounded hero card (about 1.37:1).
6. Capture on an isolated local demo with the Codex browser. Build and review the cut with the real product footage, so the visual does not imply one combined editor screen where the app uses different native WordPress screens. Encode a silent MP4 with a matching poster. Preserve the hero copy, both action links, and the feature section.
7. Verify actual browser playback at laptop and phone sizes, painted bounds, pause and resume, offscreen behavior, first/last frames, fallback and packaged media delivery. Keep the shipped clip below 2.5 MiB.

## File-level commit plan

`BAG-057 Show the Bakery workflow in the landing hero` owns the hero markup, styles and playback in `landing/index.html`, `landing/landing.css`, and `landing/landing.mjs`; the film, poster and capture inputs under `landing/`; `tools/render-hero.py`; product media delivery and checks in `tools/release-inputs.mjs`, `tools/serve.mjs`, and `tools/verify.mjs`; and this ticket and its index and commit-plan entries.

## Capture and render notes

The capture inputs in `landing/film-src/` come from the Codex browser in an isolated seeded Bakery at 1400 × 1000. The edit sequence used WordPress’s Counter and Editorial layouts, Ink & butter palette, Modern sans pairing, and Elementor’s native Media picker and Menu text editor. The final menu screenshot shows the published Country Sourdough price at US$9.50. The customer preview and editor captures remain separate when cut together.

To regenerate the media, use Pillow 11.3.0 and `imageio-ffmpeg` 0.6.0. Run `python tools/render-hero.py` from the repository root, then run `node tools/package.mjs`. The renderer reads the versioned captures and the existing Bagged typefaces. It writes the MP4 and its first-frame poster without adding a video dependency to the shipped app.

## Local evidence

- Release `ab611cf7e6f268d0` carries a 1200 × 876, 30 fps, 11.2-second silent H.264 film of 1,194,682 bytes and a matching poster. The source boundary frames were pixel-identical. The mean decoded seam error was one code value in each RGB channel.
- Codex browser playback crossed the loop from 11.09 seconds back to 0.10 seconds. Keyboard pause and play worked, leaving the hero paused playback, and a visitor’s manual pause survived scrolling away and back. The poster loaded throughout the desktop, tablet, and phone checks.
- The film filled the existing card at 1366, 768, 390, and 320 px. The 1366 px hero card measured 670 × 489 px. Each media rectangle reached the inner border without horizontal overflow. Native inline playback remained enabled at phone widths.
- `node tools/verify.mjs` passed for 111 packaged files, including the film media type, video CSP, byte ranges, both starters, public routes and 404 behavior.
