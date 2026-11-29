# Your TODO — Sealpoint v2.2

**Deadline:** 22 Dec 2026, 12:00 pm PT · **Target submit:** 20 Dec 2026
**Status of my side:** 29 of 41 tasks source-complete; 50/50 tests green; no gates closed; nothing deployed.
**Legend:** [BLOCKING] must happen before anything can be judged · [DATE] time-sensitive.

Everything below requires your Atlassian account, your machine, or your voice — I cannot do these from this session.

---

## Phase 0 — Toolchain (do first: 27–28 Nov)

1. **[BLOCKING] Install Node 22 or 24.** This machine has **Node 20.18**, which Forge CLI 16.x does not support. Official requirement: Node **22.x (22.23.4+)** or **24.x (24.22.1+)**. On Windows use nvm-windows or the official installer, then:
   ```
   node --version
   ```
2. **[BLOCKING] Install and log in to Forge CLI:**
   ```
   npm install -g @forge/cli
   forge --version
   forge login
   ```
   Create an Atlassian API token with scopes first at `https://id.atlassian.com/manage-profile/security/api-tokens` → "Create API token with scopes" → app: **Forge** → default recommended scopes. Alternatively set `FORGE_EMAIL` and `FORGE_API_TOKEN`.
3. **[BLOCKING] Create the app / claim an app id.**
   ```
   forge create
   ```
   Copy the generated `ari:cloud:ecosystem::app/<uuid>` into `sealpoint-app/manifest.yml` (currently `REPLACE-WITH-YOUR-UUID`). Either use the directory `forge create` made, or keep `sealpoint-app/` and update its id.
4. **[BLOCKING] Set the HMAC secret** for both environments (≥16 chars, ideally 32+ random):
   ```
   forge variables set --environment development SEALPOINT_HMAC_SECRET "<secret>"
   forge variables set --environment production  SEALPOINT_HMAC_SECRET "<secret>"
   ```
   Without it the app fails closed by design.
5. Run lint from `sealpoint-app/`:
   ```
   forge lint
   ```

## Phase 1 — G0 foundation (by 28 Nov)

6. **[BLOCKING] Provision a demo site:**
   ```
   forge site provision
   ```
   One active site per developer, 90 days. Note the URL. Install later with `forge install --demo-site`.
7. Verify the site has **Jira**, **Confluence at `/wiki`**, and **Rovo Chat**. If Rovo Chat is missing, the site is wrong — provision a demo site, not a free developer site.
8. **[BLOCKING] Create fresh Confluence content.** Seeded demo data is **not** in Teamwork Graph; only new items appear (after ~5 min). Note the page id of a page you created.
9. **[BLOCKING] Get an org admin to grant the graph scopes.** Installing an app with TWG scopes requires **organization administrator** permissions. A site admin alone may be blocked.
10. Run the echo query against your site to prove TWG connectivity:
    ```
    query { echo(myString: "Hello World!") }
    ```
    Expected: `{ data: { echo: "Hello World!" } }`.
11. Deploy and install, then confirm the **Sealpoint** byline appears on a Confluence page:
    ```
    forge deploy -e development
    forge install --demo-site
    forge tunnel -e development
    ```
12. Do the 30-minute UI Kit footer test (T0.5): confirm the one-line status region does not move the action buttons and Escape closes the modal.

**G0 is closed only when:** byline renders + live echo works + scopes granted + footer verified. If curated fields differ from the verified shapes, stop and tell me — I will adjust the code.

## Phase 2 — Live gates (29 Nov – 7 Dec)

13. **G1 (kill #1, by 30 Nov):** open a fresh page → Load sample → confirm evidence objects with real ARIs appear. New Jira issues need ~5 minutes to enter the graph; the UI has a "graph ready" state — do not treat the wait as a bug.
14. **G2 (1–2 Dec):** Seal decision, confirm KVS record, re-seal unchanged and confirm idempotency.
15. **G3 (kill #2, by 4 Dec):** Check decision; inject a real change; confirm `unknown` never becomes `unchanged`. Toggle one graph scope off, wait 60 s, confirm `unknown`; restore, wait 60 s, confirm data.
16. **G4 (kill #3, by 5 Dec):** one-click sample + "Simulate change" → the aha ("ORB-41 reopened… runbook edited…") in **under 60 seconds** on real data.
17. **G5 (6–7 Dec):** manual keyboard-only + screen-reader pass on the modal. Automated axe cannot see inside native UI Kit — do it by hand.
18. Three clean end-to-end runs **on a page you did not create**. Log timings.

## Phase 3 — Evidence and content (by 13 Dec)

19. **[DATE — by 9 Dec] User interview.** One 20-minute call with an engineer who records architecture decisions. Ask exactly: "How do you check whether a decision still holds six weeks later?" Record their exact words. This is the only lever from Impact 4 → 5 (88% → 96%).
20. **[DATE — by 13 Dec] Video + deck.** Use `codegeist-2026-research/sealpoint/demo-script.md`. Public YouTube, **<4:45**, show TWG + Rovo + MCP on screen plus the 5-second refusal state. Record twice; verify in an incognito window. Five-slide deck.
21. Finalize `codegeist-2026-research/sealpoint/JUDGES.md` with the real video link and installation link.

## Phase 4 — Freeze and launch (14–20 Dec)

22. **[DATE — 15–18 Dec] Re-read changelogs** for Forge, TWG, Rovo skill/MCP. `app.rovo` metadata is already in the manifest; enforcement starts 5 Jan 2027, inside judging.
23. **[DATE — 18 Dec] Code lock.** No new features. No deploy after 16 Dec without full re-verification of the install link.
24. **[BLOCKING — 14–15 Dec] Production deploy + distribution:**
    ```
    forge deploy -e production
    ```
    Developer console → your app → **Distribution → Edit → Sharing** (not "Sharing within organization") → select **Confluence only** → copy the installation link.
    **Never click "Generate new link" after submitting** — it invalidates the previous link.
25. **[BLOCKING] Independent install test:** ask another admin to install from the final link on a fresh site, timed (target ≤120 s). Confirm every scope is justified in plain language.
26. **[BLOCKING — by 20 Dec] Devpost submission:** use `SUBMISSION-CHECK.md`. Paste the **full installation link and testing instructions into the Devpost form** (a repo file does not satisfy Rules §4). Category = **Apps for Software Teams**; **one** bonus = **Teamwork Graph integration**. After saving, open View mode and confirm the long link was not truncated.
27. **[DATE — 19–20 Dec] Recheck** `https://codegeist2026.devpost.com/rules` and `/updates` — §11.5 permits rule changes at any time.
28. **Eligibility self-check:** confirm your country is not in the §3 exclusion list and you are not on OFAC SDN / Commerce lists. Nigeria is not on the published exclusion list, but check yourself.
29. **Prize paperwork prep (from ~15 Feb 2027):** W-8BEN (non-US resident), bank details, tax ID. Affidavits/Required Forms due within **10 business days** of being sent; prizes delivered within 60 days of completed forms. Watch inbox and spam.

---

## What I can still do for you

- Fix any code issue your live testing uncovers (send me the exact error, resolver logs, or screenshot).
- Adjust GraphQL queries if the live schema differs from the documented shapes.
- Draft the five-slide deck, expand the video script, review your Devpost text, or build a threat model.
- Show any of the artifacts in the browser, or re-run the test suite after changes.

**I cannot:** provision your site, deploy, grant scopes, install, record your screen, conduct the interview, or submit the form. Those are the remaining 12 tasks.
