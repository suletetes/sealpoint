# Sealpoint Spec — Adversarial Audit

**Document:** `AUDIT.md` · **Date:** 18 Nov 2026 · **Scope:** `req.md`, `desig.md`, `task.md`, cross-checked against `codegeist-2026-research/` primary sources
**Method:** requirement-by-requirement feasibility check, cross-document consistency check, platform-constraint verification against the Official Rules and Atlassian docs captured in the dossier.

## Verdict

**Not ready to hand to an engineering team, despite being marked "Approved for execution."** The structure, acceptance criteria and risk thinking are genuinely strong. But the specification contains **four critical defects** that would stop work in week one, plus several precision errors. It is executable after the five corrections in §4. Do not start T1.1 until C1–C3 are resolved.

---

## 1. Critical findings (blocking)

### C1 — The evidence set cannot be re-checked as specified
**Where:** FR-08; desig §3.3; demo-script Screen D; JUDGES.md step 6; req §7 acceptance criteria.
**Problem:** FR-08 requires re-fetching *every* sealed object's current state "via the appropriate Atlassian REST API." The specified evidence set includes an **Atlassian Goal** and a **pull request**. Our primary sources contain no Forge REST path to read an Atlassian Home goal's state from a Confluence-installed app, and Bitbucket workspace scopes cannot coexist with Jira/Confluence site scopes in a single Forge app (community thread 103715). The "goal unlinked" aha is therefore **not implementable as written**.
**Fix:** restrict sealed evidence to types re-checkable from a Confluence-installed app — **Jira work items** (Jira REST), **Confluence pages** (Confluence REST), **owners/teams** (graph re-query). Represent "goal unlinked" as a **relationship change detected by graph re-query**, not a REST state read. Update FR-08, desig §3.3, demo-script Screen D, JUDGES step 6 and acceptance criteria together.

### C2 — Evidence assembly mechanism is undefined
**Where:** FR-02, FR-04, FR-18, JUDGES.md "five evidence links."
**Problem:** The spec says evidence comes "exclusively from curated queries" but never defines **how a decision page becomes associated with its evidence**. Curated queries require IDs: `confluencePageOwners(id)`, `atlassianUserAssignedJiraWorkItems(userId)`, `jiraWorkItemGoals(id)`. There is no curated query for "Confluence page → all linked Jira work items." The intended five-object chain must be explicitly designed or it will be invented ad hoc during implementation.
**Fix:** specify the chain in desig §3.3: page → owners (`confluencePageOwners`) → owner's work items (`atlassianUserAssignedJiraWorkItems`) → work-item goals (`jiraWorkItemGoals`) → linked PRs (`jiraWorkItemLinkedExternalPullRequests`, if retained at all). Document each hop's ARI input and output. Validate on Day 1 (G0). If a hop is unavailable, drop that evidence type rather than substituting persisted Cypher silently.

### C3 — "Simulate change" removes a goal link through an undefined API
**Where:** FR-11; demo-script; JUDGES step 5.
**Problem:** FR-11 says the helper "reopens a sample issue via the real Jira REST API and removes a sample goal link via the real data path." No such goal-unlink API exists in our primary sources. The helper's second mutation is vapour.
**Fix:** replace with two mutations that definitely work: **reopen the sample Jira issue via Jira REST**, and **edit a linked Confluence page via Confluence REST v2**. Both are real, both are readable back, and both produce named changes. Remove all "goal unlink" wording from the helper description; keep goal relationships only as a graph-detected change if C1 permits.

### C4 — FR-04 is self-contradictory
**Where:** FR-04; NFR-08.
**Problem:** "shall seal between 1 and 25 evidence objects… Beyond 25, the app shall paginate until `hasNextPage` is false or refuse." If 25 is the cap, pagination beyond it is pointless; if pagination is required, the cap is per-query, not per-decision. The 25 limit is a **per-query** curated-query cap, not a total-evidence limit.
**Fix:** rewrite as: each curated query paginates until `hasNextPage = false`, max 25 **per query**; the **union** of evidence objects is capped at 25 for a decision; if the union exceeds 25, refuse with an explicit message. Update NFR-08 accordingly.

### C5 — Spec approved while its gating assumptions are unvalidated
**Where:** req §3 header "Status: Approved for execution"; req §9 A1–A5; task G0.
**Problem:** A1 (graph scopes grantable) and A2 (curated field coverage) are load-bearing and explicitly unvalidated. Approving the spec before G0 is a process contradiction. Additionally, task.md A1 requires a throwaway UI Kit modal to test the fixed-footer constraint, but **G0's acceptance criteria do not include that test** — the mitigation exists only in prose.
**Fix:** change status to "Approved conditionally — execution begins after G0 gates A1/A2 and the UI Kit footer test pass." Add the footer test as T0.5 with an acceptance criterion.

---

## 2. Major findings (non-blocking but will cause rework)

