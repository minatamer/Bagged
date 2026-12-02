# BAG-163 · Reliable website portfolio PDFs

Follow up on [BAG-158](BAG-158-export-responsive-website-portfolio-pdf.md). An owner export from the sample Bakery captured 2 of 24 requested previews. The remaining rows reported that the page could not open at the requested width. The PDF also needs a stronger portfolio layout.

## Acceptance

- Trace the failed boundary and fix it in the normal Preview → Export PDF flow. A healthy Bakery export includes every published page and Special at all three selected widths without warnings. Current-page and custom-width export remain available.
- Verify scoped capture, cancellation, retry, partial export, and stale-download behavior. Real missing content still has a precise, actionable recovery message. A partial file requires an explicit choice.
- Review existing responsive-site portfolio PDFs. Compare two or more ImageGen concepts at the same scale using a typical page and a dense page. Build the selected ideas into the renderer with measured text, responsive screenshots, navigation, and page furniture.
- Inspect actual exports at normal reading size and in a contact sheet. Compare a second design pass against the first using the same source data. Reopen and inspect the PDF offered by the app and record any evidence limits.

## Checkpoints

1. Reproduce the Bakery failure or establish the exact rejected capture condition with a bounded fixture.
2. Verify a complete export and inspect a typical and dense PDF. Apply one visual revision and recheck.
3. Compare the offered download against the source routes and selected widths. Record checked recovery and browser states.

## Findings and design decisions

- The earlier width warning grouped viewport setup and renderer failure. The fresh Bakery copy did not reproduce the reported 2-of-24 count. It did reproduce a separate false success. The first export reported all 27 views, but the downloaded pages showed unstyled HTML, missing photos and empty continuations. The live capture source still had the correct Fraunces heading, background and decoded photos. The renderer now copies scoped styles and assets before cloning and checks that the clone retains the storefront styling.
- Transport, viewport and renderer failures get one fresh attempt. Subsequent views still run if a view fails. The renderer request bypasses a stale asset response on its retry. The exporter checks the saved revision again after assembly.
- Put the site identity and example previews on the cover, provide a linked contents page for larger exports, and keep width and segment labels with the full captures. The complete screenshots have a positioned, searchable text layer and safe link annotations. Exported internal pages link to their PDF destinations. Private WordPress URLs are left out.
- Initial ImageGen concepts compared a quiet editorial cover and a compact cobalt layout at equal scale, each with a dense phone sheet. The next pass compared two index treatments using the actual nine Bakery routes. A final cover comparison used the first corrected download. The revision groups the title and scope on the left and sets the viewport captions on the same paper color as the previews.

### Research

- A recognizable opening screenshot establishes the project. Device captions and consistent placement make later screenshots easier to scan. [O’Brien Media redesign case study](https://obrienmedia.co.uk/uploads/documents/obrien-media-website-redesign-case-study.pdf#page=2)
- Side-by-side desktop and mobile previews let readers compare responsive behavior directly. [Marketing Clinic responsive example](https://assets.ctfassets.net/jg5hkinl6f23/NiaQjvsYUlQ3HDXYHti5N/1c62d255784f9d69ecd498b1986a6eea/Elements_of_web_design.pdf#page=77)
- Pull up the scope and place detailed results behind it. [City of Sacramento redesign case study](https://www.cityofsacramento.gov/content/dam/portal/it/digitalstrategy/Website%20Redesign%20and%20Cloud%20Migration.pdf#page=1)

## Local evidence

- WordPress package `84d13874860516d7`, with the final cover and index loaded from the local frontend watcher. The Codex browser used an isolated Bakery copy on port `46235`. Real Preview → Export PDF completed 27 of 27 views on desktop and in a 390 × 760 viewport. The selected routes were Home, Menu, Specials, Visit, About the bakery, Christmas at the Bakery, Pear and almond weekend, Saturday tasting table, and The autumn loaf. Capture widths were 1440, 768 and 394 CSS px.
- Reopened the final file from the browser download location. Strict pypdf and PDFium verified and rendered all 78 A4 landscape sheets. Read back all nine route destinations, folios and Bagged credit, searchable headline and holiday content, `US$10.50`, 208 large image placements, and 481 bounded link rectangles with valid internal destinations or external URI actions. The final file is 12,487,822 bytes, SHA-256 `61ad63ec3e561d577bcdfcfcc8de239166d66b8e3ce60d1ee4539c64491c2ce5`. Compared both cover passes at the same scale with the same nine Bakery routes.
- Escape during capture removed the frame, preserved the checked views, and returned to the download action. Export another PDF cleared the old download URL and reopened the selection.
- Injected two failed attempts for Bakery Home · Tablet in the disposable frontend. The other two views completed. An explicit partial download listed just Tablet omitted in the reopened file. In a separate run, Retry missed views resumed on Tablet at 2 of 3 and reached 3 of 3 without omissions. Removed the local injection and storage isolation after testing.
- A dense offline fixture used 15 long route labels, three viewport widths, mixed segment heights, and Latin and Japanese source text. All 41 sheets rendered. Confirmed the full currency and Unicode text layer in the PDF streams. This fixture exercises layout and metadata. Screen rendering of non-Latin titles depends on the browser's installed fallback fonts.
- Eight Node tests cover route and tile validation, a single transient retry, independence of later views, cancellation during retry, linked contents, run lengths, Unicode text metadata and safe link bounds.
- Scope of browser checks was the Codex in-app browser on a laptop with desktop and phone viewports. Hosted deployment, physical devices and print output were outside the local run.

## December Bakery photo follow-up

- The owner saw a photo error for desktop Specials. The capture previously rejected an undecodable responsive image before it could use the WordPress attachment or the matching bundled seasonal photo. The revised capture embeds a decoded image before rendering. It prefers the selected responsive source, then the image’s configured source and attachment URL, then its own bundled fixture if available. Photos that remain unavailable get one fresh capture attempt and an actionable message if that attempt also fails.
- The in-app progress card names the current page, such as **Exporting Home…** or **Exporting Specials…**. The bar still reflects completed work. The dialog names affected pages and widths when recovery is needed and offers **Try again** and **Download partial PDF** when some previews are ready.
- The focused regression tests cover the working desktop thumbnail, missing thumbnail with a working attachment, missing thumbnail and attachment with a matching Christmas backup, and an unrelated missing photo. All nine exporter tests passed.
- The December Bakery copy on local fixture build `b1712351cf9e8bff` exported every selected page at Full, Tablet and Phone widths in the Codex in-app browser. The exact browser download reopened as a 78-sheet PDF with all nine routes and three widths and zero omissions. Rendered all sheets and inspected the Specials photo at all three widths. **Export another PDF** cleared the previous download, and **Cancel** preserved the selection and left no capture frame. Restored local Codex mode on port `46235` after testing.
