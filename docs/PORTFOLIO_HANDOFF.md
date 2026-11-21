# Bagged portfolio handoff

Bagged is a reusable WordPress site starter demonstrated through a fictional bakery. Home, Menu and Visit use native Elementor Free widgets. The twelve sample prices are editable USD text. Specials use WordPress drafts, publishing and featured images. Simply Static Free publishes the seven customer pages and a themed 404. The separate guide boots its own temporary WordPress copy for real edits.

## Local preview

- Bakery at `http://localhost:46235/`
- Temporary editor at `http://localhost:46235/editor/`
- Final package `8e1ae577dbe9c590` and local image `bagged-local:8e1ae577dbe9c590`

The image runs as UID 1000. The Bakery, guide and 404 passed HTTP checks. Start fails closed without hosted Turnstile configuration. The local stub verified the eight-call concurrency limit and recovery after rejection and timeout. [Local workflow](LOCAL_WORKFLOW.md) · [Native rehearsal](validation/BAG-006.md) · [Security evidence](validation/BAG-007-security.md)

## Artwork

| Asset | Actual export | Source and check |
| --- | --- | --- |
| [README cover](assets/bagged-readme-cover.png) | 1600 × 900 PNG, 745,631 bytes | Separate wide layout with a plum background, cream Bagged typography and the real desktop storefront. |
| [Upwork thumbnail](assets/bagged-upwork-thumbnail.png) | 1200 × 900 PNG, 906,406 bytes | Exact 4:3 composition on warm paper. Checked in full and at 200 × 150 for the name, label, product recognition and margins. |
| [Storefront screenshot](assets/bagged-storefront.jpg) | Browser capture | The final local Bakery home. The image was used directly in both layouts. |
| [WordPress guide screenshot](assets/bagged-editor.jpg) | Browser capture | The final local guide, with its real temporary WordPress dashboard open. |

Both layouts set **Bagged** as the largest text, use **WordPress site starter** as the functional label and give the real Bakery capture the main visual space. The separate compositions use Bagged's plum and warm-paper palette and the site's editorial type. The storefront bread image was originally generated for the project. [Photography record](../fixtures/media/README.md)

The selected thumbnail was saved as `C:/Users/minat/Downloads/bagged-upwork-thumbnail.png`. Its SHA-256 matches the repository asset.

## Remaining acceptance

- Owner review is provisional for the ticket plan, visuals and selected security fixes. The in-app browser verified the original native Elementor canvas and the full-recipe saves through the native APIs. The remaining guest acceptance pass includes direct pointer interaction in each embedded exercise.
- WordPress Studio terms and the official Elementor MCP app password and connection need the owner. The pinned official Playground CLI covers local authoring.
- The Cloud Run rollout, Secret Manager and live Turnstile, external Playground fallback, Cloudflare Registrar, DNS and TLS remain for the hosted release. Use the paired release receipt and keep an active rollback revision. [Hosting runbook](LOCAL_WORKFLOW.md#google-cloud-and-cloudflare)

The last handoff usage check reported 34% remaining, above the 10% cutoff. Local changes were split into ticket-prefixed commits. [File allocation](tickets/COMMIT_PLAN.md)
