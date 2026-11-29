# Sealpoint v2 — start here (solo, 18 Nov → 22 Dec 2026)

> **27 Nov 2026 update:** this file's 14-day sequence and demo wording are superseded by `AUDIT-2026-11-27.md` (25-day replan, corrected aha, one-bonus rule, corrected manifest). Read that first.

**Working title.** No identifier, scenario, or phrase from another entrant's public project is used here. Own scenario, own domain, own demo data.

## The product in one sentence

Sealpoint records a decision in Confluence, gathers its supporting evidence from the Teamwork Graph, seals the state of that evidence at decision time, and later tells you — in one click, or from Rovo, or from your own MCP client — exactly which decisions are no longer supported.

## What changed from v1

| v1 (abandoned) | v2 (current) |
|---|---|
| Hashed a table of test results | Seals a set of graph-linked evidence objects (ARIs + states) |
| Confluence was the whole product | Confluence is the decision surface; graph is the evidence source |
| TWG was a quiet decorative query | TWG is load-bearing: without it the brief cannot be built |
| Rovo repeated the panel's answer | Rovo answers a cross-decision question the panel cannot |
| Aha needed five judge actions | Aha is one click, then a simulated real change via real APIs |
| Borrowed demo identifiers | Original scenario: ORB project, payments domain |

## The scenario (memorise it)

**Persona:** the engineer who records an architecture decision and is later asked whether it still holds.

**Decision page:** "Decision: retire the legacy pricing service" in the PAY space.

**Evidence at seal time:** ORB-41 (defect, status Done), goal "Checkout reliability Q4" (linked), "Pricing migration runbook" page, a pull request, and one owner. Five objects.

**The break:** a demo helper reopens ORB-41 via the real Jira REST API and removes the goal link via the real data path. The detector reads live state — it does not fabricate a result.

**Aha:** *"Decision no longer supported — ORB-41 reopened after sign-off; 'Pricing migration runbook' edited after sign-off. 2 of the sealed evidence objects changed."* (Corrected 27 Nov — no goal-unlink API exists; see `AUDIT-2026-11-27.md`.)

## Architecture (bonus stack, all demonstrable)

- `confluence:contentBylineItem` — the decision panel (one required install surface).
- TWG **curated queries** via `api.asUser().requestTeamworkGraph()` — build the evidence list. No raw Cypher, no registration delay.
- `@forge/kvs` — sealed snapshot keyed by page id + decision id, with timestamp and supersession chain.
- `rovo:agent` + `rovo:skill` + 3 `rovo:action`s — the Agents bonus.
- `rovo:mcp` exposing the same actions — the MCP bonus, shown live in the video.
- Confluence REST v2 + Jira REST for re-checking evidence state.

## Fourteen-day sequence (honest estimate for solo)

| Days | Action | Gate |
|---|---|---|
| 1 | Provision demo site; `forge create`; deploy manifest; install on Confluence | Byline item appears |
| 2–3 | TWG evidence collector: curated queries → typed evidence objects with ARIs + URLs | Evidence list populates on a real page |
| 4–5 | Seal + KVS snapshot; idempotent re-seal; hash over ARIs + state fields | Re-seal unchanged decision changes nothing |
| 6–7 | `checkDecision`: re-fetch each evidence object, diff, report named changes | Detector catches a manually changed issue |
| 8 | Demo helper (reopen issue, unlink goal) + one-click "Check decision" | Aha under 60 s |
| 9–10 | Supersession chain: a decision can be superseded; conditions carry forward | Chain visible in panel |
| 11 | Agent + skill + MCP wiring; test Rovo cross-decision question | Agent names correct decisions |
| 12 | Unit tests for diff/hash; resolver tests; 3× end-to-end runs | Green |
| 13 | Video (record twice), JUDGES.md, five-slide deck | Judge path written |
| 14 | Production deploy, distribution = Sharing, install link copied and recorded (**never regenerate after submission**) | Link works on a fresh site |

Submit by 20 Dec. Days 15–17 are buffer, not feature time.

## Files

- `demo-script.md` — five-line pitch, storyboard, Q&A, demo defence.
- `JUDGES.md` — install, scopes, 8-step test path, bonus write-ups.
- `manifest.yml` — scaffold; verify scope names against the scopes reference before deploy.
- `skills/decision-guardian/SKILL.md` — the reusable skill; description is the semantic router.
