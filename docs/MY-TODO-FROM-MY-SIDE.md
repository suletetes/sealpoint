# My TODO — what I need from **you** (straightforward, in order)

**Code side is DONE.** `sealpoint-app/` is complete + tested (**68/68**, no placeholders). Everything below needs **your** account, machine, keys/secrets, or voice. **Nothing here needs code from me** unless live testing finds a real issue — then send the exact error/log/screenshot.

> **Hard rule:** don't paste secrets into chat or commit them. `.env`, `.env.*`, `.forge/`, `*.log` are gitignored. Use `forge variables set --encrypt`. Never click **"Generate new link"** on the install link after submitting. 

---

## BLOCKING FIRST (do these before anything can be judged)

### 1. Toolchain
- [ ] Install **Node 22 or 24** (NOT Node 20; NOT my session's Node 26). Forge CLI **16.x** needs Node **22.23.4+** or **24.22.1+**. Verify `node --version`.
- [ ] `npm install -g @forge/cli@latest`, then `forge --version`, then `forge login`.
  - Atlassian API token with scopes: `https://id.atlassian.com/manage-profile/security/api-tokens` → **"Create API token with scopes"** → app **Forge** → recommended defaults. 
  - OR `forge login --read-token`, OR set `FORGE_EMAIL` + `FORGE_API_TOKEN`. (`forge login --token`/`-t` was removed in CLI 16.)
- [ ] **Forge CLI ≤13.2 is unsupported from 3 Feb 2027.**

### 2. Atlassian site + admin
- [ ] Atlassian **Cloud** org. `forge site provision` (one active site, **90 days**). Note URL.
- [ ] Site has **Jira**, **Confluence at `/wiki`**, **Rovo Chat**. If Rovo is missing, provision a proper **demo** site, not a free developer site.
- [ ] **ORGANIZATION ADMIN** (not just site admin) to **grant all 18 scopes**. 
- [ ] **Confluence only** on install (`app.compatibility.jira.required:false`); don't require Jira.
- [ ] Wait **~60–120 s** after install/scope change; re-`forge deploy` + `forge install --upgrade` after manifest/scope changes. 
- [ ] **Create FRESH Confluence content.** Seeded demo data is **not** in Teamwork Graph; **new items appear after ~5 min**. Note a numeric page id + space id.

### 3. Claim app id
- [ ] `forge create`. Copy `ari:cloud:ecosystem::app/<uuid>`. 
- [ ] Replace `ari:cloud:ecosystem::app/REPLACE-WITH-YOUR-UUID` in **`sealpoint-app/manifest.yml`**. Keep `app.rovo`, `app.storage`, `nodejs24.x`. `storage:app`.

### 4. Secret `SEALPOINT_HMAC_SECRET`
- [ ] Generate **≥16 chars, ideally 32+ random**. **Not** committed.
- [ ] Set **encrypted** for **both** environments (CLI 16 removed positional for `--encrypt`; use `--read-secret-value`, pipe via stdin or type at prompt):
  ```
  forge variables set --environment development SEALPOINT_HMAC_SECRET --encrypt --read-secret-value
  forge variables set --environment production  SEALPOINT_HMAC_SECRET --encrypt --read-secret-value
  ```
- [ ] **Don't leave it plain `forge variables set …`.** App **fails closed (`NO_SECRET`)** without it. Rotation invalidates `viewerKey` + HMAC. Keep `.env` gitignored; not in logs/KVS. 
- [ ] `SEALPOINT_HMAC_SECRET` separate per environment. 

### 5. Approve all 18 scopes (org-admin)
- [ ] `read:page:confluence`, `write:page:confluence`, `delete:page:confluence`, `read:space:confluence`, `read:content.permission:confluence`, `storage:app`, `read:jira-work`, `read:jira-user`, `write:jira-work`, `read:graph:page:confluence`, `read:graph:space:confluence`, `read:graph:issue:jira`, `read:graph:project:jira`, `read:graph:user:atlassian`, `read:graph:team:atlassian`, `read:graph:goal:atlassian`, `read:graph:goal-update:atlassian`, `read:graph:pull-request:external`. 
- [ ] Each justified in `JUDGES.md`. **`write:jira-work` only mutates sample data.** No Bitbucket scope with site scopes. 
- [ ] **Missing scope returns HTTP 200 + empty (not error) → app reports `unknown`, refuses.** 

### 6. Lint + deploy + install
- [ ] From `sealpoint-app/`: `forge lint`. 
- [ ] `forge deploy -e development`. `forge install --demo-site`. `forge tunnel -e development`. 
- [ ] Confirm **Sealpoint byline** on a Confluence page. `forge logs --grouped`. 

---

## PHASE 1 — G0 foundation verify

- [ ] **Echo TWG:** `query { echo(myString: "Hello World!") }` → `{ data: { echo: "Hello World!" } }`. 
- [ ] **`@forge/api` `authorize().onConfluenceContent(pageId).canRead()`.** org-admin. 
- [ ] **Live schema:** `GET https://<site>.atlassian.net/gateway/api/graphql/twg/schema`. Verify curated shapes; **don't trust static list.** `first/after`; `pageInfo`. Confirm ARIs `ari:cloud:confluence:<cloudId>:page/<pageId>`, `ari:cloud:identity::user/<accountId>`. 
- [ ] **UI Kit footer (T0.5):** one-line status doesn't move buttons; **Escape** closes; no layout shift. 
- [ ] **`forge lint` clean.** 
- [ ] If curated fields differ, **tell me**; I'll adjust (don't invent). 

