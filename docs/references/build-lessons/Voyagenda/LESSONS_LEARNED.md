# Merged portfolio lessons for Voyagenda

Prepared 6 November 2026 from existing lesson files, current design documentation and selected Roomedy/Choreograph implementation history.

This is one synthesized reference for the new travel PWA. It deliberately does not leave a collection of competing imported playbooks in the project folder. The [product brief](VOYAGENDA.md) owns the new product; this file explains the engineering and design decisions worth carrying forward.

**Current project identity:** Voyagenda (voyage + agenda), with **Voya** as the in-app AI travel copilot and **tryvoyagenda.com** as the chosen domain. These names were selected on 6 November 2026. Keep the original names of source projects in this lessons history. Domain selection is not evidence of registration or deployment.

**Latest owner choices supersede older retention advice:** images, day organization, Google-only sign-in and primary Calendar export are included; private planning is temporary, with no saved board or durable browser autosave. The [Phase 4 packet](PRODUCT_DECISIONS.md) proposes exact session/auth/export defaults. Historical sibling persistence/restore observations below describe those products, not a requirement to recreate their storage here. Design/high-quality motion stay primary, with no Figma.

## 1. Authority, recency and what was actually reviewed

Apply this order:

1. The owner's current travel-app requests: a complete solo guest story, intentional phone/tablet/desktop experiences, visual day board, Google Maps, OpenAI research and no actual purchases.
2. Current dated owner feedback and the latest narrowly relevant implementation evidence, particularly Roomedy's 4 November refinements.
3. Current product-specific design and engineering guidance from the source repositories.
4. Existing consolidated lessons from Choreograph and Retailor.
5. Older general playbooks inherited from Retrosum, ClipBuilder and ScreenPilot.

Recency means the dated decision and its scope, not simply the file modification time. A newer change to domain setup does not supersede an older accepted animation. Do not make incompatible old/new rules simultaneously authoritative.

Reviewed read-only: both repositories' latest 70 commit subjects, targeted visual/quality history, selected implementation diffs, current README/agent guidance, Roomedy's motion/layout/review guidance and the portable lessons in the source inventory below. No private environment files, credentials or referenced chats were read. No source files, services, Git state, deployments or provider settings in those repos were changed. Historical reported checks were not rerun.

## 2. Build a product story someone can complete alone

The owner's recurring filter is a useful beginning, transformation and result. A technical feature is not automatically a demo. A visitor should understand the idea quickly and experience its signature workflow without another user, authentication or an external account.

For this project: choose a destination → establish travel/stay → review images/pin activities → organize/repair the days → inspect sources/budget → deliberately export from the temporary session. Recommend guest planning/file output and Google-only connection for Calendar. No purchase or invented collaboration is required.

Samples are first-class inputs. They should exercise the same plan model, controls and applicable live research path as custom input. Authored/sample data must stay distinct from real provider output; fixtures must not be injected as the expected answer to an alleged live request.

**Carry forward:** the portfolio story, complete end-to-end flow, useful samples and demo/MVP/full-platform boundary.

**Do not copy:** a sibling's exact sample count, supported formats, two-hour lifespan, provider model, old prohibition on editors, or decision to omit project export.

## 3. The latest lessons change the interface, not just the wording

| Evidence | Lesson | Apply to the travel PWA |
| --- | --- | --- |
| Roomedy `f740824`, RM-105–110, 4 November | Research should reveal useful options directly; selected is a persistent state; explain before rich cards; show unresolved choices after delegation | Keep the returned flight/stay/activity comparisons visible. Add to trip changes one real selection. A compound copilot change produces one summary, not a receipt after every pin. |
| Roomedy `56068ed`, RM-101, 4 November | Remove artificial selection gates that interrupt a complete search | Do not make someone click Start choosing, then Keep, then Next for every activity. Preserve completed research while remaining items load. |
| Roomedy `6f063ac`, RM-102, 4 November | Continue means restoring the useful working context | Restore plan, selected day, completed conversation and drafts where appropriate; never replay pending searches or old Apply callbacks. |
| Roomedy `fb998d2`, RM-106/107, 4 November | A designed export should lead with the actual design and match the editor | A future trip PDF should lead with the visual journey, followed by practical itinerary and sources. Do not export a disconnected generic checklist. |
| Roomedy `8316db7`, RM-062/082/083, 31 October | Compact composition needs stable geometry; the tablet is not a small desktop | Measure actual content/height. Keep the map/board stable instead of continually zooming to dodge copy. Give portrait tablet and landscape phone explicit compositions. |
| Choreograph `cbadaeb`, SBS-008, 25 October | Start motion after real font/frame preparation; remove cosmetic holds | The first useful question appears immediately. Do not impose a timer while an optional globe loads. |
| Choreograph `e64b2e5`, SBS-017, 23 October | Product tasks deserve purpose-built surfaces sharing the same records | Board, map, itinerary and copilot use one plan while arranging their tools appropriately for the screen. |
| Choreograph `e59c247`, SBS-026, 24 October | Reuse narrow domain helpers and consolidate competing owners | Reuse timezone formatting within a render; one source/detail surface owns its focus and lifecycle. Avoid duplicated readers and calendar logic. |

