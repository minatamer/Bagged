# BAG-032 Check every page across phone, tablet and laptop layouts

Audit the marketing landing, demo chooser and live workspace, sample Home, Menu, Specials, each Special, Visit, About and the missing-page view. Use the Codex in-app browser at narrow and common phone widths, portrait and landscape tablet sizes, and short and larger laptop sizes. Check horizontal overflow, text and image proportions, sticky controls, links, focus, preview usability and feedback. Fix measured issues and repeat the affected checks after rebuilding.

## File-level commit plan

`BAG-032 Improve the phone, tablet, and laptop layouts` owns `landing/landing.css`, `playground/guide.css`, the 1080px workspace breakpoint in `playground/guide.mjs`, the Home, Visit and About layout rules in `wp-content/themes/food-site/assets/bakery.css`, and the lead, CTA and image arrival timing in `wp-content/themes/food-site/assets/motion.css`.

The tablet workspace uses the Edit and Preview switcher so WordPress can take the full panel width. Larger laptops retain two panes. The short-laptop preview reduces its height to fit more of the editor on screen. The narrow Bakery hero uses a smaller headline and aligned animation, Visit prioritizes location and hours in its stacked layout, and the About image reveal stays clipped to its own frame.

## Local evidence

Opened the landing, `/demo/`, sample Home, Menu, Specials, Pear and almond weekend, The autumn loaf, Saturday tasting table, Visit, About, and a missing sample URL one by one in the Codex in-app browser. The final release showed all 11 page headings without horizontal overflow or a broken loaded image in each viewport.

| Viewport | Pages checked | Additional evidence |
| --- | ---: | --- |
| 320 × 640 | 11 | Bakery Home title spans two lines. The lead clears the 48px menu button by 12px. |
| 390 × 844 | 11 | The scratch workspace switches to preview during native loading and returns to its blank customer view. |
| 768 × 1024 | 11 | Visit details start at 260px and the photo at 581px. Live WordPress preview used 697px of width. |
| 1024 × 768 | 11 | About image entrance produces no page overflow. Live WordPress uses the full 935px panel. |
| 1280 × 640 | 11 | Both editing panes fit and the live preview height is 416px. The Photos dock stays between 51px and 584px. |
| 1366 × 768 | 11 | Public headings and controls fit at normal landscape size. |
| 1440 × 900 | 11 | Live WordPress retains the two-pane layout with a 969px preview. |

Both live workspace variants were opened during the checks. The device sizes are viewport tests in Codex's browser.
