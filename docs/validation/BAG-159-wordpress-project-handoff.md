# BAG-159 editable WordPress project validation

## Owner handoff

In the Bagged workspace, open **Site tools → Export and handoff → Download editable project**. The project includes WXR content, referenced local images, the Bagged theme and Food Site Core plugin, and a versioned settings and restore bundle. Leave the draft checkbox clear to transfer published content. Select it to include drafts and items pending review. Private and password-protected items, comments, accounts, and site credentials are excluded.

Use a fresh WordPress staging site with PHP 8.3 or later, the PHP ZIP extension, WP-CLI, and a WordPress administrator account. From the downloaded project, install and activate `food-site.zip` and `food-site-core.zip`. Install the same Elementor Free version named in `project.json` and WordPress Importer 0.9.7. Extract `restore.php` to a private directory and follow the command in `README.txt`. Use **Download content ZIP** for a conventional WXR import. That bundle can include drafts, private and password-protected content, and comments. The export strips post passwords. **Export PDF** is in Preview.

## Conventional WordPress restore

Verified with WordPress 7.1.5, PHP 8.3.37, MariaDB 11.4.14, Elementor Free 4.4.1, WordPress Importer 0.9.7, and WP-CLI 2.12.0 in an isolated Docker network. The source and fresh destination installations used different `.test` hostnames. The sources had no serving web process and the restore consumed the image bytes from the ZIP.

| Export | Verified on the new host |
| --- | --- |
| Customized Bakery, published content | Title, tagline, separate logo and site icon, homepage assignment, Food Site layout, palette, font and navigation settings, Elementor kit colors and typography, native block image IDs and alt text, primary menu and Specials archive, source link rebasing, and a published Special with its featured image. |
| Customized Scratch, published content | Custom homepage and Elementor Menu page, rebased image URLs and IDs, and exclusion of drafts and destination samples. Two pages with identical titles, dates and types retained distinct slugs, bodies and IDs. A JPEG named `料理.jpg` stayed editable in a block with a percent-encoded URL and in Elementor with a raw Unicode URL. |
| Customized Bakery, drafts included | The draft Special was present on the separate fresh destination and retained its draft status. The same settings, media, and edit/save checks passed. |
| Both published exports | Installed the bundled theme and plugin with WP-CLI, ran the included restore and repeated it to confirm that it returned an already-restored result. Saved separate edits through the native WordPress and Elementor APIs and rendered both new values on the destination. |

Published Bakery proof ZIP SHA-256 `be711a1e3768f2d82d889d31fef04309f5d791bdb9e23c29bdfd07b090cb6b0f`. Bakery with drafts SHA-256 `24c97a68313fbd0958838859611ad5252e5f64800f59cf36fe6a9ecda59dcd69`. Scratch with collision and image-name regressions SHA-256 `370088e021067f4f354cde9658c21339b86eb895688c2a3e05b4170936669e7d`. The packaged WXR omitted seeded private and password-protected pages, a comment, and account email data.

The restore refused to run without destination administrator capabilities. It also refused a ZIP with a modified `content.xml` because the file checksum differed from the manifest.

### Recovery after a partial import

A disposable PHP-WASM installation used WordPress 7.1.5, PHP 8.3.36, SQLite 3.51.0, Elementor 4.4.1 and WordPress Importer 0.9.7. External HTTP was blocked. The branding-corrected Scratch ZIP (`bb490edb5ea49af6a12ef52bea9594211c3b098c8c31166be3bfa4aa48332d0c`) contained the same restore code as commit `1aaef7e`. A WordPress filter forced the Menu item to fail after other content and uploads had been written. The restore reported that a staging backup was required and a repeat attempt against the partial target refused to import. Restoring the clean database and uploads recovered their original digests and the unrelated staging value. The same ZIP then imported six content and media records, including two media files, the assigned Home page, and the Elementor Menu. Running it once more reported that the project was already restored. The fixture and receipt are in `.local/bag159-restore-rollback-proof.mjs` and `.local/bag159-restore-rollback-proof.json` in the validation workspace.

### Menu branches when a parent is excluded

