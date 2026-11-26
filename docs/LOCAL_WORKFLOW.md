# Bagged local workflow

## WordPress authoring

The pinned Playground CLI runs WordPress 7.1.5, PHP 8.3, Elementor Free 4.4.1, and Simply Static Free 3.8.27 on the project's loopback port. The full WordPress installation and SQLite database sit in ignored `.local/site/`. The vendor archives are downloaded from WordPress.org into `.local/packages/` and checked against their recorded SHA-256 values.

`node tools/wordpress.mjs seed` explicitly provisions the Bakery. The theme and plugin sources live under `wp-content/`. `fixtures/` owns the sample content and IDs, `design/` owns the starting palette and type roles, and `elementor/` contains the document layout recipe. The image provenance is in [Bakery photography](../fixtures/media/README.md).

Use `node tools/wordpress.mjs start --editor` for the synthetic admin in the in-app browser. Use `start` for anonymous authoring-site checks. Ordinary startup preserves posts, media and the database. `sync` copies only the repo's Food Site theme and Food Site Core plugin into the authoring copy. Stop the site before changing ports or running seed/export commands.

- **Home** has separate native Elementor widgets for headline, introduction, actions and hero photo. The canvas shows each editable section.
- **Menu** groups 12 editable rows. Duplicate the full row container in Elementor. Edit its name, price and short description in the row, then replace the Image widget and edit the longer description in the nested details container. For the native Restaurant starter menu, add an Image block inside the row’s details group. The category rail follows the section labels and anchors. An item can also open with text alone. Use USD text, including for adaptations.
- **About** opens as regular WordPress blocks, with the story, a replaceable photo and a Visit link. Use **Pages → Add New** and **Appearance → Menus** to add another page to the primary navigation.
- **Visit** uses Elementor for its location, opening hours, and photo. Open **Pages → Visit → Edit with Elementor**. The fictional address and hours stay labeled as examples.
- **Specials** uses regular WordPress publishing and featured images. A published Special gets an archive card and detail page. Moving it to draft drops it from the WordPress archive and the next clean export.

The default seed preserves existing owned records and adds missing fixtures by stable key. It adds About to a pristine starter menu once, while respecting customized menus. To reproduce the full redesigned Elementor layouts, seed a fresh authoring copy. Review and back up the authoring copy before using `seed --restore` to re-apply the fixture documents, settings, managed navigation entries and Special records. Promote accepted authoring edits to the source recipe before packaging a matching release.

To adapt a new demo, copy the repository to a separate workspace and seed a fresh instance. Update the site title and navigation in `fixtures/site.json`, customize Menu and Visit in `fixtures/bakery.json`, and change the editorial content or layout in `elementor/bakery.php`. Prices can be empty strings where a row has no price. To omit Specials, remove their menu entry, Home callout and fixtures before seeding the new copy. Keep the original Bakery workspace for the portfolio.

## Backup and restore

Stop Bagged before making a backup. Copy the whole ignored `.local/site/` directory to a private dated folder under `.local/backups/`. Keep this private because it contains the local database and editor account. Store a matching copy of the versioned fixture inputs separately if you need to rebuild the public package.

Restore into another checkout or first retain the current `.local/site/` under a different ignored path. Put the backup at `.local/site/` in the restore target. Reopen it at the original loopback address after stopping the other copy so stored Elementor URLs still resolve. If you move it to a new origin, update stored Elementor URLs before checking links and images. Confirm the active theme, Home layout, Media library and a published Special before replacing a working copy. Full local backups are independent from the public Blueprint.

## Release

