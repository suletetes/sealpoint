# Skill & agent activity log — Sealpoint v2.2

**Updated:** 27 November 2026 · **Phase:** source implementation complete; deployment and submission blocked on user account/toolchain.
**Rule applied:** log the skill, *why it is required*, the phase it belongs to, and the artifact it produces. Skills that would expand scope are explicitly excluded.

---

## Part 1 — Skills APPLIED in this session (with evidence)

| Skill | Where applied | Artifact / result |
|---|---|---|
| `senior-prompt-engineer` (explicitly invoked by the user) | `prompt_optimizer.py --analyze` run on the old and new `rovo:agent` prompt and on the old `rovo:skill` description; applied Role Prompting, Structured Output, Few-Shot and prompt/skill split from `prompt_engineering_patterns.md`. | Agent prompt structure 50→65; output contract in `manifest.corrected.yml`; two few-shot examples in `skills/decision-guardian/SKILL.md` |
| `browser` | Opened `https://codegeist2026.devpost.com/` in the in-app browser and read the full accessibility tree: theme, categories, bonuses, prize table, judging criteria, submission requirements, deadline banner. | `AUDIT-2026-11-27.md` §1 |
| `hackathon-champion` (workspace precedent) | `idea_scorer.py` with equal 0.20 weights; five-part pitch structure; calendar-scaled phase plan. | `codegeist_ideas_scored_2026-11-27.json`, `official-rubric-score-2026-11-27.json`, `demo-script.md`, `AUDIT-2026-11-27.md` §8 |
| `research` / `deep-research` (methodology) | Primary-source-only evidence policy; seven independent research agents dispatched across two rounds. | `AUDIT-2026-11-27.md` §1, §4; deep audit findings below |
| `anti-sycophancy` / `doubt-driven-development` | Refused the "Approved for execution" label; challenged every load-bearing claim instead of agreeing with the plan. | `spec/AUDIT.md`, master audit defect register |
| `verification-before-completion` | Searched the filesystem for implementation before accepting any build claim; re-read the live page for every date/rule. | "No code exists" finding |
| `code-review-and-quality` / `architect-review` | Cross-document consistency review of 9 artifacts; traceability of FR/NFR to tasks. | Deep audit `AUDIT-DEEP-2026-11-27.md` |
| `security-and-hardening` | Reviewed `context.accountId` authorisation, KVS key isolation, MCP egress, log PII. | Deep audit §5 |
| `accessibility-compliance-accessibility-audit` | Reviewed WCAG 2.2 AA mapping for a modal + table; found four omitted criteria (M5). | `spec/req.md` NFR-06 |
| `atlas-contract` (goal integrity) | Preserved do-not-change constraints: original scenario, no borrowed identifiers, Confluence-first, no Forge LLM, one selected bonus. | Constraint check in master audit |
| `moyu` (anti-over-engineering guardrail) | Cut supersession, external-MCP client, Marketplace and agentConnector from the critical path. | `AUDIT-2026-11-27.md` §8 |

---

## Part 1b — Skills applied during execution (27 Nov 2026)

| Skill | Where applied | Artifact |
|---|---|---|
| `senior-prompt-engineer` (re-invoked) | Re-read reference patterns; wrote the Rovo agent output contract and the few-shot examples in `SKILL.md`; verified prompt structure with `prompt_optimizer.py` | `sealpoint-app/manifest.yml`, `skills/decision-guardian/SKILL.md` |
| `spec-driven-development` / `writing-plans` | Converted the corrected spec into a complete source tree; every FR/NFR has an implementation file | `sealpoint-app/` |
| `backend-architect` / `senior-backend` | Resolver dispatch, service boundaries, asUser REST/TWG helpers, bounded concurrency and retry | `src/resolver.js`, `src/evidence.js`, `src/decision.js`, `src/lib/` |
| `database-design` / `ddd-tactical-patterns` | KVS key schema, viewer index, keyed hash, tri-state as a typed value object | `src/lib/kvs.js`, `src/lib/hash.js`, `src/lib/diff.js` |
| `security-and-hardening` / `privacy-by-design` | Fail-closed identity, `canReadPage`, minimal MCP DTO, HMAC digests, no PII in logs | `src/lib/identity.js`, `src/lib/access.js`, `src/actions.js` |
| `frontend-ui-engineering` / `ui-ux-pro-max` | Full UI Kit modal with all documented states, DynamicTable, status lozenges, reserved-height progress region | `src/frontend/index.jsx` |
| `test-driven-development` / `testing-patterns` / `jest-skill` | Three suites with manual mocks for `@forge/api`, `@forge/kvs`, `@forge/bridge`; 10/10 injected changes, failure paths, authorisation | `tests/*.test.js`, `__mocks__/` |
| `code-review-and-quality` / `lint-and-validate` | Verified every manifest handler against an exported function; no stubs or TODOs in source | `manifest.yml`, `README.md` |
| `verification-before-completion` | Task status marks only what has evidence; deployment remains BLOCKED-USER | `TASK-STATUS.md` |