These are source-grounded lessons, not claims that the travel app already implements or passes them.

## 4. Visual quality: purposeful, tactile and connected

### Keep the main work large enough to use

Roomedy repeatedly exposed the cost of oversized chat chrome, dead columns and short-screen clipping. Remove accidental empty wells without filling them with explanatory badges or decorative data. The travel board/map and current decision should receive the space.

Test long hotel names, expanded price details, many pinned cards, an open comparison and a keyboard-raised composer. Screenshots of an empty hero do not establish that the application is usable. Tablet portrait and short laptop height are independent design cases.

### Every addition needs a visitor task

A control, chip, notice, section or modal should help somebody understand, choose or recover. Avoid recurring demo/development commentary, implementation vocabulary, repeated reassurance and status slogans. Necessary disclosure still belongs beside the relevant action: sample fare identity, external link destination, missing current price or offline research unavailability.

### Preserve what the owner likes

Apply feedback at the actual owning component and all relevant variants. A request to simplify hotel selection is not permission to remove source facts. A new application palette does not overwrite the photographs or selected place markers. Keep superseded visual choices historical instead of adding layers of CSS overrides.

### Make previews show the actual effect

One activity card should point to the same place and date in every view. A live selected state must change accepted data, not only its border. An AI preview must represent the exact candidate the user can apply. A visual clone that looks polished but is disconnected from the underlying plan is unfinished work.

## 5. Motion should make state changes understandable

The owner consistently values smooth animation across the whole experience. Carry that priority into camera travel, cards, panels, research arrivals, Apply/Undo and the first-run story. Do not preserve motion by hiding a frozen state behind an arbitrary spinner or a fixed wait.

Reuse the Roomedy approach:

- Prepare actual resources before exposing an unfinished graphics frame.
- Give each animated viewport or panel one owner.
- Retarget from the currently visible position; rapid input interrupts gracefully.
- Keep per-frame presentation out of canonical commands, persistence and history.
- Batch geometry reads before writes and reuse bounded measurements.
- Stop idle frame work after motion settles; new interaction wakes it.
- Reduce expensive blur, repeated large layers and redundant work before changing the approved design.
- Keep semantic text and actions useful if optional graphics fail.

For travel, a camera movement should reveal a selected place; a pin animation should explain an actual addition. Do not auto-pan away while someone reads a source. Do not make a cinematic intro the only route to the planner. Preserve keyboard/touch alternatives and a direct way to skip optional introductions. Motion/performance/accessibility acceptance needs real inspection; no blanket claim follows from a source file.

Roomedy's exact furniture choreography, timings, scene assets and model restrictions are not requirements here. A globe is optional, and the board does not need a 3D engine.

## 6. Chat is a working tool, not a decorative panel

Provide visible Send, Enter/Shift+Enter, IME-safe input, preserved drafts and a reachable composer. Contextual suggestions belong near the input and retire when their context changes. A greeting does not require a flight ID or destination before the assistant can respond normally.

Roomedy's latest reading fix is especially relevant: the explanation anchors the response, and rich cards must not push it out of view. Keep one transcript scroll owner. Growing image cards, streamed content and background research respect manual reading and focus. Avoid three independent auto-scroll effects all trying to reach the end.

Make replies specific and friendly. Offer concrete supported actions such as Move this to tomorrow or Compare nearby stays. Do not generate generic checklists after every turn. A useful explanatory answer does not have to mutate the plan.

