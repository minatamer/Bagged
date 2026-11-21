# BAG-024 Choose a WordPress starting point and take a guided tour

Bagged opens a private copy of the fictional Bakery today. WordPress already allows a visitor to replace the business name, add or edit pages, upload photos, and arrange navigation, but the demo puts those actions behind a Bakery-only entry point and a collapsed tools list.

## Product flow

1. Give visitors two clear starting points at `/editor/`. **Edit the Bakery** opens the complete sample. **Start from scratch** opens real WordPress with the editor and theme installed, a neutral empty preview, and no Bakery pages, menu items or uploaded photos. Offer **Resume saved copy** separately when available. Starting another copy leaves the saved one available until the visitor explicitly saves a replacement or clears it.
2. Once the selected workspace is ready, offer a short, optional tour with a welcome, animated spotlights on real controls, Back, Next, Skip, and a replay entry. Keep resume free of automatic interruption. Point the Bakery tour to price edits, native editing and preview. Point the blank tour to naming the business, publishing its first page, choosing a homepage and arranging navigation, and previewing and saving. Use the WP admin pane for native actions and let visitors pause the tour to finish work there. Preserve keyboard focus and place the card within the viewport on phones.
3. Keep the reusable WordPress workspace and existing Cloud Run admission path. Select between two release-pinned Blueprints through the existing Start request. Keep one browser save slot, using the WordPress copy to preserve the starter identity and actual changes. Keep the public Bakery as a separate sample and reflect the two entry points on the marketing landing.

## Verification

- Open both starters from the normal entry point. Verify genuine WordPress content in each, a distinct blank customer preview, native site identity and page creation, refresh of the customer page selector after publishing, and existing Bakery price editing.
- Exercise the full welcome and spotlight motion in Codex's browser on desktop and phone. Check keyboard, skip, replay, pause to edit, preview return, cancel and retry. Exercise save and resume with the starter identity preserved and confirm that an unsaved fresh start does not clear the saved copy.
- Verify the local package, both release Blueprints and their matching fallback destinations, and malformed starter handling. Keep the public Bakery and shared Start controls working as before.

## File-level commit plan

1. `BAG-024 Add the blank WordPress starter and guided workspace` owns `playground/index.html`, `playground/guide.css`, `playground/onboarding.css`, `playground/guide.mjs`, `playground/workspace-tour.mjs`, `playground/workspace.mjs`, `playground/storage.mjs`, `tools/package.mjs`, `tools/release-inputs.mjs`, `tools/serve.mjs`, `tools/verify.mjs`, `tools/workspace.php`, `tools/seed-scratch.php`, and these files under `wp-content/themes/food-site/`: `404.php`, `archive-food_special.php`, `assets/bakery.css`, `functions.php`, `index.php`, and `parts/site-brand.php`.
2. `BAG-024 Preserve WordPress names in the preview selector` owns the follow-up correction in `tools/workspace.php` for labels such as Elm & Pine.
3. `BAG-024 Explain both WordPress demo paths` owns `landing/index.html`, `docs/REDESIGN.md`, `docs/DESIGN_LESSONS.md`, `docs/LOCAL_WORKFLOW.md`, `docs/WORDPRESS_DEMO.md`, this ticket, `docs/tickets/README.md`, and `docs/tickets/COMMIT_PLAN.md`.

## Local evidence

- At 1366 × 740, both starter cards appeared before launch. Scratch opened a real empty customer site. The first spotlight opened native General Settings. Resuming the tour opened the native block editor from its next step. The Codex browser could display those screens, and the nested frame denied automated typing.
- At 390 × 844, a new Bakery launch could be canceled and the saved scratch copy still resumed into Build your site without reopening the welcome. Replay showed the moving scratch spotlights, including homepage and navigation, customer preview, and save. The cards stayed within the viewport. Escape closed the tour and restored focus to Replay tour.
- At 320 × 640, both starter controls were usable without horizontal overflow. The Bakery tour highlighted the real price form. Editing Citrus Morning Bun changed the customer menu from US$4.50 to US$5.15. Saving a different session prompted before replacing the scratch copy. Dismissing preserved it, and the empty test copy was cleared after the check.
- A separate native WordPress 7.1.5 run verified the empty counts, renamed the site to Elm & Pine, published two pages, assigned them to Primary navigation, added a photo with alt text, and made a published page the homepage. The selector listed published pages, omitted drafts and the duplicate homepage, and preserved plain permalink query strings. Running the seed again preserved the authored changes.
- `node tools/package.mjs` and `node tools/verify.mjs` passed for local release `896ae1105a419c0a`. The verifier checked both starter recipes and matching official fallback destinations, malformed starter values, route and Start behavior, eight Bakery pages, and the 105-file release.
