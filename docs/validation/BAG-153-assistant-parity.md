# Workspace sidebar validation

The Codex in-app browser checked the updated native routes in disposable Bakery and Scratch copies. The starting destinations and control labels are recorded in the [BAG-149 sidebar baseline](BAG-149-sidebar-audit.md).

The Scratch homepage shortcut opened the Pages list while only drafts existed. After a page was published, it opened the native Reading selector. Bakery opened Reading with Home selected. The header-link shortcut opened Bakery's assigned Primary menu. Scratch opened its first-menu setup until a menu was created and assigned. The Storefront design shortcut opened the native Customizer.

## Sidebar and contextual guide sweep

| Native shortcut | Scratch and Bakery observations |
| --- | --- |
| Site name | **Name your business** shown beside Site Title in Settings in both starters. |
| Logo, tagline and site icon | **Set your site identity** shown in the Customizer in both. Scratch also used this route from chat. |
| Add a page | Native block editor and **Build a page** were captured in both. The overlapping guide was reproduced and fixed. The new phone capture shows the WordPress welcome dialog unobstructed. An automated readiness test verified that the guide appears after dismissal. The browser could not activate the nested modal Close control, so visual proof after dismissal remains open. |
| Restaurant page templates | **Add restaurant pages** shown next to the native page library in both. |
| Seasonal templates | **Add seasonal pages** shown in the separate seasonal library in both. |
| Manage pages | **Find pages you can edit** shown on the native Pages list in both. |
| Media library | **Upload and manage media** shown beside Add Media File in both. Scratch’s test attachment was visible. |
| Manage Specials | **Update your specials** shown on the dedicated native list in both. |
| Set your homepage | Scratch showed **Publish a page first** with drafts, then **Set the storefront homepage** with a published page. Bakery reached the same native selector with Home chosen. |
| Style your storefront | **Style your storefront** shown in the native Customizer in both. From Preview, **Inspect → Site design → Fonts** highlighted the exact Font pairing control in Scratch. |
| Edit header links | Both reached their assigned Primary menus with native guidance. Scratch after Undo returned to **Create a header menu**. The unassigned branch passed native checks. |
| Edit Home page and Edit food menu | Bakery reached Elementor Site preview and the **Open the editing canvas** help. These entries are absent from Scratch. |
| Edit About page and Edit Visit page | Bakery reached the native About block-editor guide and the actual Elementor Visit preview with Replay guidance. The late Visit guide and the second step in the Elementor canvas are unverified. These entries are absent from Scratch. |

The menu and homepage cases include actual content changes and preview screenshots. Most route captures establish the native destination and initial help only. They leave editing through those controls, the later tour steps, and desktop/tablet/phone interactive coverage open.
