# BAG-142 Make seasonal templates easy to find

## Navigation audit and plan

- The Christmas, Halloween and other campaign templates were inside **Restaurant starter kit**, with no visible hint in the workspace menu. Add **Seasonal templates** immediately after the page starter kit. This opens a seasonal-only view of the same WordPress template library in both starters.
- Show **Seasonal collections** and **Holidays and events** as visible groups. Keep the existing Summer and Winter patterns, and add distinct Spring and Fall collections to complete the seasons. The general starter kit still supports a mixed batch such as Catering and Christmas.
- Keep **Manage Specials** in the shared Content group. It opens the regular Specials publishing tool and is useful in both Bakery and Scratch. Use a short label for the seasonal shortcut that makes it clear these are templates for new pages.
- Group Bakery shortcuts by the pages they edit and restore the missing **Visit in Elementor** shortcut. Hide Bakery-specific shortcuts in Scratch and when their source page is missing. Move Import and Owner handoff into **Site tools** so they are easier to distinguish from navigation settings. Keep Preview, Inspect, and assistant launch review where users already find them.
- Update both tours with the location of seasonal templates and the current Elementor workflow. Preserve the confirmations for private drafts and WordPress publishing.
- Make published page controls take priority in the assistant inventory. The full Bakery regression run filled the 235-field cap before reaching Visit and left the opening-hours guide empty. Adding optional templates should not displace controls for existing storefront pages.

## Acceptance

- Clicking **Seasonal templates** opens the native chooser directly without a fragment route. Draft creation uses the existing nonce, permission checks, duplicate protections, and private draft status. The result returns to the seasonal chooser, where the new draft can be opened in WordPress.
- Christmas, Halloween, Fall, Winter, and Summer are visible with the other templates. Create at least one seasonal draft via the new route and confirm it opens from Bagged Preview. Check that the general starter kit still accepts mixed templates.
- Check the desktop sidebar and phone drawer, including Scratch visibility, active state, and the Visit and Specials shortcuts.
- After creating drafts, verify that the assistant still provides the exact opening-hours edit guide for the published Bakery Visit page.

## File-level commit plan

`BAG-142 Surface seasonal templates in workspace navigation`

- `playground/index.html`, `playground/guide.mjs`, `playground/workspace.mjs`, `playground/workspace-tour.mjs` cover navigation markup, group visibility, the seasonal route and the tour. Stage only the BAG-142 hunks in shared files.
- `wp-content/themes/food-site/restaurant-starter.php`, `wp-content/themes/food-site/campaigns.php`, `wp-content/themes/food-site/assets/campaigns.css` cover the chooser and its new patterns.
- `tools/workspace-assistant.php` keeps published edit targets discoverable when starter drafts fill the bounded assistant inventory.
- `tools/editor-inspect.test.mjs`, `tools/verify-editor.mjs`, `tools/editor-regression.php`, `tools/verify-content-handoff.mjs` cover seasonal routing, form submission and drafts, Visit and Specials navigation, and campaign catalog coverage. Stage only the BAG-142 hunks in shared files.
- `docs/LOCAL_WORKFLOW.md`, this ticket, and its entries in `docs/tickets/README.md`, `docs/tickets/COMMIT_PLAN.md`, and `docs/validation/BAG-134-135-manual-checklist.md` cover the navigation and QA notes. Stage the owner confirmations of earlier fixes with their respective tickets when grouping unrelated work.

## Verification

- In the Codex browser at 1300 × 800, **Content → Seasonal templates** opened the native WordPress chooser with an active sidebar item and visible collection and holiday groups. **Visit in Elementor** opened the Visit editor and the Bagged customer view rendered “Come by the counter.”
- At 390 × 844, the Scratch menu showed Seasonal templates and Manage Specials. Opening Seasonal templates closed the drawer and rendered the chooser in a single column. Scratch showed no Bakery-specific shortcuts. The Codex browser captured screenshots of the desktop chooser, the phone drawer, and the phone chooser. The nested form inputs could not be activated through the browser automation controls, so the submission evidence below comes from real WordPress requests in Playground.
- In separate Bakery and Scratch installations, the native form submitted with its WordPress nonce and redirected to the seasonal chooser. It created Fall and Halloween as drafts even when Catering was included in the request, and a repeat submission returned the two existing pages. The Bagged page picker exposed both drafts, and authenticated previews rendered the respective campaign headlines. The general kit also created and rendered Catering and Christmas drafts in both starters.
- The full Bakery regression passed its edit, checkpoint, preview, and restore cases before stopping at the fixture assistant's opening-hours guide. Replaying the same final database reproduced 235 fields and no Visit controls. With published pages first, the same database still yielded 235 fields and the fixture assistant returned the exact Visit opening-hours control in Elementor, with no edits. The follow-up targeted the failing case.
- All 55 Node tests passed. The handoff round trip passed. Release `77692bdd8cec3cbc` passed the HTTP verification for the landing, eight public pages, both starter Blueprints, and 130 packaged files on port 47445.
