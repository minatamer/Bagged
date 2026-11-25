# BAG-121 Say what Bagged does in the landing hero

The hero needs to tell first-time visitors what they can do. Use “Customize your F&B website in minutes” to cover restaurants, cafés, and bakeries. Lead the supporting copy with the benefit for guests, then explain the two starters and what visitors can customize in WordPress.

## Plan

1. Update the hero copy and browser tab title. Preserve a clear two-line headline with the existing navy and blue typography where there is room, and let the text wrap naturally in narrower spaces.
2. Set the official WordPress W mark inline with the name in the supporting copy. Bundle the unmodified gray SVG from WordPress 7.1.5's `wp-admin/images/wordpress-logo-gray.svg`. Keep the visible text for reading and accessibility. [WordPress logo reference](https://wordpress.org/about/logos/)
3. Verify the packaged landing and visually check the title, supporting line, and demo actions at desktop, tablet, and phone widths.

## File-level commit plan

`BAG-121 State the restaurant website promise in the hero` owns the title and copy hunks in `landing/index.html`, the hero copy styles in `landing/landing.css`, `landing/wordpress-mark.svg`, its packaging entry in `tools/release-inputs.mjs`, and this ticket and its index and commit plan entries. The action icon hunks in the shared files belong to BAG-120.

## Local evidence

Verified the revised browser title and accessible heading in the Codex in-app browser at 320, 360, 820, and 1366 px. Rechecked the benefit-led copy and its two-paragraph hierarchy at 320, 820, and 1366 px. Both demo actions stayed in the first viewport, Features started below it, and the page had no horizontal overflow. Release `d22aca8b13130fce` passed packaged verification.

Release `87609350a21c3d1b` passed packaged verification. The inline W mark loaded at 360 and 1366 px, stayed with the visible WordPress name, and caused no horizontal overflow. Its empty alternative text leaves the visible name as the single spoken reference.
