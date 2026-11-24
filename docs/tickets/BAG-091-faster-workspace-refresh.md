# BAG-091 Shorten saved workspace refresh

Refreshing the editor restores a local checkpoint into a fresh WordPress Playground runtime. The current path reads storage twice on automatic resume, opens the dashboard at boot and opens a workspace view again, then makes a separate request for the restored content fingerprint.

## Plan

1. Use the just-read checkpoint on automatic resume and keep the recheck for an explicit Resume action. Read the checkpoint bytes alongside the verified release assets.
2. Boot into the dashboard or customer home as appropriate. Reuse the page when Playground confirms it reached the requested destination. Keep the existing navigation fallback and validate restored draft URLs against WordPress before opening them.
3. Return the rebound fingerprint with the initial WordPress state. Defer upgrading legacy checkpoints until after the editor opens. Retain the same deadline, change checks and explicit save and Undo behavior.
4. Verify the number of startup calls, fallback navigation and restore data with controlled tests. Record the remaining runtime work and any measured timing scope.

## File-level commit plan

`BAG-091 Shorten saved workspace refresh` owns the startup and restore changes in `playground/guide.mjs`, the Playground path handling in `playground/workspace.mjs`, the optional state fingerprint in `tools/workspace.php`, and the ticket and index entries.

## Local evidence

The startup harness exercised one storage read on automatic resume, concurrent checkpoint and release reads, and one WordPress state request when the dashboard or customer home was already open. It also checked a valid saved draft, a deleted draft, a login redirect, a missing fingerprint, legacy format conversion, explicit Resume, and a fresh Scratch start. The normal edit and Undo fingerprint API remains available.

In an isolated PHP 8.3 WASM WordPress fixture with Elementor active, eight samples per path gave a median of 1,257 ms for separate state and fingerprint requests and 648 ms for the combined request. The responses matched and a new draft changed the fingerprint. The 24,810,482-byte pinned Elementor archive took 866 ms to extract in memory on this machine. These measurements cover the named stages only. A browser refresh also rebuilds the Playground runtime and restores the local archive.

Release `8b80425453db89f0` passed the full package and route verifier for both starters and all 124 files. All 17 focused tests, JavaScript syntax checks and Git whitespace checks passed.
