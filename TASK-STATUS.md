# Task status — Sealpoint v2.2

**Updated:** 27 Nov 2026 · **Legend:** DONE · TESTED · BLOCKED-USER (needs your Atlassian account/toolchain) · NOT STARTED · PENDING-LIVE (code complete, needs deployed site)

Source implementation is in `sealpoint-app/`. No placeholder or stub code remains in the application source.

---

## E0 — Foundation

| Task | Status | Evidence / blocker |
|---|---|---|
| T0.1 Provision demo site | **BLOCKED-USER** | `forge site provision` needs your Atlassian account; local Node is 20.18, CLI 16.x needs Node 22/24 |
| T0.2 Create app + manifest | **DONE** | `sealpoint-app/manifest.yml` from verified corrected scaffold; replace `app.id` with your UUID |
| T0.3 Deploy + install | **BLOCKED-USER** | Needs `forge deploy -e development` and `forge install --demo-site` |
| T0.4 Verify graph schema | **TESTED (docs); PENDING-LIVE** | Exact field names, ARIs and scopes verified from primary sources; run the echo query on your site |
| T0.5 UI Kit footer test | **DONE (design); PENDING-LIVE** | Platform supplies the modal shell; reserved-height status region implemented; verify on deployed app |

**G0 gate:** NOT CLOSED — blocked on T0.1/T0.3.

## E1 — Evidence assembly

| Task | Status | Evidence |
|---|---|---|
| T1.1 Decision record creation | **DONE** | `src/resolver.js` `recordDecision`, 500-char guard, draft in KVS |
| T1.2 Evidence collector | **DONE** | `src/evidence.js`: page ARI → owners → linked pages → assigned work → goals → PRs; typed objects with check descriptors |
| T1.3 Pagination + union cap | **DONE** | `src/lib/twg.js` `collectConnection` follows `hasNextPage`, caps 25 per query and per decision |
| T1.4 Refusal path | **DONE** | `collectFromGraph` returns `ok:false`; `sealDecision` refuses with reason and notes |

**G1 gate:** code complete; needs live graph data.

## E2 — Seal & storage

| Task | Status | Evidence |
|---|---|---|
| T2.1 Canonical HMAC | **DONE** | `src/lib/canonical.js`, `src/lib/hash.js`, order-independent tests |
| T2.2 KVS schema | **DONE** | `src/lib/kvs.js`: `setSecret` canonical + regular-KVS viewer index; no app/installation prefix in keys |
| T2.3 Seal + idempotency | **DONE** | `FAIL_IF_EXISTS` for new seals, `OVERRIDE` for updates, idempotent re-seal test |
| T2.4 Seal record dialog | **DONE** | `getSealRecord` resolver action + frontend detail block |
| T2.5 No seal without graph | **DONE** | `sealDecision` refuses before any write |

## E3 — Decision check

| Task | Status | Evidence |
|---|---|---|
| T3.1 State re-check | **DONE** | Same-user identical TWG re-query + REST fingerprints, concurrency ≤5, retry/backoff |
| T3.2 Tri-state diff | **DONE** | `src/lib/diff.js`; `unknown` never counts as changed or unchanged |
| T3.3 Result UI | **DONE** | `src/frontend/index.jsx`: all documented states, DynamicTable, Lozenge, SectionMessage |
| T3.4 Accessibility pass | **PENDING-LIVE** | Manual keyboard/screen-reader verification required; axe cannot audit UI Kit internals |
| T3.5 Retry/backoff test | **DONE** | `tests/failure.test.js` covers 429, `errors[]`, 3-attempt cap |

## E4 — Sample & demo

| Task | Status | Evidence |
|---|---|---|
| T4.1 Load sample | **DONE** | `src/sample.js`: real Confluence/Jira creates, sample record, graph-ready polling in UI |
| T4.2 Simulate change | **DONE** | `src/demo.js`: real Jira transition + Confluence page edit; sample-only guard; tested |
| T4.3 Cleanup | **DONE** | `removeSample` deletes stored pages/issues and reports counts |

