# Bagged

![Bagged WordPress site starter with the real sample Bakery homepage](docs/assets/bagged-readme-cover.png)

A WordPress website starter for restaurants, cafés, and bakeries, with Elementor Free layouts and editable menus, hours, and seasonal specials.

## Local workflow

Use Node.js 24.18 or later and install the locked packages. Run these commands from the repository root.

```sh
npm ci --ignore-scripts
node tools/wordpress.mjs seed
node tools/wordpress.mjs start --editor
```

Open `http://127.0.0.1:46233/` in the Codex in-app browser. Use WordPress **Pages → Home**, **Menu** or **Visit** to open Elementor. Use **Specials** in the dashboard to publish announcements. Stop the authoring server before exporting.

```sh
node tools/wordpress.mjs export
node tools/package.mjs
node tools/serve.mjs --local
```

Open `http://localhost:46235/` for the public Bakery and `http://localhost:46235/editor/` for the temporary editor. Run `node tools/verify.mjs` while the release server is running. Local Start uses the deterministic verifier.

- [Authoring, backup and release](docs/LOCAL_WORKFLOW.md)
- [Feasibility evidence](docs/validation/BAG-001.md)
- [Portfolio assets and local handoff](docs/PORTFOLIO_HANDOFF.md)

## Project documentation

- [Product and engineering blueprint](docs/WORDPRESS_DEMO.md) and [PM overview](docs/WORDPRESS_DEMO.html)
- [Implementation ticket queue](docs/tickets/README.md)
- [Merged build lessons](docs/LESSONS_LEARNED.md) and [source files](docs/references/build-lessons/README.md)
- [Bagged naming decision and research](docs/references/naming/FOOD_SITE_NAMING_RESEARCH.md)