Use Node.js 24.22.3 or a newer patched release. Before promoting an image, confirm its `node --version` and keep the matching release receipt. The Dockerfile pins the November 2026 Node 24 security patch. [Node.js security release](https://nodejs.org/en/blog/release/v24.22.3)

Run `node tools/wordpress.mjs export` against a stopped authoring site. The script verifies the anonymous loopback homepage before starting the pinned Free plugin. It bounds retries for Playground's first-request self-redirect. Simply Static exports the customer routes, public dependencies and theme 404 to a fresh ignored directory. The script services the plugin's local health check during the export. If interrupted, `export --resume` reuses the recorded job and destination. Verify its final log if a required output is missing.

`node tools/package.mjs` builds the product landing, the static Bakery and the workspace alongside a hash receipt at `dist/release.json`. Keep that receipt with the shipped image and retain the previous compatible release. Restart the local release server after packaging so it loads the new receipt. `node tools/serve.mjs --local` binds to loopback and defaults to [live local Turnstile](#local-turnstile). The visitor entry points are `/`, `/demo/` and `/demo/sample/`. Previously shared `/editor/` and `/bakery/` paths redirect to their new locations.

The workspace starts a private WordPress copy in Playground. **Edit the Bakery** loads the sample pages, menu, Specials and photos. **Start from scratch** opens the same editors and theme with an empty site. The sidebar opens WordPress, native page patterns, the Storefront Design Customizer and Media. Use **Preview my site** to view published pages or saved drafts at Full, Tablet and Phone widths. Replay the guided tour from the sidebar.

Use **Site Identity** in the WordPress Customizer for the business name, tagline, logo and site icon. **Storefront design** controls the homepage layout, palette, fonts and navigation layout. Use **Appearance → Menus** to change the actual links and **Settings → Reading** to choose the homepage. The demo admin hides Posts, Comments, Plugins, Users and Updates. Pages and Specials are the content types used by the Bakery.

Use **Restaurant starter kit** to add editable Home, Menu, About, Visit, Catering or Events pages in the private WordPress demo. Open **Add a page** to insert a restaurant page or section pattern directly in the block editor. Bakery starts with a Home heading edit in Elementor. Scratch starts with adding a Heading widget and saving a draft.

Bagged keeps one recovery copy of WordPress edits and attachments in first-party IndexedDB. It checkpoints successful native saves and autosaves. Playground sets WordPress’s native autosave interval to 10 seconds. Inside the private demo, Bagged also saves native Elementor edits to the actual WordPress document after a short pause. An existing published page updates in the private copy, and a draft stays a draft. **Save** applies pending editor changes and updates browser recovery when needed.

Elementor opens with **Site preview** beside its controls. It uses the same WordPress customer route as **Preview my site**. Use **Editing canvas** to select, add, drag or rearrange widgets. The canvas fits the editing area and keeps editable dish details visible. The customer view uses the interactive dish dialogs and the theme’s full visitor behavior. The sidebar or phone header opens full Bagged Preview with **Inspect** and device widths. Preview applies pending supported edits before opening the current page.

Site identity, locale display formats, homepage, and media-size settings save in place after an editing pause. Existing navigation menus, menu locations and the active theme's Customizer use their native WordPress save actions. Bagged Save and Preview finish these changes immediately. Administration settings, a new menu, and deliberate draft or schedule actions use WordPress's native confirmation.

Refreshing a compact saved copy or replacing its runtime for Undo loads the release's pinned WordPress and SQLite files before importing the checkpoint. The regular Playground restore remains available for older formats or when the bundle could not open. The package step caches and verifies the WordPress core archive on its first build.

Opening `/demo/` or choosing the saved copy’s starter reopens it within two hours of the original start. Each archive is limited to 50 MiB. The latest version and up to four Undo versions share 100 MiB of browser storage. **Save** captures the current WordPress state on demand. **Undo** opens the previous checkpoint and preserves the original deadline. Compatible database-only edits restore in the open WordPress instance. When a full restore is needed, the current screen stays visible while its replacement opens in the background. Undo returns to the same editor or preview page when it still exists. A checkpoint can contain recoverable drafts alongside published pages, and edits saved together can share a checkpoint. Use the native editor’s own Undo for work that has yet to reach WordPress. **Replay Tour** reopens the walkthrough, and **Reset** clears the live session and saved versions. Selecting a different starter keeps the earlier saved copy available until you confirm replacement.

For consecutive automatic saves of the same Elementor draft, Bagged keeps the latest draft and the checkpoint that preceded it. Publishing that page groups the consumed automatic saves and Publish into one Undo step, including edits made after the last autosave. An explicit **Save** in Bagged or a checkpoint containing another WordPress edit keeps its own Undo step.

To skip future Undo confirmations, select **Don’t show this again** and confirm **Undo change**. Bagged remembers this preference in the same browser across refreshes and demo copies. **Keep editing** or Escape leaves the preference as it was.

### Editing assistant

Open **Ask Bagged** after the Bakery or Scratch workspace is ready. Use one message for a set of changes. Review the exact fields and values, then choose **Apply** or **Open in WordPress**. The assistant works on saved WordPress fields. Save any edits still open in a native form before applying a review. Applying uses the existing browser checkpoint and Undo when available.

With `FAKE_MODE=false` and `PAID_DEMO_ENABLED=true`, the loopback server defaults to the signed-in Codex CLI. Set the absolute `CODEX_EXECUTABLE` in `.env` if discovery needs a path. To use the API locally, set `AI_PROVIDER=openai` in `.env` and `OPENAI_API_KEY` in `.env.local`, then restart the server. `BAGGED_OPENAI_MODEL` in `.env` optionally overrides the OpenAI model. `FAKE_MODE=true` enables local fixtures. Set `AI_PROVIDER=fixture` to test the assistant independently while keeping real Turnstile. Fixture replies are labeled and still exercise real WordPress writes.

Cloud Run defaults to OpenAI when paid AI is enabled. Start with `PAID_DEMO_ENABLED=false`. Enable paid calls after the release gate passes and `OPENAI_API_KEY` is available from Secret Manager. While disabled, manual editing and local launch findings remain usable. Hosted chat reuses Start verification and has per-session and instance limits. Conversations are transient and relevant field values are sent with each request. Local Codex and test fixtures are excluded from hosted selection.

Use **Run a launch check** in Ask Bagged to review published pages. The check reads the rendered WordPress copy without requesting links found in the content. When available, the AI provider prioritizes recommendations from your current question and the scan’s published-page observations and findings. Edit requests use editable fields, including draft values, and prior chat turns. Use the header buttons to expand, return to compact mode or minimize the chat into its icon.

Open **Content → Seasonal templates** in either starter. Pick a collection or event, then click **Add selected pages**. The pages are published inside the private demo and autosave to this browser. Open **Preview my site → Page → Published pages** or use the editor link in the library. Select an older template draft and use the same add action to bring it onto the site. Bakery templates include finished copy and photos. Scratch templates include editable prompts. **Restaurant starter kit** supports mixed batches such as Catering and Christmas. Use **Manage Specials** for individual announcements, and **Site tools** for import and owner handoff.

Use the **WordPress** toggle to return to the last editor or admin screen after Preview. It also remembers that screen if you refresh from Preview while the saved copy is available.

When validating user-facing changes, capture the actual Codex browser state for the changed entry point. Record the build, checks, observations and gaps in the ticket. Delete temporary screenshots and test outputs after review unless the owner asks to keep them.

Open **Owner handoff** for the editor shortcuts and portable ZIP. It contains WordPress WXR, local uploads and a map of their old URLs. Enable the corresponding theme and plugins on the destination, import the WXR through WordPress, use the included uploads to reconnect media, then review homepage and navigation assignments. The round-trip check uses WordPress Importer 0.9.7 in two temporary copies. Place the [official importer archive](https://downloads.wordpress.org/plugin/wordpress-importer.0.9.7.zip) at `.local/packages/wordpress-importer.0.9.7.zip` and run `node tools/verify-content-handoff.mjs` after preparing the local WordPress files.

**Import a public site** scans a public HTTPS restaurant page and, when available, up to two related pages on the same hostname. The preview screenshot is rendered from sanitized static data. Menu amounts are imported only when the source establishes USD. Applying creates private draft pages and can optionally select a Bagged layout. Existing pages and menus remain available. Capture reuses the verified Start session with up to four captures per session, two active per instance and a 60-capture rolling day window. Hostname, DNS, TLS, content type and byte limits apply to every allowed file.

### Local Turnstile

1. In Cloudflare Turnstile, add a dedicated **Bagged local** widget in **Managed** mode, with pre-clearance off. Allow `localhost` for the default `http://localhost:46235` origin. If you deliberately use `127.0.0.1`, allow that hostname instead and set `FRONTEND_ORIGIN` to its exact scheme, host and port. [Create a Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/)
2. Copy `.env.example` to the ignored `.env` at the repository root and set its public `TURNSTILE_SITE_KEY`. Keep `FAKE_MODE=false` and `PAID_DEMO_ENABLED=false` there for live Turnstile QA without paid AI. Put `TURNSTILE_SECRET_KEY` in the ignored `.env.local` at the same root. That file is reserved for secrets, including `OPENAI_API_KEY` if you enable the API. Restart the release server after editing either file.
3. Open `/demo/` at the configured origin and start either copy. A fresh start may prompt for a human check. When the server admits the start, refresh or reopen at the same origin to check silent reuse until the admission expires. Leave both keys out of Git, screenshots and logs.

For local fixture work, set `FAKE_MODE=true` and `PAID_DEMO_ENABLED=false`. The Turnstile-only option `node tools/serve.mjs --local --turnstile-fixture` selects fixture admission for that run. Both fixture paths use no Cloudflare verification calls. Run `node tools/verify.mjs` against the fixture server at the matching origin. Hosted mode always requires real verification. See [BAG-146](tickets/BAG-146-hosted-turnstile-admission.md) for the browser and server checks.

The Turnstile pair is the only required credential set for live localhost startup. `PORT` and `FRONTEND_ORIGIN` have defaults. Legacy Bagged names for the origin, Turnstile pair and provider still work when the corresponding shared name is unset. WordPress copies stay in Playground browser storage, capture uses bounded HTTPS, and session admission is in-process. These paths need no database, storage, migration or grant-signing key.

### Google Cloud and Cloudflare

Use [BAG-147 Cloud Run deployment](tickets/BAG-147-deploy-bagged-to-cloud-run.md) for the planned artifact verification, named revision rollout, canonical-domain checks, rollback and optional paid activation.

The Dockerfile packages the three surfaces and a small Node server. Cloud Run serves one immutable revision. Use Cloudflare Registrar and DNS for `trybagged.com`. Use the approved Google-managed HTTPS path and the confirmed registrar records during cutover. [Cloud Run container contract](https://cloud.google.com/run/docs/container-contract)

For a hosted candidate, set `FRONTEND_ORIGIN` to the exact HTTPS origin being verified, supply the matching public `TURNSTILE_SITE_KEY`, and bind `TURNSTILE_SECRET_KEY` from Secret Manager. Use the `editor_start` action and a widget enabled for the exact host. Verify the candidate on Cloud Run first, then repeat the check for the custom domain. [Turnstile validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)

Start with zero minimum instances and one maximum instance, using request-based billing. Verify public routes, true 404, DNS/managed TLS and successful/failed Turnstile checks. Promote the matching release pair and keep the previous working revision available to restore traffic. Keep cost figures in USD. [Cloud Run instance settings](https://cloud.google.com/run/docs/configuring/max-instances)

Before attaching an OpenAI key to a public demo and setting `PAID_DEMO_ENABLED=true`, verify a service-level Cloud Run maximum of one, a single active revision, and the dedicated API project’s available usage and spending controls. Budget emails are alerts. The demo’s 240 assistant and 60 capture attempts per 24-hour process window reset on restart. Keep the paid switch off and omit the key until the paid release check passes. [Cloud Run maximum instances](https://docs.cloud.google.com/run/docs/configuring/max-instances-limits) · [OpenAI project budgets](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform)
