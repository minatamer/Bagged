# BAG-144 Save template pages automatically in the private demo

## Diagnosis and plan

The chooser inserts a WordPress draft and the browser can already save that draft. The Draft preview badge describes publication status, leaving two separate actions for a template the user explicitly chose to add. In both private demo starters, make the chooser add a published page directly to the private copy, then use the existing browser checkpoint and Undo flow. The public theme installation keeps the normal draft workflow.

- Clearly label the action as adding pages to the private demo. Keep the WordPress nonce, permission checks, duplicate prevention, and the current navigation menu. Give an older starter-created draft a way to join this flow from the library without replacing user edits.
- Make browser autosave detect the completed WordPress mutation and expose the new pages in Preview. Verify actual publication status, original content, edits, refresh, and Undo. Ordinary intentionally drafted pages elsewhere in WordPress retain their chosen visibility.
- Exercise Seasonal templates, mixed Restaurant starter kit, Manage Specials and the Visit shortcut. Inspect relevant page/draft status, native editor and customer render, and preserve any prior workspace edits when Undo reverses an add or edit.

## File-level plan

`BAG-144 Save template additions in the private demo` owns `wp-content/themes/food-site/restaurant-starter.php`, `assets/inspect-admin.js`, the publication receipt and checkpoint hunks in `playground/workspace.mjs` and `guide.mjs`, and the related checks in `tools/editor-inspect.test.mjs`, `tools/verify-editor.mjs` and local workflow docs.

## Verification

- In the Codex browser, the Bakery form added Fall and Halloween in one batch. Bagged showed **Saving to this browser** followed by **Saved to this browser**. Fall appeared in Published pages. Editing its native heading while staying in Gutenberg saved automatically. Switching to Preview showed the edited text. Undo restored the original headline. Refresh restored the Fall preview. On final release `1e47eee0aa6d395c`, the form added Summer. The published page rendered, Save was disabled when current, and Undo removed Summer while Fall and Halloween remained.
- At 390 × 844, Scratch added Catering and Christmas together from the real Restaurant starter kit, received the two-page receipt, and rendered each page from Preview. The browser used the separate Scratch copy and preserved the fixture Bakery copy already saved at that origin. A detached WordPress test covered native submission, duplicate prevention, the archive checkpoint, restoring the prior state, and reopening the changed state in both starters. A second real WordPress check verified edited legacy drafts were added intact. No separate Publish action was used for template batches.
- The Visit shortcut rendered the Visit page in both Elementor’s Bagged pane and customer Preview. The phone Specials list was checked through the workspace toggle. Creating and editing a Special was outside the live browser proof for this template change.