When research is partial, preserve good results and identify the actual unresolved choice. Busy/permission/rate-limit states should not erase an existing trip or trigger a new paid search to repair a UI issue.

## 7. One canonical plan and one mutation path

Retailor, Retrosum, Roomedy and Choreograph all reinforce the same rule: manual controls and AI use the same accepted domain model and mutation rules. The map does not maintain a second itinerary. A displayed budget does not use a different array from the accepted stays and legs.

Keep domain calculations pure and explicit: local dates/timezones, night counts, activity conflicts, transfer dependencies and currency-safe budget totals. Presentation can format and animate them, but cannot redefine them. Separate an unknown value from a known zero.

Retrosum's evidence chain becomes **budget total → components → selected option → source and timestamp**. Roomedy's fact-versus-display-default distinction becomes **planning estimate versus actual source-stated time or rate**. A visually persuasive card must not turn a general price level into a room quote.

Commands validate the final candidate, apply atomically and return a factual receipt. Repeated Apply cannot duplicate a stay. Undo should undo semantic changes without redoing an external search. Selected provider offers remain snapshots; rechecking them does not silently replace a choice.

## 8. Async identity, cancellation and persistence are product behavior

Every asynchronous operation needs ownership: plan identity, generation, input fingerprint, revision and operation ID. A late Paris result must not overwrite Nice after the visitor changed cities. A reset/import cannot resurrect an old search or apply to the new plan.

Assign an owner and cleanup path to listeners, observers, animation frames, map instances, temporary image URLs, fetches and workers. Cancellation should propagate through the actual HTTP/provider operation where supported. Distinguish cancellation, timeout, provider rejection and an unknown remote outcome.

Export an allow-listed schema projection for deliberate file recovery. Never serialize the whole runtime and remove forbidden fields afterward. Tokens, callbacks, AbortControllers, raw provider errors, pending authority and secrets do not belong in output. Import accepted content into fresh memory without replaying work.

**Current product-specific choice:** temporary private sessions replace the earlier local-first retention recommendation. Do not invent a two-hour timeout or persistent browser/hosted trip store. Offer clear export before intentional reset/update; downloaded files and chosen Google output are durable. No copied session URL restores a board on another device. Exact lifecycle defaults are owner-approved in the product packet; this is not a secure-erasure guarantee.

Do not copy GCS, SQL, queues or a worker from Choreograph unless the selected feature actually requires it. Its important lesson is clear authority and reliable delivery, not a mandatory infrastructure diagram.

## 9. AI compatibility and product correctness are separate boundaries

Roomedy's real integration work found provider-envelope/image-part compatibility issues before domain logic ran. A stricter prompt cannot fix a decoder rejecting valid documented provider metadata.

Use narrow provider adapters to normalize supported transport variants. Then apply strict internal schemas, identifier checks and domain rules. Generated schema cleanup must understand schema context: never recursively delete every property named minimum/maximum and accidentally remove meaningful tool fields. This same class of mistake appeared in Retailor's schema work and is relevant to flight/stay price filters.

Offer the smallest useful tool catalogue. Do not make the model reconstruct a valid deterministic proposal through extra preparation calls just to satisfy a fashionable agent architecture. Do not expose arbitrary SQL, arbitrary fetch URLs, generic execution, or booking/payment operations.

Diagnose the actual failure stage before changing prompts. Research parsing, source verification, missing user context, quote expiry, chronology conflict and API throttling need different outcomes. Keep fixed diagnostic categories and safe timings; do not log personal itineraries, whole prompts, raw model payloads or credential-bearing URLs.

## 10. Research must preserve usefulness and source truth

Roomedy's later shopping work distinguishes a selected product preference from a verified price/fit. For travel, selecting a stay idea is different from having an available rate, reserving a room or paying. Keep these meanings in contracts and UI, not merely in a disclaimer.

The same lessons apply to market research:

- Preserve returned results while another independent search finishes.
- Bound concurrency and preserve ordering; local overlap does not prove account quota safety.
- Do not automatically retry metered operations with unknown outcomes.
- Separate source freshness from a pretty card's animation state.
- Show the provider's limitations without turning the interface into an operator manual.
- Use actual photographs only with appropriate rights; a generic hotel image must not impersonate the selected property.
- Preload permitted editorial content, not restricted provider data or invented live prices.

