# BAG-029 Smooth-scroll calls to action without URL fragments

The landing’s section links wrote a fragment into the location and moved immediately. The same pattern reached the feature chapters and Bakery menu rail. Retrosum, Roomedy, Choreograph and Voyagenda already use explicit, cancelable scroll animation for the same interaction.

## Plan

- Use the same scroll behavior for Bagged section controls and the Bakery category rail. Read each target’s live sticky offset, move focus on arrival, and keep the current pathname, query and history entry. Finish real site navigation through normal links.
- Point the two starter links to `/editor/?starter=bakery` and `/editor/?starter=scratch`. Show the existing chooser with the matching option in focus. Clean up supported old section URLs on arrival.
- Re-export the native Bakery, package the release, and check intermediate scroll frames, keyboard focus, cancellation, URL and history on desktop and phone.

## File-level commit plan

`BAG-029 Smooth-scroll in-page controls with clean URLs` owns `landing/index.html`, `landing/landing.css`, `landing/tour.css`, `landing/tour.mjs`, `playground/index.html`, `playground/guide.css`, `playground/guide.mjs`, `playground/workspace-tour.mjs`, `tools/release-inputs.mjs`, `tools/verify.mjs`, and these files under `wp-content/themes/food-site/`: `header.php`, `functions.php`, `assets/section-scroll.js`, `assets/bakery.css`, `assets/menu.css`, `assets/menu.js`, and `assets/motion.css`.

The installed workflow rule is [BAG-030](BAG-030-build-scroll-check.md). The repeated bug is recorded under [BAG-031](BAG-031-scroll-regression-lesson.md).

## Local evidence

- The desktop Features scroll sampled positions of 235 and 644 pixels before arriving at 646. The phone Get started scroll passed through 174, 1,475, and 2,356 pixels before arriving at 2,415. Each run focused the destination and preserved its URL. Back returned directly to the previous Bakery page after switching feature chapters.
- Escape halted a phone scroll mid-flight at 310 pixels and kept focus away from the destination. The former `#how-it-works` and `/editor/#fresh` URLs arrived at the intended targets and discarded the fragment. Both query-based starter links focused their matching chooser buttons. The workspace skip control and live phone guide also worked with a clean address.
- The default local WordPress copy returned 404 for About because it predates the redesign. The isolated redesign authoring copy contains the current headline and published About page and was used to rebuild the public Bakery.
- In that native WordPress copy, the desktop Pastries command passed through 126 and 670 pixels before landing at 797, with the heading below the sticky rail. On phone, Lunch and coffee still focused below the rail, Tab preserved focus on the next control when it interrupted an animation, a legacy category URL normalized, and Skip to content focused the main region without adding a fragment.
- `node tools/package.mjs` and `node tools/verify.mjs` passed for release `ed4cd01170fdbfb1` with all eight public Bakery pages and 106 packaged files. The rebuilt public phone menu animated to Pastries, focused its heading region, and kept `/bakery/menu/?from=portfolio` unchanged.
