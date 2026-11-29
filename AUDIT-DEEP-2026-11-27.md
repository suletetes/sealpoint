# Sealpoint v2.2 — Deep plan audit

**Date:** 27 Nov 2026 · **Supersedes:** nothing; complements `AUDIT-2026-11-27.md`.
**Method:** trace every FR/NFR to a task and a test; audit every task row for hidden assumptions; re-date the schedule; adversarial security, judge-path and disqualification review.
**Standard:** a requirement with no task and no test is not a requirement, it is a wish. A task with an unverifiable acceptance criterion is not a task.

---

## 0. Executive finding

The plan is now *conceptually* correct but **not yet executable as written**. The deep pass found:

- **9 requirements with no implementation task** (FR-01, FR-07 test, FR-14 enumeration, FR-17, FR-21, NFR-01, NFR-02, NFR-05, NFR-08).
- **5 task rows still describing abandoned or impossible behaviour** (T3.1 REST-only check, T4.2 goal link, T7.5 three bonuses, T0.2 wrong manifest path, T0.1 stale Node).
- **1 critical security gap:** `listUnsupportedDecisions` reads KVS directly; KVS is not permission-filtered by Teamwork Graph. Without an explicit per-page visibility check, one user can see another user's decision seals.
- **1 timeline conflict:** "graph ready after ~5 minutes" contradicts "sample ready in ~60 s" in `JUDGES.md`.
- **1 unbudgeted task:** the user interview that is the only lever from Impact 4 → 5 has no date in any plan.

All are local fixes. None require re-architecting. They are listed with severity and owner step in §10, and **all 21 are now addressed** — see §10a.

---

## 1. Requirement → task → test traceability

Legend: **OK** = traceable · **GAP** = no task or no test · **STALE** = task describes superseded behaviour.

| Req | Implementation task | Verification | Status | Note |
|---|---|---|---|---|
| FR-01 Decision record creation | **none** — T2.3 seals a record, but no task implements "Record this decision" from the Empty state | no acceptance test | **GAP** | Add T1.4: create decision statement (≤500 chars) from page + `context.accountId`; UI Empty → Unsealed |
| FR-02 Evidence assembly from TWG | T1.1 | T1.1: ≥1 real object | **GAP** | Must specify ARI construction and which object types; the owner→work-item chain is not in any task |
| FR-03 Refusal behaviour | T1.3 | FR-03 acceptance | OK | — |
| FR-04 Per-query 25 cap / union cap | T1.2 | 30-object fixture | **GAP** | Fixture tests per-query pagination, not the union cap of 25 or refusal above it |
| FR-05 Seal creation + hash | T2.1, T2.2, T2.3 | T2.1 order-independence, FR-05 | OK | — |
| FR-06 Idempotent re-seal | T2.3 | FR-06 | OK | — |
| FR-07 Supersession + exclusion | T5.2 | Screen F | **GAP** | "Superseded excluded from unsupported list" has no test; T5.2 is P1 and a cut candidate |
| FR-08 Decision check (graph re-query) | T3.1 | T3.1 p95, FR-08 | **STALE** | T3.1 still says "Parallel REST calls"; must include identical same-user TWG re-query |
| FR-09 Change reporting | T3.2 | FR-09 | OK | — |
| FR-10 Unknown state | T3.2 | FR-10 | OK | Enforce as a distinct value type, not a string |
| FR-11 Demo helper (two REST mutations) | T4.2 | T4.2 | OK after fix | Fixed this session |
| FR-12 Re-confirmation | T5.1 | No silent overwrite | OK (P1) | — |
| FR-13 Rovo agent | T6.2 | FR-14 | OK after fix | Prompt now includes output contract |
| FR-14 Cross-decision agent query | T6.1 | FR-14 | **GAP** | "All seals visible to invoking user" requires KVS enumeration **plus** a per-page visibility check — neither is a task |
| FR-15 MCP exposure | T6.3 | FR-15 | OK after fix | Demo in Rovo Studio; external client optional |
| FR-16 No graph via MCP | T6.4 | no acceptance test | **GAP** | Add assertion: tool output contains no raw TWG node fields |
| FR-17 Authorisation via `context.accountId` | **none** | no test | **GAP — CRITICAL** | Add T6.5: wrong pageId in `inputs` must be ignored; cross-user seal read must be denied |
| FR-18 Sample lifecycle | T4.1, T4.3 | FR-18 | OK after fix | Add explicit ~5 min graph-ready wait |
| FR-19 Scope documentation | T7.2 | JUDGES.md | OK | — |
| FR-20 Localisation | none | trivial | OK | English only; no task needed |
| FR-21 Observability | none | no test | **GAP** | Add logging to T3.1 + assertion in T7.1: required fields present, no decision text in logs |
| NFR-01 p95 ≤3 s | none | no benchmark | **GAP** | Add T8.1: 5 timed runs, record p95 |
| NFR-02 install ≤120 s / sample ≤60 s | none | no timed test | **GAP** | Add T8.2: one timed fresh-site install |
| NFR-03 `asUser()` only | T1.1, T3.1 | implicit | OK | Make explicit in code review |
| NFR-04 No destructive GET | T6.1 | GET verbs | OK | — |
| NFR-05 Privacy / no egress | none | no test | **GAP** | Covered by FR-16 test + log test; add explicit assertion |
| NFR-06 WCAG 2.2 AA | T3.4 | checklist | OK | 14 criteria listed |
| NFR-07 Resilience → unknown | T1.3, T3.2 | FR-10 | OK | — |
| NFR-08 Retry with backoff | none | no test | **GAP** | Add T3.5: inject 429, assert bounded retry then `unknown` |
| NFR-09 Compatibility | T0.1, T0.2 | lint | OK after fix | — |
| NFR-10 Platform limits | none | no check | **GAP** | Verify manifest <200 KB, tools ≤50, SKILL.md ≤500 lines in T6.3 |
| NFR-11 Preview changelog re-read | none | none | **GAP** | Scheduled 15–18 Dec in master audit but not in `task.md` |
| NFR-12 No deploy after 16 Dec | none | none | OK in master audit | Add as T7.6 gate |
| NFR-13 No LLM / zero cost | none | code review | OK | No LLM module in corrected manifest |

