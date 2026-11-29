# Score change — Sealpoint v1 → v2

Scored with `hackathon-champion/scripts/idea_scorer.py`, equal weights (0.20 per criterion) mirroring the official five 20% criteria. Input: `codegeist_ideas_refounded.json`.

| Criterion | v1 (table seal, honest re-score) | v2 (graph-linked decision integrity) | Delta |
|---|---|---|---|
| Feasibility | 4 | 4 | 0 |
| Impact | 3 | 4 | +1 |
| Innovation / Idea | 3 | 5 | +2 |
| Demoability | 5 | 5 | 0 |
| Rubric fit / coherence | 3 | 5 | +2 |
| **Weighted total** | **68%** | **92%** | **+24 points** |

Raw tool output: `68.0% (weighted 3.4)` → `92.0% (weighted 4.6)`.

## Why each point moved

- **Impact +1.** v1 asked the judge to imagine a stale spreadsheet. v2 demonstrates a real decision being invalidated by live graph data, with named evidence objects. Still capped at 4 because there is no user research — I will not invent a statistic.
- **Innovation +2.** The sealed object changed from a *table on one page* to a *decision whose evidence is assembled from Teamwork Graph traversals*. Removing the graph now empties the product rather than removing a decorative line. The Rovo agent answers a question a single-page panel cannot answer. No borrowed scenario remains.
- **Rubric fit +2.** v1 was off-thesis: it never used context. v2 is built on the thesis's exact language — decisions, goals, work, people, outcomes, and a decision that moves work forward.
- **Feasibility unchanged at 4.** v2 is materially more work (10–14 focused days, not 7). I have not pretended otherwise. This is the honest constraint on a solo builder.

## Honest comparison to the field

The scorer still ranks ContextGuard first at 96% and flags a close call between it and Sealpoint v2 at 92%. That is the correct result: ContextGuard is thesis-native by construction and needs no graph-to-page translation layer. The reason to stay with v2 is not that it scores higher — it does not — but that its core mechanic (seal → detect → name → restore) is deterministic and explainable by one person in the remaining time, whereas ContextGuard depends on reliable multi-hop traversal and action-driven writes. **I am choosing executability over a four-point score gap.** If you have a backend partner, switch to ContextGuard.

## What would move v2 from 92% to 96%

One thing only: real evidence of impact. A single 20-minute interview with an engineer who records architecture decisions, quoted in the write-up with their exact words about how they currently check whether a decision still holds, would justify Impact 5. Until that exists, 4 is the honest number.
