# BAG-074 Align Elementor storefront sections across widths

In the Bakery workspace, the Editorial hero used a 51 px desktop gutter while the featured-card grid began at the frame edge. The gap between hero and features also disappeared on phone. Sections such as “At the counter” computed to inline elements when Elementor’s container styles were unavailable, so widths and margins were ignored.

Define the display and flow of the theme’s own Elementor sections and starter cards. Keep the existing hero and card grids. Verify equal left edges, measurable section spacing, and proportional cards at phone, tablet, and desktop widths.

## File-level commit plan

`BAG-074 Align Elementor storefront sections across widths` owns `wp-content/themes/food-site/assets/bakery.css` and this ticket’s index and commit-plan rows.

## Local evidence

Measured the restored Editorial home at 390, 768, and 1440 px in the Codex browser. The hero and feature section shared left edges of 17, 34, and 51 px inside the preview. The gap between them measured 38, 38, and 58 px, and the three photos had equal dimensions at each width. The 390 px Visit preview kept its intro and layout aligned and stacked Location and Hours at the same width.
