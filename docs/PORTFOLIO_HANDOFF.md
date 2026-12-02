# Bagged portfolio handoff

Bagged is a WordPress website builder demo for F&B businesses. The landing film shows a Bakery menu edit and the resulting customer page. Visitors can adapt the fictional Bakery in the native WordPress and Elementor Free editors or start with a blank site, then preview their changes at desktop, tablet and phone widths.

- **Elementor Free** handles the Bakery Home headline and photo, Menu dishes and prices, and Visit details.
- **WordPress** handles the About story, page patterns, homepage assignment, navigation, and Specials.
- **Bagged** brings those editors together with a customer preview and a same-browser save.

## Local preview

- [Bagged product landing](http://127.0.0.1:46235/)
- [Sample Bakery](http://127.0.0.1:46235/demo/sample/)
- [WordPress workspace](http://127.0.0.1:46235/demo/)

Release `c5ec04764b2dc4bb` passed the local isolated Linux image rehearsal. Current evidence includes the [release preflight](tickets/BAG-180-prepare-local-release-and-public-handoff.md), [Scratch walkthrough](tickets/BAG-165-qa-scratch-to-bakery-with-assistant.md), [Bakery walkthrough](tickets/BAG-172-qa-adapt-the-sample-bakery-with-assistant.md), [quality checks](tickets/BAG-178-audit-quality-after-beginner-qa.md) and [defensive security review](tickets/BAG-179-review-public-release-security.md).

## Artwork

| Asset | Actual export and source |
| --- | --- |
| [README cover](assets/bagged-wordpress-cover.png) | 1600 × 900 PNG. The native Elementor menu editor and public Bakery sit side by side on a cobalt grid. |
| [Upwork thumbnail](assets/bagged-wordpress-upwork.png) | 1200 × 900 PNG, 4:3. The editor fills the image, with a smaller Bakery storefront inset. Checked at full size and at 200 × 150. |
| [Earlier handoff assets](assets/) | The original redesign cover and proof screenshots remain available for historical reference. |

Both images use the canonical Bagged mark and the label **WordPress Website Builder**. The real editor capture shows the US$9.85 Country Sourdough test edit. The second view is the real public sample storefront, captured through the in-app browser. The built-in ImageGen backdrop used this design brief: “Warm woven cream paper with sparse navy speckles and a soft fold near the bottom right, without words, logos or interface.” The interface and type were laid out separately to keep the observed editor controls and amounts exact.

The final Upwork copy in Downloads was verified against the repository PNG. Its SHA-256 is `b2861f760ab8bb3deedcdb13665c06fc8fb6160b95dcf59cd61c582400804bd0`.

## Remaining acceptance

- The owner’s remaining local checks include applying a native WordPress and Elementor edit through the nested editors, using the native media picker, and physical-phone touch and keyboard behavior. [BAG-160 checklist and sign-off](tickets/BAG-160-run-complete-owner-acceptance.md)
- Cloud Run provisioning, hosted Turnstile and WordPress/Elementor checks, paid OpenAI activation, custom-domain connection and publication each belong to the owner-approved release. [Hosting runbook](LOCAL_WORKFLOW.md#google-cloud-and-cloudflare)

See the [redesign decisions](REDESIGN.md), [design lessons](DESIGN_LESSONS.md), [restaurant benchmarks](REDESIGN_RESEARCH.md), [ticket queue](tickets/README.md) and [file-level commit plan](tickets/COMMIT_PLAN.md). The original local build evidence remains in [BAG-006](validation/BAG-006.md).