**Result:** 21 of 34 requirements are cleanly traceable. 13 need task or test additions. All are small.

---

## 2. Task-row audit

### E0 Foundation

| Task | Hidden assumption | Defect / fix |
|---|---|---|
| T0.1 | Rovo Chat visible on provisioned demo site | Confirmed by staff; keep. **New:** seeded data absent from graph — must create fresh content. Fixed. |
| T0.2 | Manifest is at `spec/manifest.yml` | Wrong path. Fixed to `sealpoint/manifest.corrected.yml`. |
| T0.3 | Install on Confluence only works with Jira graph scopes | Docs confirm Confluence install may query Jira objects via TWG; native Jira REST needs optional Jira install. State this in JUDGES.md. |
| T0.4 | Static field names are current | Must query live schema; added ARI-format verification. |
| T0.5 | Fixed footer possible in UI Kit modal | Throwaway test exists but is not in G0 acceptance. Fixed. |

### E1 Evidence assembly

| Task | Hidden assumption | Defect / fix |
|---|---|---|
| T1.1 | "curated queries → typed objects" is well-defined | It is not. Add explicit chain: page ARI → owners (`confluencePageOwners`) + linked pages (`confluencePageLinkedConfluencePages`) → owner work items (`atlassianUserAssignedJiraWorkItems`) → goals (`jiraWorkItemGoals`) + PRs (`jiraWorkItemLinkedExternalPullRequests`). Add ARI builder. |
| T1.2 | 30-object fixture exists | No fixture task. Add fixture generation or use real multi-page test data. |
| T1.3 | Empty = refusal | Must distinguish "empty because no links" from "empty because scope missing". Add `queryOk` sentinel. |

### E2 Seal & storage

| Task | Hidden assumption | Defect / fix |
|---|---|---|
| T2.1 | Hash of ARI+state is enough | Needs canonicalisation of object key order; test exists. Add version field to hash input so a re-confirm cannot collide. |
| T2.2 | KVS key unique across users/sites | Key `seal::<pageId>::<decisionId>` is site-scoped in KVS; verify. Add owner accountId field for per-user filtering. |
| T2.3 | Seal is a single write | Needs atomic read-then-write for idempotency; race conditions produce duplicate versions. Add version check. |

