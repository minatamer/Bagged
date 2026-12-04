# Bagged workspace instructions

## Tickets and validation

- Document Bagged feature work, fixes, and deferred follow-ups in `docs/tickets`. Update the existing ticket when it covers the work, or create a new BAG ticket and link it from the ticket index.
- Record the scope, acceptance checks, actual validation results, and any remaining gaps or deferred work in the ticket.

## Portfolio artwork

- Keep the current Upwork thumbnail in `docs/assets/bagged-wordpress-upwork.png`.
- When the owner chooses a design, update the Upwork thumbnail and its matching wide root README cover in `docs/assets/bagged-wordpress-cover.png` together. Use the [portfolio artwork workflow](docs/PORTFOLIO_HANDOFF.md#publishing-a-selected-thumbnail).

## Local ports

- Run each local app only on its documented default port. Bagged's default is `127.0.0.1:46235`.
- Reuse the running instance for development, previews, reviews, and browser testing. Use the same port for fixture mode and other QA runs. Run one mode at a time.
- To switch modes, stop the verified instance and confirm its processes and listeners have exited before restarting on the default port. If an unrelated service owns that port, leave it running and report the conflict.
- Never start an instance on an alternate port or add a local listener for a test harness, proxy, or preview server. Run checks offline when they can work without a listener.
