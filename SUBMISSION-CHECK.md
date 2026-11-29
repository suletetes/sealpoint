# Devpost submission checklist — Sealpoint v2.2

**Deadline:** 22 Dec 2026, 12:00 pm PT · **Target submit:** 20 Dec 2026 (secures first-come swag and gives buffer)
**Source:** Official Rules §4/§8, Devpost help, Atlassian distribution docs — verified 27 Nov 2026.

> **The install link and the testing instructions must be on the Devpost form.** `codegeist-2026-research/sealpoint/JUDGES.md` is supporting material only; it does not satisfy Rules §4.

---

## 1. Form fields

| Field | Value / action |
|---|---|
| Project name | `Sealpoint` |
| Tagline | `A decision that tells you when its evidence stopped being true.` |
| Thumbnail | JPG/PNG/GIF, ≤5 MB, 3:2 ratio. Original — no third-party logos. |
| Built with tags | `forge`, `confluence`, `teamwork-graph`, `rovo`, `mcp`, `react` (use whatever tags the form offers) |
| Video demo link | Public YouTube URL, <5 min (target <4:45). Verify incognito after upload. |
| **Installation link** | Full production Sharing link. Paste into the dedicated **private/custom field** and into the testing instructions. "Try it out" is length-limited (~255 chars) — do not rely on it alone. |
| Text description | Features + functionality: seal graph evidence, detect changes, name objects, re-confirm; Rovo agent and MCP as additional surfaces. |
| Explanation of technology requirement | Forge app with `confluence:contentBylineItem`, `action`, `rovo:agent`, `rovo:skill`, `rovo:mcp`, KVS, Confluence REST v2 and TWG curated queries via `api.asUser()`. |
| Category | **Apps for Software Teams** — the named persona is an engineer recording an architecture decision; the category description explicitly covers dev-team context and shipping with confidence. |
| Bonus Prize | **Best apps with Teamwork Graph integration — one only.** Write-up in §3. |
| Submitter Type | Individual (solo build) |
| Countries of Residence | Your actual country of residence. Verify against §3 exclusions (Brazil, Quebec, Russia, Belarus, Crimea, Cuba, Iran, North Korea, Syria, Sudan, Myanmar, OFAC). Nigeria is **not** on the published list; self-check SDN/Commerce lists. |
| Code repository URL | The Official Rules do **not** require a public repo. If the form marks it mandatory, supply a private repo URL; do not publish source just to satisfy a generic Devpost field. |
| Terms acceptance | Agree to hackathon terms and submit. |

**After saving:** open View mode and confirm the long install link was not truncated. **Never click "Generate new link" after submitting** — it invalidates the previous link.

---

## 2. Testing instructions — paste-ready

```
REQUIREMENTS
- Atlassian Cloud site with Confluence and Teamwork Graph available.
- INSTALL REQUIRES AN ORGANIZATION ADMIN: Teamwork Graph scopes require
  organization administrator permissions. A site admin alone may be unable
  to grant them.
- Rovo must be enabled to test the Agent and MCP steps (steps 7-8).
- Judges' test sites are confirmed to include Rovo, TWG and Forge LLMs.

INSTALL (~2 min)
1. Open the installation link on your Atlassian site.
2. Sign in and approve the permissions. If a graph scope cannot be granted,
   ask an org admin to open the link once.
3. Allow 60-120 seconds for scope propagation.

SAMPLE DATA
4. Open any Confluence page -> Sealpoint byline -> Load sample.
   Step 1/3: decision page. Step 2/3: two Jira work items. Step 3/3: graph links.
   Creation completes in about 60 seconds.
5. Wait for "Graph ready" (about 5 minutes; new items enter TWG after a delay).
   The seal button stays disabled until evidence is assembled. If it never
   becomes ready, the panel says "Evidence could not be assembled" — that is
   the honest refusal state, not an error in the sample.

CORE FLOW
6. Open "Decision: retire the legacy pricing service". Panel shows the
   evidence objects assembled from Teamwork Graph.
7. Click Seal decision -> "Sealed · N objects". Re-sealing unchanged state
   returns the original timestamp.
8. Click Simulate change (demo data). It reopens ORB-41 through Jira REST v3
   and edits the Pricing migration runbook page through Confluence REST v2.
   Both are real mutations of sample data, readable back through the APIs.
9. Click Check decision ->
   "Decision no longer supported — ORB-41 reopened after sign-off;
    'Pricing migration runbook' edited after sign-off." The count is
   graph-dependent; the two named objects are the result.
10. Click Record re-confirmation to write a new seal version; the old seal
    remains in the chain. Click Remove sample data to delete the sample.

ADDITIONAL SURFACES
11. Rovo Chat -> Sealpoint agent -> "Which of my decisions are no longer
    supported?" Same two named objects, no invented identifiers.
12. Rovo Studio -> Sealpoint tools -> verifyDecision. Returns the same result
    as JSON. External MCP clients are optional and require an admin to enable
    tools at Apps > Sites > <site> > Connected apps, then OAuth 2.1 consent.

IF SOMETHING FAILS
- Empty evidence -> a graph scope was not granted; wait ~60 s and retry. No
  empty seal is ever created.
- "Object state could not be checked" -> that object is unknown, excluded from
  the changed count, never treated as unchanged.
- MCP 401/403 -> external exposure is off; use Rovo Studio or ask an admin.
```

---

## 3. Bonus write-up — Teamwork Graph integration (verbatim rule wording)

> "All Eligible Submissions that's a Forge app that connects data into the graph and/or consumes data from the Teamwork Graph API."

Sealpoint consumes the Teamwork Graph API. Its evidence set is built exclusively with curated queries — `confluencePageOwners`, `confluencePageLinkedConfluencePages`, `atlassianUserAssignedJiraWorkItems`, `jiraWorkItemGoals` and `jiraWorkItemLinkedExternalPullRequests` — executed with `api.asUser().requestTeamworkGraph()` and object-level `read:graph:<type>:<vendor>` scopes. The graph is load-bearing: without it there is no evidence set, no seal, and the app refuses to create one. A judge can see both the populated evidence table and the refusal state in the video. The same queries are re-issued at check time as the same user; an empty result caused by a missing scope is reported as `unknown`, never as a change or as safety.

Agents and MCP are implemented and demonstrated as product capabilities; only one bonus is selected, per Rules §8.

---

## 4. Before and after submission

- [ ] `forge lint` clean; unit and resolver tests green.
- [ ] Production deploy; Distribution = **Sharing**; Confluence only selected; "(DEVELOPMENT)" suffix gone.
- [ ] Install link tested from a non-contributor, non-org browser on a fresh site.
- [ ] Video public, <4:45, incognito-verified, shows TWG, Rovo and MCP on screen.
- [ ] Link pasted into the Devpost private field **and** testing instructions; View mode verified.
- [ ] Category and one bonus selected; write-up pasted.
- [ ] Submit by 20 Dec; recheck `/rules` and `/updates` on 19–20 Dec for amendments (§11.5 permits changes at any time).
- [ ] From ~15 Feb 2027: watch inbox/spam for prize forms; affidavits due within 10 business days; prepare W-8BEN, bank details, tax ID. Prize delivered within 60 days of completed forms.
