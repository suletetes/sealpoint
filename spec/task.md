# Sealpoint — Execution Plan, Tasks & Adversarial Spec Review

**Document:** `task.md` · **Version:** 1.1 · **Date:** 27 Nov 2026 · **Status:** CONDITIONAL — execution begins only after G0 (including T0.5 UI Kit footer test) passes. Superseded by `AUDIT-2026-11-27.md` where they conflict.
**Contains:** Phase 4 (task breakdown, timeline, critical path, risks), Phase 5 (synthesis), and a formal adversarial review of this specification.

---

## 0. Skills applied

Task Breakdown & Estimation · Dependency and Critical-Path Analysis · Milestone Planning · Risk Register Construction (`risk` analysis) · Adversarial Spec Review (`anti-sycophancy`) · Verification-Before-Completion discipline.

---

## Phase 4 — Task Breakdown & Execution Plan

### E0 — Foundation (P0)

| Task | Description | Priority | Effort | Dependencies | Acceptance criteria |
|---|---|---|---|---|---|
| T0.1 Provision demo site | `forge site provision`; verify Jira, Confluence at `/wiki`, Rovo Chat. **Create fresh Confluence content — seeded demo data is not in TWG; new items appear after ~5 min.** | P0 | 0.25 d | Forge CLI 16.x, Node 22/24 | Site URL recorded; Rovo Chat visible; fresh page created |
| T0.2 Create app + manifest | Start from `codegeist-2026-research/sealpoint/manifest.corrected.yml` (**not** `manifest.yml`); replace app ID | P0 | 0.25 d | T0.1 | `forge lint` clean; `app.rovo` metadata validated |
| T0.3 Deploy + install | `forge deploy -e development`; `forge install --demo-site` | P0 | 0.25 d | T0.2 | Sealpoint byline appears on a Confluence page |
| T0.4 Verify graph schema | Fetch `/gateway/api/graphql/twg/schema`; confirm curated field names **and ARI formats for page/user/work item** | P0 | 0.25 d | T0.1 | Field list and ARI shapes documented in code comments |
| T0.5 UI Kit footer test | 30-minute throwaway UI Kit modal: fixed-height one-line status + fixed action footer, keyboard focus order, Escape close | P0 | 0.125 d | T0.2 | Fixed footer verified, or documented fallback (single scroll container + reserved-height status line) |

**Gate G0:** byline renders, the exact curated queries are confirmed, **and T0.5 passes or its fallback is recorded**. If field names differ, E1 changes before any code is written. Status remains CONDITIONAL until this gate passes.

### E1 — Graph evidence assembly (P0)

| Task | Description | Priority | Effort | Dependencies | Acceptance criteria |
|---|---|---|---|---|---|
| T1.1 Decision record creation | UI action "Record this decision": statement ≤500 chars from page + `context.accountId`; Empty → Unsealed state | P0 | 0.25 d | G0 | FR-01 acceptance passes; statement stored with server identity |
| T1.2 Evidence collector | Build page ARI, then run the explicit chain: `confluencePageOwners`, `confluencePageLinkedConfluencePages`, `atlassianUserAssignedJiraWorkItems`, `jiraWorkItemGoals`, `jiraWorkItemLinkedExternalPullRequests` → typed objects with ARI, type, label, URL | P0 | 1 d | T1.1, scopes granted | ≥1 real object from a freshly created page; each has an ARI; chain documented in code comments |
| T1.3 Pagination + limits | `first`/`after`, 25 per query, `hasNextPage` loop; union dedup capped at 25 | P0 | 0.5 d | T1.2 | 30-object fixture paginates without loss; union >25 refuses with explicit message |
| T1.4 Refusal path | Empty/failed/missing-scope → refuse, no seal button; `queryOk` sentinel distinguishes "no links" from "scope missing" | P0 | 0.5 d | T1.2 | FR-03 acceptance passes; HTTP 200 + `errors[]` or empty result is not treated as success |

**Gate G1:** FR-01/FR-02 acceptance criteria pass. **This is the gate that determines whether the product is on-thesis.**

### E2 — Seal & storage (P0)

