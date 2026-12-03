# BAG-195 · Carry the landing backdrop into workspace startup

**Status** Implemented and verified locally on 3 December 2026.

The workspace chooser and restore screens use Bagged’s linen texture. Reuse the landing hero’s linen-and-oak image as a shallow accent across the bottom so the blue launch panel remains the focal point. Scale the image without distortion and blend it into the existing linen.

- Check the actual chooser and loading state on desktop and phone. The accent should sit behind the content with no horizontal overflow, and the progress and cancel controls should remain readable and usable.
- Confirm the accent disappears when the WordPress workspace opens. Reuse the shipped image without adding a new asset or motion.

## Validation

- Checked the chooser and actual Bakery restore in the Codex in-app browser on port `46235` at 1366 × 768 and 375 × 667. The hero image blends into the existing linen and leaves the blue card and progress easy to read. The phone chooser has space below its last control.
- Pressed Enter on **Cancel** during the phone restore and returned to the chooser. Resumed the saved Bakery copy on desktop and confirmed the backdrop was removed once the workspace opened.
- `node --test tools/frontend-watch.test.mjs` and `git diff --check` passed.

## Keep the cloth animation out of the live workspace

The Bagged shell continued running the cloth sweep after startup. The WordPress theme also ran its own sweep inside the storefront iframe. The shell now hides its sweep as soon as the workspace becomes visible, before the first tour step. The editable WordPress theme omits the sweep and its stylesheet, so the storefront previews and editable exports use their own site design. The landing, chooser, loading screens and standalone Bakery sample still use Bagged’s decorative layer. [Original animation scope](BAG-082-sitewide-synchronized-breeze.md)

- Before the change, the Codex browser measured `cloth-breeze` on both the open workspace shell and the imported site's WordPress preview. After restarting with release `50b147c003468e66` on port `46235`, the sweep was active during **Restoring your copy**. The existing 42 drafts reopened, and the shell hid the layer while the workspace and replayed tutorial were visible.
- The WordPress editor and customer preview both omitted the layer and stylesheet. The preview was checked at its full 758 px width and at 384 px in Phone mode. The landing still computed the `cloth-breeze` animation.
- All nine native WordPress tests passed, including the new assertion that the imported storefront frame omits the layer and stylesheet. The frontend watcher test and the full release verifier passed, covering both starter Blueprints and the public sample routes.
