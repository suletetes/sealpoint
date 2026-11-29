# Sealpoint — Product Requirements Specification

**Document:** `req.md` · **Version:** 1.1 · **Date:** 27 Nov 2026 · **Status:** CONDITIONAL — execution begins only after G0 gates A1/A2 and the UI Kit footer test (T0.5) pass. Superseded by `AUDIT-2026-11-27.md` where they conflict.
**Owner:** Solo build · **Competition deadline:** 22 Dec 2026, 12:00 pm PT
**Authoritative sources:** `codegeist-2026-research/sealpoint/`, `Codegeist-2026-Research-Dossier.md`, `SCORE-CHANGE.md`, `REPORT-CORRECTIONS.md`

---

## 0. Skills applied to this document

Product Requirements Definition · User Research & Persona Definition · Jobs-to-be-Done · Goal Setting (measurable) · Acceptance-Criteria Design · Risk & Constraint Analysis · Competitive/Contest Constraint Mapping (from `hackathon-champion`).

---

## 1. Product Vision & Goals

**Vision:** A recorded decision should be able to tell you when it stopped being true. Sealpoint makes decisions *self-aware* about their evidence: it binds each decision to a graph-assembled evidence set, freezes that evidence state at the moment of decision, and reports precisely when the evidence no longer supports the decision.

**Measurable goals:**

| ID | Goal | Target | Measurement |
|---|---|---|---|
| G1 | Verify one decision end-to-end | ≤30 s from click to result | Median of 5 timed runs on a fresh site |
| G2 | Name changed evidence precisely | 10 of 10 injected changes identified by object + reason | Test set of 10 seeded changes |
| G3 | Never misreport unknown as safe | 0 false "unchanged" results across test set | Unit + resolver tests |
| G4 | Judge installation path | ≤10 min including sample load | Timed run by one independent admin |
| G5 | Install to usable state | ≤120 s | Timed install on a fresh demo site |
| G6 | Bonus claims demonstrable in video | 3 of 3 (Agents, MCP, TWG) shown on screen | Video review checklist |
| G7 | Submission completeness | 100% of Official Rules §4 fields complete by 20 Dec | Devpost form checklist |

**Non-goal:** Sealpoint does not attempt to make evidence cryptographically immutable. Atlassian does not provide immutability guarantees, and the product must not claim them. The seal is a *state record with integrity checking*, not a notarisation service.

---

## 2. Target Users & Personas

**P1 — Primary: Mara, staff engineer (named persona).** Records architecture decisions in Confluence after a design review. Signs off on them. Six weeks later, when a change is proposed, she is asked "is that decision still valid?" and currently answers by opening five links and comparing them to memory. Her pain is not finding documents; it is knowing whether a decision's *basis* survived. She is the user in the demo video.

**P2 — Secondary: Dev, tech lead reviewer.** Reviews decisions others recorded. Needs to trust that a decision shown as "active" has not silently lost its evidence. Reads the Rovo output more often than the Confluence panel.

**P3 — Tertiary: judge (Atlassian reviewer).** Installs from a link on a fresh demo site as site admin, may or may not have org-admin graph scope grant, has limited time, and will score on five equal criteria. Must be able to reproduce the core value without reading source code.

**Anti-persona:** A compliance officer seeking audit-grade non-repudiation. Explicitly out of scope.

---

## 3. Core Problem Statement

A Confluence decision page records *what was decided*, but not *what was true when it was decided*. When a linked defect is reopened, a goal is unlinked, an owner changes, or a source page is edited, the decision page still renders as though its basis is intact. The team discovers the mismatch only when a downstream change fails — after the decision has already driven work.

Existing alternatives fail because:
- **Page history** shows that a page changed, not that a *signed fact* stopped being true.
- **Link checkers** detect dead URLs, not living objects whose meaning changed.
- **Manual review** does not scale and relies on memory.