| Task | Description | Priority | Effort | Dependencies | Acceptance criteria |
|---|---|---|---|---|---|
| T2.1 Canonical hash | Sorted ARIs + sorted state tuples; **keyed HMAC-SHA256** (encrypted env secret), version in hash input | P0 | 0.75 d | T1.x | Permuting input order produces identical hash; no bare content hash stored |
| T2.2 KVS schema | `seal:v1:page:<pageId>:<decisionId>` canonical record via `setSecret`; `seal:v1:viewer:<viewerKey>::<decisionId>` enumeration stub in regular KVS; no app/installation prefix in keys | P0 | 0.5 d | T2.1 | Record fields match §3.3; value ≤240 KiB; viewer stub contains no UGC |
| T2.3 Seal + idempotency | `keyPolicy: FAIL_IF_EXISTS` for new seals; version-checked transaction (≤25 ops) for updates; both records written atomically | P0 | 0.5 d | T2.2 | FR-05/FR-06 pass; concurrent re-seal cannot create two versions |
| T2.4 Seal record dialog | Timestamp, hash prefix, viewer key, version | P1 | 0.25 d | T2.3 | Screen F renders |
| T2.5 No seal without graph | Refuse-to-seal path wired to T1.4; seeded sample cannot produce a seal before graph ready | P0 | 0.25 d | T2.3, T4.1 | FR-03 acceptance passes on a fresh site |

### E3 — Decision check (P0, critical path)

| Task | Description | Priority | Effort | Dependencies | Acceptance criteria |
|---|---|---|---|---|---|
| T3.1 State re-check | Re-issue identical **same-user** TWG queries for graph objects + REST fingerprints for page/work item; `Promise.allSettled`, concurrency ≤5, hard deadline ~15 s (25 s resolver limit), ≤100 egress/min | P0 | 1 d | T2.x | 5 objects checked in ≤3 s p95; each call logged with correlation id, ARI, outcome, duration |
| T3.2 Tri-state diff | changed / unchanged / unknown as a distinct value type; `unchanged` only after provably `ok` parsed result with no `errors[]`; empty result from missing scope → `unknown` | P0 | 0.5 d | T3.1 | FR-09/FR-10 acceptance criteria pass; 0 false `unchanged` |
| T3.3 Result UI | StatusBanner, EvidenceTable expansion, fixed ProgressRegion | P0 | 0.5 d | T3.2 | Screens C and D match spec copy |
| T3.4 Accessibility pass | Manual keyboard + screen reader on the real modal; axe/Lighthouse labelled host-page context only (UI Kit has no DOM) | P0 | 0.5 d | T3.3 | All 14 criteria in desig §2.1 verified manually |
| T3.5 Retry/backoff test | Inject 429, `RATE_LIMIT_EXCEEDED`, HTTP 200 + `errors[]`, empty-with-scope-off; ≤3 attempts, 200/400/800 ms + jitter | P0 | 0.25 d | T3.2 | Every case returns `unknown` + notes; zero return `unchanged` |

### E4 — Sample data & demo helper (P0)

| Task | Description | Priority | Effort | Dependencies | Acceptance criteria |
|---|---|---|---|---|---|
| T4.1 Load sample | 1 decision page, evidence links (typ. 3–5), 2 issues, step counter, **explicit wait for TWG propagation** | P0 | 0.75 d | E3 | ≤60 s for creation; **separate "graph ready" state after ~5 min propagation**; counts announced; never present pre-propagation emptiness as no evidence |
| T4.2 Simulate change | Real REST mutation: reopen sample issue (Jira v3) + edit runbook page (Confluence v2). **No goal-unlink path — no such API exists** | P0 | 0.5 d | T4.1 | Detector reads mutated real state; no fabricated result |
| T4.3 Cleanup | Remove sample, report exactly what was deleted | P0 | 0.25 d | T4.1 | FR-18 passes |

### E5 — Decision lifecycle (P1)

| Task | Description | Priority | Effort | Dependencies | Acceptance criteria |
|---|---|---|---|---|---|
| T5.1 Re-confirmation | New seal version, old retained, explicit confirmation | P1 | 0.5 d | E3 | No silent overwrite |
| T5.2 Supersession | `supersededBy`, chain up to 20, historical rendering | P1 | 0.5 d | T5.1 | Screen F renders; US-08 passes |

### E6 — Agent, skill, MCP (P0 for bonuses)

