# BAG-115 Undo a native Elementor publish that finishes an autosaved edit

The Home CTA started with Default width in Elementor Mobile Portrait. Selecting Custom exposed a width field. After a pause, entering 240 px and publishing immediately gave the correct 240 px Phone Preview and kept the Full and Tablet widths. Bagged Undo restored the original 313.88 px Phone Preview. Inspect reopened the native mobile Width on Custom with an empty value and Publish enabled. The empty Custom draft came from before the final 240 px value was published. See [BAG-104 case 64](BAG-104-remaining-bakery-widget-settings.md#live-evidence) and `115-01-native-phone-width-retained-after-undo.jpg`.

## Plan

1. Trace the actual Elementor autosave and Publish calls with an initial Custom width and a final 240 px edit. Check which revision disappears and which published document changes. Also publish another document while keeping the Home draft open to verify the boundary.
2. Group a consumed automatic checkpoint when its own published Elementor document is updated and the earlier checkpoint contained only that draft. Preserve explicit saves, independent edits, absent metadata, and removal of a draft without updating its own published document.
3. Add storage cases for publishing the final value between two autosaves, publishing an unrelated document, and discarding a draft. In the Codex in-app browser, wait for the empty Custom checkpoint, enter 240 px and publish before another autosave. Verify Full, Tablet and Phone and use one visible Undo. Confirm that the native Width reopens on Default with Publish disabled.

## Native checkpoint trace

In the pinned Elementor fixture, selecting mobile Custom produced revision 34 for the Home document and left the rest of WordPress unchanged. Publishing 240 px before the next autosave removed revision 34 and changed the published Home payload. That payload differed from the partial draft, which still had no pixel value. In a separate sequence, publishing Visit left an open Home autosave and its published Home fingerprint intact. The history rule now uses the consumed revision and the change to its own published document while keeping the existing automatic-only checkpoint boundary.

## Verification

On `336bcc3874bee6c8`, Inspect reopened the Home CTA in Elementor Mobile Portrait. Bagged completed the native Custom checkpoint with an empty width. The final 240 px entry was followed by native Publish in 565 ms, well within the 10-second autosave interval. The storefront rendered 240 px in Phone, 635.13 px in Tablet, and 341.95 px in Full. The button kept its Menu destination.

One Bagged Undo restored 313.88 px in Phone. Inspect reopened the same mobile control on Default, hid the Custom Width field, and left native Publish disabled. Screenshots `115-03` through `115-07` show the starting point, incomplete draft, three preview dimensions, and both restored surfaces. The browser storage harness kept the unrelated-publish and discard boundaries intact, and all 30 Node tests passed. See `115-02-storage-promotion-guards.jpg`.

## File-level commit plan

`BAG-115 Record the partial mobile width draft` owns this reproduction, plan, index entry, and commit plan.

`BAG-115 Group a finished Elementor edit with its partial autosave` owns the history rule in `playground/storage.mjs`, the storage regression in `tools/editor-browser-storage.mjs`, recovery documentation in `docs/LOCAL_WORKFLOW.md`, and this ticket's live evidence, index, and commit plan.