**Thesis alignment (verbatim):** "turning organizational data into a decision that actually moves work forward." Sealpoint's action is *reporting a decision as unsupported* and requiring explicit re-confirmation.

---

## 4. Functional Requirements

Each requirement is numbered, testable, and has acceptance criteria in §7 where marked ★.

**FR-01 — Decision record creation.** The app shall allow a user to create a decision record from a Confluence page containing: decision statement, owner (from `context.accountId`), timestamp, and a status of `sealed | superseded`. The decision statement is required and limited to 500 characters.

**FR-02 — Evidence assembly from Teamwork Graph ★.** On seal creation, the app shall assemble the evidence set exclusively from Teamwork Graph curated queries executed with `api.asUser().requestTeamworkGraph()`. Each evidence object shall store: ARI, human-readable label, object type, source URL, and the state fields being sealed. No evidence object may be accepted from free-text user input without a corresponding ARI.

**FR-03 — Graph refusal behaviour.** If the graph query fails, returns empty where objects are expected, or scopes are missing, the app shall refuse to create a seal and display a specific reason. It shall not create a seal over an incomplete evidence set.

**FR-04 — Evidence set limits (corrected 27 Nov).** Each curated query shall paginate with `first`/`after` until `hasNextPage = false`; the 25-row cap is **per query**, not per decision. The **union** of deduplicated evidence objects for one decision is capped at 25. If the union exceeds 25, the app shall refuse to seal with an explicit message naming the limit. A decision seals between 1 and 25 objects.

**FR-05 — Seal creation ★.** The app shall store, in Forge KVS keyed by `pageId + decisionId`: the ordered evidence list, each object's sealed state fields, a hash over the canonicalised ARI+state tuples, the sealer's `accountId`, and an ISO-8601 timestamp.

**FR-06 — Idempotent re-seal.** Re-sealing an unchanged decision shall not create a new version; it shall return the existing seal timestamp.

**FR-07 — Supersession chain.** A decision may be marked `supersededBy` another decision. The previous seal is retained and labelled historical. A chain of up to 20 links shall be traversable. **Superseded decisions are excluded from `listUnsupportedDecisions` by default** (they are historical context, not live commitments); the version chain (`previousVersion`) is a separate concept and does not affect inclusion.

**FR-08 — Decision check ★ (corrected 27 Nov).** On "Check decision," the app shall re-issue the **identical Teamwork Graph curated query as the same current user** (`api.asUser().requestTeamworkGraph()`) for graph-derived objects, and use Confluence REST v2 / Jira REST v3 for page and work-item fingerprints. It shall compare fingerprints and produce for each object one of: `changed | unchanged | unknown`. Graph objects are re-checked via TWG only (no Goals REST API exists); Jira work items may be re-checked via Jira REST **or** TWG. An empty graph re-query caused by a missing scope shall be `unknown`, never "link removed" and never `unchanged`.

**FR-09 — Change reporting ★.** For each `changed` object, the app shall emit a human-readable reason naming the object, the sealed value, and the current value. Example format: `ORB-41: sealed "Done", found "In Progress"`.

**FR-10 — Unknown state.** An object that cannot be checked shall be `unknown`, excluded from the changed count, and shown with a reason. It must never be classified as `unchanged`.

**FR-11 — One-click demo helper (corrected 27 Nov).** The app shall provide a clearly labelled "Simulate change (demo data)" control that (a) reopens the sample Jira issue via Jira REST v3 and (b) edits the linked runbook Confluence page via Confluence REST v2. The detector shall then read real state through the same paths used at seal time. There is **no documented API to unlink a Jira work item from a goal**, so "goal unlinked" is removed from the demo; goals appear as graph-derived state changes only if a real state mutation is available. This control is disabled on non-sample pages.

**FR-12 — Re-confirmation.** The user may "Record re-confirmation," which writes a new seal version while retaining the prior seal in the chain. No sealed data may be silently overwritten.

