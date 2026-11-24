# BAG-092 Keep the startup progress animation moving

The editor startup bar currently animates a painted background on a native progress control. It also stops moving once WordPress reports a step count, even if the next step is still running.

## Plan

1. Keep the native progress element as the accessible status and use a separate decorative track for the visible bar.
2. Drive a subtle continuous sweep with a CSS transform while startup is pending. Keep the measured fill and count tied to real WordPress callbacks, including the handoff to Opening your workspace.
3. Verify indeterminate, measured, and ready states along with cancel and restart. Check packaged markup and styles.

## File-level commit plan

`BAG-092 Keep the startup progress animation moving` owns the progress markup in `playground/index.html`, the track and motion in `playground/onboarding.css`, the measured fill updates in `playground/guide.mjs`, the workspace assertions in `tools/verify.mjs`, and this ticket and its index entries.

## Local evidence

The startup harness exercised the initial restore, repeated real step events, the handoff back to indeterminate, cancellation, late callbacks, and restart. The visible fill matched the accessible count at each partial step and reset at the handoff. The sweep uses a transform on the decorative track across both pending modes. These checks exercised the callbacks and CSS rules without recording browser frames.

Release `488f46f7e6131f93` passed the complete package and route verifier for both starters and all 124 files. All 17 focused tests, JavaScript syntax checks, and Git whitespace checks passed.
