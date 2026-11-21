# BAG-005 performance evidence

| Measurement | Broad crawl package | Runtime asset package |
| --- | ---: | ---: |
| Bakery files | 1,093 | 61 |
| Bakery bytes | 68,680,004 | 3,617,465 |
| Editor ZIP bytes | 24,810,482 | 24,810,482 |

The customer root is 94.7% smaller. The packager follows public references from the final HTML, responsive image variants, generated CSS and module configuration. Elementor composes runtime chunk URLs in JavaScript. The in-app browser caught the missing background-video and text-editor chunks, so the packager keeps the pinned public chunks with the loader. The normal WordPress authoring and export steps remain unchanged.

`node tools/verify.mjs` passed against release `8d2ef4baa9c7e5f0` with 77 tracked-by-receipt file entries, including the receipt itself. It checked digests, asset dependencies, both roots, seven Bakery routes, the real 404 and Start guards. The in-app browser loaded the Home photo and plum action and displayed all twelve USD prices with no observed asset-loading errors after the chunk fix.

The full Elementor archive stays in the separate editor package and only loads once the visitor Starts. In a warm in-app tab, the real temporary copy was observed ready within 28 seconds on this host. This is an observation bound on local conditions. The sizable download and the remote browser runtime remain the main editor-start costs.