**FR-13 — Rovo agent.** The app shall declare one `rovo:agent` with a short prompt limited to role, boundaries and the output contract (multi-step procedure lives in the skill), three `rovo:action` modules (`getDecision`, `listUnsupportedDecisions`, `verifyDecision`), and one `rovo:skill` dependency.

**FR-14 — Cross-decision agent query ★.** `listUnsupportedDecisions` shall check all seals visible to the invoking user and return unsupported decisions with reasons. This must not be answerable from a single page panel.

**FR-15 — MCP exposure ★.** One `rovo:mcp` module shall expose the three actions as tools. External client access is disabled by default; an admin must enable tools at **Apps > Sites > <site> > Connected apps** and complete OAuth 2.1 consent before a third-party client can call them. The video shall show a live call returning the same result as the agent.

**FR-16 — No graph data via external MCP.** Tools exposed externally shall return only app-owned decision/seal data. Teamwork Graph raw results shall not be returned through `rovo:mcp` to third-party clients.

**FR-17 — Authorisation (corrected 27 Nov).** Identity shall come only from the server-provided function context: `context.principal?.accountId ?? context.accountId`. The canonical function context may omit `accountId` in Rovo chat or MCP invocations; if no identity is present, the app shall fail closed and return no decision data. LLM-extracted `inputs` shall never be used for access control; a typed `pageId` is a lookup hint only, validated with `authorize().onConfluenceContent(pageId).canRead()` before any data is returned. This gate applies identically to all three actions, including the MCP-exposed ones.

**FR-17a — Per-actor enumeration index.** Because KVS is tenant-scoped but not user-scoped, `listUnsupportedDecisions` shall not scan all seals. A minimal, non-sensitive index record `seal:v1:viewer:<viewerKey>::<decisionId>` shall be written in the same transaction as the canonical seal, containing only `{decisionId, pageId, state, sealedAt}`. Enumeration uses `kvs.query().where('key', WhereConditions.beginsWith('seal:v1:viewer:<viewerKey>::')).limit(20)` with in-memory cursors only; each candidate is then checked with `canRead()` before its seal is fetched. `<viewerKey>` is a truncated HMAC of accountId using an encrypted environment secret.

**FR-17b — Secret storage for seals.** The canonical seal (statement, evidence, hash) shall be stored with `kvs.setSecret`/`getSecret`, which are excluded from `kvs.query`. The enumeration index stays in regular KVS. New seals use `keyPolicy: 'FAIL_IF_EXISTS'`; updates use a transaction (≤25 operations, ≤4 MB) with a version check.

**FR-18 — Sample data lifecycle.** One-click load creates: one decision page, evidence links (typically 3–5, graph-dependent), two issues; one-click removal deletes all of it and reports exactly what was removed. Because Teamwork Graph ingestion may take time to propagate, sample load shall include an explicit "wait for graph propagation, then verify evidence assembly" step before enabling the seal button; failure is reported, never silently treated as an empty evidence set.

**FR-19 — Scope documentation.** The judge guide shall list every requested scope with a one-line justification.

**FR-20 — Localisation.** Submission materials in English. UI in English. No translation required.

**FR-21 — Observability.** Every graph call, REST re-check, and check result shall be logged with a per-invocation random correlation id, decisionId, object ARI, outcome, and duration. Logs shall contain **no accountId, names, emails, page content, decision text or user-generated content** — an opaque-looking accountId is still an indirect identifier. Stay under 100 log lines per invocation and 200 KB per invocation.

---

