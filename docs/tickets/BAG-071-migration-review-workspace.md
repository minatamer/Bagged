# BAG-071 Keep the migration decision in view

At 390×844, the captured screenshot comes first and Create selected drafts starts at y=1003. Give the initial URL step its own compact layout. Make the review content scroll independently, put the import action and true progress in view, and prioritize captured fields on phone. Reserve the screenshot area during processing. Keep the receipt actionable with Open Preview and prevent dismissal during the write.

## File-level commit plan

`BAG-071 Make migration review and completion actions visible` owns Migration markup in `playground/index.html`, `playground/migration.mjs`, `playground/migration.css`, and the related preview callback in `playground/guide.mjs`. Include this ticket and its index and commit-plan rows.

## Local evidence

At 390×844, Create selected drafts moved from y=1003 into the visible footer at y=725. Verified the reading state with Stop, fields-first ordering, protection against closing during a WordPress write, and Open Preview selecting the imported Tartine Bakery draft. The public URL was read from an isolated test session.
