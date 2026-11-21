# Bagged portfolio handoff

Bagged is a WordPress restaurant-site builder demo. The landing lets a visitor try a menu change before opening a guided workspace. Each visitor can edit the fictional Bakery in a private WordPress copy, try a photo, preview the result, and save the copy in their browser. Home, Menu and Visit use native Elementor Free widgets. About, additional pages, site navigation and Specials use native WordPress.

## Local preview

- [Bagged product landing](http://localhost:46235/)
- [Sample Bakery](http://localhost:46235/demo/sample/)
- [WordPress workspace](http://localhost:46235/demo/)

Release `cfc5fb42c0933771` and local image `bagged-local:cfc5fb42c0933771` passed the route, 404, package and non-root container checks. The Codex browser changed a real menu price, applied a photo, and reopened both in a fresh tab. Native About and Add Page opened after resume. A native WordPress rehearsal verified adding a custom page to the primary navigation. [Browser acceptance](validation/BAG-018.md) · [Quality and defensive checks](validation/BAG-019.md) · [Authoring and hosting guide](LOCAL_WORKFLOW.md)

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
