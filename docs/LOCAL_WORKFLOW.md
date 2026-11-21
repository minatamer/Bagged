# Bagged local workflow

## WordPress authoring

The pinned Playground CLI runs WordPress 7.1.5, PHP 8.3, Elementor Free 4.4.1, and Simply Static Free 3.8.27 on the project's loopback port. The full WordPress installation and SQLite database sit in ignored `.local/site/`. The vendor archives are downloaded from WordPress.org into `.local/packages/` and checked against their recorded SHA-256 values.

`node tools/wordpress.mjs seed` explicitly provisions the Bakery. The theme and plugin sources live under `wp-content/`. `fixtures/` owns the sample content and IDs, `design/` owns the starting palette and type roles, and `elementor/` contains the document layout recipe. The image provenance is in [Bakery photography](../fixtures/media/README.md).

Use `node tools/wordpress.mjs start --editor` for the synthetic admin in the in-app browser. Use `start` for anonymous authoring-site checks. Ordinary startup preserves posts, media and the database. `sync` copies only the repo's Food Site theme and Food Site Core plugin into the authoring copy. Stop the site before changing ports or running seed/export commands.

- **Home** has separate native Elementor widgets for headline, introduction, actions and hero photo. The canvas shows each editable section.
- **Menu** groups 12 editable rows. Duplicate the full row container for a new item and edit its name, price and description. Renaming a category can require changing the linked anchor. Use USD text, including for adaptations.
- **Visit** owns location, opening hours and story. The fictional address and hours stay labeled as examples.
- **Specials** uses regular WordPress publishing and featured images. A published Special gets an archive card and detail page. Moving it to draft drops it from the WordPress archive and the next clean export.

The default seed preserves existing owned records and adds missing fixtures by stable key. Review the managed files before using `seed --restore`. Restore re-applies the sample page documents, settings, owned navigation entries and Special records. The repository is the input to the public sandbox. Promote accepted authoring edits to the source recipe before packaging a matching release.

To adapt a new demo, copy the repository to a separate workspace and seed a fresh instance. Update the site title and navigation in `fixtures/site.json`, customize Menu and Visit in `fixtures/bakery.json`, and change the editorial content or layout in `elementor/bakery.php`. Prices can be empty strings where a row has no price. To omit Specials, remove their menu entry, Home callout and fixtures before seeding the new copy. Keep the original Bakery workspace for the portfolio.

## Backup and restore

Stop Bagged before making a backup. Copy the whole ignored `.local/site/` directory to a private dated folder under `.local/backups/`. Keep this private because it contains the local database and editor account. Store a matching copy of the versioned fixture inputs separately if you need to rebuild the public package.

Restore into another checkout or first retain the current `.local/site/` under a different ignored path. Put the backup at `.local/site/` in the restore target. Reopen it at the original loopback address after stopping the other copy so stored Elementor URLs still resolve. If you move it to a new origin, update stored Elementor URLs before checking links and images. Confirm the active theme, Home layout, Media library and a published Special before replacing a working copy. Full local backups are independent from the public Blueprint.

## Release

Run `node tools/wordpress.mjs export` against a stopped authoring site. The script verifies the anonymous loopback homepage before starting the pinned Free plugin. It bounds retries for Playground's first-request self-redirect. Simply Static exports the customer routes, public dependencies and theme 404 to a fresh ignored directory. The script services the plugin's local health check during the export. If interrupted, `export --resume` reuses the recorded job and destination. Verify its final log if a required output is missing.

`node tools/package.mjs` builds both roots and a hash receipt at `dist/release.json`. Keep that receipt with the shipped image and retain the last compatible release so both experiences can roll back together. `node tools/serve.mjs --local` binds loopback, serves both roots, and enables deterministic Start. The separate guide opens the actual browser-local runtime with the same source fixtures.

### Google Cloud and Cloudflare

The Dockerfile packages the static Bakery, editor assets, and a small Node server. Cloud Run serves both roots from one revision. Use Cloudflare Registrar and DNS for `trybagged.com`. Use the approved Google-managed HTTPS path and the confirmed registrar records during cutover. [Cloud Run container contract](https://cloud.google.com/run/docs/container-contract)

For a hosted candidate, set `BAGGED_GUIDE_ORIGIN` to the exact HTTPS origin being verified, supply the matching public `BAGGED_TURNSTILE_SITE_KEY`, and mount the `BAGGED_TURNSTILE_SECRET` from Secret Manager. Use the `editor_start` action and a widget enabled for the exact host. Verify the candidate on Cloud Run first, then repeat the check for the custom domain. The live release needs both keys. [Turnstile validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)

Start with zero minimum instances and one maximum instance, using request-based billing. Verify public routes, true 404, DNS/managed TLS and successful/failed Turnstile checks. Promote the matching release pair and keep the previous working revision available to restore traffic. Keep cost figures in USD. [Cloud Run instance settings](https://cloud.google.com/run/docs/configuring/max-instances)
