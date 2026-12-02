# BAG-152 — Guide owners from the tour into their first site edits

- **Status** Implemented with browser evidence for both first-run handoffs, the Bakery mixed edit and Scratch setup through reviewed publishing, homepage assignment, and header navigation. Interruption, responsive and authorized live-provider checks are in [BAG-160](BAG-160-run-complete-owner-acceptance.md#5-ask-bagged-and-the-first-editing-session). [Evidence](../validation/BAG-153-assistant-parity.md)
- **Depends on** [BAG-059](BAG-059-wordpress-editing-assistant.md), [BAG-063](BAG-063-seasonal-restaurant-campaigns.md), [BAG-151](BAG-151-guide-workspace-sidebar-in-native-editors.md)
- **Paired acceptance** [BAG-153](BAG-153-verify-assistant-editor-parity.md) proves the editing operations this flow offers.

## Tour handoff for both starters

The follow-up behavior for the overview finale and its sent setup request is specified in [BAG-161](BAG-161-guide-site-setup-from-tour.md).

- On **Done** in either first-run workspace tour, open **Ask Bagged** after the tour closes. The first chat message comes from the assistant, introduces what it can help with in this copy, and offers a few relevant shortcuts above the composer. Keep the intro immediate and starter-aware. Opening the panel creates no user message, provider request, or WordPress edit.
- Keep the assistant friendly, informal, and concise in its shared system instructions for local Codex and OpenAI. Use the same voice when clarifying, reporting a failure, summarizing applied work, or suggesting the next step. The launch-review instructions keep their existing data scope.
- Distinguish completion, Skip, Escape, replay, and teardown. Auto-open once after deliberate completion of the first-run overview. Respect dismissal and keep manual access available. Refresh, resume, replay, and contextual editor tours do not start a second intro. Minimizing and reopening chat in the current workspace preserves the conversation and draft. Make the panel, focus handoff, and minimized state work on desktop, tablet, and phone without opening the phone keyboard automatically.

## Starter experience

### Bakery

Begin from the working Bakery template. Ask what the owner would like to make their own and offer choices such as **Make it my brand**, **Update the food menu**, and **Plan a seasonal page**. Guide them through the business name, logo, colors, fonts, photos, menu copy and prices, or an optional campaign as relevant. Offer the next useful step based on what they selected, applied, or skipped and what is already in WordPress. Keep unrelated recommendations out of the way.

### Scratch

Start with a question the owner can answer naturally, such as “What are you opening?” For “I’m building a site for my Italian restaurant Pastini,” let Ask Bagged propose a reviewed site name and a small set of editable pages from meaningful templates. Offer **Draft my site**, **Add my logo**, or **Start with the menu** as appropriate for the current setup. Use the owner’s name and cuisine in clearly labeled draft copy. Ask for real dishes, prices, hours, location, and original photos when those are needed. Missing facts stay as editable prompts.

Build in short, reviewable steps. Start with proposed identity, then let the owner pick pages such as Home, Menu, Visit, and About. Re-read WordPress after creating drafts, link to the newly created native controls, and offer to help fill in the menu. When the owner has supplied an image, offer to use it as the logo. Otherwise, point to the exact upload or picker and explain what to do with the in-editor tour from BAG-151. Offer publishing, setting the homepage, and adding header links once their prerequisites are met. Seasonal pages, extra sections, and design changes remain optional.

## Execution

1. Add explicit overview-tour exit reasons and an assistant handoff tied to the active copy. Reuse the existing chat launcher, focus behavior, motion and message history. Create a first-message path separate from the existing **What can you do for me?** input shortcut.
2. Replace fixed setup shortcuts with a small set of actions driven by the current starter, WordPress state, and recent choices. Actions can start a review, ask for missing information, or open an exact native control and its contextual tour. A suggestion never writes or publishes by itself.
3. Keep the existing review, Apply, autosave, Preview and Undo boundaries. Check for pending native work before applying and re-read WordPress after structural changes. If AI editing is unavailable, give an honest greeting and show the working native shortcuts. Closing chat or declining help leaves a usable workspace.
4. Validate both complete flows and their interruption paths with actual Codex in-app browser screenshots, native readback and preview. Run the no-cost fixture first, then a small live conversation per configured provider within existing usage authorization. Record which provider actually ran.

## Acceptance evidence

- For each starter, capture the end of the initial tour, the first assistant message, and the first relevant shortcuts. Check desktop, tablet and phone for panel placement, focus, no auto keyboard, and easy minimize. Test Skip, Escape, replay, refresh, existing chat and assistant-unavailable behavior.
- In Bakery, use one branding or menu edit and skip a suggestion. Capture the reviewed edit, exact editor or resulting preview, and a relevant next suggestion. Confirm the skipped suggestion does not immediately reappear.
- In a disposable Scratch copy, send the Pastini brief from chat. Show the options, reviewed identity and meaningful drafts, the result in WordPress, the logo upload or selection handoff, and exact menu editing guidance. Continue through customer Preview and a refresh. Exercise explicit publish, homepage and header navigation when eligible, plus Undo at an appropriate edit boundary. Check that optional features can be skipped and that the assistant never invents business facts.

## File-level plan

- `BAG-152 Guide both starters from the tour into Ask Bagged` owns tour completion and workspace state in `playground/workspace-tour.mjs` and `playground/guide.mjs`, greeting and shortcuts in `playground/assistant.mjs`, `playground/index.html` and `playground/assistant.css`, and shared response instructions in `tools/assistant.mjs`. Include the reviewed Home starter and deterministic onboarding conversations in `tools/workspace-assistant.php`, `tools/assistant-provider.mjs` and `tools/assistant.test.mjs`.
- Stage focused assistant tests and the Codex browser evidence record, the local workflow note, this ticket and its queue status. Keep new parity operations under BAG-153.