Official source verification is a useful new product feature. The operator's verified page can identify its ticketing domain. A community article can inspire an activity but cannot authenticate a permit or declare a reseller the official seller.

## 11. Structure and classes should clarify ownership

Carry forward feature-oriented modules, thin routes, explicit composition, typed adapters, centralized configuration and private server boundaries. Avoid catch-all helpers/common/utils modules that hide unrelated responsibilities.

For styling, use meaningful reusable classes and scoped CSS Modules with shared tokens for colors, type, spacing, radii, shadows and motion. A selector should represent a real component or state. Fix spacing at the owning rule instead of accumulating device-specific overrides. Runtime CSS variables are appropriate for measured coordinates and transient animation values.

For TypeScript/Python, use classes where there is a coherent stateful service or controller with an explicit lifetime. Pure functions and simple typed records are preferable for nights, dates, budget arithmetic, filtering and validation. Do not turn every React component into a class or create an inheritance hierarchy for a short demo.

Reuse aligned responsibilities; avoid both copy-paste and over-generalized frameworks. A module's size alone is not a reason to split its canonical authority. Remove dead code only after checking routes, workers, generated contracts, build scripts and dynamic assets.

Cross-language contracts need one schema authority and generated/validated clients. Tests should catch frontend/backend drift rather than encouraging parallel handwritten definitions.

## 12. Test meaningful behavior and inspect the actual product

The owner's working style combines tests during development with personally walking through the app, pressing controls and checking paths/UX. Preserve both forms of evidence.

Use meaningful checks for domain rules, provider normalization, stale results, memory/reset/import lifetime, absent private autosave, safe updates/files, replay and Calendar consent/partial-write boundaries. Use isolated real dependencies only where selected. Fixtures do not prove actual provider access, Google connection, file/mobile behavior or live routes.

Run focused checks while iterating and the appropriate required gates after a settled packet. Do not write tests that assert a CSS class name or duplicate a label just to grow the count. Do not repeat the full suite after every spacing edit without new cause. Keep a read-only review/fix/revalidate loop for actionable findings.

Visual evidence must name state, viewport, build and mode. Inspect actual phone/tablet/short-laptop states, interruptions, long content, loading, empty/error and restored work. A desktop screenshot does not prove iPhone installation, physical touch, GPU performance, offline cold start or push behavior.

Keep separate evidence for deterministic fake tests, real provider quality, actual Linux packaging, deployed IAM/origins, domain delivery, device acceptance and the owner's visual decision. Do not call something complete merely because one layer passes.

## 13. Security, cost and local-operation discipline

All ordinary development and automated tests default to fake providers and paid-off behavior before imports. Do not load an owner's private env file during tests or make calls to a currently running sibling app. Live capability failures must not turn into fake success.

Keep application/provider secrets on the backend; Maps browser keys are public and need restrictions. Use explicit routes, input bounds, output/byte/time limits, safe external links, source-content escaping and protected server fetches. Reuse familiar GCP public-frontend/private-backend identities without importing siblings' actual account configuration.

Use proportionate audits with installed versions, advisory reachability and concrete remediation. Never claim perfect security or hard account-wide spending limits from a process-local counter or billing alert. Provider onboarding, terms and actual paid settings are separate checks.

Respect sibling services. Roomedy uses 4320/4321, Retailor 4310/4311, Choreograph 45860/45861 with optional SQL 45862, and ScreenPilot 48760/48761 in reviewed docs. These are occupied/reserved references to avoid, not an instruction to launch or stop anything. The new repo must verify a fresh pair at startup and fail on conflict. Preserve ClipBuilder's current work and discover its actual commands/ports if needed later.

Use hot reload for frontend iteration, restart only the owned service when necessary, verify process ownership and keep Windows background launchers hidden. No killing all Node/Python processes, taking a guessed port or modifying another repo to make room.

Git staging, commits, pushes, deployment, domain registration and provider spending follow the actual authorization in the current project. A sibling's past approval does not transfer. Documentation preparation should proceed autonomously within its reversible scope.

## 14. A practical review loop for this project

Before implementation, establish one product authority and a small selected packet. Record outcome, files/owners, behavior to preserve, contract changes, meaningful checks and remaining external acceptance. Resolve routine choices with a documented recommendation instead of interrupting for every detail.

