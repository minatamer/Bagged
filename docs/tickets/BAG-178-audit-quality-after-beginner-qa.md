# BAG-178 · Audit code quality after beginner QA

Baseline: release `c5ec04764b2dc4bb`, live Scratch and Bakery guide walkthroughs, and the existing [quality audit](BAG-136-final-code-quality-audit.md). Preserve the private WordPress session, real editor behavior, portfolio export, and release packaging.

## Findings and file plan

| Surface | Plan |
| --- | --- |
| Local frontend watch | The watcher defers script reloads while a workspace is preparing, but its eligibility check also allows the startup recovery screen. A queued reload can dismiss **Try again**, discard the explicit attempt, and reopen the previous copy instead. Restrict automatic workspace reload to the hidden-workspace idle chooser. Preserve landing reload and in-place CSS updates. Exercise the queue through busy, recovery, live workspace, and idle in `tools/frontend-watch.test.mjs`. Own the client hunk in `tools/frontend-watch-client.mjs`. |
| Checkpoint restore | The full test suite reaches the failed-resume path and reports `SavedCopyConflict is not defined` in the test VM. Inject the real storage class into the existing fixture in `tools/refresh.test.mjs`. Preserve the existing assertions that the same copy is offered after failure. |
| Other reviewed paths | Keep the release archive and preview caches, conditional draft and publication controls, bounded launch sampling, cancel and retry states, typed guest errors, and existing operator diagnostics. Provider admission, import networking and release isolation are reviewed in the separate defensive phase. |

## Verification

First run the focused watcher and failed-resume regressions, then all Node suites. Use the documented default port and the in-app browser to check normal landing reload and safe workspace behavior where possible. Record the limits of the real browser check.

The full Node suite passed all 128 tests. The watcher regression held a queued update through busy, recovery and a visible workspace, then reloaded once at the idle chooser. In the Codex in-app browser on port 46235, a watched change reloaded the real landing automatically and preserved both primary entry links. The recovery-while-watching sequence was verified in the focused test. The two earlier live startup errors were observed independently, without a recorded queued update.
