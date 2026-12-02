# BAG-173 · Include real prices in the Bakery menu review

[BAG-172](BAG-172-qa-adapt-the-sample-bakery-with-assistant.md) found that **Review the existing menu** returned real dish names while Codex could not verify their prices. A named Country Sourdough query returned US$8.50 and matched Preview. The broad request uses the word “prices” while the Elementor controls are indexed as “price.”

Normalize the ordinary plural when ranking the catalog. Verify the broad prompt sees exact prices for multiple existing items, and leave the edit gated behind a separate selection and review.

**Verified locally.** A fresh Bakery request for the current menu and prices returned twelve real items. Country Sourdough at US$8.50 and Butter Croissant at US$4.00 matched customer Preview. An intentionally ambiguous follow-up asked the visitor to choose a loaf and offered replies before a review was created. The Seeded Rye review then showed US$9.00 → US$9.25 and Preview agreed after approval.