The source Primary menu hid linked Draft and Private items and their submenus. The earlier published-only ZIP omitted those parents but kept their descendants. On restore, WordPress Importer 0.9.7 promoted the orphaned links to the top level. The corrected published-only ZIP (`916d873ff87a4e5e`) transferred only the visible sibling link and still transferred the independent published child page and its body. The draft-inclusive ZIP (`fe05ec3ad93505ee`) kept the Draft branch and its nested custom link, excluded the Private Special branch, and rendered only the public sibling. Publishing the restored draft brought back its original submenu structure. Both archives were restored to fresh installations with WordPress 7.1.5, PHP-WASM 8.3.36 and Elementor 4.4.1. The before-and-after receipts are under `.local/bag159-menu-branch-*.json`.

The existing content-only test still passed. It restored an editable block page, a Special, two campaign drafts, a menu link, image bytes, alt text, and a featured image in the pinned Playground fixtures.

## Packaged workspace bridge

A commit-only review reproduced a dispatcher placement error. Calling editable export through the packaged JavaScript client and the previous committed PHP bridge returned “Choose a supported workspace action.” The same staged change left the required project PHP scripts outside the fixture manifest and made the workspace guide fail JavaScript syntax checking. The correction restores the guide’s download handler, the fixture entries, and the PHP action dispatch. The editor verifier now opens real project ZIPs from the same client on both starters and checks draft opt-in and the included restore files.

The shipped JavaScript client from `93e5965bde4c3716` passed against the corrected PHP bridge in native PHP-WASM 8.3.36, WordPress 7.1.5 and SQLite. The ZIP response identified `bagged-wordpress-project.zip` as an attachment. Scratch produced 253,949 bytes for published content and 254,055 bytes with drafts. Bakery produced 4,739,895 bytes for published content and 4,741,603 bytes with drafts. The ZIP checks matched the manifest hashes, omitted private and password-protected pages and comments, and required a Boolean `true` to include drafts. The separate content ZIP still worked, and all temporary ZIPs were cleaned up. A local JavaScript test of the corrected guide also verified the two click handlers and that a native save rejection restores the export controls.

## Codex in-app browser handoff

The committed release `ee37401adedef7e1` supplied the handoff dialog, button handlers and workspace JavaScript client. A loopback fixture returned the recorded ZIP responses produced by the same release in native PHP-WASM 8.3.36, WordPress 7.1.5 and SQLite. Each click in Codex’s in-app browser ran the shipped anchor click. The fixture read its Blob, matched every byte to the recorded runtime response, and opened the archive to check its format and contents. The receiver wrote per-archive SHA-256 receipts under `.local/bag159-browser-proof/` in the validation workspace.

| Starter | Editable project, published | Editable project, with drafts | Content ZIP |
| --- | ---: | ---: | ---: |
| Bakery | 4,736,529 bytes, 58 entries | 4,738,235 bytes, 58 entries | 4,487,741 bytes, 55 entries |
| Scratch | 250,698 bytes, 6 entries | 250,807 bytes, 6 entries | 2,474 bytes, 3 entries |

The editable ZIP excluded seeded private and password-protected items and comments in both modes. The separate content ZIP retained seeded drafts, private records and comments with the existing redactions. The fixture used the copy that shipped before adding the explicit scope beside each download.

If a browser skips the automatic download, use **Save ZIP again** in the handoff dialog. The Codex browser activated it with Enter for both Bakery formats. Each retry offered exactly the original recorded native bytes, 4,736,529 for the editable project and 4,487,741 for the content ZIP. There was one export request per format. Replacing or closing the dialog released the old URL. Closing and reopening during a delayed Scratch export left no stale link when the request finished.

In a full Scratch session on `3a7e43c64226f89d`, a disposable harness used the official Playground client matched to the remote runtime. The normal Blueprint and editor created Market Kitchen and published Menu. **Download editable project** finished with draft inclusion unchecked. The old dialog reported that it offered the file. No matching archive appeared in the Windows Downloads folder during the check.

