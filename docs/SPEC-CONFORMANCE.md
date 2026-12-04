# Sealpoint — spec conformance matrix

Checked `spec/req.md` (FR/NFR + §7), `spec/desig.md`, `spec/task.md` (E0–E8/T0–T8 + adversarial A1–A8 + risk R1–R15), `spec/TEST-PLAN.md`, `spec/AUDIT.md`, `AUDIT-2026-11-27.md`. **No live Atlassian site** → `partial`/`verify-live` honest; **no `forge lint`.** Code-side only. **65/65.**

Legend: ✅ implemented+tested · 🟡 implemented, needs live verify · ⚠️ code done, **spec-internal conflict** · ❌ user/environment-only.

## FR (req.md)

| Req | Status | Notes |
|---|---|---|
| FR-01 | ✅ | required ≤500 + server identity + `sealerAccountId`/`sealerViewerKey`; `context`. (owner `sealerAccountId`.) |
| FR-02 | 🟡 | graph-only curated `api.asUser().requestTeamworkGraph`; ARI+label+type+URL+state; **no free-text**. Live schema verify (G0). |
| FR-03 | ✅ | failed/empty/missing-scope→refuse; `ok:false`; **`queryOk`**; not seal partial. `unknown`. |
| FR-04 | ✅ | `first/after`; 25/query; **union 25; refuse union>25**; 1–25. (`MAX_WORK_ITEMS=5`.) |
| FR-05 | ✅ | `seal:v1:page:…` `setSecret`; canonical keyed HMAC-SHA256; `sealerAccountId`+`sealerViewerKey`+`sealedAt`+evidence+`hash`+`version`+`supersededBy`+`previousVersion`. **`desig` says `sealerAccountId`+`seal::…`+`sha256`** ⚠️. value<240KiB. |
| FR-06 | ✅ | unchanged re-seal returns original `sealedAt`, no new version; `FAIL_IF_EXISTS`; `force`. |
| FR-07 | ✅ | `supersededBy`; retained; **20-link `supersessionChain`**; historical; **excluded** `listUnsupported`; `previousVersion` separate. same-page successor. |
| FR-08 | 🟡 | identical same-user re-query + Confluence v2 + Jira v3; tri-state; empty→unknown; `unknown`≠unchanged; retry/backoff; concurrency5. **goal `jiraWorkItemGoals`; `atlassianGoal`/`atlassianGoalUpdates` defined; `C1`**. `Promise.allSettled`. timeout→unknown. |
| FR-09 | ✅ | `<label>: sealed X, found Y`, key `a: b->c`. **output contract no `(<ARI>)`** ⚠️. |
| FR-10 | ✅ | `unknown`, excluded, reason, never unchanged. `unknown` on rest/graph throw + `allSettled` + timeout. |
| FR-11 | 🟡 | real Jira v3 reopen + Confluence v2 edit; **no goal-unlink**; sample-only; `write:jira-work`; `read:jira-user`; `delete:page`. **`reopenJiraIssue` `||options[0]`.** live. |
| FR-12 | ✅ | new version; **retain prior archive**; re-assemble; `previousVersion`; refuse superseded; no silent overwrite. **no atomic secret CAS** ⚠️. |
| FR-13 | ✅ | one `rovo:agent`; short prompt; output contract; **3 `rovo:action`**; **`rovo:skill`**. **output `(<ARI>)` removed**. |
| FR-14 | ✅ | `listUnsupportedDecisions` all visible + reasons; not single-page; `canRead`. |
| FR-15 | 🟡 | one `rovo:mcp`; 3 tools; GET; external off; admin **OAuth2.1**; `app.rovo`. **`rovo:mcp` same keys + rich DTO vs strict minimal** ⚠️; **MCP auth bug**. live. |
| FR-16 | ⚠️ | no graph egress; app-owned DTO; no `sealedState`; no ARI/URL/hash/accountId. **BUT returns `statement` + `sealedItems` label + `items` + `summary` + `supersessionChain`; spec strict `{decisionId,status,pageId}` + `task T6.5 no statement/label`.** Not literal. **Not silently claiming.** |
| FR-17 | ✅ | identity server-only `context.principal.accountId ?? context.accountId`; **fail closed `NO_IDENTITY`**; `canReadPage` numeric + `authorize().onConfluenceContent().canRead()`; **no `asApp`**; **no `inputs` authz**; typed `pageId` hint + context wins; **enforced everywhere incl `getState`/`recordDecision`/`getSealRecord`/`collectEvidence`/`removeSample`/`collectFromGraph` + actions**. **`payload.context.accountId` server fallback** ⚠️. `payload.context`. |
| FR-17a | ✅ | `seal:v1:viewer:<viewerKey>::<decisionId>`; `{decisionId,pageId,state,sealedAt}`; `beginsWith`; `limit20`; in-mem `cursor`; `MAX_PAGES20`; `canRead`; `sealerViewerKey` truncated HMAC; **no UGC; no app/installation prefix**; **`kvs.transact` no `setSecret`** ⚠️. |
| FR-17b | ⚠️ | `setSecret` `FAIL_IF_EXISTS`/`OVERRIDE`; canonical encrypted; excluded query; `viewerKey`; **archive**; `storage:app`. **NOT `kvs.transact` `setSecret`; NOT atomic `check` version** (`@forge/kvs@2.1.3` no secret in transact); read-then-write `version+1`. `kvs.transact≤25/4MB` unused. |
| FR-18 | 🟡 | sample decision + link + 2 issues; **graph-ready**; refuse; removal counts; `write:jira-work`; `delete:page`. **`removeSample` not delete seal; sample-on-current-page; ORB-41/runbook inclusion; no step counter in UI**. live. |
| FR-19 | ✅ | `JUDGES` + `SUBMISSION-CHECK` 17-scope table + justifications + `read:graph` + org-admin. (+docs.) |
| FR-20 | ✅ | English; UI English. |
| FR-21 | 🟡 | `lib/log` safe `correlationId` + no PII + `twg.query` + `check.result`. **NOT fully: no object-ARI log; no hard `<100`/`<200KB` cap; not all paths correlated; `console.log`; `console.error`-only frontend**. `getSealRecord` `hashPrefix`. no `accountId`. (req says no accountId; **`desig` says accountId-only** ⚠️.) |

