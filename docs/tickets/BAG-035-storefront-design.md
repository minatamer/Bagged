# BAG-035 Design presets for the WordPress storefront

Give both demo starters independent choices for the customer homepage layout, the site palette, the heading and text pairing, and the header composition. Keep the seeded Bakery as the default. Storefront settings belong to WordPress and travel with the browser-saved copy.

## Plan and acceptance

- Counter uses the existing split hero and counterside photography. Editorial gives a centered masthead and a wide feature image. Market favors quick menu access, an asymmetric card and visibly framed food photography. Keep native Home content, its photo and customer links when switching.
- Each layout has its own entrance sequence tied to composition. Check text and primary actions throughout, with readable first paint, touch and keyboard parity, and no artificial waits. Review laptop, tablet and phone widths.
- Offer three contrast-checked palettes, three local font pairings and inline, centered and compact header styles. Check current-page indication, nested links and long labels. Use one validated WordPress design setting. Refresh preview from the same private WordPress instance.

Commit the theme layouts, design settings, native markup, motion and associated release asset declarations together. The workspace controls and page templates belong to BAG-036.

## Local evidence

- The real Bakery starter applied Editorial with Olive, Classic, and Centered. Its preview kept the original headline and hero photo, and the centered text and wide image used the distinct Editorial animations.
- The same copy applied Market with Ink, Modern, and Compact. The photo and card shared a row in the full preview. At a 379 px content width the photo moved above the card. At that width, Counter and Editorial also had no horizontal overflow. Checked each layout's distinct motion treatment, including the Counter CTA and photo at tablet and phone preview widths.
- In the isolated native WordPress Customizer, published Market, Olive, and Compact and confirmed all three settings on the customer page. At a 375 px content width, Enter expanded the compact menu, Catering showed as the current page, and there was no horizontal overflow.
- The standard palette and two new palettes passed scoped contrast checks for body copy, secondary copy, links, buttons, and the footer. The public release verifier passed eight Bakery pages, the 404, both Blueprints and 107 packaged files in release `c78447f416bf46f0`.