The live Bakery starter opened on the default local port `46235` with working-tree release `4cab353bd9f92877` and the normal packaged Playground client. The server verified Turnstile for workspace entry. In **Preview my site → Export and handoff**, **Include drafts and pages pending review** started unchecked. **Download editable project** showed the packing state, then confirmed that the ZIP was ready and displayed **Save ZIP again**. The visible retry link offered `bagged-wordpress-project.zip` from the default local origin and remained available after activation. The registered Windows Downloads folder showed no matching archive. Saving a live ZIP to disk and reopening it still need verification.

## Responsive conventional restores

The Codex in-app browser compared the original conventional WordPress sources with fresh restores of their ZIPs. Four separate loopback origins served the native documents and assets with identical viewport sizes at 1440, 768, and 394 CSS pixels. The relays mapped the isolated hostnames to loopback. WordPress generated the pages and Elementor CSS.

The Bakery Home and Menu comparisons preserved the headings, title, assigned navigation, theme colors and typography, main text, and responsive container geometry. Screenshots of Home showed the same customized hero, logo and compact menu at all three widths. The compact menu opened with the same six items on the source and restored Tablet pages. At 394 px, Visit preserved the location, hours and `/visit/#proof` link, and the Specials archive showed the same three published offers with their images.

Scratch Home and its Elementor Menu retained their titles, main text, type, colors, page height and expected local images. At some smaller widths WordPress selected a different responsive size of the same restored Unicode-named image. Screenshots also exposed a header difference missing from the earlier data checks. The restored site inserted the theme's decorative bread mark even though the original Scratch site showed only its site name.

The project now carries the decorative mark preference separately from the demo starter setting. Fresh MariaDB restores of the updated Bakery and Scratch archives passed. Across all three widths, the Scratch header and footer kept text-only branding, and the Bakery restore retained its real custom logo and separate favicon. The restored Scratch phone screenshot matched the source header and artwork. Both destinations stayed in standard WordPress mode. The updated restore accepted the original archives with the optional field absent, rejected string, integer and null values, and reported each original and updated restore as already completed when rerun.

| Corrected artifact | SHA-256 |
| --- | --- |
| Bakery editable project | `2af0b08a2fc20fa6f6812cfa969bd01742aa5bbd44debed32e7db69f1753f5eb` |
| Scratch editable project | `bb490edb5ea49af6a12ef52bea9594211c3b098c8c31166be3bfa4aa48332d0c` |

## Reproduce the restore

The proof ZIPs and fixture scripts are under `.local/bag159-project-proof-1130/` in the validation workspace. Choose `bakery.zip`, `bakery-drafts.zip`, or `scratch.zip` and prepare a separate fresh staging install for each. Extract the included theme, core plugin and restore script to a private directory. With the pinned Elementor and Importer plugins installed, run these commands from the destination WordPress directory as its normal shell user. Replace `admin` with the destination administrator login.

```sh
wp theme install /private/bag159/food-site.zip --activate
wp plugin install /private/bag159/food-site-core.zip --activate
wp plugin activate elementor wordpress-importer
wp eval-file /private/bag159/restore.php /private/bag159/bakery.zip --user=admin
```

The original local Docker harness ran `/proof/restore.sh published target /proof/bakery.zip`, `/proof/restore.sh drafts draft /proof/bakery-drafts.zip`, and `/proof/restore.sh scratch blank3 /proof/scratch.zip` inside `bag159-wp-1130`. The temporary WordPress and MariaDB containers were removed after verification. For a rerun, use the commands above on a fresh staging site or recreate the disposable fixtures with fresh target databases. Run the same ZIP and administrator command again on a restored target to verify the idempotent result.

## Scope of this proof

The checks above cover the native editing APIs and selected storefront routes on conventional local WordPress. Full hosted admin interaction and compatibility with WordPress.com or other managed hosting plans remain separate validation checks. The format covers the Bagged theme, Food Site Core, standard Elementor Free documents and kit settings, and JPEG, PNG, GIF, WebP or AVIF attachments. Third-party plugin data and services remain outside its scope.

The earlier integrated local release `ccdf4fb1046f3c25` served the page and connected to the remote Playground in Codex’s in-app browser. Bakery then returned “The editor could not open” during starter loading, before the workspace showed the export button. An instrumented chooser attempt reached the SDK’s 130-second timeout before the client connected or any Blueprint steps ran.
