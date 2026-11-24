# BAG-068 Keep launch review evidence literal

**Reproduction** · The live Bakery launch check inspected six published pages and told the reviewer to remove a doubled period from Home’s browser title. The published title ends in one period. The scanner appended a second period to that title while assembling the model prompt.

**Plan** · Send page observations as bounded quoted records with the observed title, heading and visible link labels. Mark actionable findings separately. Tell the model to read title and heading wording from the quoted values. Make the deterministic provider distinguish actual findings from ordinary page observations too.

**Acceptance** · Verify the Bakery title keeps its exact punctuation, even with quoted or long evidence. Verify the local provider returns read-only suggestions in scans with and without findings. Run the Bakery launch flow with the local provider and verify the page count and response surface. No further paid call is needed to validate the corrected input.

## File-level commit plan

`BAG-068 Preserve exact launch review evidence` owns observation formatting in `playground/launch-check.mjs`, review assembly in `playground/assistant.mjs`, the review instruction in `tools/assistant.mjs`, the local provider in `tools/assistant-provider.mjs`, the regression in `tools/assistant.test.mjs`, and this ticket with its index and plan entries.

## Local evidence

- Confirmed the published Bakery Home `<title>` had one trailing period. The regression preserves the literal title at the provider interface, parses long quoted evidence, and checks the two fixture advice paths. All 12 focused tests passed.
- Release `ecfb34f1e01c1c38` passed the route and package verifier. The in-app Bakery fixture scanned six published pages and displayed a read-only recommendation with zero findings. The validation used no additional paid Codex turn.
