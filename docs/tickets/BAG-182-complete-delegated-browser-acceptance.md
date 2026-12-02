# BAG-182 · Complete the delegated Bagged browser checks

Follow-up to [BAG-160](BAG-160-run-complete-owner-acceptance.md). Use the Codex in-app browser on port 46235 and disposable content. Keep screenshots and actual downloads in an ignored local evidence folder. Use local fixture responses for repeatable chat and draft preparation.

| Ticket | Completion evidence | Status |
| --- | --- | --- |
| [BAG-183](BAG-183-verify-live-two-tab-replacement.md) | Two live tabs, fresh starter wins, stale actions cannot affect it, and refresh resumes it. | Fixed and verified |
| [BAG-184](BAG-184-verify-chat-with-simulated-keyboard-space.md) | Phone-width composer and review remain operable as the visible area shrinks and expands. | Verified |
| [BAG-185](BAG-185-verify-native-logo-and-site-icon-picker.md) | Separate logo and favicon were cropped through the native picker. Escape, accessible dialog names and both floating controls were verified. | Fixed and verified |
| [BAG-186](BAG-186-verify-scratch-export-downloads-and-restore.md) | Actual responsive PDF and editable ZIP from a long Scratch page, plus disposable local WordPress restore. | Fixed and verified |

First checkpoint: establish the default-port service, then open the same disposable copy in two tabs. Log the first blocked interaction and its exact failure. Make one bounded retry after a concrete correction, then use a distinct approach or record the gap. Fix confirmed product defects and repeat the affected acceptance step. Record the build, mode, decisive evidence and limits under each subticket.

The run started on packaged WordPress release `c5ec04764b2dc4bb` in fixture mode with frontend watch. The local Codex QA profile on port `46235` prepared realistic Scratch content and media reviews. The exact Scratch downloads were verified on `75dc7e4da1ca310e`. Final build `5e06db14ce94cabb` passed 24 focused tests, and native media controls were retested in normal Codex mode on the default port. Evidence is in `.local/bag182-qa-20261202-180141/`.