| Task | Description | Priority | Effort | Dependencies | Acceptance criteria |
|---|---|---|---|---|---|
| T6.1 Actions | `getDecision`, `listUnsupportedDecisions`, `verifyDecision`, all GET; one shared check implementation; `authorize().onConfluenceContent(pageId).canRead()` gate in every action | P0 | 0.5 d | E3 | Reuse same check implementation; no data returned without canRead |
| T6.2 Per-actor enumeration | `kvs.query().where('key', beginsWith('seal:v1:viewer:<viewerKey>::')).limit(20)`, in-memory cursors, then canRead + `getSecret` per candidate | P0 | 0.5 d | T6.1 | Only the caller's visible seals are listed; no full-installation scan |
| T6.3 Agent + skill | Short prompt with output contract, `decision-guardian` SKILL.md, semantic description ≥50 chars, aligned `allowed-tools` | P0 | 0.5 d | T6.1 | FR-14 passes from natural-language prompts in Rovo Chat |
| T6.4 MCP | One module, 3 tools; demo inside Rovo Studio; external exposure optional (admin at Apps > Sites > Connected apps) | P0 | 0.25 d | T6.1 | FR-15 passes with live call in Rovo Studio |
| T6.5 No graph via MCP | Minimal DTO from seal record only: decisionId, status, pageId; no statement, evidence URL, label or hash | P0 | 0.25 d | T6.4 | Raw graph results and UGC absent from tool output |
| T6.6 Fail-closed identity tests | `principal?.accountId ?? accountId`; missing identity, wrong `inputs.pageId`, cross-user seal read, admin impersonation | P0 | 0.25 d | T6.1 | All cases return no data; never fail open |

### E7 — Readiness & submission (P0)

| Task | Description | Priority | Effort | Dependencies | Acceptance criteria |
|---|---|---|---|---|---|
| T7.1 Unit + resolver tests | Jest manual mocks for `@forge/api`, `@forge/kvs`, `@forge/bridge`; test exported callbacks, not `Resolver`; hash, tri-state, pagination, union cap, FR-17/FR-21/FR-16 | P0 | 1 d | E3 | Green; ≥90% backend coverage; 0 false `unchanged` |
| T7.2 JUDGES.md final | Install, **org-admin line 1**, rebuilt 14-scope table, sample-ready + graph-ready states, failure table, **one** TWG bonus write-up | P0 | 0.5 d | E4–E6 | Judge path reproducible by another person |
| T7.3 Video + deck | <4:45 public YouTube, TWG + Rovo + MCP shown, refusal state 5 s; 5 slides | P0 | 1 d | T7.2 | Recorded twice; verified incognito |
| T7.4 Production deploy + Sharing | Deploy, distribution = Sharing, Confluence only; **copy and record** install link; **never regenerate after submission** | P0 | 0.5 d | T7.1–T7.3 | Link installs on a fresh site; full link pasted into Devpost private field |
| T7.5 Devpost form | Category (Software Teams), **one** bonus (TWG §8), video, tech explanation, detailed instructions, English; verify View mode | P0 | 0.25 d | T7.4 | 100% of §4 fields complete |
| T7.6 User interview | One 20-minute interview with an engineer who records architecture decisions; capture exact wording about current checks | P0 | 0.1 d | none, by 9 Dec | Quotable sentence recorded; used in Impact write-up |
| T7.7 Changelog re-read + freeze | Re-read Forge/TWG/Rovo changelogs 15–18 Dec; no code after 18 Dec; no deploy after 16 Dec without full re-verification | P0 | 0.1 d | T7.5 | Signed checklist; manifest frozen |

### E8 — Verification and performance (P0)

| Task | Description | Priority | Effort | Dependencies | Acceptance criteria |
|---|---|---|---|---|---|
| T8.1 p95 benchmark | 5 timed decision checks on 5 objects | P0 | 0.1 d | E3 | p95 ≤3 s logged |
| T8.2 Timed install | Fresh-site install by an independent admin | P0 | 0.1 d | T7.4 | ≤120 s; every scope justified |
| T8.3 Reliability soak | 30 invocations via `forge webtrigger create` + curl | P0 | 0.25 d | T7.1 | 0 timeouts, 0 OOM, <100 log lines/invocation, <100 egress/min |
| T8.4 Scope-propagation E2E | Toggle a graph scope off, wait 60 s, assert `unknown`; restore, wait 60 s, assert data; `forge install --upgrade` if manifest changed | P0 | 0.25 d | T3.5 | Two-state behaviour observed and screenshotted |

### Milestone timeline (REPLACED 27 Nov — old dates are stale; no work had started)

