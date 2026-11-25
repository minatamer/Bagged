# BAG-112 Undo all automatic checkpoints for a published Elementor edit

On the Bakery Home image, selecting Custom URL and waiting before entering the address gave Elementor time to autosave the incomplete link. After entering the About address, native Publish produced a working link in customer Preview. Bagged Undo removed the published link, but Inspect reopened the native Image widget on Custom URL with an empty address and Publish enabled. The starting editor state had Link set to None. See `104-47-home-custom-image-link-before-follow.jpg`, `104-47-home-custom-image-link-undo.jpg`, and `104-47-home-native-link-undo.jpg` in `.local/editor-native-ui/follow-up/`.

[BAG-109](BAG-109-elementor-undo-retained-autosave.md) verifies grouping a promoted autosave with Publish. The retained empty address suggests an older automatic checkpoint of the same draft can outlive that grouping. Trace the contiguous checkpoints before changing the grouping rules.

## Plan

1. Reproduce on a disposable Bakery copy. Wait for the browser to save after selecting Custom URL, then wait for a second native autosave with the entered URL. Publish and check which archive one Undo restores.
2. When Publish consumes the same Elementor revision, group preceding automatic checkpoints only while each changes that same revision and leaves all other WordPress data identical. Keep explicit Bagged saves, independent drafts, other edits, and unsupported older metadata as boundaries. Keep the existing history and session limits.
3. Add browser storage fixtures for several versions of one native draft and for the same series with an explicit save or independent edit in the middle. Repeat the native link flow with screenshots and verify both the original unlinked photo and native None selection after one Bagged Undo.

## File-level commit plan

`BAG-112 Record the retained earlier Elementor autosave` owns this reproduction and plan and its entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.

`BAG-112 Group a series of native autosaves with Publish` is planned for `playground/storage.mjs`, the regression cases in `tools/editor-browser-storage.mjs`, and this ticket's verification, index, and commit plan.