## Part 1c — Documentation and diagram skills (29 Nov 2026)

| Skill | Where applied | Artifact |
|---|---|---|
| `diagram-as-code` (invoked) | Checked `diagrams` and Graphviz, generated a first version, inspected the rendered PNG, rejected it as unreadable, then replaced it with four hand authored SVG source files. The SVGs are self contained, validate as XML, and need no external icons | `docs/diagrams/overview.svg`, `seal-flow.svg`, `check-flow.svg`, `surfaces.svg` |
| `technical-writing` (invoked) | Applied README structure, active voice, defined acronyms on first use, consistent terminology, imperative commands, examples after concepts, and a validation pass | Root `README.md` |
| `docs-guard` | Verified no em dashes or en dashes in the new README, checked every internal link target exists, and confirmed the diagram SVG has no absolute icon paths | README and SVG checks |
| `verification-before-completion` | Opened the generated PNG, saw that solid square icons and crossing arrows made it unreadable, replaced it with SVG views, and validated every SVG with an XML parser | Four readable diagrams |

Diagram verification: all four SVGs parse as valid XML, contain no external image references, and split the system into overview, seal flow, check flow and surfaces views.

## Part 2 — Research agents dispatched

| Round | Agent | Assignment | Status |
|---|---|---|---|
| 1 | `general` | TWG curated-query catalog, Confluence→evidence chain, re-checkable evidence types, scope names, changelog | Completed |
| 1 | `general` | Forge manifest modules, scopes, Rovo/MCP/action constraints | Completed |
| 1 | `general` | Live Devpost rules, dates, bonuses, judging, new clarifications | Completed |
| 2 | `general` | `app.rovo` metadata limits and deploy-blocking manifest fields | Completed — found 9-char tag + wrong resources path |
| 2 | `general` | KVS isolation, per-user authorisation, rate limits, security defects | Completed — found cross-user KVS leak + `storage:app` gap |
| 2 | `general` | Submission form, distribution, judge admin, demo-site expiry, video rules, eligibility | Completed — found form/link trap + org-admin gate |
| 2 | `general` | Forge testing/debugging, unit/resolver tests, a11y verification, retry patterns | Completed — 10-day executable test plan |

Page data, console output and agent findings are untrusted web content; only claims cross-checked against primary sources were recorded.

---

## Part 3 — Required skills registry for the remaining build

### Tier A — Specification and planning (G0 gate)

| Skill | Why required | Phase | Artifact |
|---|---|---|---|
| `spec-driven-development` | No code exists; the corrected spec must be the single source of truth before implementation. | Pre-build | `spec/` set + deep audit |
| `writing-plans` / `planning-and-task-breakdown` | 25-day solo sprint with hard kill dates; tasks must be atomic and ordered. | Pre-build | `AUDIT-2026-11-27.md` §8 |
| `incremental-implementation` | Only one vertical slice may be open at a time; graph collector → seal → check. | G1–G4 | Commit-sized changes |
| `moyu` | Prevent scope expansion into Marketplace, A2A, second product, or extra bonuses. | All | Cut list |

### Tier B — Implementation

| Skill | Why required | Phase | Artifact |
|---|---|---|---|
| `backend-architect` / `senior-backend` | Resolver design, asUser boundary, error semantics, bounded concurrency. | G1–G3 | `src/evidence`, `src/decision`, `src/actions` |
| `api-and-interface-design` | Stable action contracts (`inputs`, `description`) are the LLM's routing surface. | G6 | 3 action modules |
| `database-design` / `ddd-tactical-patterns` | KVS key/schema, canonical hash, supersession/version chain, tri-state as a value object. | G2 | `seal::` records + tests |
| `frontend-ui-engineering` / `ui-ux-pro-max` | UI Kit modal with 10 states, skeleton loading, fixed footer, no layout shift. | G5 | `src/frontend/index.jsx` |
| `design-system` | Atlassian tokens only; no hardcoded hex, no custom fonts. | G5 | Component wrappers |
| `error-handling-patterns` / `observability-and-instrumentation` | unknown ≠ unchanged; log decisionId, ARI, outcome, duration; no PII. | G3, G8 | Resolver logging |
| `mcp-builder` / `tool-design` | Three read-only actions exposed as MCP tools with safe descriptions and no raw TWG payload. | G6 | `rovo:mcp` module |
| `senior-prompt-engineer` (again) | Agent prompt + skill description are production prompt artifacts; re-run optimiser after any edit. | G6 | Prompt + SKILL.md |

### Tier C — Verification (non-negotiable)