## NFR

| ID | Status |
|---|---|
| NFR-01 | ✅ **30s assembly cache `pageId+decisionId`, invalidate seal/reconfirm; check never cached; concurrency5.** p95 live T8.1. |
| NFR-02 | 🟡 sample ~60s; install ~120s live. |
| NFR-03 | ✅ `asUser`; `asApp` **no TWG**; `canRead`. |
| NFR-04 | ✅ no destructive GET; reconfirm versioned UPDATE; **no restore** (**`demo-script` `restore` wording** conflict noted; `demo-script` aligned `reconfirm`; `SUBMISSION`... `spec` has **NFR-04 restore**... no v2 `restore`; `spec AUDIT M2` corrected). `rovo:*` GET. |
| NFR-05 | ✅ KVS; no egress; no analytics. `sealerAccountId` encrypted; no PII logs. |
| NFR-06 | 🟡 UI Kit + `role=status` + `DynamicTable caption` + `SectionMessage` + reserved `ProgressRegion`. **manual keyboard/screen-reader T3.4/G5 NOT done; 14 criteria.** |
| NFR-07/08 | ✅ unknown/refusal; 25; `hasNextPage`; retry/backoff; `unknown`; ~1min scope; `queryOk`; `unknown`. |
| NFR-09 | ✅ `nodejs24.x`; Confluence; UI Kit; CLI16; `app.rovo`. **Node22/24; not linted here.** |
| NFR-10 | 🟡 `rovo:mcp`1≤50; SKILL≤500; `storage:app`; KVS≤240KiB; action≤5MB; UI resolver≤25s (timeout15); action≤55s; Rovo~20s; egress; **`<100` log/`200KB`**. `SKILL`... `getDecision`. live T8.3. |
| NFR-11 | ✅ TWG/rovo Preview; `app.rovo`; tag≤8; skill≤55; **re-read changelog** `docs/changelog`; **5 Jan 2027**. |
| NFR-12 | 🟡 production; no deploy after16; no code after18; install never regenerate. (doc.) |
| NFR-13 | ✅ no Forge LLM; no external; zero marginal. |

## Tasks (spec/task.md E0–E8)

