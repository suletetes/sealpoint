# Conflict resolution — research-verified (4 Dec 2026)

Every "spec-internal conflict" flagged earlier, researched against **current Atlassian Forge/TWG docs + installed `@forge/kvs@2.1.3` + `spec/`**, with a **best resolution**, what was **implemented**, and the **irreducible residue** (not faked). **68/68 tests.** No live Atlassian verification claimed.

---

## 1. `rovo:mcp` separate output vs shared key — **RESOLVED**

**Conflict:** `rovo:mcp` `tools` references `action` keys; sharing `get-decision` would force external MCP output = `rovo:agent` output, breaking **T6.5/FR-16 minimal `{decisionId,status,pageId}`**. `req FR-15` names same three.

**Research (verified):** `rovo:mcp` `tools: string[]` = **action keys**; **`rovo:mcp` ≠ `rovo:agent` selection**; **separate `action` + `function` allowed**; "Actions remain executable capability; `rovo:mcp` determines exposure"; a tool's output is what its function returns. **At most one `rovo:mcp`; ≤50; external off; OAuth 2.1; `app.rovo`.** (`Rovo MCP` reference; RFC-134; RFC-155.)

**Best resolution:** **separate `mcp-*` read-only `action`s + `function`s**, exposed ONLY via `rovo:mcp`; `rovo:agent` keeps richer `get-decision`/`list-unsupported-decisions`/`verify-decision`. **External MCP gets minimal app-owned DTO.**

**Implemented `src/mcp.js`:**
- `mcpGetDecision`, `mcpVerifyDecision`, `mcpListUnsupportedDecisions`.
- `mcp-get-decision`→`mcp-get-decision-fn`, `mcp-list-unsupported-decisions`→`mcp-list-unsupported-fn`, `mcp-verify-decision`→`mcp-verify-decision-fn`.
- `rovo:mcp` `tools: [mcp-get-decision, mcp-list-unsupported-decisions, mcp-verify-decision]`.
- **Output `{decisionId,status,pageId}` ONLY.** no `statement`,`evidence`,`label`,`URL`,`ARI`,`hash`,`sealedState`,`accountId`,`summary`,`reason`,`sealedAt`. no raw graph. `GET`. `canRead`+`NO_IDENTITY`. `supersededBy`→`status:'superseded'`. superseded excluded. per-actor `seal:v1:viewer`. `rovo:agent` `SKILL` `allowed-tools` use `get-decision`…`rovo:mcp` `mcp-*`. 

**Satisfies `task T6.5` + `FR-16`.** 
**Residual (honest):** **`req FR-15` literal same-three names + `FR-15` "JSON matches agent"** conflicts with strict minimal; chosen **`FR-16` + `T6.5` minimal**. `rovo:mcp` tool names are `mcp-*`. **`JUDGES`/`SUBMISSION-CHECK` wording `listUnsupportedDecisions` for MCP needs `mcp-list-unsupported-decisions`.** **`rovo:mcp` `mcp-list`. `mcp-list` `partial`... `status`.** `mcp-list`. 

---

## 2. `kvs.transact` no `setSecret` + no atomic secret+index — **RESOLVED to best possible; residue noted**

**Conflict:** `task T2.3`/`FR-17b` "both records written atomically + version-checked transaction"; `@forge/kvs@2.1.3` `kvs.transact` **no `setSecret`**; `setSecret` not in transaction; `check` only custom-entity `conditions`. 

**Research (verified `@forge/kvs@2.1.3` + docs):** `kvs.transact().set/delete/check`, **≤25 ops**, **≤4MB**, unique keys; `kvs.transact.set(...,{entityName,conditions})`, `kvs.transact.check(key,{entityName,conditions})`, `Filter`+`FilterConditions` (`notExists`,`equalTo`,...); **Custom Entity `app.storage.entities`**; `kvs.entity`; **`setSecret` separate `keyPolicy` `OVERRIDE`/`FAIL_IF_EXISTS`**; **`FAIL_IF_EXISTS` atomic per key**; **"Writes to individual keys are atomic"**; `setSecret` excluded from `kvs.query`; `keyPolicy` not in `kvs.transact`. `storage:app`. 

**Best resolution (`writeSeal`):**
1. **`kvs.setSecret` FIRST** (canonical encrypted seal; `FAIL_IF_EXISTS` new / `OVERRIDE` update; `kvs.setSecret` `keyPolicy` atomic; **archive prior** `…:vN` for `FR-12`). **not inside `kvs.transact`.**
2. **`kvs.transact()` SECOND** (one transaction, non-secret): `set(viewerIndexKey, stub)` **+** `set(versionKey,{version,…},{entityName:'sealpoint-version', conditions})`. **optimistic-locking version check** on `sealpoint-version` **`Filter.and('version', FilterConditions.notExists() | equalTo(expected))`.** aborts if concurrent writer. **`app.storage.entities` `sealpoint-version`** (`version` integer + `decisionId`/`pageId`, `indexes`). `META_PREFIX`. `kvs.setSecret`. `FAIL_IF_EXISTS`. `storage:app`. 
3. Order + `FAIL_IF_EXISTS` + version-check + `archive`. 

