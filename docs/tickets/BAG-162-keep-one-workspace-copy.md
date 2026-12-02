# BAG-162 — Keep one active workspace copy per browser

- **Status** Implemented in local build `db8b01e865c95875`. Waiting for owner verification on disposable copies.
- **Owner example** After working in Scratch, choose **Edit the Bakery** on the landing page. The new Bakery should become the saved copy immediately after preparation.

## Expected behavior

- An explicit starter choice begins a fresh copy, including when the current copy uses that starter. Refresh and ordinary workspace links resume the current saved copy.
- Commit the prepared copy to the browser’s single recovery slot before replacing its predecessor. Canceling or failing during preparation keeps the previous copy available. The chooser tells users that starting fresh replaces their saved copy.
- Replacing a copy starts a new chat and Undo history. Tabs still showing the old copy close it after the replacement succeeds and offer the current copy. A stale tab cannot save or reset over the replacement.
- Keep the same two-hour lifetime and default local port. Verify Scratch to Bakery, Bakery to Scratch, same-starter replacement, refresh, cancellation, and stale-tab controls without touching the owner’s saved copy.

## Verification

- The focused test suite passed 70 checks. Replacement tests cover both starter links, a fresh instance of the same starter, ordinary resume, a canceled or failed start, two starts competing for the recovery slot, and stale-tab Save and Reset.
- The local server returned the updated landing and public Bakery starter links and workspace code on port 46235. The owner walkthrough tracks the remaining browser checks on disposable copies.