During work: build one complete vertical outcome, verify affected behavior, inspect its real interface, confirm/fix actual findings, and update the narrow owning document. Keep the public README concise; operation details belong elsewhere. Avoid giant duplicated status histories in every document.

At a handoff, report the useful outcome first, then what was verified and what remains unknown. Do not label a planned provider adapter as integrated or a planned PWA as tested. The companion HTML is a design/review aid only.

## 15. Source inventory and deduplication

The following pre-existing files were located. Copies with the same ancestry are evidence of reuse, not independent lessons or market observations. Their portable guidance was merged by topic above; project-specific restrictions were excluded.

| Existing source | Contribution and precedence |
| --- | --- |
| `C:/Users/minat/Work/Roomedy/docs/references/LESSONS_FROM_VISUAL_FEEDBACK.md` | Most recent owner-driven visual/interaction corrections, including 4 November result selection, chat reading, recovery and PDF lessons. Highest relevant inherited weight. |
| `C:/Users/minat/Work/Roomedy/docs/design/motion.md` | Actual continuous choreography, compact framing, resource readiness, interruption and rendering ownership. |
| `C:/Users/minat/Work/Roomedy/docs/design/layout.md` and `REVIEW_CHECKLIST.md` | Useful space, panels, reachable actions, cards, phone/tablet/short-height acceptance. |
| `C:/Users/minat/Work/Roomedy/docs/engineering/market-research-performance.md` | Bounded independent research and partial-result/performance lessons. |
| `C:/Users/minat/Work/Choreograph/docs/LESSONS_LEARNED.md` | Earlier merged Retailor/Roomedy guidance plus Choreograph's later scheduler, runtime and hosted-evidence updates. |
| `C:/Users/minat/Work/Choreograph/AGENTS.md`, `README.md` and selected frontend/history changes | Current workflow, scoped storage/provider truth, responsive/motion choices and actual hosting status. |
| `C:/Users/minat/Work/Retailor/docs/references/LESSONS_LEARNED_FROM_RETROSUM.md` | Exact fact calculation, connected dashboards, typed AI, preview/Apply/Undo and source provenance. |
| `C:/Users/minat/Work/Retailor/docs/references/LESSONS_LEARNED_FROM_CLIPBUILDER.md` | Modular ownership, safe configuration, lifecycle, verification, deployment and proportionate quality. |
| `C:/Users/minat/Work/Retrosum/docs/LESSONS_LEARNED_FROM_CLIPBUILDER.md` | The older reusable ClipBuilder lineage and explicit notes that sibling scopes do not transfer. |
| `C:/Users/minat/Work/ClipBuilder/docs/reference/PORTFOLIO_DEMO_BUILD_PLAYBOOK.md` | ScreenPilot-derived foundational method: portfolio story, one authority, fake-first providers, boundaries, design and dependency-ordered delivery. |
| `C:/Users/minat/Work/Retailor/docs/references/PORTFOLIO_DEMO_BUILD_PLAYBOOK.md` and `C:/Users/minat/Work/Retrosum/docs/PORTFOLIO_DEMO_BUILD_PLAYBOOK.md` | Located imported variants of the same foundational method; not separate competing architecture authorities. |

Latest read-only heads: Roomedy `ba93af7` (5 November domain record) and Choreograph `84036d7` (4 November domain deployment record). Both working trees reported clean during inspection. Commit timestamps describe source history, not hours worked or a fresh rerun of their acceptance tests.

This merge does not claim to have reopened all historical feedback chats/screenshots referenced by those documents. Their recorded owner feedback is source evidence; only the named history/diffs and document portions inspected here are newly reviewed. The new travel app's final aesthetic, physical-device behavior and provider access remain to be established.

## 16. Current Phase 1 reference inspection and design precedence

The owner's direct 6 November 2026 instruction makes the animated photographic pinboard the main investment. Blank canvas, linked circular days, handwritten notes, tactile Polaroids, lifted pins, flip-to-reverse detail and Voya low in the centre take precedence over an inherited permanent-sidebar/dashboard composition. A 3D-looking pin is a desired design outcome; a globe is still optional. Use proven engineering ownership to deliver this new visual identity rather than copying a sibling's screen arrangement.

This Phase 1 pass read the root guidance/README portions, current HEAD and selected actual source below. It did not rerun sibling checks or inspect private env files, chats, runtime sessions or provider accounts. Source observations are narrow and do not validate each complete sibling implementation.

