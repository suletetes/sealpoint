# Corrections to `deep-research-report.md`

**Purpose.** The workspace contains two research documents that now disagree. This file maps each disputed claim in `deep-research-report.md` to the primary source. Where they conflict, **this file and the `sealpoint/` artifacts are authoritative**; the report is retained only as a general platform sanity check.

**Root cause of the disagreement.** The report states (lines 7, 126) that `sealpoint/` and `SCORE-CHANGE.md` were "missing," so it inferred the design from fragments. Those files exist in `codegeist-2026-research/`. Its "medium confidence" on Sealpoint specifics is therefore inference, not evidence.

---

## Corrections

| # | Report claim (line) | Correction | Primary source |
|---|---|---|---|
| 1 | Core mechanism = "hashing page content" / "hash of the Confluence page" (35, 39, 108) | **Wrong for v2.** The seal covers **object ARIs and their state fields** gathered from Teamwork Graph, stored in Forge KVS with a timestamp and supersession chain. Hashing page HTML is the abandoned v1 design. | `sealpoint/START-HERE.md`, `manifest.yml` (`collectFromGraph`, `sealDecision`, `checkDecision`), `SCORE-CHANGE.md` |
| 2 | "Contextual Intelligence" rubric (37, 93) | **Not an official criterion.** The five Stage Two criteria are Technological Implementation, Design, Potential Impact, Innovation/Idea, Presentation — all 20%. Ties break on Technological Implementation first. | `codegeist2026.devpost.com/rules` §6; `codegeist2026.devpost.com/` |
| 3 | Deliverables include "source repo link" / "public code" (17, 100) | **Not required.** Required: installation link, public YouTube video <5 min, category + bonus selection, explanation of how the tech requirement is met, text description, full config instructions. No public repo requirement exists. A public repo is an optional IP decision, not a rule. | Rules §4 "Submission Requirements" |
| 4 | "Node.js 22" (19) | **Superseded 27 Nov.** The resources page then said "Node.js 20 or later", but Node 20 reached end-of-life on 30 Apr 2026, Node 22.x/24.x are supported and recommended, and CLI versions ≤13.2.0 become unsupported from 3 Feb 2027. Use `app.runtime.name: nodejs24.x`. | `codegeist2026.devpost.com/resources` §1a (18 Nov); Forge getting-started + nodejs-runtime docs (27 Nov) |
| 5 | MCP tools tested via Rovo Dev CLI, `rovo mcp --url <your-app>` (65, 121) | **Unverified and probably wrong.** No such command appears in primary sources. External exposure is disabled by default; a site/org admin enables tools at **Apps > Sites > <site> > Connected apps**, endpoint `https://mcp.atlassian.com/forge/<appId>`, OAuth 2.1 consent. | `developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-mcp/`; `distribute-your-apps/` |
| 6 | "Build core sealing without TWG first, add TWG later for the bonus" (81) | **Rejected design.** That is v1, honestly re-scored at 68% and abandoned because the core never used context and the graph query was cosmetic and undemonstrable. v2 makes TWG load-bearing: no graph, no evidence, no seal. | `SCORE-CHANGE.md`; `sealpoint/JUDGES.md` §5 |
| 7 | "~150 billion objects/edges", "44% more accurate, 48% fewer tokens" (23, 27) | **Marketing claims**, not primary technical documentation. The research brief forbids relying on marketing language. Discard. | Research brief, evidence policy; no primary doc in our source set |
| 8 | "DecisionGuard (Sam Tawfeek)" as supporting evidence (52, 97, 102, 108, 123) | **Unverified.** Referenced repeatedly but no primary source located. Do not cite it in the submission or treat it as precedent. | Our source inventory contains no such primary source |
| 9 | "Judges' environment presumably has Jira+Confluence; install on both" (59, 78, 83, 119) | **Scope trap.** v2 deliberately requires only **Confluence** for the full core flow. TWG API works for apps installed in Jira *or* Confluence; Confluence alone qualifies. Adam Moore confirmed judges use the same Rovo-enabled demo sites and the install link is site-agnostic. Judge **admin** status remains **[UNCERTAIN]**, so instructions assume admin. | AdamMoore, 11 Nov 2026, thread 103823; TWG `limitations-and-considerations` |
| 10 | "Forge only supports Connect module for ingestion" (73) | **Wrong.** Connectors are the Forge-native `graph:connector` module using the Connector SDK. Constraint that matters: an app can **either** call the TWG API **or** provide a connector, not both. | TWG `build-a-teamwork-graph-connector/`; `connecting to Teamwork Graph` |
| 11 | "Score x / public code / Contextual Intelligence" framing generally | The internal scorer is a planning instrument with equal 0.20 weights; its output is not a judge score. Judges assign no percentage. | `idea_scorer.py`; `SCORE-CHANGE.md` |
| 12 | "`sealpoint/` and `SCORE-CHANGE.md` missing" (7, 126) | **False.** Both exist and are the authoritative design record. | This directory |

---

## What the report contributes (retain)

- Independent confirmation that Forge + Rovo + TWG can implement this class of app.
- The requirement that Teamwork Graph use be **substantive**, echoed in our own analysis and now enforced by v2's refusal-to-seal behaviour.
- Emphasis on documenting every permission and the exact sample data created — consistent with the peer install-test feedback in thread 103885.
- Warning that Preview features (TWG, `rovo:skill`, `rovo:mcp`) carry shorter deprecation windows — retained in the dossier risk register, with changelog re-check set for 15–18 Dec.

---

## Practical rule

Before any build decision, consult in this order:

1. `codegeist-2026-research/sealpoint/` (current design and judge guide)
2. `Codegeist-2026-Research-Dossier.md` (primary-source research; old v1 sections are flagged as superseded)
3. `SCORE-CHANGE.md` and `codegeist_ideas_refounded.json` (honest scores and rationale)
4. `deep-research-report.md` — only for the four retained points above.