## E5 — Lifecycle

| Task | Status | Evidence |
|---|---|---|
| T5.1 Re-confirmation | **DONE** | `reconfirmDecision`, versioned, refuses on superseded decisions |
| T5.2 Supersession | **DONE** | `supersedeDecision`, `supersededBy` field, excluded from unsupported list, historical UI state, tested |

## E6 — Agent, skill, MCP

| Task | Status | Evidence |
|---|---|---|
| T6.1 Actions | **DONE** | Three GET actions in `src/actions.js`, `canRead()` gate on each |
| T6.2 Per-actor enumeration | **DONE** | `listViewerStubs` prefix query, 20/page, in-memory cursors, no full-installation scan |
| T6.3 Agent + skill | **DONE** | Manifest prompt + output contract; `SKILL.md` semantic description, few-shot, aligned tools |
| T6.4 MCP | **DONE** | One `rovo:mcp`, three tools, Rovo Studio demo path |
| T6.5 No graph via MCP | **DONE** | Minimal DTO; tests assert no ARI, URL, hash or raw graph node |
| T6.6 Fail-closed identity tests | **DONE** | `tests/failure.test.js`: missing identity, non-numeric page, authorize error |

## E7 — Readiness & submission

| Task | Status | Evidence / blocker |
|---|---|---|
| T7.1 Unit + resolver tests | **TESTED — GREEN** | 4 suites, 50/50 tests pass; 90.09% line coverage, 92.85% function coverage (`npx jest --runInBand --coverage`). Files: `tests/pure.test.js`, `tests/resolver.test.js`, `tests/failure.test.js`, `tests/coverage.test.js` |
| T7.2 JUDGES.md final | **DONE** | `codegeist-2026-research/sealpoint/JUDGES.md`: org admin, 14 scopes, two sample states, one bonus |
| T7.3 Video + deck | **NOT STARTED** | Needs a working deployed app |
| T7.4 Production deploy + Sharing | **BLOCKED-USER** | Confluence only; copy link, never regenerate |
| T7.5 Devpost form | **DONE (checklist); NOT SUBMITTED** | `SUBMISSION-CHECK.md` |
| T7.6 User interview | **NOT STARTED** | One 20-minute interview by 9 Dec |
| T7.7 Changelog re-read + freeze | **NOT STARTED** | 15–18 Dec |

## E8 — Verification & performance

| Task | Status | Blocker |
|---|---|---|
| T8.1 p95 benchmark | **NOT STARTED** | Needs deployed app |
| T8.2 Timed install | **NOT STARTED** | Needs independent admin |
| T8.3 Reliability soak | **NOT STARTED** | Needs deployed app |
| T8.4 Scope-propagation E2E | **NOT STARTED** | Needs org-admin demo site |

---

## Summary

- **41 tasks total.** **29 source-complete** (T0.2, T0.5 design, T1.1–T1.4, T2.1–T2.5, T3.1–T3.3, T3.5, T4.1–T4.3, T5.1–T5.2, T6.1–T6.6, T7.1, T7.2, T7.5 checklist). Test gate: 50/50 passing, 90.09% line coverage. Three real defects were found and fixed by the suite.
- **Partially complete:** T0.4 (docs verified, live query not run), T0.5 (design done, live modal not checked), T3.4 (code + checklist, manual pass not done).
- **Blocked on your Atlassian account / toolchain:** T0.1, T0.3, T7.4, T8.1–T8.4.
- **Not started:** T7.3 video, T7.6 interview, T7.7 freeze.
- **Critical:** no gate G0–G10 is closed. Nothing is deployed, so the app currently cannot be judged at all.
- **No partial features:** every implemented module has a complete path, a test and a documented boundary — but "source-complete" does not mean "verified on a live Atlassian site".
