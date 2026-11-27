# BAG-149 sidebar baseline

On 27 November 2026, the Codex in-app browser opened disposable Scratch and Bakery copies from local release `e5172171139a31da` on port `47519`. The baseline used fixture admission with paid AI off. The default desktop viewport was 1280 × 720, and the phone viewport was 390 × 844. Screenshot IDs below identify temporary browser captures or capture prefixes.

| Control | Scratch observation | Bakery observation | Decision |
| --- | --- | --- | --- |
| Preview my site | Blank customer site and Inspect controls | Visit customer view and Inspect controls | Keep. `*-preview` |
| WordPress | Returned to Specials | Returned to Elementor Visit | Keep. `*-wordpress-return` |
| Name your business | General Settings contained Site Title, alongside unrelated options | Same screen with Bakery populated | Relabel and focus the title. `*-name-your-business` |
| Logo and site identity | Site Identity showed Select logo, Site Title, Tagline and Site Icon | Same controls with example identity values | Label by logo, tagline and site icon. `*-logo-and-site-identity` |
| Add a page | Native new-page editor opened under the WordPress welcome modal | New-page editor exposed the Elementor entry | Keep and guide people through native onboarding. `*-add-a-page`, `scratch-wordpress-first-editor-help` |
| Restaurant starter kit | WordPress template choices included Catering | Same chooser and separate seasonal area | Relabel to say what it creates. `*-restaurant-starter-kit` |
| Seasonal templates | Seasonal collections and Holidays and events visible | Same groups on desktop and in the phone editor | Keep. `*-seasonal-templates`, `bakery-phone-seasonal` |
| Manage pages | Native empty list and Add Page | Populated native Pages list | Keep. `*-manage-pages` |
| Media library | Empty library with Add Media File | Populated library with the same action | Keep. `*-media-library` |
| Manage Specials | Specials list with no rows | Native Specials list | Keep. `*-manage-specials` |
| Home in Elementor | Absent | Visible Elementor Home with Editing canvas available | Name the editable Home page explicitly. `bakery-home-in-elementor-settled` |
| Menu in Elementor | Absent | Elementor preview displayed Country Sourdough and the Editing canvas toggle | Relabel as food menu. `bakery-menu-in-elementor` |
| Edit the About story | Absent | Published About content in the block editor | Relabel as a page edit. `bakery-edit-the-about-story` |
| Visit in Elementor | Absent | Elementor visit page showed “Come by the counter.” | Name the page. `bakery-visit-in-elementor` |
| Choose a homepage | Reading Settings contained only posts, feeds and visibility controls, including on phone | Reading Settings had **Your homepage displays** above the generic settings | Guide blank and draft-only copies to an eligible page. Deep-link to the real selector when available. `*-choose-a-homepage`, `scratch-phone-homepage-settled` |
| Storefront design | Customizer opened the correct section, with layout choices and the blank homepage preview | Same controls previewed the finished Bakery homepage | Clarify site appearance versus header links. `*-storefront-design` |
| Arrange navigation | Native Menus asked to create a first menu. Pages showed “No items” and Primary navigation was unchecked | Native Menus showed the populated Primary navigation as checked | Explain header links and show the appropriate creation, assignment or edit control. `*-arrange-navigation` |
| Import a public site | Opened a public HTTPS address dialog | Same dialog | Relabel for content import. `*-import-a-public-site` |
| Owner handoff | Opened the owner handoff and Download ZIP | Same controls | Name the export explicitly. `*-owner-handoff` |
| Save and Undo | Sidebar showed browser-save status and controls | Same controls | Keep. Native mutations via the nested browser frame remain separate from these observations. `*-save-and-undo-state` |
| Replay Tour and Reset | Opened the Scratch overview and Reset confirmation | Opened the Bakery overview and Reset confirmation | Keep. Exercised dismissal without replacing a workspace. `*-replay-tour`, `*-reset` |

The phone drawers showed the appropriate shortcut inventory in each starter. Seasonal templates closed the Bakery drawer and opened the native chooser. Choose a homepage closed the Scratch drawer and reproduced the same missing selectors as desktop.

The Codex browser refused pointer input at the nested WordPress iframe boundary during the new-page onboarding dialog. It also timed out sending a key through that control. Draft-only and published homepage transitions, Primary menu assignment, and the storefront/Undo outcome therefore require direct native verification and new browser attempts after the routing fix. This baseline establishes the visible destinations and initial user-facing gaps.
