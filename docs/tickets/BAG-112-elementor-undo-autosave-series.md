# BAG-112 Undo all automatic checkpoints for a published Elementor edit

On the Bakery Home image, selecting Custom URL and waiting before entering the address gave Elementor time to autosave the incomplete link. After entering the About address, native Publish produced a working link in customer Preview. Bagged Undo removed the published link, but Inspect reopened the native Image widget on Custom URL with an empty address and Publish enabled. The starting editor state had Link set to None. See `104-47-home-custom-image-link-before-follow.jpg`, `104-47-home-custom-image-link-undo.jpg`, and `104-47-home-native-link-undo.jpg` in `.local/editor-native-ui/follow-up/`.

[BAG-109](BAG-109-elementor-undo-retained-autosave.md) verifies grouping a promoted autosave with Publish. The retained empty address suggests an older automatic checkpoint of the same draft can outlive that grouping. Trace the contiguous checkpoints before changing the grouping rules.

## Plan

1. Reproduce on a disposable Bakery copy. Wait for the browser to save after selecting Custom URL, then wait for a second native autosave with the entered URL. Publish and check which archive one Undo restores.
2. Keep the newest recoverable copy of consecutive automatic saves to the same native revision when all other WordPress data is identical. This preserves the preceding archive even if the draft autosaves more times than the Undo history can retain. Group that automatic series with Publish when Elementor promotes the same revision. Keep explicit Bagged saves, independent drafts, other edits, and unsupported older metadata as boundaries. Keep the existing history and session limits.
3. Add browser storage fixtures for several versions of one native draft and for the same series with an explicit save or independent edit in the middle. Repeat the native link flow with screenshots and verify both the original unlinked photo and native None selection after one Bagged Undo.

## Native checkpoint trace

The pinned WordPress fixture started with the Home Image unlinked. The first Elementor autosave selected Custom URL with the address empty. The second filled the About address. Both writes used revision 34 for document 5 and left the non-autosave fingerprint unchanged. Their draft signatures differed. Publish removed revision 34 and matched only the second autosave. An Undo that skips the last native draft and retains the first can therefore show an unlinked photo while reopening an incomplete Custom URL in Elementor.

## Verification

The Codex in-app browser storage harness passed the 15 checkpoint and Undo cases, the three Bakery-sized archives, the six existing promotion cases, and the new seven-autosave series with automatic, explicit-save, and independent-edit boundaries. Before Publish, each series reopened its latest draft and retained the right earlier archive. After Publish, Undo selected the same earlier archive and kept an unrelated draft.

On `a9a902324479a645`, Inspect opened the unlinked Home Image. Bagged saved the native Custom URL state with an empty address and then saved a second autosave with the About address. Neither checkpoint used Bagged Save. After native Publish, the picture linked to the correct About page. One Bagged Undo restored the loaded, unlinked Home photo. Inspect reopened the Image widget with Link set to None, the address field hidden, and Publish disabled. See screenshots `112-03` through `112-09`; storage evidence is `112-02-storage-long-series-and-boundaries.jpg`.

## File-level commit plan

`BAG-112 Record the retained earlier Elementor autosave` owns this reproduction and plan and its entries in `docs/tickets/README.md` and `docs/tickets/COMMIT_PLAN.md`.

`BAG-112 Group a series of native autosaves with Publish` owns `playground/storage.mjs`, the regression cases in `tools/editor-browser-storage.mjs`, the recovery behavior in `docs/LOCAL_WORKFLOW.md`, and this ticket's verification, index, and commit plan.
