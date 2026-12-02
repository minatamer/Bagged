# BAG-177 · Make the first Scratch draft easy to preview

Ask Bagged created a Home draft from a first-time visitor’s brief and said to choose Home in Preview. The Page picker showed two options named Home, with the blank site root appearing first under Published pages. Choosing the actual Home in Draft pages showed the requested headline and **Draft preview**. Screenshots `fresh-28-scratch-ambiguous-home-picker.jpg` and `fresh-29-scratch-draft-customer-preview.jpg` in `.local/bag172-qa/`.

Give the unassigned Scratch root an unambiguous name and display it outside Published pages. Include the exact Draft pages group in the assistant’s instructions. Keep assigned homepages and the Bakery menu unchanged.

**Verified locally on build `c5ec04764b2dc4bb`.** The restored Scratch copy had a standalone **Site root (homepage not set)** option and one **Home** under **Draft pages**. Ask Bagged named the exact group and reassured the visitor that previewing would not publish. Opening each choice showed the distinct blank root and the real draft. After explicit separate approvals to publish and assign Home, the picker had just **Home** under **Published pages**, with the approved headline visible at the site root. Screenshots `fresh-30-scratch-draft-guidance-fixed.jpg` and `fresh-31-scratch-published-home-root.jpg`.
