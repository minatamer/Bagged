# BAG-090 Introduce Ask Bagged and simplify chat shortcuts

Introduce Ask Bagged in both starter tours and make its first chat shortcut answer “What can you do for me?” Leave as much of the panel as possible for the conversation.

## Plan

1. Spotlight the Ask Bagged launcher on both tours. On phones, close the navigation drawer for that step so the launcher is visible.
2. Give the capability question a short bulleted answer with starter-specific prompts. Explain the supported WordPress edits, guidance, launch review, and the visitor’s approval step. Keep the introduction local so it can answer without sending WordPress fields or spending a model request.
3. Keep the initial shortcuts in the welcome card and put later suggestions in small buttons above the composer. Hold those suggestions during an in-flight request or edit review. Remove the inline provider note and use the existing primary blue for the assistant mark’s background.
4. Verify the capability reply, shortcut lifecycle, both tour sequences, and packaged workspace markup.

## File-level commit plan

`BAG-090 Introduce Ask Bagged and simplify chat shortcuts` owns the chat markup in `playground/index.html`, the capability reply and shortcut state in `playground/assistant.mjs`, the component styling in `playground/assistant.css`, the shared tour step and navigation wiring in `playground/workspace-tour.mjs` and `playground/guide.mjs`, the workspace checks in `tools/verify.mjs`, and this ticket and its index entries.

## Local evidence

A simulated DOM run exercised both starter tours, their assistant spotlight and back/next navigation, the clicked and typed capability questions, starter-specific follow-ups, pending and approval states, and the launch check with the editing provider offline. The capability reply made no model call, WordPress field read, launch request or write. Applied test edits still went through the existing approval flow.

All 17 focused tests, Node syntax checks and `git diff --check` passed. Release `0cebdccafbb5093a` built successfully and served the current chat markup, stylesheet and tour module on both starter routes. The complete release verifier stopped on the pending menu stylesheet’s motion rule. The chat and tour interactions were exercised in the simulated DOM rather than a live browser.
