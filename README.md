<div align="center">

# Bagged

**Build a WordPress website for your F&B business.**

[Explore the demo](#explore-the-demo) · [Run locally](#run-locally) · [Documentation](docs/README.md)

<img src="docs/assets/bagged-wordpress-cover.png" width="1200" alt="Build your F&amp;B Business with WordPress, Elementor, and OpenAI assistance. The Bagged menu editor and Ask Bagged review sit over a cobalt collage of coffee, a croissant, a plated dish, and a spritz.">

</div>

Bagged brings real WordPress editing into a private browser workspace. Adapt a filled Bakery example or start with a blank site. Edit the menu, photos, pages, navigation and storefront design, then see what customers would see at desktop, tablet and phone widths.

## Explore the demo

| Start here | What you can do |
| --- | --- |
| **Edit the Bakery** | Change a menu price, replace the homepage photo, update opening hours or adapt the seasonal specials. The sample includes Elementor Free layouts and native WordPress blocks. |
| **Start from scratch** | Name your site, create pages from starter patterns, write your content and set a published page as your homepage. |
| **Preview and Inspect** | Check what customers see at three widths and use Inspect to find the matching editor control. |
| **Ask Bagged** | With a provider configured, get step-by-step help and review supported edits before applying them. |
| **Export your work** | Share a responsive PDF portfolio or download an editable WordPress project ZIP for a supported self-hosted staging site. |

The workspace autosaves supported edits to a single browser copy. **Save** captures it on demand, and **Undo** reopens the previous checkpoint. A copy can be reopened for two hours from its original start.

## Run locally

Use Node.js 24.22.3 or a newer patched release. From a fresh checkout, install the locked dependencies, seed the fictional Bakery, package the release, and start the local fixture server.

```sh
npm ci --ignore-scripts
node tools/wordpress.mjs seed --port=46235
node tools/wordpress.mjs export --port=46235
npm run package
node tools/serve.mjs --local --turnstile-fixture
```

Open the [landing page](http://127.0.0.1:46235/), [WordPress workspace](http://127.0.0.1:46235/demo), or [sample Bakery](http://127.0.0.1:46235/demo/sample/). The workspace uses WordPress Playground, so browser startup still needs access to its runtime. Local fixture admission needs no Turnstile key. Live local Turnstile, Ask Bagged setup, and frontend watch instructions are in the [local workflow](docs/LOCAL_WORKFLOW.md).

In the local workspace, use **Preview my site → Import** to turn a public HTTPS site into editable WordPress drafts. Review the pages, navigation and media before replacing the current copy. [Import setup and optional screenshot worker](docs/LOCAL_WORKFLOW.md#import-an-editable-site-from-a-url)

## Architecture and release status

The Node service serves the landing, the static Bakery, and versioned Playground assets. Turnstile protects workspace startup. WordPress and its database run inside each visitor’s browser. The Cloud Run service uses Secret Manager for live credentials and needs no hosted database.

The Scratch and Bakery walkthroughs and the local predeployment browser checks passed. Bagged is public on Cloud Run HTTPS. The hosted browser passed live Turnstile admission, Scratch refresh, and the Bakery Home editor startup. [Owner checklist](docs/tickets/BAG-160-run-complete-owner-acceptance.md) · [BAG-147 rollout](docs/tickets/BAG-147-deploy-bagged-to-cloud-run.md)

[Portfolio handoff](docs/PORTFOLIO_HANDOFF.md) · [Ticket index](docs/tickets/README.md) · [Preflight evidence](docs/tickets/BAG-180-prepare-local-release-and-public-handoff.md)
