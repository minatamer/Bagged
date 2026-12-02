# BAG-181 · Seed a seasonal menu in the Bakery starter

The Bakery is a filled example for someone deciding what to build in a blank copy. Seed a published seasonal menu from the visitor’s local month at the first start. Keep the chosen menu and any later edits with that copy.

| Months | Published Special |
| --- | --- |
| January and February | The Winter Counter |
| March through May | The Spring Brunch Menu |
| June through August | Summer at the Counter |
| September through November | Pumpkin & Maple |
| December | Christmas at the Bakery |

Each menu contains four priced items with an editable featured image and includes a drink. The archived Special is accessible from Home, Menu and Specials. Photos and optimized fallbacks ship with the Bakery starter. Scratch remains blank. [Image provenance and prompts](../../fixtures/media/README.md#seasonal-bakery-menus)

The live December Bakery showed the published Christmas Special and its links. The packaged WordPress regression exercises all five menus, photos and fallbacks, prices, published routes, and the blank Scratch starter. Run `node tools/verify-editor.mjs --bakery-season-menus` against the packaged release. The full release verifier checks the matching archives.
