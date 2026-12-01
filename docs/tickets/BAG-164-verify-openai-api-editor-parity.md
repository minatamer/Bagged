# BAG-164 · Verify OpenAI API parity in Bagged

Verify the OpenAI provider used by the hosted profile against the editor behavior exercised with local Codex. Use the local app on port `46235`, real OpenAI responses and disposable data. [Assistant editing coverage](../validation/BAG-153-assistant-parity.md) and [owner prompts](../validation/BAG-160-ask-bagged-cases.md) define the comparison.

## Plan and acceptance

- Restart the default-port app in OpenAI mode with the existing local credentials. Check that the app has the intended live provider before submitting a request. Preserve local secrets and the owner's saved copy.
- Cover both provider entry points, editor intent and launch-review suggestions. Use a small number of bundled requests across Bakery and Scratch for distinct interpretation classes such as exact values, choice IDs, guiding without a write, native Elementor and block edits, and relationships between draft and published state. Inspect review, Apply, Preview and Undo where relevant.
- Check the provider-independent paths with existing offline tests and representative browser actions. Include starter guide handoff, deterministic shortcuts, upload, saved state and scope guardrails. Trace any other provider call site before running a paid request for it.
- Count provider-bound prompts. On a failed check, record the boundary and sanitized result, fix it, and validate the correction without billing before replaying the smallest paid case. Stop when each distinct contract has direct evidence and shared paths have mapped coverage.

## Checkpoint

The old local process tree was stopped and port `46235` verified free. The replacement returned HTTP 200 with OpenAI selected through launch-time environment overrides. Non-metered readiness found the local key configured. No paid request had been sent at this checkpoint.

## First paid finding and fix

The Bakery request combined Site name, Editorial homepage layout, Country Sourdough price and the main Home heading. OpenAI returned one valid price edit, omitted the other three, and asked for internal IDs. This review was never applied. A no-cost read through the real WordPress bridge showed the 235-field catalog had preserved the price and some hero style fields while omitting `site.title`, `design.layout`, and the hero text writer. The Editorial choice itself was present.

The field selector now reserves the small shared site and design catalog and favors intent terms, named phrases and the main heading over unrelated matches. The assistant contract explicitly calls for an empty review when a required target is unresolved and tells the assistant not to request internal IDs. A regression checks that the exact four targets are simultaneously available within the normal catalog limit.

After the rebuilt live catalog exposed all four targets, the exact replay returned all four correct edits. The edit receipt reported four saved and the WordPress customer view showed the new site name, layout class, main heading and menu price.

## Scratch setup finding and fix

The first Scratch setup request proposed the correct site name and starter templates. It proposed both the personalized and ordinary Home creation operations, which would have created two drafts. The review was never applied. The bulk setup request now offers one Home operation. An explicitly named Home draft uses the title-based operation. The server rejects any response containing both Home creators, and the new contract test covers both paths without paying for another request.

## Launch review finding and fix

The Bakery launch scan checked six of nine published routes and displayed its findings, but Bagged rejected the model's response at the interpretation boundary. The original response body was discarded, so the exact invalid response shape is unknown. Launch review now requests a reply-only schema, bounds advice in the display contract, and keeps its failure message tied to the completed scan. Offline coverage verifies the real Responses request format, short and long advice, refusal of edits or editing guides, and exclusion of draft fields, media and chat history.

## Paid request record

All eight requests used the locally configured `gpt-5-mini` provider from the real Ask Bagged UI. The tests used separate disposable Bakery and Scratch copies on the existing port and real local admission. No API keys, tokens or raw provider payloads were recorded.

| Request | Result |
| --- | --- |
| 1. Bakery site name, layout, price, and hero | Only price offered while three fields were missing. Left unapplied. |
| 2. Same Bakery request after the catalog fix | Four correct values offered and applied. Read back API Counter Bakery, Editorial layout, the Home H1 and US$9.25 in the real WordPress previews. One browser Undo restored the menu price to US$8.50. |
| 3. Scratch name and starter pages | Model proposed two Home operations. Left unapplied. |
| 4. Bakery launch review | Local scan completed. Provider suggestions failed the interpretation boundary. |
| 5. Same Scratch setup after the Home fix | Reviewed and saved API Pastini plus exactly one Home and the Menu, Visit, and About templates as drafts. The untouched public root still showed the blank-site preview. |
| 6. Bakery launch review after the reply-only fix | Scan counted six of nine published routes. OpenAI advice appeared in the Suggestions area without a review to apply. |
| 7. Bakery identity guidance | Site logo, browser icon and tagline cards appeared without a write. The icon card opened the actual Select Site Icon control. |
| 8. Scratch Gutenberg paragraph and publication | API selected the exact append field and existing Home draft's publish status, with the requested paragraph. Apply rejected both together under the pre-existing block-structure guard. The shared WordPress writer fix is checked separately using the same edit shape without another paid request. |

## Shared checks

- The Scratch tour opened the right guided conversation without an initial provider call. Reload restored the conversation. The launch check sends a bounded published-page report. Upload, native controls, import capture, review validation, and undo use shared code independently of the OpenAI versus Codex interpreter.
- The in-app file chooser stalled. Upload is covered by the existing offline media checks, including temporary staging and cleanup, with the live picker result unverified. The broader native catalog regression passed for both starters, including media replacement, block links and lists, Elementor settings, page hierarchy and saved-state restoration.
- The observed provider suggestions are advisory. The launch replay included a suggestion referring to an SEO plugin, whose availability was outside the scan. This run validates local parity for the exercised paths and makes no claim about a deployed Cloud Run revision.

## Scratch Apply read-back

The WordPress block guard now permits a publication status to accompany one structural edit. The writer always completes the content work before sending the status update. Separate competing structural edits still fail before WordPress changes.

Replayed the two reviewed edits without another model call in a disposable Scratch WordPress runtime from release `8e491da5dfa2f852`. The test intentionally submitted publication first. The saved order was append then publish, the page appeared as published, and anonymous HTML contained the original paragraph and the exact new `Walk-ins are welcome.` paragraph as separate WordPress blocks. The paired block-change rejection preserved the original fingerprint. `node tools/verify-editor.mjs scratch --assistant-append-publish` passed, along with 27 provider, media, settings and runtime tests.

The final package is running in OpenAI mode on `127.0.0.1:46235`. Startup used process-only mode overrides and the existing local credential file. Replacements stopped and released the previous listener before binding the same default port. All temporary frontend test hooks were removed before packaging.
