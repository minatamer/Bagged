# Workspace sidebar validation

The Codex in-app browser checked the updated native routes in disposable Bakery and Scratch copies. The starting destinations and control labels are recorded in the [BAG-149 sidebar baseline](BAG-149-sidebar-audit.md).

The Scratch homepage shortcut opened the Pages list while only drafts existed. After a page was published, it opened the native Reading selector. Bakery opened Reading with Home selected. The header-link shortcut opened Bakery's assigned Primary menu. Scratch opened its first-menu setup until a menu was created and assigned. The Storefront design shortcut opened the native Customizer.

## Starter onboarding

| Starter and step | Evidence and outcome |
| --- | --- |
| Scratch, first tour | Desktop and 390 × 844 captures after **Done**, with assistant-first greeting and focus on the chat heading. The composer stayed unfocused. The phone replay finished with chat closed, and manually reopening retained a single greeting. The offline build confirmed the phone drawer closes before the first chat. |
| Scratch, follow-up responsive and replay checks | On `b6640c01610a8de3`, reopening at 390 × 844 kept an unsent draft after minimize and focused the chat heading rather than the composer. The header-link suggestion opened its review on the phone. The expanded review kept its Apply and Dismiss controls at 820 × 1024. Dismissing it and completing the tour replay left chat closed with the launcher available. |
| Scratch, natural-language brief | Desktop review capture for “I’m building a site for my Italian restaurant Pastini.” It offered site name and four drafts. Applied exactly five changes. The native Pages screen showed four drafts. The customer draft preview displayed the personalized Home heading and placeholders for facts and a photo. |
| Scratch, follow-through | **Set your homepage** showed the native Pages list with a highlighted prerequisite. **Add my logo** opened Site Identity with **Select logo**. Refresh restored Site Identity and the same customer draft. The rebuilt release returned to the empty starter after one Undo. Escape dismissed the first-run tour and left the launcher available. |
| Scratch, publish and connect Home | Separate chat reviews published the Home draft, selected it as the homepage, and added it to Primary navigation. On `b6640c01610a8de3`, the **Publish the Home draft**, **Set my homepage**, and **Add header links** chips each opened a review. After Apply, native Reading selected Home and native Menus showed a checked Primary assignment with the Home item. |
| Scratch, provider offline | On the phone, the first greeting described the offline state and offered native shortcuts. Text commands opened the real Import, Export and Reset dialogs. The import input was blank and Reset focused **Keep editing**. No external capture, download or clearing was confirmed in this browser pass. |
| Bakery, first tour | Desktop capture after **Done** with the assistant-first greeting and brand, food menu, and seasonal suggestions. At 390 × 844, skipping the brand suggestion removed it, surfaced the next action, and moved focus to the food-menu chip. The text input stayed unfocused. At 820 × 1024, the expanded chat showed the themed pending state and full two-change review. |
| Bakery, mixed change | “Set Country Sourdough to $9.25 and use the Editorial layout.” Review showed Counter to Editorial and US$8.50 to US$9.25. Customer Home showed the new layout. The Menu showed US$9.25. One Undo restored US$8.50 on Menu and left Seeded Rye at US$9.00. |
| Bakery, guidance | Desktop **Edit header links** opened the assigned Bakery menu with five items and the highlighted Home row. **Edit food menu** opened Elementor beside the real customer menu content. The first help step highlighted **Editing canvas**. The in-app browser rejected coordinate input inside the nested editor frame, so that step’s completion is unverified. |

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
