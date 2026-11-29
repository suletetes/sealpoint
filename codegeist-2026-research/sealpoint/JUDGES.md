# Sealpoint v2 — judge guide (copy to repo root before code lock)

**One sentence:** Sealpoint records a decision in Confluence, builds its evidence from the Teamwork Graph, seals that evidence at decision time, and reports exactly which decisions are no longer supported.

**Named persona:** the engineer who records an architecture decision and is later asked whether it still holds.

**Category:** Apps for Software Teams.
**Bonus selected in the Devpost form:** **Best apps with Teamwork Graph integration** (one entry may win at most one bonus prize — Official Rules §8). Agents and MCP are fully implemented and demonstrated in the video, but they are described as capabilities, not as additional bonus selections.

**Video:** <4:45, public YouTube — [LINK BEFORE SUBMISSION]

---

## 1. Install (≈2 minutes)

> **REQUIRES AN ATLASSIAN CLOUD ORGANIZATION ADMIN.** Teamwork Graph scopes require organization administrator permissions. A site admin alone may be unable to grant them; in that case the evidence assembly will honestly refuse.

1. Open the installation link: [LINK]
2. Sign in as an **org admin**. Choose your site and install on **Confluence only** (do not select Jira — that would require two installs).
3. Approve the permission prompt; every scope is justified in §2.
4. Allow 60–120 seconds for scope propagation.

## 2. Permissions and why

| Scope | Why |
|---|---|
| `read:page:confluence` | Read the decision page and its recorded decision text. |
| `write:page:confluence` | Write re-confirmation records and new decision versions. |
| `read:space:confluence` | Create the sample decision page. |
| `storage:app` | Forge KVS: seals (secrets) and per-actor enumeration index. |
| `read:jira-work` | Re-check whether sample issues changed state (Jira optional install). |
| `read:graph:page:confluence` | Curated query for linked Confluence pages. |
| `read:graph:space:confluence` | Resolve the space hop. |
| `read:graph:issue:jira` | Curated query for linked work items. |
| `read:graph:project:jira` | Resolve the project hop. |
| `read:graph:user:atlassian` | Resolve page owners. |
| `read:graph:team:atlassian` | Resolve the owning team. |
| `read:graph:goal:atlassian` | Read the linked goal's state. |
| `read:graph:goal-update:atlassian` | Read the goal's latest state update. |
| `read:graph:pull-request:external` | Read linked pull-request status. |

A missing graph scope returns HTTP 200 with **empty data**, not an error. That is why the app reports `unknown` and refuses to seal rather than assuming no evidence exists.

**Sample creates:** one decision page in the PAY space, typically 3–5 evidence links (graph-dependent), and two sample issues. New items enter Teamwork Graph after about 5 minutes. **Remove sample data** deletes the Forge records and Confluence/Jira objects; graph links persist until propagation.

## 3. Eight-step test path (~10 minutes)

| # | Action | Expected result |
|---|---|---|
| 1 | Open any Confluence page | Byline item **Sealpoint** appears under the title. |
| 2a | Open the app → **Load sample** | Step counter 1/3, 2/3, 3/3; sample **created** in ~60 s. |
| 2b | Wait for **Graph ready** | Quiet status line; evidence assembles after ~5 min. Before that the seal button is disabled with "Evidence could not be assembled" — an honest refusal, not a hang. |
| 3 | Open "Decision: retire the legacy pricing service" | Panel shows its evidence objects (typically 3–5), all assembled from graph queries, each with an ARI and source link. |
| 4 | Click **Seal decision** | Byline reads **Sealed · N objects**. Re-sealing unchanged state is idempotent. |
| 5 | Click **Simulate change (demo data)** | The helper reopens ORB-41 through Jira REST v3 and edits the "Pricing migration runbook" page through Confluence REST v2. It mutates sample data only; both mutations are real and readable back. |
| 6 | Click **Check decision** | *"Decision no longer supported — ORB-41 reopened after sign-off; 'Pricing migration runbook' edited after sign-off. 2 of the sealed evidence objects changed."* (Count is graph-dependent; the two named objects are the point.) |
| 7 | Open Rovo Chat → Sealpoint agent → *"Which of my decisions are no longer supported?"* | The same decision is listed with the same two reasons. No invented objects. |
| 8 | Rovo Studio → Sealpoint tools → `listUnsupportedDecisions` | Minimal JSON: `{decisionId, status, pageId}` per decision — no decision text, ARIs or URLs. External MCP clients are optional and require admin enablement + OAuth 2.1. |

## 4. If something fails

| Symptom | Meaning | Expected behaviour |
|---|---|---|
| "Evidence could not be assembled" | Graph scopes not granted or queries empty | App refuses to seal; it does not offer an empty seal |
| Rovo agent not listed | Rovo not enabled on that site | Steps 1–6 unaffected |
| MCP 401/403 | External exposure off | Enable at **Apps > Sites > <site> > Connected apps**; approve OAuth 2.1 |
| "Object state could not be checked" | REST call failed or rate-limited | Row marked **unknown**, excluded from the changed count, never silently treated as unchanged |
| Scope change after install | Major version | Deploy, then `forge install --upgrade` |

## 5. Bonus write-up — Teamwork Graph only (paste into Devpost form)

One entry may win at most one bonus prize (Official Rules §8). **TEAMWORK GRAPH INTEGRATION** is the selected bonus; Agents and MCP are implemented and shown in the video as product capabilities, not as additional bonus selections.

> "All Eligible Submissions that's a Forge app that connects data into the graph and/or consumes data from the Teamwork Graph API."

Sealpoint consumes the Teamwork Graph API. Its evidence set is built exclusively with curated queries — `confluencePageOwners`, `confluencePageLinkedConfluencePages`, `atlassianUserAssignedJiraWorkItems`, `jiraWorkItemGoals` and `jiraWorkItemLinkedExternalPullRequests` — executed with `api.asUser().requestTeamworkGraph()` and object-level `read:graph:<type>:<vendor>` scopes. The graph is load-bearing: without it there is no evidence set, no seal, and the app refuses to create one. The same queries are re-issued at check time as the same user; an empty result from a missing scope is `unknown`, never a change and never safety. The video shows both the populated evidence table and the refusal state.

Capabilities also shown (not submitted as bonuses): one `rovo:agent` + reusable `rovo:skill` + three `rovo:action` modules answer cross-decision questions; one `rovo:mcp` exposes three read-only tools in Rovo Studio, with external access disabled by default.

## 6. Before submission

- [ ] No identifier, phrase or scenario from another entrant's project remains in code, guide or video.
- [ ] Production deploy; distribution = **Sharing**; **Confluence only**; install link copied and recorded — **never regenerate after submission**.
- [ ] Public YouTube video <4:45, verified in an incognito window, showing TWG, Rovo and MCP explicitly.
- [ ] Full installation link and testing instructions pasted into the **Devpost form** (not just `JUDGES.md`); View mode verified after save.
- [ ] Category = Software Teams; **one** bonus = TWG; write-up pasted.
- [ ] Submitted by 20 Dec 2026.
