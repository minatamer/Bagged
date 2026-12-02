# BAG-184 · Verify the chat with simulated keyboard space

[Parent ticket](BAG-182-complete-delegated-browser-acceptance.md)

Use phone width. Open the compact sidebar and Ask Bagged, focus the composer, then reduce the visible viewport height to approximate the space left by a keyboard. Send a message, use a relevant suggested reply and prepare a review. Verify that Apply and Dismiss are reachable and the composer remains usable when height returns. Record both dimensions, interaction results and layout observations.

**Verified in the Codex browser.** Opened and closed the compact menu at 390 × 760. Kept the composer focused, reduced to 390 × 420, sent “What can you do for me?” and used **Work on the food menu**. Dismissed that review and verified the receipt. Started a second review and clicked **Apply 5 changes** at the same height. At 420px, the Send and composer ended at y=402 and the two 44px-high review buttons ended at y=340. Returning to 760px left the composer visible and enabled. Evidence `184-composer-390x760.jpg`, `184-review-390x420-dismiss.jpg`, `184-review-390x420-apply.jpg` and `184-chat-390x760-restored.jpg`. This is a reduced-viewport check.