| ID | Finding | Fix |
|---|---|---|
| M1 | **Graph appears only at seal time.** FR-08 checks state via REST, so a judge watching the check sees no graph call and may call the integration decorative. | Add a graph re-query at check time for relationship changes; show "graph re-check: 5 relationships verified" in the result UI. This strengthens the load-bearing claim. |
| M2 | NFR-04 references **"restore"** — a v1 feature with no FR in v2. Leftover from the abandoned design. | Replace with "re-confirmation is an explicit versioned UPDATE action." |
| M3 | **Two chains, undefined relationship:** KVS has `supersededBy` and `previousVersion`. `listUnsupportedDecisions` does not state whether superseded decisions are excluded. | Define: superseded decisions are excluded from the unsupported list by default; version chain is separate. Add acceptance criterion. |
| M4 | G2 target "≥95% of 10 seeded changes" is unmeasurable (9.5). | Change to "10 of 10 injected changes identified" or "≥90% of 20". |
| M5 | WCAG list omits **1.1.1 Non-text Content**, **1.4.10 Reflow**, **1.4.12 Text Spacing** — all relevant to a modal with a table. | Add to NFR-06 and the desig §2.1 verification plan. |
| M6 | FR-15 acceptance omits the **external-MCP enablement prerequisite** (admin enables tools at Apps > Sites > Connected apps). | Add to FR-15 acceptance criteria and JUDGES failure table. |
| M7 | Sample data creates links, but **TWG ingestion propagation** is not accounted for; graph may not see new links immediately. | Add an explicit "wait for graph propagation, then verify evidence assembly" step to T4.1. |
| M8 | NFR-01 says "results cached for 30 s" but never defines which results or cache key. | Define: cache evidence assembly only, keyed by `pageId + decisionId`, invalidated on seal/re-confirm. |
| M9 | FR-21 says logs "must not include PII beyond `accountId`" — accountId is itself personal data under GDPR. | Change to "logs contain only opaque accountId; no names, emails, or content." |

---

## 3. Cross-document inconsistencies

1. **Duration:** `START-HERE.md` says a 14-day sequence; `task.md` milestones span 12 build days (18–30 Nov) plus 3 submission days. Reconcile to one number — recommend 14 days as in `START-HERE.md`.
2. **Evidence count:** "five evidence objects" is treated as fixed in `demo-script.md`, `JUDGES.md` and acceptance criteria, but `task.md` A2 correctly calls it a demo target. Make all documents say "typically 3–5; count is graph-dependent."
3. **Terminology:** `req.md` FR-12 uses "re-confirmation"; `desig.md` Screen D says "Record re-confirmation"; `JUDGES.md` step 8 uses the same. Consistent. NFR-04 is the only "restore" leftover.
4. **Demo helper:** `demo-script.md` says the helper mutates "a goal link via the real data path"; `req.md` FR-11 same. Both must change per C3.
5. **Scope list:** `JUDGES.md` lists 4 graph scopes; `desig.md` §3.3 implies goals and PRs. After C1, these lists must converge.

---

## 4. What is genuinely good (do not regress)

- Acceptance criteria are written in Given/When/Then form and tied to requirement IDs — rare and useful.
- The **tri-state diff** and "unknown never equals unchanged" rule is the strongest correctness decision in the spec.
- **Refusal to seal without evidence** makes the graph load-bearing rather than decorative.
- `task.md` critical path and kill criteria are explicit and tied to dates.
- The adversarial review A1–A8 in `task.md` correctly anticipated several of these findings (A1, A2, A4) — the review process works; it just needs to be applied to the spec itself more ruthlessly.
- Confluence-only scope, UI Kit over Custom UI, and no Forge LLM are all correct executability decisions.

---

## 5. Required corrections before execution

| Order | Action | File(s) |
|---|---|---|
| 1 | Restrict evidence types to REST-re-checkable objects; redefine goal change as graph relationship change | `req.md`, `desig.md`, `demo-script.md`, `JUDGES.md` |
| 2 | Define the curated-query chain explicitly with ARI inputs/outputs | `desig.md` §3.3 |
| 3 | Replace goal-unlink helper with issue-reopen + page-edit | `req.md` FR-11, `demo-script.md`, `JUDGES.md` |
| 4 | Rewrite FR-04 per-query vs union cap | `req.md`, NFR-08 |
| 5 | Change status to conditional; add T0.5 footer test to G0 | `req.md` header, `task.md` |
| 6 | Apply M1–M9 | respective files |
| 7 | Reconcile durations, evidence counts, scope lists | all four files |

---

## 6. Final judgement

The spec's **structure** is professional-grade. Its **content** is not yet trustworthy: four requirements describe behaviour that is probably not implementable on Forge as specified (C1–C4). The good news is that every correction is local — no architectural rewrite is needed. After the seven actions in §5, this becomes a genuinely executable single-source-of-truth document. Until then, "Approved for execution" is inaccurate and should be withdrawn.

**Highest-leverage single fix:** C1. Getting the evidence-type list right determines the graph queries, the demo aha, the judge guide and three acceptance criteria at once.
