# Bagged

![Bagged restaurant builder with the interactive menu demo and sample Bakery](docs/assets/bagged-readme-cover.png)

Bagged is a restaurant website customization demo built with WordPress and Elementor Free. Start with the fictional Bakery or an empty site, then make it yours in the native editors.

- **Elementor Free** opens the Bakery Home, Menu and Visit layouts. Change a headline, swap a photo, update a price, or revise the opening hours.
- **WordPress** lets you edit the About page with blocks, add a page from a restaurant pattern, set up navigation, or publish a Special with a featured photo.
- **Bagged Preview** shows your changes at Full, Tablet and Phone widths. Save your private Playground copy to resume in the same browser.

Browse the static [sample Bakery](http://127.0.0.1:46235/demo/sample/) or open the [local editing demo](http://127.0.0.1:46235/demo/) after starting the server below.

## Local workflow

Use Node.js 24.22.3 or a newer patched release and install the locked packages. Run these commands from the repository root.

```sh
npm ci --ignore-scripts
node tools/wordpress.mjs seed
node tools/wordpress.mjs start --editor
```

Open `http://127.0.0.1:46233/` in the Codex in-app browser. Use Elementor for Home, Menu and Visit, the block editor for About or a custom Page, and the WordPress dashboard for navigation and Specials. Stop the authoring server before exporting. For a previously seeded project, follow the [fixture upgrade and backup notes](docs/LOCAL_WORKFLOW.md#wordpress-authoring).

```sh
node tools/wordpress.mjs export
node tools/package.mjs
node tools/serve.mjs --local
```

Copy `.env.example` to `.env` for runtime settings. Copy `.env.local.example` to `.env.local` and put both keys from the same local Managed widget there. Both populated files are ignored. Run `npm run check:local` before starting the server to confirm the effective profile and demo URL. Follow the [Turnstile instructions](docs/LOCAL_WORKFLOW.md#local-turnstile). Open `http://127.0.0.1:46235/` for the landing, `/demo/` to edit the Bakery or start from scratch, and `/demo/sample/` to browse the public Bakery. For offline work and `node tools/verify.mjs`, start the release server with `--local --turnstile-fixture`.

- [Authoring, backup and release](docs/LOCAL_WORKFLOW.md)
- [Redesign acceptance](docs/validation/BAG-018.md) and [initial feasibility evidence](docs/validation/BAG-001.md)
- [Portfolio assets and local handoff](docs/PORTFOLIO_HANDOFF.md)

## Project documentation

- [Redesign specification](docs/REDESIGN.md), [PM overview](docs/REDESIGN.html) and [original engineering blueprint](docs/WORDPRESS_DEMO.md)
- [Implementation ticket queue](docs/tickets/README.md)
- [Merged build lessons](docs/LESSONS_LEARNED.md) and [source files](docs/references/build-lessons/README.md)
- [Design lessons from the portfolio](docs/DESIGN_LESSONS.md) and [restaurant benchmarks](docs/REDESIGN_RESEARCH.md)
- [Bagged naming decision and research](docs/references/naming/FOOD_SITE_NAMING_RESEARCH.md)