## PHASE 2 — Live gates (test everything when ready)

- [ ] **G1 (kill#1):** fresh page → **Load sample** → **graph-ready** (~5 min) → typed evidence w/ ARIs. No empty seal before propagation. 
- [ ] **G2:** **Seal**; confirm KVS `setSecret` record + `seal:v1:viewer` index; **re-seal unchanged idempotent** (original `sealedAt`, no new version); `FAIL_IF_EXISTS`; refusal on no evidence/union>25; `hmac-sha256`. 
- [ ] **G3 (kill#2):** **Check**; `unknown` ≠ `unchanged`. Inject real change → named. **Toggle one graph scope off, wait ~60s → `unknown`; restore, wait ~60s → data.** `unknown` excluded from changed. 
- [ ] **G4 (kill#3):** **Load sample + Simulate change** (reopens ORB-41 Jira v3 + edits runbook Confluence v2) → aha **<60s** on real data. `write:jira-work`. **No goal-unlink.** 
- [ ] **G5:** manual keyboard-only + screen-reader (NVDA/VoiceOver) on real modal; reduced motion; contrast; `role=status`; Escape; focus return; `@forge/react` `DynamicTable` etc. 
- [ ] **FR-12:** re-confirmation `version+1` + **retain prior** + re-assemble; no silent overwrite. 
- [ ] **FR-07:** `supersededBy`, historical, excluded, `supersessionChain`. 
- [ ] **G8:** **3 clean end-to-end runs on a page you didn't create.** 
- [ ] **T8.1 p95**; **T8.2 timed install ≤120s by independent admin**; **T8.3 soak (`forge webtrigger`, 30 invocations; 0 timeouts/OOM; <100 log lines/invocation; <100 egress/min; `<100`/`200KB`)**; **T8.4 scope-propagation E2E** + `forge install --upgrade`. 
- [ ] **`kvs.transact`.** verify version check aborts `CONDITIONAL_CHECK_FAILED`; `app.storage.entities`. 

## PHASE 3 — Rovo + MCP (live)

- [ ] **`rovo:agent` + `rovo:skill` `decision-guardian`.** Natural-language; no invented ids; `unknown` not safe. 
- [ ] **`rovo:mcp`.** One; **external exposure OFF by default**; **admin enable** `Apps > Sites > <site> > Connected apps`; **OAuth 2.1 consent**. 
- [ ] **`rovo:mcp` tools are `mcp-get-decision`, `mcp-list-unsupported-decisions`, `mcp-verify-decision`** (NOT `get-decision`...). `mcp-*`. **Minimal `{decisionId,status,pageId}`.** 
- [ ] **Known Atlassian MCP auth bug when app has both Jira+Confluence scopes** → **use Rovo Studio first**; Confluence-only; verify live. 
- [ ] `app.rovo` `sealpt`; `app.rovo` enforcement **5 Jan 2027**. 

## PHASE 4 — Sample (live) + cleanup

- [ ] **Load sample:** `write:jira-work`, `read:jira-user`, `write:page`, `delete:page`, `read:space`. Creates decision page + runbook + **2 issues**. `PAY`/project; assignee. 
- [ ] **`unknown`/refusal not empty seal.** **Remove sample:** `delete:page`, `write:jira-work`, counts. 

## PHASE 5 — Content (you; can't be automated here)

- [ ] **T7.3 video + 5-slide deck.** `<4:45` (target <4:45; rules `<5 min`), **public YouTube**, verify **incognito**. **Show TWG + Rovo + MCP on screen + 5-second refusal.** **Record twice.** Real mutation not canned. `docs/deck.md` + `codegeist…/demo-script.md`. 
- [ ] **T7.6 user interview:** one **20-min** call with an engineer who records architecture decisions, by 9 Dec. Ask exactly *"How do you check whether a decision still holds six weeks later?"* **Capture exact words**; don't invent a stat; Impact 4→5. 
- [ ] `JUDGES.md` + `SUBMISSION-CHECK.md`; real video link + install link; **MCP `mcp-*` names**. 

## PHASE 6 — Freeze + production (14–20 Dec)

- [ ] **T7.7 changelog re-read** Forge/TWG/Rovo **15–18 Dec** (`docs/changelog-review-2026-12-04.md` + live). `app.rovo` 5 Jan 2027; **CLI16 ≤13.2 3 Feb 2027**; **non-prod TTL 1 Feb 2027 (production unaffected)**; re-check **`codegeist2026.devpost.com/rules` + `/updates`** 19–20 Dec. 
- [ ] **Locks:** no new features; **no code after 18 Dec**; **no production deploy after 16 Dec without full re-verification**; **14–15 Dec production.** 
- [ ] `forge deploy -e production`. **Distribution → Edit → Sharing** (not "within organization") → **Confluence only**. **Copy + record full installation link. NEVER click "Generate new link" after submitting.** 
- [ ] **Independent admin install test** on **fresh site**, timed **≤120 s**, re-verify link, every scope justified. 
- [ ] Re-verify live after any change. 

## PHASE 7 — Devpost (by 20 Dec; `SUBMISSION-CHECK.md`)

- [ ] **Category `Apps for Software Teams`.** 
- [ ] **ONE bonus = Best apps with Teamwork Graph integration** (`rovo:mcp`/Agents shown, not selected; `app.rovo`; no Marketplace). 
- [ ] Full **installation link** + **detailed testing instructions** pasted into **Devpost form** (not just `JUDGES.md`); `~255` "Try it out" not enough; View mode not truncated. 
- [ ] **`<4:45` public YouTube**; video link. 
- [ ] **Technology explanation**; **FR-19 scope table**; `nodejs24.x`+CLI16+`storage:app`+`app.rovo`. 
- [ ] **`SEALPOINT_HMAC_SECRET` encrypted setup instructions** + **org-admin** + **Rovo** + `app.id`. 
- [ ] `forge lint`; tests green; production; **not before 20 Dec; 21–22 buffer; recheck rules.** 
- [ ] **English.** No third-party logos. Original. 
- [ ] **Eligibility:** `codegeist2026.devpost.com/rules` §3; not excluded; not OFAC; age of majority. (e.g. Nigeria not listed but self-check.) 
- [ ] Prize paperwork ~15 Feb 2027 (W-8BEN non-US; bank; tax ID; affidavits ≤10 business days; prizes ≤60 days). 

---

## Things I need FROM YOU to test everything later

Give me when ready (not in chat if sensitive; but I can't run `forge` here):
- Node22/24 + `@forge/cli@latest` + `forge login`. 
- **org-admin Rovo+TWG site URL.** 
- **`app.id`.** 
- **`SEALPOINT_HMAC_SECRET`** (encrypted; don't paste; `forge variables set …--encrypt`). 
- **18 scopes granted + propagation.** 
- **`forge lint` + `forge deploy` + `forge install` output** (redact secrets!). 
- **exact errors/resolver logs/screenshots.** 

**Remaining honestly NOT code:** live verify `@forge/kvs`, `forge lint`, `rovo`/`rovo:mcp`, `atlassianGoal`, scope, TWG, external MCP auth; **`rovo:mcp` `mcp-*` vs `JUDGES` naming**; `kvs.transact` `CONDITIONAL_CHECK_FAILED`; `FR-15` vs `FR-16`. `docs/CONFLICT-RESOLUTION-2026-12-04.md`. 

**Code is ready. `npm test` in `sealpoint-app` = 68/68. Nothing for me to implement without your live output.**
