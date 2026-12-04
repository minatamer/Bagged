# Bagged portfolio handoff

Bagged is a WordPress website builder demo for F&B businesses. The landing film shows a Bakery menu edit and the resulting customer page. Visitors can adapt the fictional Bakery in the native WordPress and Elementor Free editors or start with a blank site, then preview their changes at desktop, tablet and phone widths.

- **Elementor Free** handles the Bakery Home headline and photo, Menu dishes and prices, and Visit details.
- **WordPress** handles the About story, page patterns, homepage assignment, navigation, and Specials.
- **Bagged** brings those editors together with a customer preview and a same-browser save.

## Local preview

- [Bagged product landing](http://127.0.0.1:46235/)
- [Sample Bakery](http://127.0.0.1:46235/demo/sample/)
- [WordPress workspace](http://127.0.0.1:46235/demo)

Release `c5ec04764b2dc4bb` passed the local isolated Linux image rehearsal. Current evidence includes the [release preflight](tickets/BAG-180-prepare-local-release-and-public-handoff.md), [Scratch walkthrough](tickets/BAG-165-qa-scratch-to-bakery-with-assistant.md), [Bakery walkthrough](tickets/BAG-172-qa-adapt-the-sample-bakery-with-assistant.md), [quality checks](tickets/BAG-178-audit-quality-after-beginner-qa.md) and [defensive security review](tickets/BAG-179-review-public-release-security.md).

## Artwork

| Asset | Actual export and source |
| --- | --- |
| [README cover](assets/bagged-wordpress-cover.png) | 1800 × 840 PNG. The headline sits beside Bagged’s menu inspector and an Ask Bagged review. |
| [Upwork thumbnail](assets/bagged-wordpress-upwork.png) | 1200 × 900 PNG, 4:3. The selected **Editor and assistant** design puts the menu inspector and Ask Bagged review in front of a cobalt collage of coffee, a croissant, a plated dish, and a spritz. Checked at 200 × 150. |
| [Walkthrough proof screenshots](assets/) | The landing page, storefront, and editor captures document the earlier handoff. |

Both images use the Bagged and WordPress marks, landing-page color tokens, and bundled Inter and Fraunces typefaces. The menu inspector and Ask Bagged review come from earlier local QA captures of the Scratch workflow.

The replacement Upwork thumbnail in the Desktop walkthrough folder was verified against the repository PNG.

### Publishing a selected thumbnail

1. Export the selected 1200 × 900 Upwork version as `docs/assets/bagged-wordpress-upwork.png`.
2. In the same change, export the matching 1800 × 840 version as `docs/assets/bagged-wordpress-cover.png` and update the root README image description for the selected artwork.
3. Update `Upwork Thumbnail.png` in the Desktop walkthrough from the repository PNG and verify the matching SHA-256. Check the Upwork version at 200 × 150 and verify the root README references the paired wide PNG.

## Remaining acceptance

- The owner’s remaining local checks include applying a native WordPress and Elementor edit through the nested editors, using the native media picker, and physical-phone touch and keyboard behavior. [BAG-160 checklist and sign-off](tickets/BAG-160-run-complete-owner-acceptance.md)
- Cloud Run provisioning, hosted Turnstile and WordPress/Elementor checks, paid OpenAI activation, custom-domain connection and publication each belong to the owner-approved release. [Hosting runbook](LOCAL_WORKFLOW.md#google-cloud-and-cloudflare)

See the [redesign decisions](REDESIGN.md), [design lessons](DESIGN_LESSONS.md), [restaurant benchmarks](REDESIGN_RESEARCH.md), [ticket queue](tickets/README.md) and [file-level commit plan](tickets/COMMIT_PLAN.md). The original local build evidence remains in [BAG-006](validation/BAG-006.md).
