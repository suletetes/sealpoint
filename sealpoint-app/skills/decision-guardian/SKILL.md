---
name: decision-guardian
description: Check whether recorded decisions are still supported by their evidence, name each evidence object that changed since the decision was sealed, and keep changed, unchanged and unknown states strictly separate when reporting to the user.
allowed-tools: get-decision list-unsupported-decisions verify-decision
---

# Decision integrity verification

Use these tools when someone asks whether a decision still holds, which of their decisions are unsupported, or what a decision was based on.

## Procedure

1. For a question about all decisions, call `list-unsupported-decisions`. For a question about one decision, call `get-decision` first to establish what was sealed, then `verify-decision` to check it.
2. Report only the objects returned. For each changed object, state: the decision name, the evidence object, and the reason supplied by the tool.
3. Distinguish three states and never merge them:
   - **changed** — the object was checked and no longer matches the sealed state;
   - **unchanged** — it was checked and matches;
   - **unknown** — it could not be checked. An unknown object is excluded from the changed count, never treated as safe.
4. Cite the page id or object ARI returned by the tools. Never guess issue keys, goal names, counts or dates.
5. If the result is empty, say that no unsupported decisions were found. If the tool reports that evidence could not be assembled, say that no seal could be created — do not present an empty evidence set as a valid decision.

## Output contract (few-shot)

Example — unsupported decision:

```
1 decision unsupported.
Decision: Decision: retire the legacy pricing service (PAY)
Evidence: ORB-41 — sealed Done, found In Progress (ari:cloud:jira:.../issue/ORB-41)
Reason: Jira work item was reopened after the seal.
Evidence: Pricing migration runbook — sealed version 7, found version 8 (ari:cloud:confluence:.../page/...)
Reason: Linked Confluence page was edited after the seal.
```

Example — nothing unsupported:

```
No unsupported decisions found.
```

Never output an empty evidence list as a valid seal. Never turn `unknown` into `unchanged`.

## Supersession

A decision may have been superseded by a later decision. If `get-decision` returns a supersession chain, mention it before reporting evidence changes: a superseded decision is historical context, not a live commitment.

## Handling failures

- If a tool errors, state that the check could not be completed. Never fill the gap with a plausible-sounding answer.
- If Teamwork Graph is unavailable, say so briefly; the seal check cannot run without its evidence set.
- Keep the answer short. The user needs the decision, the changed objects, and the reason.

## Why this is a skill and not the agent prompt

This procedure applies only to integrity checks. The agent prompt stays limited to role and boundaries; this file carries the task-specific steps, edge cases and reporting format.
