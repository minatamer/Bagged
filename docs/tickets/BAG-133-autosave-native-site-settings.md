# BAG-133 Save native WordPress site settings automatically

WordPress's General and Reading forms keep unsubmitted changes in the page. The Customizer and navigation editor have their own commit actions. Bagged's existing browser checkpoint can only capture writes after WordPress accepts them.

## Plan

1. Track supported settings and navigation edits inside WordPress. After an editing pause, save through the native handlers without navigating away.
2. Use the same save path when Bagged Save or Preview is clicked. Keep pending edits visible and preserve focus, scroll, and newer edits made during a save.
3. Require the native controls for administrative fields, explicit scheduling, and creating a first navigation menu. Keep WordPress nonces, permissions, and validation in place.
4. Confirm the values persisted in the browser checkpoint, Preview opens with the latest settings, and Undo can restore the previous change.

## File-level commit plan

`BAG-133 Autosave WordPress site settings` owns `wp-content/themes/food-site/settings-autosave.php` and `assets/settings-autosave.js`, their wiring in the theme's `functions.php`, `inspect-admin.php`, `assets/inspect-admin.js` and `tools/release-inputs.mjs`, the Customizer copy in `design.php`, the workspace bridge in `playground/guide.mjs` and `playground/workspace.mjs`, `tools/settings-autosave.test.mjs` and the scope test in `tools/editor-inspect.test.mjs`, and the operator note, ticket, index and commit-plan rows.

## Verification

- In the Codex in-app browser, changed the site title and week start in native General Settings without clicking Save Changes. The fields stayed in place, and the new values survived a refresh at 390 px.
- At 390 px, changed the week start again and immediately opened Bagged Preview. The edited value was still set when reopening General Settings. Undo restored the previous value in General Settings.
- A Customizer palette change published automatically and was visible on the customer page. Bagged Save applied a new homepage, which rendered at Home. An edited existing navigation menu name was still set after reopening the menu.
- Focused tests cover the allowed WordPress options, custom date formatting and retry, overlapping edits, explicit schedules, first-menu creation, and the native Media Settings and menu locations write paths. Media Settings and menu-location submission were checked in automation, not through a full browser edit.
- All 30 focused tests passed. Local release `0159499fca1aee6e` passed packaged verification and is running on the usual port.
