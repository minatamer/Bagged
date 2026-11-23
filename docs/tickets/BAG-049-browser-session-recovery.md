# BAG-049 Restore the WordPress demo session automatically

Match the fixed two-hour lifetime in Retrosum, Retailor, and Roomedy. Keep one recoverable WordPress copy in this browser. Reopen it automatically on a normal return or reload, and offer it separately when the visitor explicitly chooses another starter.

[BAG-050](BAG-050-landing-starter-handoff.md) updates the explicit landing handoff. A different starter opens immediately and the previous copy remains recoverable at `/demo/`.

Checkpoint native WordPress changes in the background, including pages, drafts, Elementor data, media, menus, and design. Keep the current session usable while saving. Let the existing Save action retry or replace a different copy after confirmation. Base expiration on the original start time. Reset and expiry clear the browser checkpoint, and an old write must not resurrect it. Keep the newest compatible checkpoint across ordinary Bagged rebuilds.

Verify an actual edit through the browser runtime, reload and return across tabs, the fixed deadline, reset, both starter modes, and release checks.

## File-level commit plan

`BAG-049 Restore WordPress demo sessions for two hours` owns the recovery and save hunks in `playground/guide.mjs`, the session status in `playground/index.html` and `playground/guide.css`, persistence in `playground/storage.mjs` and `playground/session-changes.mjs`, guide resource wiring, and ticket and workflow documentation. Keep the earlier BAG-047 and BAG-048 changes in their own groups.

## Reference behavior

Retrosum defines a two-hour lifetime in `packages/contracts/src/session.ts`. Retailor fixes the deadline at graph creation in `packages/commerce/src/graph.ts`. Roomedy uses a two-hour guest lifetime in `packages/contracts/src/policy.ts` and restores the original deadline with the session. Their browser recovery and Reset are separate from auth. ClipBuilder also separates browser recovery from admission and media lifetime. Voyagenda keeps its guest board for the tab session.

Bagged keeps the existing first-party IndexedDB archive and 50 MiB limit. The Playground filesystem journal triggers a single background checkpoint for native database or upload changes. Track the last successful checkpoint, and display its status while pending. A legacy manual save with no timestamp gets its deadline once on first open. Ordinary Bagged release changes can reapply the current shipped theme and core plugin after importing a prior archive. [Playground JavaScript API](https://developer.wordpress.org/playground/developers/apis/javascript-api/playground-api-client/)

## Local evidence

- The in-app browser wrote a real WordPress Site Title and page draft in an isolated Scratch copy. The active journal triggered a checkpoint without the manual Save button. The revision advanced and the original 7,200,000 ms lifetime stayed unchanged.
- Reload automatically restored the title, selected draft and Phone preview. Closing the original tab and opening a new one restored the same session and deadline after the browser record was marked as belonging to a previous build. An explicitly different starter showed the chooser and offered **Resume saved copy** separately.
- Reset removed the saved Scratch copy. A fresh Bakery session created its own recovery checkpoint and reopened on reload. Reset of the Bakery stayed cleared after another reload.
- Storage fixtures exercised actual threshold comparisons with a controlled clock, expiry during writes, one-time legacy adoption, reset fencing and competing revisions. Runtime observer fixtures covered database and upload writes, unrelated-file filtering and cleanup.
- The final release `44dffa325ceb7654` passed the package and HTTP verifier for both starters. The browser fixture exercised the recorded deadline and the most recent completed checkpoint, without waiting two wall-clock hours.
