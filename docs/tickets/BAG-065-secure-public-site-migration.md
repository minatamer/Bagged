# BAG-065 Import a public restaurant site into editable drafts

**Dependencies** · BAG-059 typed review and Undo, BAG-062 untrusted content handling.

- Put an optional import entry in the workspace. Accept one public HTTPS restaurant URL and, when the entry page has explicit same-site links, retrieve at most two menu or visit pages. Use static HTML and supported structured restaurant data to find business name, headlines, details, hours, menu items and prices. Surface source evidence and omissions. Never infer a missing price or convert currencies.
- Show a screenshot of a sanitized static rendering. Preserve useful structural cues, safe inline visual properties and eligible same-site raster photography. Allow choosing a matching Bagged layout preset. Capture depends on what is present in the public static response. JavaScript-only widgets, external assets, private pages and pixel-exact theme recreation are outside this capture.
- Treat URLs and fetched content as adversarial. Use default HTTPS only, reject credentials, local names and nonpublic peers, validate all DNS answers and pin the connection, recheck relative redirects under the original hostname, bound everything, and send no browser cookies or credentials. Allow only named content types. Never run site code, raw HTML or style sheets in the workspace. Any screenshot is generated from application-owned inert content inside the workspace. Use existing verified access and a separate capture allowance. [OWASP SSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
- Ask the owner to review identified content. Apply selected structured values as new private WordPress drafts, using only a small allow-listed manifest. The site can choose whether to apply the inferred layout. Keep existing content and navigation intact and retain the normal Undo workflow.
- Test blocked DNS/redirect/content boundaries with synthetic fixtures and no internal network targets. Verify screenshot, review, explicit apply and resulting native drafts on a public test page and on both workspace sizes.

## File-level commit plan

`BAG-065 Add reviewed public restaurant site migration` owns guarded transport and capture server, safe structured capture and screenshot UI, migration WordPress bridge, endpoint and deployment wiring, security tests, workflow and ticket records.

## Local evidence

- Transport and capture tests covered blocked destinations, repeated DNS checks, same-host redirects, response limits, inert extraction and unconfirmed prices. The packaged endpoint rejected unsupported methods, missing session access and a private-IP input.
- Used the Codex browser to capture a public bakery homepage and linked page, render a 1000×537 PNG and review the text. Applied the selection to an isolated Scratch workspace and observed two new, private WordPress drafts with Undo available. Rechecked the capture at 390 px with the business heading and introduction visible inside the dialog.