### E3 Decision check — critical path

| Task | Hidden assumption | Defect / fix |
|---|---|---|
| T3.1 | "Parallel REST calls" covers all evidence | **Stale.** Must re-issue identical same-user TWG queries for graph-derived objects. Bound concurrency 5, retry with backoff, log each call. |
| T3.2 | Tri-state diff is pure | It is; test-first. Must treat empty re-query as `unknown`. |
| T3.3 | UI states exist | Spec covers them; no new defect. |
| T3.4 | Automated scan possible in UI Kit modal | Likely limited. Manual keyboard + screen-reader pass is mandatory; document residual risk. |

### E4 Sample & demo

| Task | Hidden assumption | Defect / fix |
|---|---|---|
| T4.1 | Sample visible to graph immediately | False; ~5 min. Two states: "created" (60 s) and "graph ready" (~5 min). `JUDGES.md` step 2 must be updated. |
| T4.2 | Helper mutates real data | Fixed to issue reopen + page edit. Must be restricted to sample pages AND to the contributing user. |
| T4.3 | Cleanup removes graph objects | KVS + Confluence/Jira objects can be deleted; graph links persist until propagation. Say so in cleanup message. |

### E5 Lifecycle (P1, cut candidate)

| Task | Hidden assumption | Defect / fix |
|---|---|---|
| T5.1 | Re-confirm is an UPDATE action | Automation cannot invoke UPDATE; re-confirm is UI-only. Correct. |
| T5.2 | Supersession chain up to 20 | Unused in demo; cut first if behind. Must remove `supersededBy` exclusion claim if cut, or keep the field and the simple filter (cheap). |

### E6 Agent, skill, MCP

| Task | Hidden assumption | Defect / fix |
|---|---|---|
| T6.1 | Three GET actions reuse one implementation | Correct. Add enumeration + visibility filtering. |
| T6.2 | Skill description routes correctly | ≥50-char semantic description fixed; few-shot added. |
| T6.3 | External MCP will work | Auth bug with both Jira+Confluence scopes; demo in Rovo Studio, external optional. |
| T6.4 | "No raw graph in MCP" is automatic | It is not; add explicit DTO mapping from seal record only. |

### E7 Readiness

| Task | Hidden assumption | Defect / fix |
|---|---|---|
| T7.1 | Unit tests cover authorisation | They do not; add FR-17 tests. |
| T7.2 | JUDGES.md written before code lock | Correct. Update for 5-min propagation and one bonus. |
| T7.3 | Video can show MCP + TWG | Yes, but needs external enablement if showing a third-party client; prefer Rovo Studio. |
| T7.4 | Production + Sharing link works | Verify on fresh site after every deploy. |
| T7.5 | Three bonuses | Fixed to one. |

---

## 3. Timeline and capacity audit

Old plan (18 Nov) assumed ~34 days. Today is 27 Nov; **23 days remain to the 20 Dec submission target** (25 to the 22 Dec deadline).

