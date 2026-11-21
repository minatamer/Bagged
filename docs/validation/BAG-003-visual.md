# Bagged visual review

The fictional Bakery uses its plain label, warm paper, plum actions and editorial photography throughout. The portfolio guide has its own Bagged label and a separate route. Codex’s in-app browser was used for the review.

| Bakery viewport | Adjusted photo bottom | Menu and visit actions |
| --- | ---: | --- |
| 1280 × 620 | 607 px | Visible |
| 768 × 1024 | 463 px | Visible |
| 390 × 844 | 617 px | Visible |
| 320 × 667 | 664 px | Visible |

The initial photo extended to 724 px at 1280 × 620 and 671 px at 320 × 667. The stylesheet now caps the desktop photo on shorter displays and uses a slightly shorter crop on phones. The actions, photo source and alternative text are the same. At 390 px, a forced image response failure left the warm surface, alt text and menu action in place. Both failure and loaded states occupied the same 242 px image space.

The guide kept Start in view at 1024 × 600. Its actual verification/preparation, ready, cancel, reset and unavailable states were exercised. The unconfigured-provider test showed a focused Try again action, with no WordPress frame or admitted fallback link. The phone view offered the desktop link and announced the copy result.

The completed Simply Static export `ef6eeae898bae053` contains the exact reviewed stylesheet. The in-app browser repeated the 1280 × 620, 320 × 667 and 390 × 844 checks on that artifact and confirmed the image loaded at the expected bounds.

The AFK visual decision is provisional. The owner can review the real storefront and guide through the local release.