## 5. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Performance | Decision check p95 ≤3 s for 5 evidence objects; graph calls parallelised; only **evidence assembly** results are cached for 30 s, keyed by `pageId + decisionId`, invalidated on seal and re-confirmation. Check results are never cached. |
| NFR-02 | Performance | Sample load ≤60 s with step counter; install ≤120 s |
| NFR-03 | Security | All graph calls `asUser()`; results permission-filtered; no `asApp` graph path assumed |
| NFR-04 | Security | No destructive action from a GET verb; re-confirmation is an explicit, versioned, user-initiated UPDATE action. No silent overwrite. (The abandoned v1 "restore" feature does not exist in v2.) |
| NFR-05 | Privacy | Seal state stored in Forge KVS; no external egress of Teamwork Graph data; no third-party analytics |
| NFR-06 | Accessibility | WCAG 2.2 AA minimum: 1.1.1, 1.3.1, 1.4.3, 1.4.10, 1.4.11, 1.4.12, 2.1.1, 2.3.1 (reduced motion), 2.4.3, 2.4.7, 2.4.11, 2.5.8, 3.3.1, 4.1.3 |
| NFR-07 | Resilience | Missing scope / rate limit / timeout → `unknown` or refusal, never false `unchanged` |
| NFR-08 | Resilience | Honour TWG 25-row cap and `hasNextPage`; retry with backoff; ~1 min scope propagation allowance |
| NFR-09 | Compatibility | Confluence Cloud; UI Kit; Forge CLI 16.x; Node.js 22.x or 24.x (Node 20 EOL 30 Apr 2026). `app.runtime: nodejs24.x`. |
| NFR-10 | Platform limits | Action payload ≤5 MB; one `rovo:mcp`; ≤50 tools; `SKILL.md` body ≤500 lines; KVS value ≤240 KiB; manifest <200 KB; UI resolver ≤25 s, action ≤55 s, ~20 s Rovo chat; ≤100 egress/min; ≤100 log lines and 200 KB per invocation. Verify each in T7.1/T8.3. |
| NFR-11 | Preview risk | TWG, `rovo:skill`, `rovo:mcp` are Preview — re-read Forge/TWG changelogs **15–18 Dec (T7.7)**; `app.rovo` metadata present; skill name ≤55 chars |
| NFR-12 | Build discipline | No production deploy after **16 Dec** without full re-verification of the install link; **no code changes after 18 Dec**; install link never regenerated after submission |
| NFR-13 | Cost | No Forge LLM calls; no external paid services; zero marginal cost during judging |

---

## 6. User Stories / Jobs-to-be-Done

| ID | Story | Priority |
|---|---|---|
| US-01 | As Mara, I want to seal a decision with its evidence so I can later know what I was relying on. | P0 |
| US-02 | As Mara, I want to click "Check decision" and see exactly which evidence changed, so I can act before shipping. | P0 |
| US-03 | As Dev, I want to ask Rovo which of all my decisions are unsupported, so I can triage without opening pages. | P0 |
| US-04 | As Dev, I want an MCP tool so my own agent can check decisions without opening Confluence. | P1 |
| US-05 | As Mara, I want to re-confirm a decision with a new seal so the history shows who accepted the change. | P1 |
| US-06 | As a judge, I want a one-click sample and an 8-step guide so I can evaluate in ten minutes. | P0 |
| US-07 | As Mara, I want to know when evidence could not be checked so I never assume safety. | P0 |
| US-08 | As Mara, I want a decision marked superseded to stop appearing as active. | P1 |

---

## 7. Acceptance Criteria (critical features)

**★ FR-02 Evidence assembly**
- Given a Confluence page with a recorded decision and graph-linked objects, when the user opens the panel, then a list of 1–25 evidence objects is displayed, each with ARI, label, type and source link.
- Given graph scopes are missing, when the panel loads, then "Evidence could not be assembled" is shown and **no seal button is enabled**.
- Given more than 25 results, when assembly runs, then pagination continues until `hasNextPage = false`.

**★ FR-04 Evidence limits**
- Given a query returning 30 rows, when assembly runs, then pagination follows `hasNextPage` until exhausted with 25 per query.
- Given a deduplicated union exceeding 25 objects, when assembly runs, then the app refuses to seal and names the limit.

