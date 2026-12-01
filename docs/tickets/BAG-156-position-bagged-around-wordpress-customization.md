# BAG-156 — Lead with WordPress and Elementor customization

- **Status** Implemented and locally verified.
- **Reference** [BAG-155 editor-path audit](../validation/BAG-155-editor-path-audit.md) and [local editing workflow](../LOCAL_WORKFLOW.md#wordpress-authoring)

## Outcome

Make the landing page, website description, README and portfolio description tell the same story. Bagged helps people customize a WordPress website for their F&B business and see how their changes look to guests. Lead with WordPress and describe the edits visitors can make in their browser. Name Elementor in editor instructions and technical portfolio copy where the tool name helps the reader.

## Starting evidence

| Surface | What the current copy does | Opportunity |
| --- | --- | --- |
| Landing hero and website description | The headline leads with “F&B website in minutes.” The description mentions WordPress. Elementor appears in the film’s accessible description and later in the starter chooser. | Name WordPress and Elementor before the demo CTA. Replace the time claim with an edit the visitor can see and reproduce. [Landing source](../../landing/index.html) |
| Landing feature chapters | Menu and Specials, Pages and navigation, and Design and preview describe real restaurant tasks. The visible chapter copy rarely names the editor that does the work. | Explain which native editor handles each change and show the customer-facing result. The photo switcher is an interactive landing example. The real edit starts in the demo. [Landing chapters](../../landing/index.html) · [Current editing workflow](../LOCAL_WORKFLOW.md#release) |
| Editor welcome and starter names | The workspace description already says private WordPress. The starter cards distinguish a complete sample from a blank site. | Set the same expectation after the CTA. Bakery is filled with editable examples. Scratch gives the owner an empty site with the tools ready. [Workspace source](../../playground/index.html) |
| README and portfolio | Both already describe native WordPress editing. The README lists several capabilities together. The portfolio handoff explains precisely which Bakery pages use Elementor and what the film shows. | Lead both with a compact editing story, then show a small set of examples grouped by editor. Keep any external listing update in the owner’s publication workflow. [README](../../README.md) · [Portfolio handoff](../PORTFOLIO_HANDOFF.md) |

WordPress Playground runs WordPress in the browser. Bagged uses it for a separate copy, with its own save, recovery and handoff rules. Elementor provides the visual editor inside WordPress. Use the pinned local workflow and the editor-path audit to decide which specific capabilities Bagged can claim. [WordPress Playground handbook](https://developer.wordpress.org/playground/handbook/quick-start-guide/) · [Elementor plugin listing](https://wordpress.org/plugins/elementor/) · [Bagged workflow](../LOCAL_WORKFLOW.md#release)

## Original draft message set

These examples record the original copy pass. The current hero reads “Build a website for your F&B business.” and “Edit your WordPress site right in your browser.” The public page title and description also lead with WordPress.

| Surface | Proposed copy |
| --- | --- |
| Landing title | **Bagged — Customize a restaurant website in WordPress** |
| Hero heading and introduction | **Make a restaurant website yours in WordPress.** Start with the sample Bakery or an empty site. Change a menu price or swap a photo in Elementor. Add a page or publish a seasonal Special in WordPress. See your edits at desktop, tablet and phone widths. |
| Primary and secondary actions | **Open the WordPress demo** and **Browse the sample Bakery** |
| Website description | **Customize a restaurant website with WordPress and Elementor. Edit the sample Bakery or start from scratch, then preview your changes on desktop, tablet and phone.** |
| Starter cue | **Edit the Bakery** to try the existing pages, dishes and photos. **Start from scratch** to build a first page with WordPress and Elementor ready to use. |
| README or portfolio description | **Bagged is a restaurant website customization demo built with WordPress and Elementor Free. Start with the Bakery or a blank site, edit through the native tools, and see the results in a private browser copy.** |

Use these editor-to-outcome examples as proof points:

- **Elementor Free** — Edit the Bakery Home headline and photo, the Menu dish names and prices, and the Visit address and hours. Show a visible change in the canvas followed by the same value in customer Preview.
- **WordPress** — Edit About with blocks, add a page from a restaurant pattern, set the homepage or header links, and publish a Special with a featured image. Use the real native screens in proof captures.
- **Bagged workspace** — Use the sidebar and Inspect to reach the matching editor, preview the same copy at the three widths, and save for same-browser recovery subject to the current demo limits. Describe the sample as a read-only reference and the editor as a private demo. Reserve public publishing, cross-device persistence, Elementor Pro, AI features with optional providers, and future PDF export claims for their documented and verified scope. [Editor proof](../validation/BAG-155-editor-path-audit.md) · [Browser save and handoff](../LOCAL_WORKFLOW.md#release)

## Future execution and evidence

1. Review `landing/index.html` from hero through footer. Update the visible promise, feature chapters, starter handoff, public `<title>` and unique `<meta name="description">` together. Review any existing share descriptions or supply matching copy for an approved share card. Keep the private workspace’s `noindex` and its role-specific title and description. Search engines can choose their own snippets, so record the authored fields and published response as evidence. [Google title links](https://developers.google.com/search/docs/appearance/title-link) · [Google meta descriptions](https://developers.google.com/search/docs/appearance/snippet)
2. Update the first section of `README.md` and the public summary in `docs/PORTFOLIO_HANDOFF.md`. Add a short map of what owners can change in each editor, plus the path to use the demo and sample. Provide a portable one-line description for any owner-approved portfolio listing. Preserve the existing setup commands and documented handoff procedure. An external listing or live release follows its normal approval path.
3. Keep the real hero film when it supports the lead. Check captions, descriptions and screenshots against the current release. If replacing a proof shot, capture one real Elementor edit and one native WordPress action with the resulting storefront shown. Use representative restaurant content instead of restaging a different editor. Preserve accessible link names, keyboard navigation, reduced motion, and the site’s existing typography and palette.
4. Verify the packaged landing and workspace in the Codex in-app browser at laptop, tablet and phone widths. Follow the primary CTA through each starter and the secondary CTA to the public sample. Record the tested release, routes, screenshots and exact metadata. A fresh reviewer should be able to explain what they can edit, which editors they get and where the changes will appear after reading the first screen. Treat that comprehension check as evidence of clarity, and keep live deployment and search-index outcomes in their respective workstreams.

**Suggested implementation commit** `BAG-156 Position Bagged around WordPress customization`. Allocate public and workspace copy to `landing/index.html` and `playground/index.html`, and repository and portfolio wording to `README.md` and `docs/PORTFOLIO_HANDOFF.md`. Include `landing` styles or media only where the revised text or observed proof requires a change. Add the packaged review evidence to the ticket.

## Verified implementation

- The original first screen named WordPress and Elementor before the main CTA and gave examples of editing dishes, photos and opening hours. The feature chapters, workspace welcome, README and portfolio description explained the corresponding editor and customer result.
- A packaged markup check verified the landing and workspace titles, distinct descriptions, exact primary and secondary destinations, both starter routes, the retained proof film and the workspace’s `noindex, nofollow`. The public title at the time was “Bagged · Restaurant website editing with WordPress and Elementor.” Its description covered both editors, the two starters and responsive preview.
- In the Codex in-app browser, isolated release `32c83d86ccad1cb1` showed the hero headline, editor names and both actions at 1280 × 800, 768 × 1024 and 390 × 740 without horizontal page overflow. The phone screenshot also showed the retained film below the actions. **Browse the sample Bakery** reached the public sample and displayed its real Bakery home. **Open the WordPress demo** reached the chooser, and both starter choices reached their own workspace. The Bakery’s **Edit food menu** opened the Elementor editing canvas. Scratch’s **Site name** opened WordPress General Settings at the actual Site Title field and its guide.
- The browser check used local fixtures. Public rollout, indexing and owner-controlled portfolio listings follow their existing workflows.