| Reference / observed HEAD | Actual source inspected | Transferable observation |
| --- | --- | --- |
| Roomedy / `ba93af7` | `apps/frontend/src/features/landing/scroll-motion.ts`, `features/assistant/chat-reading.ts`, `features/session/persistence.ts`; `docs/design/motion.md` | Actual chapter offsets, clamped interpolation and visible-state retargeting; one transcript reading owner; explicit session generation/persistence lifetime. Keep these ownership ideas, not its room composition or expiry. |
| Choreograph / `84036d7` | `apps/backend/choreograph/composition.py` and `assistant.py` | Explicit resource ownership/close and per-scope AI admission; source-passage checks and unsupported-result handling. Its Python composition is relevant, but its scheduler, index and storage are not mandatory travel infrastructure. |
| Retailor / `436f15b` | `apps/frontend/src/features/session/controller.ts`, `packages/commerce/src/commands.ts` | A shared graph/command result and validated photo witness illustrate how visual selections and source-backed state can meet at one authority. Do not inherit its commerce/checkout scope. |
| Retrosum / `c536de9` | `apps/frontend/src/features/session/projection.ts`, `packages/money/src/amount.ts` and public exports | Interrupted work is cancelled on restore; encoded projections are byte-bounded; decimal strings are converted through integer arithmetic. Its USD-only assumptions and temporary expiry do not transfer. |
| ClipBuilder / `7fa4915` | `packages/composition/local/visual-motion.ts`, `packages/contracts/local/visual-clock.ts`, `docs/reference/PORTFOLIO_DEMO_BUILD_PLAYBOOK.md` | Motion derives from a finite semantic clock; shared visual ownership is preferable to disconnected preview behavior. Preserve the one-authority, fake-first, evidence-based method without inheriting media workers. |
| screen-pilot / `2499c16` | `apps/frontend/src/features/interview/voice-session-bridge.ts`, `features/session/demo-session.reducer.ts`; root guidance/README | Explicit voice event/authorization boundaries and one workflow authority are useful if Voya voice is selected. Do not copy hiring logic, provider choice, session expiry or its no-persistence product scope. |

These paths are relative to each named directory under `C:/Users/minat/Work`. All reference access was read-only; no sibling services, files, dependencies or Git state were changed. HEADs are observed source versions, not acceptance receipts. A narrow inventory query assumed a shared `packages` directory/`src` convention in Choreograph; those paths were absent, so inspection used its actual `choreograph` Python package instead of inventing a matching layout.

The [market evidence](MARKET_AND_TECHNICAL_OPPORTUNITIES.md) reinforces creative work and useful integrations. The owner has since selected reviewed images, day repair and Google/Calendar direction; voice remains deferred. None justifies an application trip database or browser private-plan autosave contrary to the latest policy.

## 17. Owner's subsequent vertical-board correction

The next direct visual instruction supersedes the horizontal warm-paper composition and its day-tab/zoom-toolbar navigation. The journey now runs vertically on a textured charcoal board. Hold/drag and wheel/trackpad/pinch provide navigation; the circular day nodes and normal itinerary remain useful without a separate Day1/Day2 rail. A far-zoom scene shows friends thinking around the same framed board, with a subtle pulse and a contextual return action only there.

Keep this latest direction authoritative. A screenshot or an earlier passing check does not justify retaining rejected controls. Camera state and the far illustration remain presentation, separate from accepted trip commands, costs, provider work and collaboration. Returning from the overview or starting a fresh canvas must also retire its hidden/inert interaction state, not merely change its opacity. The owner requested this revision; its final aesthetic and physical-device acceptance remain to be reviewed.

## 18. Latest far-view refinement: a furnished landscape board

The owner liked the close-up concept but found the widest view too empty. The next direct instruction makes the physical pinboard landscape and adds richer collected material plus a homey furnished room. Keep the vertical day route and existing gesture/inspection language; widen its physical surroundings rather than restoring rejected day tabs or a dashboard.

The revised sample has 26 clickable pieces and separate wide/portrait cozy-room illustrations around the same real DOM board. Its extra notes, photos, transport ideas and schematic sketch remain illustrative. Furniture and friends convey a shared planning atmosphere; they do not introduce live collaboration, bookings, provider work or another plan authority. Source/evidence and the old narrow-board screenshots remain historical rather than competing visual authorities.

