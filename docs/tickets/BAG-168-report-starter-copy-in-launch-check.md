# BAG-168 · Report unfinished starter copy and distinguish header links

[BAG-165](BAG-165-qa-scratch-to-bakery-with-assistant.md) published five pages. The launch check said **No automatic findings** while Home still had starter instructions and an image prompt. The assistant described an empty list of content links without acknowledging the real header menu. The first report is `27-launch-review.jpg` in `.local/bag165-qa/`.

Report detectable Bagged starter copy with a page-specific edit link. Pass separate samples of header links and page-body links to the assistant. In a fresh build, check a published starter page and compare the report with the actual Preview and header.

**Verified** The clean Northstar run scanned all five routes, reported starter copy on About, Menu and Visit, and correctly acknowledged Menu, Visit and About in the header. Unit coverage distinguishes header links from an empty list of links in the main content.
