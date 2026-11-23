# BAG-054 Make native WordPress edits recover automatically

Reproduce a real edit with native WordPress autosave and a native form save without clicking Bagged’s Save button. Shorten the native autosave interval in temporary Playground copies. Observe WordPress content changes independently of the filesystem journal and serialize browser checkpoints. Confirm the captured copy matches the tracked edit and keep the existing two-hour deadline, cross-tab conflict checks, explicit replacement and Reset behavior.

Check the difference between a native draft or autosave revision and published content. Confirm draft text and a native settings edit survive reload in the Codex browser. Elementor’s own autosave, draft and Publish behavior remains native to Elementor. If a native screen only persists changes after submission, checkpoint successful submissions.

## File-level commit plan

`BAG-054 Recover native WordPress autosaves` owns the Playground autosave setting in `tools/package.mjs`, saved-content change tracking in `tools/workspace.php` and `playground/guide.mjs`, this ticket and the related workflow, index and commit-plan entries. Stage only its shared-file hunks.

## Local evidence

- Typed a new Scratch page title in native WordPress and left both save buttons alone. The page appeared in WordPress’s draft list, then reopened from `/demo/` after reload. A native General Settings Site Title change also reopened after reload without Bagged Save.
- In the Bakery copy, the site navigated through native Elementor and published a real Home heading change. Both WordPress and Bagged showed the completed save, and the customer preview displayed the updated heading before Undo.
- PHP 8.3 with SQLite exercised the change detection queries against WordPress-shaped rows for drafts, block content, native autosave revisions, Elementor data, an attachment, media metadata, site settings, storefront design and navigation. Editor locks, generated Elementor CSS and transients did not count as changes.
