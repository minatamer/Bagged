# BAG-067 Keep conflicting location hours out of migration drafts

**Reproduction** · In the isolated Scratch demo, import the public Tartine Bakery homepage. The review lists `MON 7:30am – 6pm` and `MON 8am – 4pm` under the same checked Visit option. Applying would write an unlabeled, conflicting schedule into one WordPress draft.

**Plan** · Keep the first capture’s useful homepage, menu and screenshot. Check the full bounded set of hours before trimming the displayed list. Treat equivalent weekday ranges and time formats as the same schedule. When overlapping days conflict or the structured restaurant records identify multiple addresses, leave Visit out of the selection and explain how to bring in the right location. Keep the existing reviewed draft and Undo flow for the other sections.

The regression fixture also reproduced hours leaking into the homepage name when the source omitted its document title. Use the visible heading for that fallback so withheld visit details stay out of the homepage draft.

**Acceptance** · Reproduce the conflict in a focused fixture, including a later conflicting row. Check that equivalent repeated hours and a single location still work. Capture the original public page without a model call, confirm the warning and available sections, create the reviewed draft, then check Preview and Undo. Resume live Codex testing after validation.

## File-level commit plan

`BAG-067 Skip ambiguous hours during restaurant migration` owns the extraction and fixtures in `tools/migration-capture.mjs` and `tools/migration-capture.test.mjs`, the review warning in `playground/migration.mjs` and the migration markup in `playground/index.html`, and this ticket with its index and plan entries.

## Local evidence

- Ten focused Node tests passed. Regression coverage includes equivalent weekday ranges and clocks, conflicts found after the display limit, multiple structured addresses, and a source with no title element.
- Repeated the Tartine capture at 390 px. The two-page capture still rendered a 1000×537 screenshot. The review explained why Visit was left out, created exactly one private homepage draft, and showed the captured introduction in Preview. Undo removed that draft and kept the existing Christmas draft.
- Release `31d51876e54d1571` passed the route and package verifier. The migration regression ran with the local fixture and used no model calls.
