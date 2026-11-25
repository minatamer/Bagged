# BAG-122 Keep landing navigation readable on narrow phones

## Audit

On the 320 × 667 in-app viewport, Get started split into two lines and its chevron drifted to the far side of the control. The landing otherwise had no horizontal overflow. Both hero actions fit, and Feature chapter navigation and photo switching worked with a clean URL.

## Plan and acceptance

Keep the two navigation labels on one line at 320 px, using tighter header spacing where needed. Retain the Bagged wordmark, rounded chevron, and 44 px minimum height. Recheck the first viewport, Features and Get started behavior, focus, and the two demo links at 320 px and tablet widths.

## File-level commit plan

`BAG-122 Keep landing navigation on one line on phones` owns the masthead rules in `landing/landing.css` and this ticket and its index and plan entries. Preserve the existing BAG-120 and BAG-121 hunks in that shared stylesheet.

## Verification

In-app screenshots before and after captured the wrapped and corrected header. At 320 × 667, Get started stayed on one line with a 44 px target, no page overflow, and both hero actions above the fold. Enter moved focus to the starter section and left the URL fragment empty. The Feature Design chapter and photo picker worked in the audit. The 820 px landing showed the same readable controls.
