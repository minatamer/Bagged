# BAG-030 Add smooth, clean in-page navigation to the build routine

Add a mandatory in-page navigation rule to the installed `$build` skill. Same-page calls to action scroll smoothly while preserving the pathname, query, and current history entry. Build verification includes mouse and keyboard activation, intermediate motion, destination offset, focus and cancellation on desktop and phone.

## Acceptance and files

- Read back the installed rule and run the skill validator. Existing motion, approval and build instructions still apply.
- Installed file `C:/Users/minat/.agents/skills/build/SKILL.md`. This file is outside the Bagged Git checkout. The repository record is this ticket, allocated with the other records in the [file-level plan](COMMIT_PLAN.md#clean-scroll-navigation).

The installed rule was read back and passed `quick_validate.py`.
