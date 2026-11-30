# Bagged workspace instructions

## Local ports

- Run each local app only on its documented default port. Bagged's default is `127.0.0.1:46235`.
- Reuse the running instance for development, previews, reviews, and browser testing. Use the same port for fixture mode and other QA runs. Run one mode at a time.
- To switch modes, stop the verified instance and confirm its processes and listeners have exited before restarting on the default port. If an unrelated service owns that port, leave it running and report the conflict.
- Never start an instance on an alternate port or add a local listener for a test harness, proxy, or preview server. Run checks offline when they can work without a listener.
