# Bagged local commit plan

Stage each group by its named paths after its checks pass. Inspect the staged file list and diff before committing. The build's local runtime, export, generated release folders, backups and credentials are ignored.

| Commit message | File allocation | Validation |
| --- | --- | --- |
| `BAG-000 Record the approved build scope and ticket plan` | `docs/WORDPRESS_DEMO.md`, `docs/WORDPRESS_DEMO.html`, `docs/LESSONS_LEARNED.md`, files under `docs/references/`, and Markdown under `docs/tickets/` | Check the product scope, ticket links, file allocation, and Git diff. |
| `BAG-001 Record the native WordPress feasibility checks` | `docs/validation/BAG-001.md` | Check the native page edit, WordPress Special, real export, and limits of the MCP and temporary copy evidence. |
| `BAG-002 Create the reproducible Bakery authoring site` | `.gitignore`, `package.json`, `package-lock.json`, `tools/wordpress.mjs`, `tools/wordpress-versions.json`, `tools/seed-site.php`, `tools/export-site.php`, files under `design/`, `elementor/`, `fixtures/`, and `wp-content/` | Review seed and authoring with the native layouts, fixtures and theme that they require. The release scripts in the manifest are supplied by BAG-005. |
| `BAG-004 Add the guided temporary WordPress editor` | `playground/index.html`, `playground/guide.css`, `playground/guide.mjs` | Check the packaged guide with the real browser runtime, visible status and reset. |
| `BAG-005 Package the Bakery and editor for Cloud Run` | `.dockerignore`, `.env.example`, `Dockerfile`, `tools/package.mjs`, `tools/serve.mjs`, `tools/verify.mjs`, `README.md`, `docs/LOCAL_WORKFLOW.md` | Build the package, check HTTP and release boundaries, then smoke-test the non-root image. |
| `BAG-006 Record verification and the build checkpoint` | Updated `docs/WORDPRESS_DEMO.md`, `docs/tickets/README.md` and the verified local release receipt under `docs/validation/` | Verify the record against the settled code, observed acceptance checks and remaining work. |

Later work uses a separate ticket-prefixed commit per validated concern. When the least remaining Codex usage window reaches 10%, stop feature work and record the exact checkpoint and remaining work in the canonical blueprint. Stage and commit the validated ticket groups with their receipts and the checkpoint.