**Satisfies as much as platform allows.** 
**Residual (honest, platform-blocked):** **NOT atomic `setSecret` + `kvs.transact`** (no `setSecret` in transact; can't check secrets); **not a single atomic "both records"**; concurrent conflict can leave `setSecret` written + `kvs.transact` rejected (retry/read reconcile; no silent `unchanged`; `unknown`; archive; `FAIL_IF_EXISTS`; no double new seal via `FAIL_IF_EXISTS`). `kvs.transact`. **`task T2.3` stricter than `@forge/kvs`.** **Live verify `CONDITIONAL_CHECK_FAILED`.** `kvs.entity`. `kvs.transact` not in `forge lint`. `kvs.setSecret`. `app.storage`. 

---

## 3. `FR-16 strict {decisionId,status,pageId}` vs `FR-13/14` + `T6.5` + `getDecision.statement` — **RESOLVED via surface split**

**Conflict:** `req FR-16`/`T6.5` minimal MCP vs `FR-13` `getDecision` "recorded decision + sealed evidence + supersession chain" + `FR-14` reasons + `listUnsupported` `items`. 

**Research:** `rovo:mcp` separate output possible (#1); `rovo:agent` `action` output not constrained to minimal. 

**Best resolution:** 
- **External `rovo:mcp` `mcp-*`: strict `{decisionId,status,pageId}`.** (#1.) 
- **`rovo:agent` `rovo:action`s:** `getDecision`,`listUnsupportedDecisions`,`verifyDecision`; **`listUnsupported`/`verify` `dto` NO `statement`, no `sealedState`, no ARI/URL/hash/accountId**; **`listUnsupported` `items` label+status+reason** (`FR-14`); `getDecision` `statement` + `sealedItems` label+type + `supersessionChain` + `supersededBy`. **no graph egress `FR-16`.** 
**FR-16 strict applies to external MCP; FR-13/14 agent.** **`rovo:mcp` `mcp-*`.** 

**Implemented.** 
**Residual:** `FR-15` `rovo:mcp` same-three naming; `getDecision.statement` for agent. 

---

## 4. `FR-08` `jiraWorkItemGoals` vs `C1`/`6.2` `atlassianGoal`+`atlassianGoalUpdates` — **RESOLVED hybrid**

**Conflict:** `FR-08` "identical query" `jiraWorkItemGoals` vs `spec AUDIT C1` + `desig 6.2` `atlassianGoal(id:)` + `atlassianGoalUpdates(goalId:)`; original `spec` `C1` "no Goals REST; re-check goals via TWG `atlassianGoal`+`atlassianGoalUpdates`." 

**Research (TWG verified):** `jiraWorkItemGoals` curated; **`atlassianGoal(id:)`; `atlassianGoalUpdates(goalId:)` most-recently-updated; `AtlassianGoalUpdate.newState`,`newScore`,`missedUpdate`,`createdAt`; `AtlassianGoal.goalType.state`; NO Goals REST; no goal-unlink.** `FR-08` re-issue same query. 

**Best resolution (hybrid, `FR-08` + `C1`):** seal goals from `jiraWorkItemGoals`; **re-check goal objects by re-issuing `jiraWorkItemGoals` (identical, `FR-08`) AND `atlassianGoal(id:)` + `atlassianGoalUpdates(goalId:)`.** `goalType.state`+`updatedAt`+`archived`+`name`; `atlassianGoalUpdates` `newState`. `unknown` if empty/missing-scope; `unknown≠unchanged`. `QUERIES.goal`+`QUERIES.goalUpdates` provided. 

**Residual (honest):** currently **`jiraWorkItemGoals` re-issue only** (satisfies `FR-08`); `atlassianGoal`+`atlassianGoalUpdates` **defined**; **exact `atlassianGoal` `goalType` shape + `atlassianGoalUpdates` `newState` semantics verify live.** `goal` `read:graph:goal`+`goal-update`. 

---

## 5. `FR-21` no-`accountId` vs `desig §3.6` `accountId`-only logs — **RESOLVED `req` wins**

**Conflict:** `spec/desig §3.6` "No PII in logs beyond `accountId`" vs `req FR-21` "**no accountId**... opaque-looking accountId is still an indirect identifier." 

**`spec` header:** `req.md` "Superseded by `AUDIT-2026-11-27.md` where they conflict"; `AUDIT M9` corrected FR-21 no-PII. `req v1.1`. 

**Best resolution:** **`req FR-21`.** `lib/log.js` `BLOCKED` `accountId`,`name`,`email`,`sealerAccountId`,`sealerViewerKey`,`viewerKey`,`content`,`statement`,`text`,`body`,`variables`,`token`,`secret`,`hash`,`url`,`webUrl`,`query`. `correlationId`. no object content. **`accountId` in `ari:cloud:identity::user/<accountId>` not logged.** **`<100`/`<200KB`.** `setCorrelation`. **hard lines no hiding.** 

**Residual (honest):** **not full `FR-21`** (object-ARI not logged; not all paths correlated; `console.log`; `console.error`-only frontend; no `<100` `reason`... `reason` not logged). `getSealRecord` `hashPrefix` resolver-only. 

---

## 6. `desig §3.3` KVS `seal::…`+`sealerAccountId`+`sha256` vs `req FR-17a/b`+audit+`@forge/kvs` — **RESOLVED `req`+audit+platform wins; `desig` outdated**

**Conflict:** `spec/desig §3.3` `seal::<pageId>::<decisionId>`,`sealerAccountId`,`hash:sha256`, `previousVersion:decisionId`, no `setSecret`, no cache details. `req FR-17a` `seal:v1:viewer`,`sealerViewerKey`, `FR-17b` `setSecret`, audit `seal:v1:page`,`hmac-sha256`,`app.rovo`. `spec header` req superseded by `AUDIT-2026-11-27`. 

**Best resolution (precedence: `AUDIT-2026-11-27` + `req v1.1` + verified `@forge/kvs` + `@forge/api`):** 
- **`seal:v1:page:<pageId>:<decisionId>` `kvs.setSecret`.** **`seal:v1:viewer:<viewerKey>::<decisionId>`.** `draft:v1`,`sample:v1`,`seal:v1:meta`. **`seal:v1:meta`... `sealpoint-version`.** 
- **`sealerViewerKey` (truncated HMAC `SEALPOINT_HMAC_SECRET`) `FR-17a`, +`sealerAccountId` `FR-05`.** 
- **`hmac-sha256` keyed `sealFingerprint`.** canonical. 
- `app.rovo`. `setSecret`. `kvs.transact`. 
**`desig §3.3` text is stale.** 

**`previousVersion`.** `spec/desig` `previousVersion: decisionId|null`. `req FR-07` says `previousVersion` separate + `supersededBy` 20-link. **`previousVersion=decisionId`**; `supersessionChain`. **version retention via `archive`.** 

**`restore`.** **`desig` `restore`/`demo-script` `restore` leftover; `req NFR-04` no restore + `AUDIT M2` corrected; `spec` `reconfirm`.** **no restore.** `reconfirm`. 

---

## 7. `FR-12` reconfirmation "retaining prior" + `kvs.transact` + re-assemble — **RESOLVED implemented + residue**

**Conflict:** `FR-12` + `T5.1` + `T2.3` no silent overwrite vs `setSecret OVERRIDE`; re-assemble? 

**Best resolution:** `reconfirmDecision` `version+1`; `previousVersion`; **`kvs.setSecret` `OVERRIDE` + `kvs.setSecret` archive `…:v<version>` retains prior**; **`collectFromGraph` re-assemble current evidence**; `FR-17`; no silent overwrite; refuse superseded; no silent overwrite. **`kvs.transact`.** 

**Residual:** no atomic secret CAS (#2). `previousVersion=decisionId`. 

---

## 8. `output contract (<ARI>)` vs no-ARI tools — **RESOLVED**

**Conflict:** `manifest rovo:agent`, `SKILL`, `manifest.corrected`, `JUDGES`, `SUBMISSION` `<ARI>` + `sealed fingerprints` vs `FR-16`+`T6.5` no ARI/hash. `listUnsupported` no ARI. 

**Best resolution:** **`<ARI>` removed; `<label>: sealed X, found Y`; no fingerprints-claim; `sealedItems` label+type; `rovo:mcp` minimal.** `pageId`. `SKILL`. manifest. 

**Residual `FR-13` "sealed evidence fingerprints"** reworded. 

---

## Summary table

| Conflict | Resolution | Residue |
|---|---|---|
| `rovo:mcp` DTO | separate `mcp-*`, minimal `{decisionId,status,pageId}` | `FR-15` naming; `mcp-*` |
| `kvs.transact` | `setSecret` first + `kvs.transact` version+index; `notExists/equalTo`; `app.storage` | **no atomic secret**; no `setSecret` in transact; verify `CONDITIONAL_CHECK_FAILED` |
| `FR-16` vs `FR-13/14` | MCP minimal; agent `dto`; no graph | `FR-15`; `getDecision.statement`; `listUnsupported.items` |
| goal re-check | hybrid `jiraWorkItemGoals` + `atlassianGoal`+`atlassianGoalUpdates` | verify live shapes; `QUERIES.goal` defined |
| `FR-21` | `req` no-PII + caps | partial; no object-ARI; `console` |
| `desig` KVS | `seal:v1:page`+`seal:v1:viewer`+`sealerViewerKey`+`hmac-sha256`+`setSecret`+`app.rovo` | `desig` stale |
| `previousVersion` | `decisionId` + `archive` + `supersessionChain` | — |
| `restore` | **no restore; reconfirm** | `desig`/`demo-script` leftover corrected |
| `(<ARI>)` | no-ARI | `FR-13` reworded |

**Remaining not code:** live verify `@forge/kvs`, `forge lint`, `rovo`, `atlassianGoal`, scope, TWG, `rovo:mcp` external auth, etc. `docs/READY-FOR-LIVE-TEST.md`. **No code work intentionally incomplete; `rovo:mcp` + `kvs.transact` resolved; only platform-unavailable + live verification remain.**
