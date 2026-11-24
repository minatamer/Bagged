# BAG-094 Keep the storefront name visible with a custom logo

The shared brand template renders the custom logo in place of the text name. Show the uploaded logo alongside the editable site title in the header and footer. Preserve the native logo link and separate Inspect targets for the logo and title. Verify both starters, narrow widths, and replacing or removing the logo.

## Local evidence

The native regression suite set a WordPress logo and site icon, verified the title and logo in both header and footer in each starter, removed the logo and verified that the title remained, then restored the original archived branding. The Bakery preview kept the photo and editable title beside one another at desktop and at a 390-pixel browser viewport with no header overflow. The run exercised adding and removing a logo. It used one uploaded fixture image.

## File-level commit plan

`BAG-094 Keep the storefront name visible with a custom logo` owns the shared theme brand template, its related stylesheet hunks, and the ticket records.
