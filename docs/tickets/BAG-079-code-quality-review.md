# BAG-079 Consolidate workspace UI and save lifecycle

Owns the refreshed 10a quality and efficiency pass after BAG-075–078. Preserve the restaurant demo’s current design, timing, editing, storage, and release behavior.

## Review and implementation plan

| Surface | Evidence and decision |
| --- | --- |
| Workspace progress | Save status, save toast, export and migration repeat the same spinning ring. Export and migration also repeat the same modal elevation and viewport bounds. Consolidate those rules in the existing guide stylesheet. Keep each surface’s color, size, responsive layout, motion and status text. |
| Workspace buttons | All five HTML and two tour uses of `tertiary` have exactly the same declarations as `secondary`. Use the existing secondary button variant and remove the alias. Tour transitions and focus remain unchanged. |
| Save and undo | Four callers each clear the same snapshot promise and controller. Put ownership and cleanup in the capture operation. The existing two-attempt cap, cancellation, polling, conflict and undo semantics stay in place. |
| Preview navigation | Seven paths update the same native shortcut marker. Centralize the marker update and reuse the shared WordPress-control navigation step. Retain the distinct invalid-target handling, focus behavior and liveness checks. |
| Workspace feedback | Assistant and migration Apply surface arbitrary exception messages. Manual Save treats all range errors as visitor copy, even when they refer to internal state. Use one typed visitor-message policy and a specific archive-limit error for confirmed size limits from the bridge and browser storage. Keep private server and WordPress logs. |
| Separate surfaces | Landing and isolated WordPress have independent styles and delivery boundaries. Keep their intentionally different typography and image treatments. Keep the same validation in both Node and PHP where separate inputs cross a trust boundary. Preserve the release manifests, existing bounded scroll helper and original service boundaries. |

## File-level commit plan

- `playground/guide.css`, `playground/migration.css`, `playground/index.html` and `playground/workspace-tour.mjs` for shared spinner and modal primitives and one secondary button variant.
- `playground/guide.mjs`, `playground/storage.mjs`, `playground/workspace.mjs`, `playground/assistant.mjs` and `playground/migration.mjs` for snapshot ownership, native navigation, archive-limit handling and safe message formatting.
- `tools/assistant.test.mjs` for the public-message regression and the ticket and index records. Use existing WordPress WXR import/export and release verification to cover the relay and package without paid calls.
- `docs/WORDPRESS_DEMO.md` for the resumed AFK record and phase evidence. Commit as `BAG-079 Consolidate workspace UI and save lifecycle`.

## Acceptance

- Both starters retain the same controls, touch target sizes, content, default and pending states, routes and motion. Pending rings still animate on the same states at the same speed.
- Capture releases its own active job once on success, failure or cancellation. Manual, automatic, assistant and undo saves preserve their existing revision and error behavior.
- Public errors retain intentional recovery wording. Unexpected errors produce generic text and private logs remain intact.
- Run JavaScript syntax checks, focused Node tests, the native WordPress round trip, and the local release verifier. Use prior in-app browser evidence where applicable and explicitly report areas outside the new local run.

## Local evidence

- Reviewed the settled patch against the four spinner states, both dialog bounds, the tour and workspace’s seven secondary buttons, all snapshot callers, and all native shortcut marker call sites. The spinner still runs at 0.8 seconds and uses the four original sizes. The snapshot promise releases only its own controller and leaves the 50 MiB limit, conflict checks and two-attempt cap in place.
- All 16 focused tests passed, including the exception and archive-size regressions. Native WordPress export/import preserved an editable page, a Special, campaign drafts, menu link, attachment bytes, alt text and featured image.
- JavaScript syntax and Git whitespace checks passed. The local release verifier passed release `d03e43fcc9dc9a72` with both starters and 122 packaged files. Browser replay of the changed controls is deferred because the owner asked to stop browser activity. Prior evidence remains linked in BAG-069–078.
