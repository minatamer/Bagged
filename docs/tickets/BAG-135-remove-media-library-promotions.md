# BAG-135 Remove Elementor promotions from the demo Media Library

**Status** Fixed and locally verified. [Manual retest checklist](../validation/BAG-134-135-manual-checklist.md)

## Reproduction

On release `0159499fca1aee6e`, open the private Bakery and select **Media library**. The Media Library showed **Generate with Elementor AI** and **Speed up your website with Image Optimization** above the real uploads. This is separate from the Angie editor installer handled by [BAG-130](BAG-130-hide-elementor-angie-installer.md).

Pinned Elementor 4.4.1 registers its media AI asset through WordPress's `wp_enqueue_media` and `admin_head` hooks. The optimizer has both an admin notice and a separate media hint asset. The admin notice reads the `plugin_image_optimization` entry in Elementor's user notice preferences.

## Plan

1. On the demo's native Media Library and Add Media screens, remove Elementor's media AI entry points and dequeue its media hints. Suppress the specific optimizer notice for the current request without changing stored preferences or filtering core WordPress notices.
2. Use the existing demo-workspace scope and leave other WordPress screens, Elementor's editing canvas and Ask Bagged available. Keep native Add Media File, filters, attachments, and selection or upload controls intact.
3. Verify the rendered Media routes against pinned Elementor with both starters. In the Codex browser, compare the before and after Bakery views and capture the Scratch state. Verify the upload controls and a known Bakery attachment are available.

## Acceptance

- The two reproduced promotions stay absent on the scoped media screens for Bakery and Scratch without requiring a dismissal.
- Media Grid, native uploads and the normal WordPress interface still render. The upload and edit paths remain native.
- The request does not write Elementor dismissal preferences, alter the storefront, or hide notices unrelated to these promotions.

## File-level commit plan

`BAG-135 Remove Elementor promotions from demo media` owns the media-screen hooks in `wp-content/themes/food-site/inspect-admin.php`, the media regression hunks in `tools/verify-editor.mjs`, and this ticket, index and commit-plan entries.

## Verification

- The Codex in-app browser reproduced both prompts together on release `0159499fca1aee6e`. On candidate `afaa80172d651582`, the Bakery library and empty Scratch library showed neither prompt nor the corresponding Elementor script assets. **Add Media File** remained available, and the seeded Bakery attachments still rendered. Native Elementor editing and the Ask Bagged launcher remained available during the Undo checks.
- The real WordPress regression confirmed both `upload.php` and `media-new.php` render their native controls in Bakery and Scratch with the pinned Elementor plugin. It checks that the promotional notice and assets are absent and separately exercises the media checkpoint and restore. The OS file chooser was outside this retest.
- The final release verifier passed for package `79e7dcb7817869d4`.
- Desktop proof is in **Bagged - fix evidence**, screenshots 04–06.
