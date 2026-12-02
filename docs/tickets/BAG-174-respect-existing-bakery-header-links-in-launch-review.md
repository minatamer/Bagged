# BAG-174 · Keep the launch review grounded in the actual header links

The [Bakery QA](BAG-172-qa-adapt-the-sample-bakery-with-assistant.md) changed the existing header label from Specials to Seasonal menu while keeping its destination and order. Preview showed Home, Menu, Seasonal menu, Visit and About. The scan provided only the first three links, so live Codex advised adding a Visit link that already existed. See `23-bakery-completed-guide-launch.jpg` and `24-bakery-home-header-and-seasonal.jpg` in `.local/bag172-qa/`.

Supply a larger distinct header sample with its original count. Instruct the assistant to distinguish incomplete observations from confirmed missing links. Preserve page-body link samples and the observation size cap. Retest the launch check with the same five real header links.

**Verified locally.** The focused regression checks five distinct header links and the full count. The fresh Harbor Hearth Bakery launch review sampled six of nine published pages, recommended verifying existing destinations and sample details, and did not advise adding a Visit link. It did not claim to have tested link destinations. Screenshot `fresh-18-launch-observations.jpg`.
