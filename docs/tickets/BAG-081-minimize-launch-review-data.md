# BAG-081 Limit AI launch reviews to storefront evidence

Implements BAG-SEC-03 after the refreshed security review. Launch Check runs against published pages. Do not collect the WordPress edit catalog for it or forward earlier chat turns. Keep local findings, exact editing links and optional AI suggestions. Preserve the existing context used for ordinary editing requests.

## File-level plan

- `playground/assistant.mjs` uses only the current question and bounded scan evidence for launch reviews. The guide keeps local WordPress links to findings.
- `tools/assistant.mjs` strips edit fields, choices and history from launch requests at the server boundary and accepts only suggestions for them. Ordinary editing requests retain their existing validation.
- The assistant’s existing footer in `playground/assistant.mjs` and `docs/LOCAL_WORKFLOW.md` describe the information sent for each mode.
- `tools/assistant.test.mjs` verifies the provider receives no editing fields, choices or conversation on a launch review. Verify that provider recommendations still work and that unexpected edits or guide IDs are rejected. Run focused tests and the release verifier without paid calls.
- Stage this ticket, its queue and plan rows, `docs/WORDPRESS_DEMO.md` and the validation links in `docs/PORTFOLIO_HANDOFF.md` for the AFK selection, verification and handoff. Commit as `BAG-081 Keep private fields out of launch reviews`.

## Local evidence

- Verified that both the minimal launch request and the previous full request shape reach a mock OpenAI provider with only the current question and published review evidence. Draft data, media choices and chat history are absent. Writing and guide responses are rejected in this mode. Normal edit validation still receives the needed fields.
- On an isolated fixture service, verified a real local Start, a launch POST returning recommendations without edits, and an ordinary edit POST returning the expected USD price proposal. Stopped the fixture server afterward.
- All 17 focused tests passed. Syntax and Git whitespace checks passed. Release `ed54bbbec109d058` passed the route, origin, package and startup verifier across both starters and 122 files. No paid provider calls or new browser runs. Hosted release and owner review remain pending.
