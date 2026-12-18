# Sealpoint — five-slide deck

For the Codegeist 2026 video close + Devpost. Category: **Apps for Software Teams**. Bonus selected: **Teamwork Graph integration**.

---

## Slide 1 — The problem

**A recorded decision outlives its evidence.**

- "We retired the legacy pricing service because ORB-41 is done and the runbook says X."
- Six weeks later a defect is **reopened**, the **runbook is edited**, an **owner changes**, a **goal** drifts.
- The decision page still renders as if its basis is intact. Nobody notices until work fails.

> *A decision should be able to tell you when it stopped being true.*

---

## Slide 2 — Sealpoint

**Seal evidence. Re-check as you. Tri-state honesty.**

1. **Record** a decision (≤500 chars) on a Confluence page.
2. **Seal** it: evidence assembled **exclusively** from **Teamwork Graph** curated queries (`api.asUser().requestTeamworkGraph`) — owners, linked pages, assigned work, goals, pull requests. **Refuse to seal** an empty/incomplete set. 1–25 objects.
3. **Check**: re-issue the **identical query as the same user** + Confluence REST v2 / Jira REST v3 fingerprints.
4. **Result per object**: `changed | unchanged | unknown`. **`unknown` is never counted as `unchanged` or safe.** Human-readable reason names sealed vs current value.

*One check, three surfaces: Confluence panel · Rovo agent + skill · `rovo:mcp`.*

---

## Slide 3 — Why Teamwork Graph is load-bearing (bonus)

**Remove Teamwork Graph and there is nothing to seal.**

- Evidence set is built **only** from curated queries: `confluencePageOwners`, `confluencePageLinkedConfluencePages`, `atlassianUserAssignedJiraWorkItems`, `jiraWorkItemGoals`, `jiraWorkItemLinkedExternalPullRequests`.
- Object-level `read:graph:<type>:<vendor>` scopes. **Missing scope returns HTTP 200 + empty, not an error** → mapped to `unknown`, never a false "unchanged". Empty → **refuse**.
- Same query, **same user**, at seal and check time. `api.asUser()`; `authorize().onConfluenceContent().canRead()`.
- 25-row cap per query + union; pagination `first`/`after`; bounded concurrency 5; retry/backoff.
- **Rovo + MCP:** one `rovo:agent`, reusable `rovo:skill`, three read-only `rovo:action`, one `rovo:mcp`. **App-owned DTO only** — no raw graph, no ARI, no hash, no URL via external MCP.

*TWG bonus: "connects data into the graph and/or consumes data from the Teamwork Graph API."*

---

## Slide 4 — One-click demo + lifecycle

**G4 aha in <60 s on real data.**

- **Load sample**: creates one decision page + runbook + **two sample issues**; explicit **graph-ready** wait (~5 min ingestion); refuses empty.
- **Simulate change (demo data)**: **reopens ORB-41** via Jira REST v3 **and edits the runbook** via Confluence REST v2. *Real mutation, not canned output.* Sample-only. **No goal-unlink API exists.**
- **Check** → *"2 of the sealed evidence objects changed"* naming ORB-41 + runbook.
- **Re-confirmation**: new version; **Remove sample** deletes created objects; cleanup reports counts.
- **Supersession**: `supersededBy`; historical; excluded from `listUnsupportedDecisions`.
- **Seal integrity**: canonical JSON → **keyed HMAC-SHA256**; `kvs.setSecret`; `FAIL_IF_EXISTS` / `OVERRIDE`; non-reversible per-actor viewer key; per-actor `kvs.query` prefix `seal:v1:viewer:…`; `canRead()` before disclosure. **Fail closed.**

---

## Slide 5 — Fit, evidence, status

| | |
|---|---|
| **Category** | Apps for Software Teams |
| **Bonus** | Teamwork Graph integration (one) |
| **Platform** | Atlassian Forge; **Confluence Cloud**; UI Kit; `nodejs24.x`; `storage:app`; **no Forge LLM**; zero external egress; zero marginal cost |
| **Principles** | unknown ≠ safe; refuse over fabricate; no destructive GET; authorization from server context, never LLM inputs; no PII in logs |
| **Verified** | unit + resolver + failure + regression tests; **62/62 green**; honest limits stated |
| **Needs you** | org-admin graph-scope grant; deploy; **independent install test**; <5-min public YouTube; **no Marketplace** |

**Status honesty:** source-complete ≠ verified on a live Atlassian site. See `AUDIT-2026-12-04.md`.