**★ FR-05 Seal creation**
- Given a valid evidence set, when "Seal decision" is clicked, then a `setSecret` record contains a keyed-HMAC hash, server timestamp, viewer key and all ARIs/states, and a regular-KVS viewer stub is written in the same transaction.
- Given the same evidence set, when sealed again, then the original timestamp is returned and no new version is created.
- Given a concurrent second seal, then `FAIL_IF_EXISTS` or the version check prevents a duplicate.

**★ FR-08/09 Check and report**
- Given a sealed decision where ORB-41 was reopened via Jira REST and the linked runbook page was edited via Confluence REST v2, when "Check decision" is clicked, then the result states `2 of the sealed evidence objects changed` and names both objects with sealed/found values.
- Given one object's REST call times out, when the check completes, then that object is `unknown`, the changed count excludes it, and a reason is shown.
- Given no changes, when checked, then "All sealed evidence is unchanged" is shown.

**★ FR-14 Agent query**
- Given two unsupported decisions, when the user asks "Which of my decisions are no longer supported?", then Rovo lists both with reasons and no invented identifiers.
- Given one of those decisions is marked `supersededBy`, then it is not listed as unsupported; it is reported only as historical context when asked about directly.

**★ FR-07 Supersession**
- Given a decision is marked `supersededBy`, when `listUnsupportedDecisions` runs, then it is excluded from the unsupported list and its seal remains labelled historical.

**★ FR-15 MCP**
- Given an admin has enabled the tools at Apps > Sites > <site> > Connected apps and completed OAuth 2.1 consent, when a client calls `listUnsupportedDecisions`, then the JSON result matches the agent result in decision names and reasons.
- Given external exposure is still disabled, then the client receives an authorisation error and no decision data.

**★ FR-16 No graph data via MCP**
- Given any MCP tool is called, then the response contains only `{decisionId, status, pageId}` — no statement, evidence label, URL, ARI, hash or raw TWG field.

**★ FR-17 Authorisation**
- Given an action is invoked with a wrong `pageId` in `inputs`, then the typed value is ignored for authorisation and `canRead()` denies access.
- Given identity is absent from the function context (chat/MCP outside a page view), then the action returns no data and does not fail open.
- Given user B asks for user A's sealed decision on the same site, then the viewer-index prefix and `canRead()` prevent any disclosure.

---

## 8. Out of Scope

- Cryptographic notarisation, blockchain anchoring, or any immutability claim.
- Forge LLM usage, external LLM providers, paid APIs.
- Marketplace listing and its bonus.
- Jira installation as a requirement for the core flow.
- `rovo:agentConnector` / A2A / external agent hosting / work-item assignment.
- `graph:connector` ingestion (the app consumes the graph only).
- Free-text user-supplied evidence without an ARI.
- Multi-language UI; mobile-native apps; offline mode.
- Audit/compliance certification, VPAT, legal non-repudiation.

---

## 9. Constraints & Assumptions

**Constraints:** Solo builder; ~34 days from 18 Nov to deadline; Forge-only; Confluence as sole install surface; five equal judging criteria with tie-break on Technological Implementation; Stage One pass/fail viability gate; video <5 min and public on YouTube; installation link from production with distribution = Sharing.

**Assumptions (each must be validated):**
- A1: Judges install on Rovo-enabled demo sites with graph scopes grantable (Adam Moore, 11 Nov; org-admin status **[UNCERTAIN]**).
- A2: Curated queries cover the required evidence types (validate in Query Builder on Day 1).
- A3: Judge is site admin; instructions assume this.
- A4: TWG data does not flow through external MCP — conservative interpretation of an unanswered community question.
- A5: No real user research yet; Impact capped at 4/5 until one interview is obtained.

---

## 10. Success Metrics

**Contest metrics:** Stage One pass; five criteria each ≥4; all three integrations (TWG, Agents, MCP) demonstrated on video; **one** bonus (TWG) selected in the Devpost form per Official Rules §8; submission complete by 20 Dec.

**Product metrics:** G1–G7 in §1. **Disconfirmation:** if pressing Check never shows a changed state when underlying evidence changed externally, the product claim is falsified and the build must stop.
