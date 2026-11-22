# BAG-038 Storefront media recovery and keyboard menu dismissal

The acceptance review found that a failed photo uses the browser's broken-image display and that the compact menu stays open on Escape. Keep each fix within the existing storefront.

- Distinguish a failed photo from a pending one, keep its layout footprint, and preserve the available image description for assistive technology. Cover failures observed before and after listener attachment.
- Let a visitor close Compact navigation with Escape and put focus back on its summary. Keep native click and keyboard activation.
- Retest ordinary image load, failure, and compact navigation. Preserve scroll CTA URLs and the established full motion.

## File-level plan

`BAG-038 Improve storefront media recovery and keyboard navigation` owns the changed storefront motion and navigation source, this ticket and its acceptance evidence.
