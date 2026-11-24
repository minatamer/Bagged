# BAG-098 Keep Inspect focus through block-editor onboarding

In a fresh Bakery copy, activate the first About paragraph in Inspect. WordPress opens the right page, but its first-use Welcome to the editor dialog interrupts the automatic field selection. Closing the guide leaves no visible highlight on the requested paragraph.

## Plan

- Wait for both native onboarding dialogs, the Welcome guide and the new-page pattern chooser, before focusing the editor field.
- Treat the input used to dismiss onboarding as part of opening the editor. A subsequent user interaction in the editor can still cancel automatic focus.
- Retest the About paragraph in a fresh Bakery copy. Dismiss the Welcome guide and verify that the requested paragraph gets the visible focus highlight.

## Local evidence

Re-enabled the native Welcome Guide and started from the customer About page in the rebuilt Bakery. Activated the paragraph with Inspect, dismissed the guide, and verified the highlight on the original paragraph in the block canvas. Edited the highlighted paragraph, saved it in WordPress, verified the changed storefront and restored the original copy using Bagged’s visible Undo. The focused tests cover existing-page onboarding, both new-page dialogs and cancellation on ordinary user input. The release verifier passed.

## File-level commit plan

`BAG-098 Keep Inspect focus through block-editor onboarding` owns `wp-content/themes/food-site/assets/inspect-admin.js`, its focused regression check and the matching ticket records.