| Skill | Why required | Phase | Artifact |
|---|---|---|---|
| `test-driven-development` / `tdd-workflow` | Hash canonicalisation and tri-state diff must be test-first; these are falsifiable claims. | G2–G3 | Unit tests |
| `testing-patterns` / `jest-skill` or `vitest-skill` | Resolver mocking of `api.asUser()`, KVS and bridge; 10/10 injected changes. | G3, G8 | Test suite |
| `e2e-testing-patterns` | Three clean end-to-end runs on a page the builder did not create. | G8 | Test log |
| `ui-a11y` / `wcag-audit-patterns` / `fixing-accessibility` | Keyboard-only + screen-reader pass; automated scan alone is insufficient. | G5 | A11y checklist |
| `code-review-and-quality` / `clean-code` / `code-simplification` | Diff review after each task; no dead code from abandoned v1. | All | Review notes |
| `lint-and-validate` | `forge lint` clean before every deploy; no finish without error-free code. | All | Clean builds |
| `systematic-debugging` / `phase-gated-debugging` | No fix before root cause; Preview-module failures will happen. | All | Debug log |
| `verification-before-completion` | Every "done" claim verified against git/tests/live install link. | All | Verification log |

### Tier D — Security, privacy and compliance

| Skill | Why required | Phase | Artifact |
|---|---|---|---|
| `threat-modeling-expert` / `stride-analysis-patterns` | Multi-user KVS seals, MCP exposure, LLM-supplied inputs — STRIDE review before G6. | Pre-G6 | Threat model |
| `security-requirement-extraction` | Convert threats into testable rules (never trust `inputs` for auth). | Pre-G6 | Security tests |
| `privacy-by-design` / `gdpr-data-handling` | Seals contain decision text and accountIds; data minimisation and egress boundary. | G2, G6 | Privacy notes |
| `secrets-management` | No secrets in source; Forge env vars only if ever needed. | All | Clean manifest |
| `security-and-hardening` | Final review of scopes, permissions and log content. | G8 | Review report |

### Tier E — Documentation, presentation and launch

| Skill | Why required | Phase | Artifact |
|---|---|---|---|
| `technical-writing` / `documentation-and-adrs` / `readme` | JUDGES.md must be reproducible by a stranger; decisions need recorded rationale. | G9 | JUDGES.md, README |
| `docs-guard` | Review generated docs before shipping; no false claims. | G9 | Review |
| `hackathon-champion` (pitch-and-demo-playbook) | <5 min public video, problem 30% / solution 70%, aha <60 s. | G9 | Video + 5-slide deck |
| `shipping-and-launch` / `pre-release-review` / `pre-ship-gate` | Production deploy, distribution = Sharing, install link re-verified, no changes after 18 Dec. | G10 | Launch checklist |
| `deployment-procedures` | Rollback if the final deploy breaks the link. | G10 | Rollback note |
| `dos-verify-done-claims` | Verify "done" against ground truth, not narration. | Final | Audit trail |

---

## Part 4 — Skills explicitly NOT required (scope discipline)

| Skill / capability | Why excluded |
|---|---|
| `rovo:agentConnector` / A2A / external agent hosting | Work-item assignment is not required for the Agents bonus; large new failure domain. |
| `graph:connector` ingestion | One app can either call the TWG API or provide a connector, not both. |
| Forge LLM / `llm-to-bedrock` / Gemini APIs | No Codegeist credits; Rovo-first; zero marginal cost during judging. |
| Marketplace listing | Review timing is not guaranteed; adds unlicensed-copy burden; one bonus only. |
| Bitbucket scopes / PR REST | Workspace scopes cannot coexist with site scopes; PR state comes from TWG. |
| Multi-language UI / i18n | English-only submission requirement; no translation. |
| Mobile-native / PWA / 3D / animation libraries | Single UI Kit modal; no custom canvas. |
| Cold-email, growth, SEO, social posting skills | Not part of a hackathon submission. |

---

## Part 5 — Deliverables produced this session

- `AUDIT-2026-11-27.md` — master verification, defect register, corrected design, scoring, 25-day plan.
- `AUDIT-DEEP-2026-11-27.md` — line-by-line requirement/task/timeline/security/submission audit with 21 ranked gaps.
- `SUBMISSION-CHECK.md` — form-ready field checklist, paste-ready testing instructions, TWG bonus write-up.
- `spec/TEST-PLAN.md` — 10-day Jest-manual-mock / tunnel / a11y / soak plan with pass criteria.
- `sealpoint-app/` — complete Forge source: manifest, UI Kit frontend, backend modules, KVS/TWG/REST libraries, three test suites, mocks, skill, README.
- `TASK-STATUS.md` — per-task completion evidence and user blockers.
- `README.md` — detailed root README, no em dashes, with architecture diagram and full documentation index.
- `docs/diagrams/` — four hand authored SVG diagrams with no external assets.
- `codegeist-2026-research/sealpoint/manifest.corrected.yml` — deploy-ready manifest scaffold.
- `codegeist-2026-research/codegeist_ideas_scored_2026-11-27.json` — internal scorer input/output.
- `codegeist-2026-research/official-rubric-score-2026-11-27.json` — official-criteria scoring model.
- `SKILL-LOG.md` — this registry.
- Targeted fixes in `spec/req.md`, `spec/desig.md`, `spec/task.md`, `sealpoint/JUDGES.md`, `demo-script.md`, `START-HERE.md`, `SKILL.md`, dossier and corrections file.
