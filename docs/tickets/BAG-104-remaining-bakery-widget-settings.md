# BAG-104 Verify remaining Bakery widget settings

Queued after [BAG-103](BAG-103-fresh-wordpress-media-upload.md). Use the [BAG-097 live matrix](BAG-097-native-bakery-editor-ui.md#live-evidence) as the baseline. The previous pass already exercised content, links, image replacement and resolution, CTA border radius and a widget CSS ID.

## Next session

- Inventory the editable controls exposed by the actual Home, Menu and Visit Elementor widgets and the native About blocks. Mark previously verified controls from BAG-097, then list the remaining controls by widget or block and by Content, Style and Advanced where available.
- Start with heading and text alignment and typography, image presentation, button states, and widget spacing or responsive overrides where the editor exposes them. Check each remaining storefront-facing control independently. Record which controls repeat across widgets and which behave differently across templates or viewport sizes.
- For each edit, use a fresh disposable Bakery copy or a verified baseline. Capture the original, open the exact native control from Inspect where supported, make one change, and save or publish through WordPress. Wait for Bagged to checkpoint the edit. Check the intended change and neighboring layout in customer Preview, including desktop, tablet and phone for responsive controls. Use visible Bagged Undo and verify the original value and rendering before moving on.
- Use the Codex in-app browser throughout. Capture the changed and restored previews and any Inspect highlights under `.local/editor-native-ui/follow-up/`. Record controls blocked by the browser or native editor separately from confirmed checks. File, fix and validate any product defects under separate ticket prefixes.

## File-level commit plan

`BAG-104 Plan the remaining Bakery widget checks` owns this ticket and its entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.