| Date | Master-plan gate | Depends on | Slack |
|---|---|---|---|
| 28 Nov | G0 foundation | site, manifest, schema, footer | 0.5 d |
| 30 Nov | G1 evidence assembly (kill #1) | G0 | 1 d |
| 2 Dec | G2 seal + KVS | G1 | 1 d |
| 4 Dec | G3 tri-state (kill #2) | G2 | 1 d |
| 5 Dec | G4 aha <60 s (kill #3) | G3 | 0.5 d |
| 7 Dec | G5 UI + a11y | G4 | 1 d |
| 8 Dec | G6 agent/skill/MCP | G3 | 0 |
| 9 Dec | G7 re-confirm | G3 | 0.5 d |
| 11 Dec | G8 tests + install test | G5–G7 | 1 d |
| 13 Dec | G9 video + JUDGES + interview | G8 | 1 d |
| 15 Dec | G10 production + link | G9 | 1 d |
| 20 Dec | Submit | G10 | 5 d buffer |

**Defects found:**

1. **The user interview is not scheduled.** R8/A5 say Impact is capped without it, and it is the only lever to 96%. Schedule **by 9 Dec**; a single 20-minute interview with an engineer who records ADRs. Add to G9.
2. **Critical path omits T4.1** (sample load) even though T4.2 depends on it. Correct path: `T0.1 → T0.2 → G0 → T1.1 → G1 → T2.x → G2 → T3.x → G3 → T4.1 → T4.2 → G4 → G5 → G6 → G8 → G9 → G10 → submit`.
3. **Graph propagation wait (~5 min) is not in the schedule.** It is per-run, not a build task, but the judge path and G4 timing must include it.
4. **Kill dates are 30 Nov / 3 Dec / 5 Dec** — three consecutive days of high-stakes verification. If G1 slips by two days, G3 and G4 slip into the UI phase. Mitigation: cut E5 and external MCP first, as already specified.
5. **Capacity:** task estimates sum to ~14.5 "days" (≈116 h at 8 h/day) out of 23 calendar days. Buffer ≈9 days, explicitly rework capacity, not spare feature time.

---

## 4. Risk register — re-scored after deep audit

| # | Risk | P | I | New mitigation |
|---|---|---|---|---|
| R1 | Graph scopes not grantable by judge | M | H | Assume admin; honest refusal; video shows it |
| R2 | Curated fields insufficient | M | H | G0 live schema + ARI formats; persisted Cypher fallback |
| R3 | Unknown misclassified as unchanged | M | **C** | Tri-state as a type; 0-false-unchanged test |
| R4 | Demohelper seen as canned | M | M | Show mutation in logs; real APIs; disclose |
| R5 | Preview change/deprecation | L | H | Changelog re-read 15–18 Dec; `app.rovo` added |
| R6 | Sample >60 s | M | M | Step counter; separate 5-min graph-ready state |
| R7 | Judge sees only refusal | M | M | Pre-verified judge-facing site; refusal in video |
| R8 | No user research | **C** | M | Schedule interview by 9 Dec |
| R9 | Deadline rework compression | M | H | 5 d buffer after G10; no features after 9 Dec |
| R10 | Platform limit surprise | L | M | G0 throwaway tests |
| **R11** | **Cross-user seal leak via KVS** | **M** | **C** | Explicit per-page visibility check in `listUnsupportedDecisions`; FR-17 tests |
| **R12** | **No code / stale milestones** | **C** | **C** | Treat 27 Nov as day 1; master plan supersedes old milestone table |
| **R13** | **One-bonus strategic error** | **C** | H | Select TWG only; fixed in JUDGES.md and form checklist |
| **R14** | **Node 20 / missing `app.rovo`** | **M** | H | Node 24 + `app.rovo`; verify exact limits with research round 2 |
| **R15** | **MCP auth bug on dual install** | M | M | Confluence-first; demo MCP in Rovo Studio |

---

## 5. Security and privacy deep review

### Critical — KVS is not permission-filtered

`listUnsupportedDecisions` currently proposes to iterate all seals in KVS and report them. Teamwork Graph permission filtering applies to **TWG queries**, not to KVS reads. A seal written by user A on a page B cannot see is still readable from KVS by B's invocation.

**Required fix (FR-17a):** for each seal, before including it in any result, re-fetch the page via Confluence REST v2 as the current user; on 403/404 skip the seal entirely and log `skipped:not-visible`. Only then run the evidence check. Store `sealerAccountId` as an opaque value, never display another user's identity.

### High — LLM-supplied pageId

All three actions accept optional `pageId` as an LLM-extracted input. The agent may hallucinate or be prompt-injected into supplying another user's page id. **Fix:** ignore `inputs.pageId` for authorisation; derive the page from deterministic `context` where available; if a typed id is used, verify visibility via REST before returning anything.

### Medium — demo helper authorization

`simulate-change` mutates real data. It must be restricted to sample pages **and** to the app contributor / sample owner. Add a guard; otherwise any user could mutate the sample for everyone.

### Medium — PII in seals and logs

`sealerAccountId` and decision text are personal data under GDPR. Logs already restricted to opaque accountId (FR-21). Seals should store a salted hash of accountId for display-neutral attribution, or document explicit retention and deletion via `Remove sample data`.

### Medium — MCP egress

Return only a DTO built from the seal record (`decisionId`, label, changed objects, reasons, source URLs). Never return raw TWG nodes. Keep external exposure off by default; demo in Rovo Studio.

### Low — hash of page body

A hash of Confluence storage content is content-derived and could be a side channel. Store only `version.number` plus a salted digest if needed; document the choice.

---

## 6. Judge-experience audit

Current `JUDGES.md` step 2 promises "ready in ~60 s" while the corrected design requires ~5 min for TWG propagation. **Fix:** split into step 2a "sample created (~60 s, step counter)" and step 2b "graph ready (~5 min, quiet status line)"; the core aha remains reachable in <60 s *once ready*.

Other checks:
- Scope table lists 4 graph scopes; corrected manifest needs 9+ (user, project, goal-update, pull-request:external, space). **Fix:** regenerate table from `manifest.corrected.yml`.
- Failure table says "enable at Apps > Sites > Connected apps" — correct; add "or demo in Rovo Studio" path.
- Bonus write-up currently lists three bonuses. **Fix:** one TWG write-up; Agents/MCP described as capabilities.
- Video must explicitly show TWG; add a 5-second refusal state as proof of load-bearing behaviour.
- Add "what the sample creates" and "what removal deletes" including graph-propagation caveat.

---

## 7. Disqualification checklist (verify before any build)

| Check | Status | Action |
|---|---|---|
| Entrant age of majority + country eligibility | **UNKNOWN** | Verify residence against `/rules` §3 exclusions (Brazil, Quebec, Russia, Belarus, Crimea, Cuba, Iran, North Korea, Syria, Sudan, Myanmar, OFAC). Do not assume. |
| Forge app with manifest + ≥1 module | Planned | `manifest.corrected.yml` → deploy |
| New or rebuilt during submission period | OK | Brand-new app created Nov/Dec 2026 |
| Installation link usable by judges | **FAIL TODAY** | No code; production deploy + Sharing required |
| App runs consistently on intended platform | Untested | G8 fresh-site test |
| Functions as depicted in video | Untested | G9 end-to-end |
| Video <5 min, public YouTube, English, no unlicensed media | Not made | G9 |
| Detailed configuration instructions | Draft | JUDGES.md finalize |
| Category + bonus selected | Draft | Software Teams + TWG only |
| Explanation of technology requirement | Not written | G9 |
| All materials in English | OK | — |
| No public repo required | OK | Keep source private |
| Original work; OSS licences documented | OK | No third-party code planned |
| One bonus only | Fixed | TWG |

**Stage One gate:** theme fit + reasonable API use. Sealpoint passes on paper; fails in practice without an installable app.

---

## 8. Decision log

| Decision | Rationale | Rejected alternative |
|---|---|---|
| Keep Sealpoint v2.2 | Thesis-literal, deterministic core, 88% today / 96% target | ContextGuard (96% planning score but multi-hop + writes too risky solo) |
| One bonus: TWG | §8 allows one; TWG is load-bearing | Three bonuses (rule violation); Marketplace (timing) |
| Confluence-first, Jira optional | TWG crosses products without a second install | Jira+Confluence both required (MCP auth bug) |
| Curated queries + defined chain | No registration delay, typed, stable | Persisted Cypher (fallback only), raw Cypher (unavailable) |
| Demo mutations = issue reopen + page edit | Real APIs, readable back | Goal unlink (no API) |
| MCP in Rovo Studio | Avoids external auth bug + egress uncertainty | Third-party client as primary demo |
| Cut E5 external MCP first | P1, not needed for TWG bonus | Keeping all surfaces and slipping G4 |

---

## 9. Research-round-2 findings (primary sources, 27 Nov 2026)

### 9.1 Deploy-blocking manifest corrections

| Finding | Verdict | Fix applied |
|---|---|---|
| `app.rovo.tag` ≤ **8** characters; `sealpoint` is 9 → invalid | Confirmed | `tag: sealpt` in `manifest.corrected.yml` |
| `app.rovo` documented as **required now** when `rovo:skill`/`rovo:mcp` exist; deploy-blocking **5 Jan 2027**, inside judging | Confirmed | Already present; early adoption also makes skills eligible in Rovo Chat |
| `description` ≤100 chars, `keywords` is `string[]` with ≤50 combined | Confirmed | 35 + 23 chars — compliant |
| `render: native` requires a UI Kit source path, not `static/...` (Custom UI convention) | Confirmed | `resources.path: src/frontend/index.jsx` |
| `@forge/kvs` requires scope **`storage:app`** | Confirmed | Added to corrected manifest |
| Manifest 200 KB limit, 150 KB soft budget; 10 distinct `function` entries is a documented deploy-risk pattern | Confirmed | Current file ~8 KB, safe; prefer one shared handler after G6 |
| Per-input `description` on `action.inputs` is marked required | Confirmed | Present on all three actions |
| Node 20 EOL 30 Apr 2026; `nodejs24.x` recommended and safe with CLI 16.x | Confirmed | `app.runtime.name: nodejs24.x` |

### 9.2 KVS isolation and authorisation (critical)

- Forge storage is **per installation (tenant-safe)** but **not user-scoped**. "An app installed on tenant A cannot request data from an app installed on tenant B" — but within one site, any invoking user can read any KVS record.
- TWG permission filtering applies to TWG rows only, never to KVS. `asUser()` on a TWG call does nothing for a KVS read.
- Correct gate: `authorize().onConfluenceContent(contentIds).canRead()`; identity from `context.principal?.accountId ?? context.accountId`, **fail closed when absent**. The action doc's "context contains accountId" conflicts with the canonical function type where `principal` is optional and nested; chat/MCP invocations outside a page view may omit it.
- Enumeration: `kvs.query()` supports only `WhereConditions.beginsWith` on `key`, single condition; page size documented as 10 (max 20) in one place and 100 in another — **design to 20**; never persist cursors.
- Value limit is **240 KiB**, not 1 MB; key ≤500 chars. Transactions max 25 operations / 4 MB.
- PII: raw `accountId` in logs is an indirect identifier; UGC must not be logged. `sealerAccountId` stored in KVS triggers Personal Data Reporting API / erasure obligations.
- `kvs.setSecret`/`getSecret` are **excluded from `kvs.query`** — so use regular KVS for the minimal enumeration stub and secrets for the canonical seal.
- MCP: "subject to the invoking user's own permissions" governs Atlassian API access, not KVS data the function returns. Return a minimal DTO only.

### 9.3 Test and reliability strategy

- **No `forge invoke` command exists.** Use `forge tunnel -e development` (requires deployed + installed app; hot reload; only your traffic) or `forge webtrigger create` for manual invocation.
- **No official Forge unit-test library.** Use Jest manual mocks in `__mocks__/@forge/{api,kvs,bridge}`, test exported plain callbacks with `{payload, context}`, never mock `Resolver` itself.
- **UI Kit component unit tests are not feasible in 2026** (no DOM, no test renderer; Atlassian backlog, no date). Verify UI via `forge tunnel` on a real page; label axe/Lighthouse output as host-page context only.
- Timeouts: **25 s** UI/resolver, **55 s** action, ~20 s observed Rovo chat; 100 egress requests per runtime minute; 100 log lines and 200 KB per invocation; 5 MB invocation payload / 500 KB frontend request.
- TWG: no published query-QPS SLA; community measured ~128 calls/20 s then ~4/s. `first` cap 25, default 25, >25 errors. Missing scope returns HTTP 200 with empty data; `errors[]` may accompany `data`. Only return `unchanged` after a provably `ok`, parsed, error-free result; otherwise `unknown` with ≤3 retries and 200/400/800 ms + jitter backoff.
- Scope changes are a major version: `forge deploy` then `forge install --upgrade`, plus ~60 s propagation.
- `rovo:skill` cannot be explicitly invoked by name in Preview — test with natural-language prompts.
- Actions observed running in a different installation with empty KVS → keep actions stateless; this reinforces FR-17b.

### 9.4 Submission and judge path

- Official form content (Rules §4): project, public YouTube video link, installation link, detailed testing instructions, text description, technology explanation, category + one bonus with write-up, submitter type, countries of residence, terms acceptance. Generic Devpost fields also include name, tagline, thumbnail (JPG/PNG/GIF ≤5 MB, 3:2), "Built with" tags, and possibly a code-repository URL — provide a private repo URL only if the field is mandatory; **the Official Rules do not require a public repo**.
- Full install link must be on the **Devpost form**, not only in `JUDGES.md`; "Try it out" is length-limited (~255 chars) — use the private/custom field and verify in View mode after saving.
- Distribution must be **Sharing** (not "Sharing within organization"); select **Confluence only** to avoid forcing dual installs. Judges must be site admins; **TWG scopes additionally require an org admin**.
- An unlicensed copy is **only** required if the app is licensed or submitted for Marketplace. For this brand-new unlicensed app, the production Sharing link is correct. Do not regenerate the link after submission — that invalidates the previous one.
- Demo site provisioned 27 Nov + 90 days ≈ 25 Feb 2027, after judging ends 3 Feb. Staff: install link is site-agnostic and judges install into their own sites; expiry is not a judging risk.
- Video: <5 min and footage are "should"; public YouTube and no third-party trademarks/copyrighted material are "must"; English or translation.
- One bonus may be **won**; form plural wording does not prove multi-select. Select TWG only.
- Nigeria is not on the published exclusion list and is not a comprehensive OFAC jurisdiction; self-check SDN/Commerce lists. The real post-win risk is W-8BEN + bank/FX, affidavits due within 10 business days, prize within 60 days. Submit by 20 Dec for the first-come 300 swag packs.
- No rule changes after 24 Nov found; recheck `/rules` and `/updates` on 19–20 Dec.

### 9.5 Rejected mitigation: "Judge Safe Mode" fallback

A no-TWG, seeded-data fallback app was considered for site-admin-only judges. **Rejected.** A deterministic seeded path is precisely the "single hardcoded demo path" that the Technological Implementation criterion penalises, and it would contradict the video. Keep one app, put the org-admin requirement as line 1 of the testing instructions, and show the honest refusal state in the video. Do not build a second near-identical entry ("unique and substantially different" rule).

---

## 10. Ranked gap list and fixes

| # | Severity | Gap | Fix | Owner step |
|---|---|---|---|---|
| 1 | **Critical** | KVS cross-user leak in `listUnsupportedDecisions` | Per-page visibility check before including any seal; FR-17a + T6.5 | G1/G6 |
| 2 | **Critical** | No code; milestones stale | Treat 27 Nov as day 1; master plan §8 supersedes | G0 |
| 3 | **High** | FR-01 has no task | Add T1.4 decision-record creation | G1 |
| 4 | **High** | FR-14 enumeration undefined | Add KVS scan + visibility filter task | G6 |
| 5 | **High** | FR-17 / FR-21 / NFR-01 / NFR-02 / NFR-05 / NFR-08 untested | Add T6.5, T8.1, T8.2, T3.5 | G3–G8 |
| 6 | **High** | T3.1 still REST-only | Add identical same-user TWG re-query | G3 |
| 7 | **High** | Interview not scheduled | Schedule by 9 Dec; quote in write-up | G9 |
| 8 | **Medium** | 5-min propagation vs 60-s promise | Split sample-ready and graph-ready states; update JUDGES.md | G4/G9 |
| 9 | **Medium** | JUDGES.md scope table stale | Regenerate from corrected manifest | G9 |
| 10 | **Medium** | Critical path omits T4.1 | Correct path as written in §3 | Now |
| 11 | **Medium** | Union cap of 25 untested | Add fixture test | G1 |
| 12 | **Low** | Supersession exclusion untested | Add test or drop claim if cut | G7 |
| 13 | **Critical** | `app.rovo.tag: sealpoint` = 9 chars, exceeds 8 → deploy-blocked Jan 2027 | `tag: sealpt`; fixed | G0 |
| 14 | **Critical** | Missing `storage:app` scope → `@forge/kvs` fails | Added to corrected manifest | G0 |
| 15 | **Critical** | KVS secrets excluded from `kvs.query` → cannot enumerate seals | Split: regular-KVS viewer index + `setSecret` canonical seal | G2/G6 |
| 16 | **High** | `context.accountId` may be absent in chat/MCP → fail-open | `principal?.accountId ?? accountId`, fail closed | G6 |
| 17 | **High** | `resources.path` used Custom UI convention with `render: native` | `src/frontend/index.jsx` | G0 |
| 18 | **High** | Install link only in JUDGES.md / may be truncated in "Try it out" | Paste into Devpost private field; verify View mode; never regenerate after submit | G10 |
| 19 | **High** | Org-admin gate for TWG scopes undocumented in instructions | Line 1 of testing instructions; no fake fallback | G9 |
| 20 | **Medium** | No `forge invoke`; UI Kit unit tests infeasible | Tunnel + Jest manual mocks; 10-day test plan | G8 |
| 21 | **Medium** | No test for `errors[]`/HTTP-200-empty → `unknown` | Add failure-path tests and scope-toggle E2E | G3/G8 |

### 10a. Resolution status — all findings addressed (27 Nov 2026)

| Gap IDs | Fix delivered | Artifact |
|---|---|---|
| 1, 13, 14, 15, 16, 17 | Identity from `principal?.accountId ?? accountId`, fail closed; `canRead()` gate; per-actor viewer index; `setSecret` canonical seal with `keyPolicy: FAIL_IF_EXISTS`; `storage:app`, 8-char `tag`, UI Kit resource path; minimal MCP DTO; HMAC hashes; log rule | `spec/req.md` FR-16/17/17a/17b/21; `manifest.corrected.yml` |
| 2 | 27 Nov treated as day 1; stale milestone table replaced | `AUDIT-2026-11-27.md` §8; `spec/task.md` milestone timeline |
| 3 | T1.1 decision-record creation added | `spec/task.md` E1 |
| 4, 5, 21 | T6.2 enumeration, T6.6 fail-closed tests, T3.5 retry test, T7.1 FR-17/21/16 tests, T8.1–T8.4 performance/soak/scope E2E | `spec/task.md` E3/E6/E7/E8 |
| 6 | T3.1 rewritten to same-user TWG re-query + bounded concurrency | `spec/task.md` E3 |
| 7 | T7.6 user interview added, dated by 9 Dec | `spec/task.md` E7 |
| 8, 9 | `JUDGES.md`: sample-ready/graph-ready split, rebuilt 13-scope table, org-admin line 1, Confluence-only, one bonus write-up | `sealpoint/JUDGES.md` |
| 10 | Critical path corrected to include T4.1 | `spec/task.md` Critical path |
| 11 | T1.3 union-cap acceptance added | `spec/task.md` E1; `spec/req.md` FR-04 acceptance |
| 12 | FR-07 supersession exclusion acceptance added | `spec/req.md` §7 |
| 18, 19 | Full link + instructions on Devpost form; never regenerate; org-admin requirement line 1 | `SUBMISSION-CHECK.md`; `JUDGES.md`; `task.md` T7.4 |
| 20 | 10-day Jest-manual-mock / tunnel / a11y plan; no `forge invoke`; no UI Kit component unit tests | `spec/TEST-PLAN.md` |

**Residual risk is execution only** — nothing is blocked by an unresolved design defect. Verification gates G0–G10 remain pass/fail.

---

## 11. Verification protocol before claiming "done"

1. `forge lint` clean.
2. Unit tests green, including 10/10 injected changes, 0 false `unchanged`, order-independent hash.
3. Resolver tests green, including wrong-pageId and cross-user seal denial.
4. Three clean end-to-end runs on a page the builder did not create.
5. Fresh-site install by an independent admin, ≤120 s, with every scope justified.
6. Video <4:45, public, incognito-verified, shows TWG + Agents + MCP.
7. Install link re-verified after the final deploy.
8. Devpost form 100% complete, **one** bonus selected, submitted by 20 Dec.

No "done" claim is accepted without the corresponding artefact in this list.