## 19. Motion is a core requirement; prepare assets to support it

The owner explicitly requires the highest-quality animated feel and continuing motion to preserve visual stimulus. Design the visible idle state as carefully as the interactions: independent breathing, warm local light pulses and selective ambient accents, with tactile pin inspection and coherent board/Voya transitions. Keep readable content stable, phase character rhythms naturally and preserve interruption across phone, tablet and desktop. This is a first-slice priority, not optional polish after technical breadth.

The cozy-room PNGs remain flattened concept plates. Their whole-image brightness pulse does not establish individual breathing, isolated lighting or a ready character rig. For the mostly fixed-camera room, recommend layered 2.5D first: clean background, separated moving character parts and pivots, local light/reflection masks, occlusion layers and matched composition anchors. Use real models/rigs only if a justified 3D design requires them. Track missing assets honestly and review recordings plus physical-device performance before declaring success. The [motion direction](design/MOTION_DIRECTION.md) records the intended choreography, asset deliverables and acceptance evidence.

## 20. Connect visual progression to explicit planning state

The [core flow](CORE_FLOW.md) separates drafts, candidates, accepted choices, AI previews, presentation and receipts. Photographs arriving, pins flipping and the room appearing cannot accept travel arrangements or dispatch research. After the later session-only decision, durable output means an actual file or Google export, not a private local-save/offline-pack success claim. Make that boundary visible where the visitor acts or recovers.

Use a concrete change to expose hidden assumptions: 10–15 May is six days/five nights; shortening Paris to 10–13 May and adding Nice 13–15 May preserves three plus two nights, while the return flight still needs review. An illustrative subtotal is useful to demonstrate coherent Apply/Undo, but it is neither a complete budget nor a live quote. Unknown return travel and a known incompatible locked flight require different handling. Preserve chronology and protected choices rather than making the visual preview look valid through silent deletion.

## 21. Design research must become a bounded visual proof

The [Phase 3 comparison and refinements](design/DESIGN_REFINEMENTS.md) distinguish public product/case-study descriptions from a directly observed desktop paper composition/drag interaction and a membership-gated motion demo. A reference's attractive output or reported mobile performance does not prove our own asset pipeline, frame pacing or touch behavior. Transfer material coherence, mixed-media composition and continuous object identity; do not inherit a competitor's feature inventory or a studio's rendering stack.

Prepare the room's moving parts and local light early, then connect the pin, route, Voya and overview choreography across devices. Defer optional breadth that consumes this design time. The owner explicitly excludes Figma: use coded concepts, local assets and browser evidence throughout. Product questions concern actual scope/retention choices; renderer comparisons, slicing and exact visual tokens are engineering decisions to prove rather than repeated permission questions.

## 22. The copilot organizes the day; image input needs broader value

The owner clarified that day repair is required: Voya schedules and organizes the day, not only finds activities. Promote that behavior to core instead of preserving an earlier agent recommendation to defer it. Travel, known fixed arrangements, opening windows, meals/rest and pace belong in one reviewed schedule with protected manual choices and Undo. Preserve the design/motion priority while integrating it.

The owner later approved the [broader image-input scope](IMAGE_INPUT_PROPOSAL.md): saved places/lists, rough itineraries, cropped timing information and events feed the same organizer. Scenic-photo matching alone was too narrow. The earlier conditional maybe was not approval; the subsequent explicit include instruction is. Keep text/manual input complete and distinguish selected scope from real extraction-quality acceptance.

## 23. Temporary sessions need deliberate, truthful exports

The [Phase 4 packet](PRODUCT_DECISIONS.md) makes session end, Google identity/permission, Calendar photos and portable files explicit. No autosave promise should survive merely because an older PWA lesson recommended IndexedDB. An auth redirect can lose memory; a partial Calendar write is not an atomic success; a local Undo is not remote rollback. Retain those facts in the actual flow.

Calendar supplies useful time/description/link output, while optional Drive day-card attachments need separate consent and real display proof. Interactive HTML/PNG/editable recovery can preserve the visual work without a hosted board. Keep one accepted projection, safe content/rights, device/file evidence and the design/motion investment; do not implement every export or claim provider/identity retention is zero.
