# Bagged portfolio handoff

Bagged is a restaurant website customization demo with native WordPress and Elementor Free. The landing film shows a Bakery menu edit and the resulting customer page. Visitors can try the same workflow in a private browser copy or start with a blank site, then preview their changes at desktop, tablet and phone widths.

- **Elementor Free** handles the Bakery Home headline and photo, Menu dishes and prices, and Visit details.
- **WordPress** handles the About story, page patterns, homepage assignment, navigation, and Specials.
- **Bagged** brings those editors together with a customer preview and a same-browser save.

## Local preview

- [Bagged product landing](http://localhost:46235/)
- [Sample Bakery](http://localhost:46235/demo/sample/)
- [WordPress workspace](http://localhost:46235/demo/)

The earlier portfolio rehearsal used release `cfc5fb42c0933771` and local image `bagged-local:cfc5fb42c0933771` for the route, 404, package and non-root container checks. The current local build and checks are recorded in the [acceptance notes](validation/BAG-037-038.md). [Earlier browser acceptance](validation/BAG-018.md) · [Quality and defensive checks](validation/BAG-019.md) · [Authoring and hosting guide](LOCAL_WORKFLOW.md)

The refreshed local release is `ed54bbbec109d058`. The workspace checks, security selection and subsequent fix are documented in the [quality ticket](tickets/BAG-079-code-quality-review.md), [security review](validation/BAG-080-security.md) and [launch-review privacy ticket](tickets/BAG-081-minimize-launch-review-data.md). The deployed provider and service limits remain a hosted release check. The existing portfolio artwork is retained with the release it originally captured.

## Artwork

| Asset | Actual export and source |
| --- | --- |
| [README cover](assets/bagged-readme-cover.png) | 1600 × 900 PNG. Uses the proper Bagged mark and wordmark next to the real landing and sample Bakery. |
| [Upwork thumbnail](assets/bagged-upwork-thumbnail.png) | 1200 × 900 PNG. Uses the real landing as the product visual. Checked at 200 × 150 for the wordmark, descriptor and product recognition. |
| [Landing capture](assets/bagged-landing.jpg) | Real desktop product landing and interactive menu proof. |
| [Bakery capture](assets/bagged-storefront.jpg) | Real desktop WordPress export, with the new Bakery identity and hero. |
| [Workspace capture](assets/bagged-editor.jpg) | Real restored workspace showing the guided controls and same-copy customer preview. |

The cover treatment uses the Bagged icon, a prominent **Bagged** name, the short label **WordPress Restaurant Builder** and live UI captures on blue and warm paper. The wide cover shows both product and storefront, while the separate 4:3 thumbnail gives more room to the landing proof. The final Upwork PNG is 678,158 bytes. A matching copy was saved to `C:/Users/minat/Downloads/bagged-redesign-upwork-thumbnail.png` and verified by SHA-256.

## Remaining acceptance

- The design and ticket-plan reviews are provisional. The in-app native file chooser stalled and the tool could read but could not target pointer controls inside the nested block editor. The native WordPress rehearsal exercised the upload, page and navigation mechanisms. The integrated browser tested the sample photo through the shared upload action and opened the actual native editors.
- WordPress Studio terms and the official Elementor MCP connector remain owner-only. The pinned official Playground CLI and browser runtime cover the validated local path.
- Cloud Run rollout, production Turnstile and its external Playground fallback, Cloudflare Registrar/DNS/TLS and hosted rollback are separate hosted acceptance checks. [Hosting runbook](LOCAL_WORKFLOW.md#google-cloud-and-cloudflare)

See the [redesign decisions](REDESIGN.md), [design lessons](DESIGN_LESSONS.md), [restaurant benchmarks](REDESIGN_RESEARCH.md), [ticket queue](tickets/README.md) and [file-level commit plan](tickets/COMMIT_PLAN.md). The original local build evidence remains in [BAG-006](validation/BAG-006.md).
