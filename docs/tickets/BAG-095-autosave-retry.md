# BAG-095 Recover from temporary browser checkpoint failures

Check whether a temporary WordPress or browser-storage error can leave a successfully saved native edit without a browser checkpoint. Exercise the error while the visitor is on Preview. Keep retry bounded and retain the existing cross-tab, expiry, size and Reset rules. Verify actual stored revisions and Undo eligibility.

## Local evidence

An interrupted checkpoint cleared the dirty flag. The existing background poll only ran on the WordPress view, leaving Preview without a retry until another change. The checkpoint now makes up to two retry attempts for a transient failure and preserves Undo history. Three focused tests cover recovery in Preview, persistent errors, and conflicts, expired sessions and oversized copies. Both starters also passed an edit, reload and Undo in the in-app browser. A reload during an uncommitted editor edit can still restore only the last checkpoint.

## File-level commit plan

`BAG-095 Retry temporarily interrupted browser checkpoints` owns the recovery hunks in `playground/guide.mjs`, `tools/editor-autosave.test.mjs`, and this ticket's index and plan entries.
