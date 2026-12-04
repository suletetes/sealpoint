# Ready-for-live-test checklist

Source-complete + tested (**65/65**, no placeholders). Supply keys/secrets + a live site; nothing else in code is pending. Honest: **not verified on live Atlassian**; **no gate G0–G10 closed yet**.

## What you must provide (nothing else in code)

1. **Node 22/24** + `npm i -g @forge/cli@latest` (CLI **16.x**; **CLI ≤13.2 unsupported 3 Feb 2027**; `forge login`; CLI16 `forge login --token`→`--read-token` or `FORGE_EMAIL`+`FORGE_API_TOKEN`).
2. **Atlassian Cloud org** + **Rovo-enabled + Teamwork Graph** site; **organization admin** (graph scopes require org-admin; site admin may not suffice); `forge site provision`.
3. **app.id:** `forge create` → set `ari:cloud:ecosystem::app/<uuid>` in `sealpoint-app/manifest.yml` (replace `REPLACE-WITH-YOUR-UUID`). Confluence only; `app.compatibility.jira.required:false`.
4. **`SEALPOINT_HMAC_SECRET`** ≥16 chars (32+ random), **both environments, encrypted** (app fails closed `NO_SECRET` otherwise; **never commit; `.env` gitignored; not in logs/KVS; rotation invalidates `viewerKey`+HMAC**):
   ```
   forge variables set --environment development SEALPOINT_HMAC_SECRET --encrypt --read-secret-value
   forge variables set --environment production  SEALPOINT_HMAC_SECRET --encrypt --read-secret-value
   ```
   (pipe value via stdin or type at prompt; **CLI16 removed positional for `--encrypt`.)
5. **Approve all 17 scopes** (org-admin); **~60–120 s propagation**; **re-deploy + `forge install --upgrade` after scope change.** `docs/changelog...`; `JUDGES` table.
6. **`forge lint`; `forge deploy -e development`; `forge install --demo-site`; `forge tunnel -e development`.**

## Then run live gates (honest; verify `unknown` never `unchanged`; no invented ids)

- **G0:** byline renders; **`query { echo(myString:"Hello World!") }` → `{data:{echo:"Hello World!"}}`**; **`GET https://<site>.atlassian.net/gateway/api/graphql/twg/schema`** (don't trust static list); verify curated shapes `confluencePageOwners`→`AtlassianUser{id accountId name}`; `confluencePageLinkedConfluencePages`→`ConfluencePage{id pageId title status lastUpdatedAt webUrl}`; `atlassianUserAssignedJiraWorkItems`→`JiraWorkItem{id key issueId summary webUrl status{name statusId statusCategory{key name}}}`; `jiraWorkItemGoals`→`AtlassianGoal{id key name archived updatedAt url goalType{state}}`; `atlassianGoal`; `atlassianGoalUpdates`→`AtlassianGoalUpdate{id summary newState newScore missedUpdate createdAt url}`; `jiraWorkItemLinkedExternalPullRequests`→`ExternalPullRequest{id pullRequestId displayId title status url lastUpdatedAt}`; `pageInfo{hasNextPage endCursor}`; `first/after`. **User ARI `ari:cloud:identity::user/<accountId>`; page ARI `ari:cloud:confluence:<cloudId>:page/<pageId>`.** Missing scope→**200 + empty**→`unknown`. **UI Kit footer/Escape.**
- **G1 evidence; G2 seal + KVS + idempotent re-seal + `FAIL_IF_EXISTS`; refusal on no evidence/oversized>25; `setSecret` + `storage:app`.**
- **G3 check; `unknown≠unchanged`; scope off→`unknown`, restore; injected change named; retry/backoff; concurrency; REST `asUser`.**
- **G4 one-click sample + Simulate change (reopen ORB-41 Jira v3 + edit runbook Confluence v2) <60s on real data; `write:jira-work`+`delete:page:confluence`.**
- **G5 keyboard + screen-reader manual.**
- **G6 `rovo:agent`+`rovo:skill`+3 `rovo:action`+`rovo:mcp`; no invented ids; no graph/PII egress; external off; admin OAuth 2.1; `app.rovo` `sealpt` ≤8 + desc≤100 + keywords≤50 + skill≤55 + `app.rovo` 5 Jan 2027; `rovo:mcp` ≤1 + ≤50.** **Known MCP-auth bug w/ Jira+Confluence scopes → Rovo Studio.**
- **G8 3 clean runs on page you didn't create; failure table.**
- **T8 p95; timed install ≤120s; soak; scope-propagation E2E.**
- **T7.3 <4:45 YouTube incognito TWG+Rovo+MCP + refusal; deck `docs/deck.md`. T7.6 interview. T7.4 production Sharing Confluence-only **never regenerate** link; lock. T7.5 `SUBMISSION-CHECK`.**
- **Re-read `/rules`+`/updates`.**

## Code-side completed (this session)

- FR-01 seal statement; FR-02/03 graph-only + refusal; **FR-04 1–25 + refuse union>25 + pagination**; FR-05 canonical keyed HMAC + `sealerAccountId`/`sealerViewerKey` + `setSecret` + `FAIL_IF_EXISTS`/`OVERRIDE` + archive; **FR-06 idempotent**; **FR-07 20-link `supersededBy` + historical + excluded + `supersessionChain`**; FR-08 same-user identical re-query + REST + tri-state + empty→unknown + retry/backoff + bounded-5; FR-09 named sealed/found; FR-10 unknown; FR-11 real Jira+Confluence + no goal-unlink + sample-only; **FR-12 new version + retain prior archive + re-assemble + refuse superseded**; FR-13; FR-14 per-actor + `canRead` + not single-page; FR-15/16 `rovo:mcp` + **no graph egress + app-owned DTO + no ARI/URL/hash/statement-of-state/accountId** (statement/labeled-state separate); FR-17 fail-closed + `canRead` + context-wins + numeric + no `asApp` + no-identity; **FR-17a `seal:v1:viewer…` + `beginsWith` + limit20 + canRead + non-sensitive**; FR-17b `setSecret` `FAIL_IF_EXISTS`/`OVERRIDE` + archive + read-then-write `version+1` (**no atomic secret CAS; `kvs.transact` no `setSecret`**); FR-18; FR-19/20; **FR-21 safe logging**; NFR-01 **30s assembly cache + invalidate** + check-not-cached + concurrency5; NFR-03 `asUser`; NFR-04 no destructive GET; NFR-05; NFR-07/08; NFR-09 `nodejs24.x` + Confluence + CLI16; NFR-10; NFR-11 `app.rovo`; NFR-13 no LLM/egress.
- `rovo:*`, manifest scopes (17), `app.rovo`, output contract aligned to no-ARI.
- **65/65 tests; no stubs; `unknown≠safe`; refuse over fabricate; no harm.**

## Honest residual (documented, not falsely "done")

See `AUDIT-2026-12-04.md`. Notable: **no live verification**; **FR-16 strict-`{decisionId,status,pageId}` vs FR-14 reasons + `getDecision` statement** spec tension; **no atomic secret version-CAS**; **`getActor` accepts server `payload.context.accountId`** (not LLM; `context.principal` first; `canRead`) vs literal `context.principal ?? context.accountId`; **`atlassianGoal`+`atlassianGoalUpdates` defined but goal re-check uses `jiraWorkItemGoals`** (no invented shapes; verify live); **sample-on-current-page + ORB-41/runbook inclusion** needs live G4; **NFR-06 a11y manual**; `forge lint` not run; **`@forge/kvs` real `keyPolicy`/`transact`** not live; **external MCP TWG egress uncertain**. No `forge deploy`. No secrets committed.