| Date | Milestone | Exit gate |
|---|---|---|
| 27–28 Nov | G0 — site, corrected manifest, byline, live schema, ARIs, footer test | Byline renders; schema and footer verified |
| 29–30 Nov | G1 — decision creation + evidence assembly (kill #1) | ≥1 typed ARI-bearing object from a fresh page |
| 1–2 Dec | G2 — keyed-HMAC seal, split KVS, idempotency, refusal | FR-05/06 pass; no seal without graph |
| 3–4 Dec | G3 — same-user check, tri-state, retry test (kill #2) | 0 false `unchanged`; HTTP-200-empty → unknown |
| 5 Dec | G4 — one-click sample + real mutations, aha <60 s (kill #3) | Aha on real data; graph-ready state honest |
| 6–7 Dec | G5 — UI states, manual a11y pass | 14 WCAG criteria verified |
| 8 Dec | G6 — actions, visibility gate, agent, skill, MCP | FR-14/15/16/17 pass |
| 9 Dec | G7 — re-confirmation + **user interview** | No silent overwrite; quote captured |
| 10–11 Dec | G8 — unit/resolver tests, soaks, scope E2E, JUDGES.md | Green; fresh-site install ≤120 s |
| 12–13 Dec | G9 — video twice, deck, Devpost form draft | Incognito-verified; form complete |
| 14–15 Dec | G10 — production deploy, Sharing, link recorded, re-verify | Link installs on fresh site; never regenerate |
| 16–18 Dec | Changelog re-read; no new features; code lock 18 Dec | Signed freeze checklist |
| 20 Dec | **Submit** | 100% §4 fields; one bonus |
| 21–22 Dec | Buffer only | — |

### Critical path (corrected — T4.1 restored)

`T0.1 → T0.2 → G0 → T1.1 → T1.2 → T1.4 → G1 → T2.1 → T2.2 → T2.3 → G2 → T3.1 → T3.2 → G3 → T4.1 → T4.2 → G4 → G5 → G6 → T6.6 → G8 → G9 → G10 → submit`

E5 and T7.6 (interview) are parallelisable after G3. **Any slip in G1 slips everything** — graph evidence assembly is the single point of dependency. Full detailed test plan: `spec/TEST-PLAN.md`.

### Risk register

| # | Risk | Probability | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Graph scopes not grantable by judge | Medium | High | Assume org admin in guide; refusal state is honest; video shows it; no seal without evidence |
| R2 | Curated fields do not cover needed evidence | Medium | High | Verify schema on Day 1 (G0); fall back to persisted Cypher registered at setup |
| R3 | Unknown misclassified as unchanged | Medium | Critical | Tri-state enforced in type system; unit test asserts 0 false unchanged |
| R4 | "Simulate change" perceived as hardcoded demo | Medium | Medium | Mutation uses real APIs; state read back; disclosed in video and guide |
| R5 | Preview module change/deprecation | Low | High | Re-read changelogs 15–18 Dec; centralise module config |
| R6 | Sample load exceeds 60 s | Medium | Medium | Step counter; parallel creation; cache; set expectation in guide |
| R7 | Judge does not grant graph scope → sees only refusal | Medium | Medium | Refusal screen explains cause and remains a coherent, honest product state |
| R8 | Impact capped by no user research | Certain | Medium | One 20-minute interview **by 9 Dec** (T7.6); quote in write-up |
| R9 | Deadline compression from install-test rework | Medium | High | 5-day buffer after G10; no features after 9 Dec; code lock 18 Dec |
| R10 | Action/UI Kit platform limit surprises | Low | Medium | G0 verifies module behaviour before E1 |
| R11 | Cross-user seal leak via KVS (tenant-safe, not user-scoped) | Medium | Critical | `canRead()` gate + per-actor viewer index + fail-closed identity (T6.1/6.2/6.6) |
| R12 | No code / stale milestones | Certain | Critical | 27 Nov treated as day 1; master plan supersedes old table |
| R13 | One-bonus strategic error | Certain | High | TWG only in Devpost form; Agents/MCP as capabilities |
| R14 | Missing `app.rovo` / 9-char tag / missing `storage:app` | Medium | High | Corrected manifest verified at G0 |
| R15 | MCP auth bug on dual Jira+Confluence install | Medium | Medium | Confluence-first; demo MCP in Rovo Studio |

---

## Phase 5 — Final Synthesis

### Executive summary

Sealpoint is a Confluence Forge app that seals the evidence behind a recorded decision using Teamwork Graph data, then reports when the evidence no longer supports the decision. It targets one named persona, installs on one product, and exposes the same verification through a Rovo agent and MCP tools. The deterministic seal/check/diff core is hand-authored and explainable, which is what the official tie-break criterion rewards. The honest planning score today is **88%** on the official five criteria; the path to 96% is a working build on a fresh site (feasibility) plus one real user interview (impact). See `codegeist-2026-research/official-rubric-score-2026-11-27.json`.

### Top 5 risks

1. Graph scope grant on a judge's site (R1) — mitigated by honest refusal and documented admin requirement.
2. Curated query coverage (R2) — mitigated by Day-1 schema verification.
3. False "unchanged" on missing data (R3) — mitigated by enforced tri-state and tests.
4. No real impact evidence (R8) — mitigated by one interview.
5. Deadline rework compression (R9) — mitigated by 13-day buffer and code lock.

### Top 5 highest-leverage decisions

1. **Seal ARIs + object states, not page HTML** — the single change that moved the score from 68% to 92%.
2. **Refuse to seal without graph evidence** — makes the load-bearing claim real and demonstrable.
3. **Tri-state diff (changed/unchanged/unknown)** — prevents the worst failure mode and strengthens Technological Implementation.
4. **Confluence-only install** — the executability choice that makes a solo build possible.
5. **One check implementation, three surfaces** — demonstrates three integrations without diluting the product; **one** bonus (TWG) is selected in the form because Official Rules §8 allows only one bonus per submission.

### What should be built first

**T1.2 Evidence collector (graph → typed evidence objects)**, immediately after T1.1 and G0. Nothing else matters if the graph cannot assemble a real evidence set: without it the product is off-thesis, the seal has no meaning, and the TWG bonus claim collapses. Build the collector before the seal, the seal before the checker, and the checker before any UI polish.

---

## Adversarial Spec Review (formal analysis of this document)

This section exists because a spec that cannot criticise itself will be executed blindly.

**A1 — Internal contradiction: fixed action footer vs UI Kit modal.** The design requires a fixed footer with one-line status text. UI Kit modal layout control is limited. If this cannot be implemented, the fallback is a single scroll container with actions at the bottom and a reserved-height status line above them. **Recommendation:** verify in G0 with a 30-minute throwaway UI Kit modal. Do not discover this in E3.

**A2 — "Five evidence objects" may not be achievable from curated queries alone.** The number five is a demo target, not a guaranteed graph result. If curated queries return fewer types, the evidence set may be 2–3 objects. **Recommendation:** keep the demo script flexible on count; the aha is *named objects*, not the number five. Change FR-04 upper bound only if schema verification demands it.

**A3 — The demo helper is the most likely credibility attack.** "Simulate change" can be read as a canned path. **Recommendation:** in the video, show the helper's mutation call in the logs, then show the detector reading the changed state from the API. If a judge asks, answer: "It changes real sample data through the real API; the detector is not told what changed."

**A4 — Honest refusal may produce an unimpressive judge session.** If a judge cannot grant org-admin graph scopes, they see only "Evidence could not be assembled." That is correct behaviour but a poor demonstration. **Recommendation:** pre-verify a judge-facing site where scopes are granted; include the refusal state in the video as a 5-second proof of load-bearing behaviour, not as the main path.

**A5 — There is no user research, and the spec pretends otherwise in tone.** Impact is capped at 4/5. **Recommendation:** do not write "users need" anywhere in the submission. Write "Mara, a staff engineer, currently…" and attribute it to the one interview, or leave it as a persona hypothesis.

**A6 — Buffer is rework capacity, not slack.** The original 18 Nov schedule is stale; the authoritative schedule is the 25-day plan in `AUDIT-2026-11-27.md` §8. Given Preview modules, assume at least two days of rework. If behind at 7 Dec, cut E5 (supersession) and external-MCP demo entirely — neither is required for the selected TWG bonus.

**A7 — The spec does not require a public repo; do not build one.** Earlier secondary research claimed a repo deliverable. That was wrong. A public repo creates an unnecessary IP disclosure decision. Keep source private unless you later choose otherwise.

**A8 — Kill criteria.** Stop and pivot if: (a) T1.1 cannot return typed evidence objects from any curated query by 21 Nov; (b) the tri-state diff cannot distinguish unknown from unchanged by 25 Nov; (c) the aha cannot be shown in under 60 seconds on 26 Nov. Each of these invalidates a core claim, not just a feature.

**Final judgement:** the specification is internally consistent after A1–A4 contingencies are applied, executable by one person in the stated window, and aligned with the official rubric. Its weakest point is not architecture but **evidence of impact** — which is why the interview is the highest-leverage non-code task in the plan.
