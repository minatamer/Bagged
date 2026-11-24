# BAG-066 Use a shared linen background

Replace the pink grid beside the landing hero video with a low-contrast, oat-colored linen check. Layer the check once behind the landing header, hero, starter chooser and footer so the pattern stays aligned. Keep the blue feature section as the existing visual break.

Reuse the same CSS pattern on Bagged’s light workspace surfaces, including the starter, navigation, preview controls and assistant. Use it on the Bagged edit card on the public sample. WordPress and Elementor own the storefront and editor surfaces. Make the pattern static and keep text, controls and focus states clear at desktop and phone widths.

## File-level plan

`BAG-066 Share a subtle linen background across Bagged` includes these files.

- `landing/linen.css` defines the shared pattern. `landing/index.html`, `landing/landing.css`, and `landing/product-sections.css` apply it to the product page. `landing/sample-editor-cta.css` applies it to the public sample’s edit card.
- `playground/index.html`, `playground/guide.css`, `playground/onboarding.css`, and `playground/assistant.css` load and use the pattern in the workspace shell, starter cards, and chat.
- `tools/release-inputs.mjs` packages the shared stylesheet. `tools/package.mjs` links it on the public Bakery pages.
- Stage this ticket with its entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.

## Acceptance checks

- Look at the top and bottom of the landing at desktop and phone widths. Confirm the header, hero, starter chooser and footer use one background and the blue section remains legible.
- Open the workspace on both widths and confirm the shared pattern on its light surfaces. Confirm the public sample’s edit card uses the same pattern alongside the native Bakery palette.
- Verify the shared stylesheet is packaged, served and used by the three product entry points.

## Local evidence

- Checked the landing at 1280×720 and 390×844 in Codex’s in-app browser. The final check is lighter than the first pass. The masthead, hero, starter chooser and footer show the same page canvas, with solid blue at the feature section. Keyboard focus stayed visible in the phone header and footer.
- Opened an isolated live Scratch workspace at both sizes. Saw the pattern around the preview controls, in Ask Bagged and on the mobile menu drawer. The public sample used the shared pattern on its edit card while the Bakery page kept its WordPress colors.
- Release `5467ace3c05c94c3` passed the existing package and route verifier, including the shared stylesheet and both WordPress starters.
- Rechecked release `5ce2af995139d9b8` in Codex’s in-app browser at 1280×720 and 390×844. Confirmed the same oat base and two pattern layers on both widths, continuous landing background through the footer, solid blue feature section, visible keyboard focus, and no horizontal overflow. Verified the sample Bakery edit card and followed it into a live Bakery workspace. The preview toolbar, desktop navigation, phone drawer, and opened chat showed the intended background while the Bakery retained its own colors. The release route verifier passed again.
