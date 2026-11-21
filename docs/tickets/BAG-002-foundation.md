# BAG-002 — Make the WordPress source reproducible

Owning phase: **07-build**  
Depends on: BAG-001 runtime evidence for version-specific execution  
Queue: [Bagged ticket queue](README.md)

## Outcome and scope

Give a future run one reconstructible local Bakery starting point. Pin verified packages, isolate the service and copy only the owned theme/plugin into its intended WordPress instance. Add the `food_special` plugin registration with native fields and rewrites. Supply a small, explicit seed operation for site title, front page, permalink, menu and fixture records and licensed media. Leave the sample logo unset. Keep the full site backup and credentials private and out of release inputs.

## Ownership and acceptance

Own runtime/tool manifests and ignore rules, `tools/` setup, sync and fixture entry points, `fixtures/` structured source, `wp-content/plugins/food-site-core/`, and concise operating instructions. Probe existing ports and paths before starting or copying. Preserve existing edits and unrelated records during ordinary startup. Explicit seeding reuses owned keys and prevents duplicate rows/media/specials. Startup has no implicit credential or paid service use.

## Verification

Clean setup and seeded Page status, front page/permalinks, Special draft/publish, idempotent rerun and unrelated-record preservation. Inspect the known copy target and compare exported or remapped media references. Document exact invoked commands and output. [Repository layout](../WORDPRESS_DEMO.md#14-repository-layout-and-source-of-truth) · [Content source](../WORDPRESS_DEMO.md#11-content-model-fixture-defaults-and-storage)
