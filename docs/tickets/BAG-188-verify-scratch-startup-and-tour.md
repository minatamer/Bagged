# BAG-188 · Verify Scratch startup and the first tour

[Parent ticket](BAG-187-complete-remaining-delegated-owner-checks.md) · [Scratch walkthrough](../validation/BAG-160-scratch-walkthrough.md#1-open-the-empty-site-and-finish-the-first-tour)

Start Scratch from the chooser. Observe progress, cancel once when the state is available, and restart. Verify the blank preview. Check Next, Back, highlight, background scroll lock, the autosave explanation and the centered final card. Finish and verify the exact Scratch setup request opens in Ask Bagged. Exercise Skip and Escape on separate fresh copies and verify neither sends a message. Record the build and outcomes for each path.

On the live local build, cancelled **Preparing your site** and returned to the chooser with **Resume saved copy** still available. The next start opened tour entry. **Next** reached step 2 and **Back** returned to step 1. Page Down kept the document and sidebar background scroll positions at zero. Step 8 explained both autosave and manual Save. The final card center was (640, 360) in a 1280 × 720 viewport. **Finish tour** opened Ask Bagged with “Help me set up my new website step by step.” and **Step 1 of 6 · Business name**. Preview then showed **Your first page goes here.** Evidence `188-scratch-preparing.jpg`, `188-tour-autosave.jpg`, `188-tour-centered-finish.jpg`, `188-finish-chat-handoff.jpg` and `188-blank-scratch-preview.jpg`.

On a separate fresh Scratch copy on `d30221e33d8184c1`, clicked **Skip tour** and opened chat manually. The initial suggestions appeared without a setup message. Evidence `188-fresh-skip-manual-chat.jpg`.

On another fresh Scratch copy, pressed Escape at the intro. The tour closed and manually opened chat still showed the welcome suggestions without sending the setup message. Evidence `188-fresh-escape-no-handoff.jpg`. A fresh Bakery's **Finish tour** separately sent “Help me make this Bakery website my own step by step.” and opened the editing-focused guide.
