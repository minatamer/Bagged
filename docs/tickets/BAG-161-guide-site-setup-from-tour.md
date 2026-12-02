# BAG-161 — Start guided site setup from the workspace tour

- **Status** Implemented and locally verified with fixtures and live Codex in the in-app browser. Physical touch and native nested input remain in owner acceptance. See [Scratch](BAG-165-qa-scratch-to-bakery-with-assistant.md) and [Bakery](BAG-172-qa-adapt-the-sample-bakery-with-assistant.md).
- **Builds on** [BAG-152 assistant onboarding](BAG-152-assistant-starter-onboarding.md), [BAG-153 assistant editor parity](BAG-153-verify-assistant-editor-parity.md), and [BAG-160 owner acceptance](BAG-160-run-complete-owner-acceptance.md).

## User flow

1. At **Keep your work**, explain that Bagged saves supported edits automatically as they settle, and **Save** manually saves the current copy to this browser so the owner can resume it later.
2. **Next** opens a centered final card with a dimmed background and no spotlight or selected editor control. Scratch introduces the business name, logo, and browser-tab icon. Bakery invites the owner to adapt the example with their brand, menu, photos, and other business details.
3. **Finish tour** closes the tour and opens Ask Bagged with the corresponding visible request already sent. Scratch sends **Help me set up my new website step by step.** Bakery sends **Help me make this Bakery website my own step by step.** The initial guidance works without a provider call. **Back** returns to the Save explanation. **Skip tour** and Escape dismiss without sending. Completing Replay Tour can start the guidance if it was skipped or return to the existing conversation.
4. Guide Scratch from identity through core pages, content, publishing, the homepage, navigation, and review. Guide Bakery through adapting existing content and design. **Next step** advances the guide, and typing **Next step** or **Skip this step** also works. Offer extra pages and seasonal campaigns after the essentials or when asked. Keep editor questions and supported edits available throughout. Show the exact WordPress or Elementor control when the owner wants to do it, and use the existing review and Apply for supported changes.

## Implementation and checks

- Update the overview tour and its existing styles in `playground/workspace-tour.mjs` and `playground/guide.css`. Wire the finish action to the current copy in `playground/guide.mjs`.
- Add the known starter requests and guided conversation to Ask Bagged. Reuse its editor destinations, state readback, provider and review boundaries. Do not guess names, prices, hours, addresses, or assets. Keep WordPress unchanged until the owner approves an exact review.
- Validate both branches in the Codex browser on the default port, including the Save copy, centered ending, focus, Back, Skip, Escape, and repeated finish. Check compact layout, no initial provider request, and a representative review or native handoff. Leave live-provider and device results pending until observed.
- Add the checks to the owner walkthrough and document the tested build, states, and any gaps here. Keep existing edits outside this ticket separate.

## Validation evidence

Tested build `aa7bf077b0783c94` in the Codex browser at `127.0.0.1:46235`, with fixture admission and assistant responses.

| Check | Observed result |
| --- | --- |
| Scratch overview on a resumed copy at 1280 × 720 | **Keep your work** was step 8 of 9 and explained autosave and manual Save. **Next** opened the center of the viewport with the outline hidden. **Back** returned to Save. **Finish tour** added one Scratch prompt and focused the Ask Bagged heading. |
| Scratch assistant and editor handoff | Typing **Next step** opened the logo and browser icon advice. **Open Site Identity** reached the real Customizer and showed **Select logo**. The saved Scratch copy remained in place. |
| First Bakery overview at 375 × 667 and 768 × 1024 | The final card fit and stayed centered with the outline hidden at both sizes. Enter on **Finish tour** opened the correct request and focused the chat heading at phone width. **Skip tour** and Escape during separate replays left chat closed. Completing another replay returned to the existing guide with exactly one original request. |
| Bakery follow-through | Advanced through all six guide steps. **Optional extras** offered seasonal and page templates. A fixture request proposed Editorial layout and a Country Sourdough change from US$8.50 to US$9.25. **Apply 2 changes** produced the save receipt, and customer Menu showed US$9.25. The temporary Bakery copy did not replace the saved Scratch copy. |
| Local interaction and regressions | A local interaction harness covered both entry messages, offline progression and native shortcuts, reset, draft and review preservation, and review-before-apply. The assistant, settings, media, and editor autosave regression tests passed. |

Fresh Scratch admission with live Turnstile, free-form interpretation with the configured live provider, and physical touch remain owner checks. The first Scratch browser check used **Replay Tour** to preserve the existing copy. Normal local Codex mode was restored on the default port after the fixture pass.
