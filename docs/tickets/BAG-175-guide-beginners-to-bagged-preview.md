# BAG-175 · Help a beginner find the customer view from the editor

In the first [Bakery QA](BAG-172-qa-adapt-the-sample-bakery-with-assistant.md), a beginner asked where to click to see what customers would see after a price change. Live Codex sent the person looking for an Elementor **Preview Changes** eye icon. The embedded workspace exposes **Preview my site** on desktop and **Preview site** on narrow layouts.

For a simple question about looking at the customer version, answer with the actual Bagged labels and provide a direct action that opens the current customer page. Give the provider the current workspace surface for less structured questions. Mixed requests that include a content edit still go through the normal review flow.

Retest from a disposable fresh session. Ask what to do before clicking. Verify the action opens the right page and the existing edit is visible. Keep the result separate from any nested-editor interaction blocked by browser automation.

**Verified locally.** From the exact live Elementor Text Editor for Seeded Rye, the beginner question received the actual labels and **Open customer preview**. Using it returned to Menu with the approved US$9.25 shown beside the right loaf. Screenshot `fresh-11` in `.local/bag172-qa/`. Direct native input remains a separate browser verification gap.
