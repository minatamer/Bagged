# BAG-064 Give owners a WordPress handoff and portable content

**Dependencies** · BAG-059 and the WordPress session bridge.

- Add a short handoff panel in the workspace with direct links to the WordPress owners of pages, menu, hours, photos and navigation. Give it a real download action with pending, success and error feedback.
- Write native WordPress WXR and bundle media bytes in a portable ZIP. Provide import instructions and distinguish content, attachments and WordPress theme settings. Avoid shipping database, credentials, installed code or browser state.
- Verify the package by importing into a separate fresh WordPress copy, checking editable pages, a menu or Special, and backed-up image references. Keep the active copy isolated.

## File-level commit plan

`BAG-064 Export native WordPress content for handoff` owns the handoff panel and navigation, WordPress export bridge and download owner, packaging, operator workflow, round-trip checks and ticket records. [Native WXR export](https://developer.wordpress.org/reference/functions/export_wp/) · [Playground import](https://developer.wordpress.org/playground/handbook/guides/import-content-with-blueprints/)

## Local evidence

- Downloaded the content bundle from Owner handoff in the Codex browser and observed the packing and success states.
- `tools/verify-content-handoff.mjs` imported the downloaded format into a separate, freshly seeded WordPress copy using the official WordPress Importer. It verified an editable page, a Special, two campaign drafts, navigation, attachment bytes, alt text and its featured-image association.