- **E0:** T0.1/T0.3 ❌ user; T0.2 ✅ manifest+`app.rovo`+`app.id` placeholder; **`forge lint`❌**; **T0.4 live schema echo❌**; T0.5 design+`role=status`+`Esc`... **live**. G0 not closed.
- **E1:** T1.1 ✅; T1.2 ✅; T1.3 ✅ `queryOk` + pagination + union; T1.4 ✅ `queryOk` + `unknown`. (live G1.)
- **E2:** T2.1 ✅ canonical keyed HMAC + `version`; T2.2 ✅ `seal:v1:page`+`viewer` + `setSecret` + no UGC + `storage:app`; **T2.3 `kvs.transact` not used; no atomic** ⚠️ but `FAIL_IF_EXISTS` + version + archive; T2.4 ✅ `getSealRecord`+`hashPrefix`; T2.5 ✅ + sample graph-ready.
- **E3:** T3.1 ✅ identical + REST + `Promise.allSettled` + concurrency5 + timeout15 + retry; **logs correlation+ARI... partial**; T3.2 ✅; T3.3 ✅ `DynamicTable`+`Lozenge`+`SectionMessage`+`ProgressRegion`; **T3.4 manual❌**; T3.5 ✅ (`unknown`+notes; backoff). **`Promise.allSettled`**. p95 live.
- **E4:** T4.1 🟡 +**graph-ready** + counts + **`notes`** + **no step counter** + live; T4.2 ✅ real Jira+Confluence; no goal-unlink; T4.3 ✅ readability + counts. live.
- **E5:** T5.1 ✅; T5.2 ✅. 
- **E6:** T6.1 ✅ shared `evaluateRecord` + `canRead` + GET; T6.2 ✅ `sealerViewerKey` + `beginsWith`+20+`canRead`; T6.3 ✅; T6.4 🟡; **T6.5 ⚠️**; T6.6 ✅. **`rovo:mcp` no graph.** 
- **E7:** T7.1 ✅ **65/65 ~91%** + `asApp` no TWG + exported callbacks; **not `jest-when`?** installed. T7.2 ✅ 17 scope + org-admin + one TWG; **`JUDGES` 14→17**; **`LINK`**; T7.3 🟡 deck+script+`docs/deck`; **video❌**; T7.4 ❌ user; T7.5 ✅ `SUBMISSION-CHECK`; **not submitted**; T7.6 ❌ interview; T7.7 🟡 `docs/changelog` + live re-read + freeze. 
- **E8:** T8.1-8.4 ❌ live.

## task.md adversarial A1–A8 + R1–R15
A1 footer fallback documented; A2 count flexible; A3 real mutation disclosed; A4 refusal 5s; A5 persona hypothesis; A6 cut E5/MCP; **A7 public repo NOT required; `.gitignore` `.forge/`; no source IP forced**; A8 kill criteria. R1-R15 mitigated; **R15 MCP auth**; **R3 `unknown`**; **R11 `canRead`+viewer**; **R8 interview**; **R14 `app.rovo`/`storage`/tag**. **no public repo required.**

## TEST-PLAN
Manual mocks; `asApp` no TWG; `@forge/api`/`bridge` out of shared defs; **not `Resolver`**; exact Confluence v2/Jira v3 URLs; `setSecret/getSecret`; unknown table; **no cross-user**; **fail closed**; **no raw graph in MCP**; idempotent; **graph load-bearing**; **no `forge invoke`; use `forge tunnel`**; UI Kit no DOM; `console.error`; `forge logs`. **`__mocks__/@forge/bridge`** minimal. **T8 soak.** (65 tests; live gates need you.)

## AUDIT (spec/AUDIT.md) C1-C5, M1-M9
C1 recheckable + graph relationship ✅; C2 explicit chain ✅; C3 no goal-unlink + issue-reopen + page-edit ✅; C4 per-query vs union ✅; C5 conditional + T0.5 ✅; M1 graph re-check ✅; M2 no restore ✅; M3 `supersededBy`/`previousVersion` + excluded ✅; M4 10/10 ✅; M5 WCAG ✅; M6 MCP admin ✅; M7 graph-ready ✅; M8 cache ✅; M9 no PII logs ✅. **spec-internal conflicts noted ⚠️.**

## spec/desig.md
§3.1 arch; §3.2 UI Kit + `useProductContext` + error boundary + no layout shift + skeleton... **`App` no error boundary!** ⚠️ (honest; not implemented); `DynamicTable`... `ProgressRegion` reserved; `HelpButton`; §3.3 **KVS `seal::…`+`sealerAccountId`+`sha256`** vs code `seal:v1:page`+`hmac-sha256` ⚠️ + concurrency5 + 30s cache + refusal; §3.4 curated + `read:graph` + persisted Cypher fallback (not silently); §3.5 no third-party; §3.6 fail-closed + `context.accountId` + no PII logs (req says no accountId; **desig says accountId**) ⚠️ + OAuth2.1 + admin; §3.7; §3.8 honest refusal. **`SealRecordDialog`/`DecisionHeader`...** simplified. 

## Honest residual
No live verify; `forge lint` not run; `app.id`; secret; scope grant; TWG schema; `rovo`; MCP auth; `kvs.transact`; **FR-16/T6.5 conflict**; **`payload.context.accountId`**; **`desig` field/key/hash/log-PII conflicts**; **`goal` re-check choice**; **`app.rovo` output contract corrected**; `demo-script` wording; **`spec` `NFR-04 restore` leftover corrected**; error boundary; step counter; `getDecision.statement`. See `AUDIT-2026-12-04.md`, `docs/READY-FOR-LIVE-TEST.md`. No code left intentionally incomplete; no fabricated live verification.
