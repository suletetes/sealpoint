# Codegeist 2026 — Definitive Internal Research Dossier

**Research date:** 18 November 2026
**Event:** Codegeist 2026: "Build with context. Ship with confidence." — Atlassian, hosted on Devpost
**Deadline:** Tuesday, 22 December 2026, 12:00 pm Pacific Time (the Devpost banner also renders this as 3:00 pm EST)
**Prepared under:** `hackathon-champion` + `senior-prompt-engineer` skills, with `research` methodology
> **SUPERSEDED SECTIONS — READ THIS FIRST.** On 18 Nov 2026 the selected concept was re-founded after adversarial review. Sections 3.1(B), 4.4 and 5 of this dossier describe the *old* v1 table-seal scope (off-thesis, cosmetic Teamwork Graph, borrowed demo identifiers) and are retained only as evidence of the decision trail. The authoritative current design is **`sealpoint/`** (decision integrity built on load-bearing Teamwork Graph evidence) and the score delta is in **`SCORE-CHANGE.md`** (v1 68% → v2 92%). Do not build from the old sections.

**Evidence policy (as mandated by the brief):** primary sources only — the official Devpost overview, resources and rules pages; developer.atlassian.com documentation and changelogs; direct statements by Atlassian staff on the Atlassian Developer Community; Atlassian-linked workshop/sample repositories. Secondary "how to win" content is excluded from all claims. Where a point is unresolved or Preview-dependent, it is labelled **[UNCERTAIN]** or **[PREVIEW]** rather than smoothed over.

---

## 0. How to read this document

This dossier is the internal knowledge base for producing a Codegeist 2026 submission that wins on absolute merit: genuine non-trivial implementation, coherent product experience, demonstrated impact, genuine novelty, and flawless presentation. It deliberately does **not** compare this event to other hackathons or to past Codegeist winners, and it does not use "better than X" framing anywhere. Every recommendation is tied to a specific clause in the 2026 rules, a specific platform capability, or a specific clarification from Atlassian staff.

The official judging criteria are **five equally weighted 20% criteria**. Because the weights are equal, the `idea_scorer.py` run later in this dossier uses equal weights (0.20 each) so idea selection tracks the scoring reality exactly.

One structural fact dominates everything else: **Codegeist 2026 is not a 24- or 48-hour build.** Registration and submission opened 27 October 2026 and close 22 December 2026 — roughly 57 days. The `timeline_planner.py` tool in the hackathon skill supports 12–72 hour events only, so its hour-by-hour output does not apply here; Section 5.5 supplies a calendar-scaled build plan that preserves the skill's phase shape (skeleton at the 25% mark, feature freeze, code lock, early submission) in day units.

---

## 1. Executive extraction: Official Rules and Challenge Thesis (verbatim key clauses)

### 1.1 Challenge thesis (official overview page, verbatim)

> "AI can think. But knowing what to do – really knowing – takes context. Atlassian's Teamwork Graph connects goals, work, people, decisions, and outcomes like associative memory for your organization, giving teams the shared understanding of who's doing what, what's already been decided, and what needs to happen next.
>
> That's the problem Atlassian is built to solve. And it's the problem we're inviting you to tackle.
>
> Build an app on Atlassian's Forge platform that uses that context to help teams ship with confidence – whether that's surfacing the right knowledge at the right moment, connecting work across silos, or turning organizational data into a decision that actually moves work forward."

Three operative phrases follow from this: **use that context**, **ship with confidence**, and **a decision that actually moves work forward**. A submission that merely displays context (a dashboard) satisfies the first phrase weakly and the third not at all. The winning shape is an app that *takes an action or seals a decision* using connected context, with evidence the judge can see.

### 1.2 Dates and timing (Official Rules §1, verbatim values)

| Milestone | Official value |
|---|---|
| Registration Period | Tue 27 Oct 2026, 9:00 am PT → Tue 22 Dec 2026, 12:00 pm PT |
| Submission Period | Tue 27 Oct 2026, 9:00 am PT → Tue 22 Dec 2026, 12:00 pm PT |
| Judging Period | Tue 5 Jan 2027, 1:00 pm PT → Wed 3 Feb 2027, 5:00 pm PT |
| Winners Announced | On or around Mon 15 Feb 2027, 9:00 am PT |

### 1.3 Sponsor and administrator (§2)

Sponsor: **Atlassian Pty Ltd**, Level 6, 341 George Street, Sydney, NSW 2000, Australia. Administrator: **Devpost, Inc.**, 222 Broadway, Floor 19, New York, NY 10038.

### 1.4 Eligibility (§3, extracted precisely)

**Open to:** individuals who are at least the age of majority where they reside at entry; teams of such individuals; and organizations (corporations, nonprofits, LLCs, partnerships, other legal entities) organized/incorporated at entry. An Eligible Individual may join more than one Team or Organization and may also enter individually. A Team/Organization must appoint one **Representative** who meets the eligibility requirements.

**Not open to:** residents of (or organizations domiciled in) a country/state/province/territory where US or local law prohibits participation or prize receipt — explicitly including **Brazil, Quebec, Russia, Belarus, Crimea, Cuba, Iran, North Korea, Syria, Sudan, Myanmar**, and any other country designated by the US Treasury OFAC. Also excluded: persons on Commerce Department Denied Persons/Entity/Unverified lists or Treasury SDN/Consolidated Sanctions lists; Promotion Entities (including Sponsor and Administrator); their employees, representatives, agents, and immediate family or household members; any Judge or the company/individual employing a Judge; parent companies, subsidiaries and affiliates of excluded organizations; and anyone whose participation creates a real or apparent conflict of interest in the Sponsor's/Administrator's sole discretion.

Definitions that matter: **immediate family** = spouse, children/stepchildren, parents/stepparents, siblings/stepsiblings; **household** = anyone sharing the residence ≥3 months/year; **agent** = a person/organization acting on behalf of and at the direction of a Promotion Entity under a contractual or similar relationship; **affiliate** = common control/common majority or controlling owner/common management, or substantial ownership either way.

**Team size:** no numerical limit is stated anywhere in the rules. Solo and team entries are both explicitly permitted (confirmed by Atlassian's LarsKlint in the official announcement thread: "You can build solo or in a team").

### 1.5 Project definition (§4 — verbatim operative language)

> "Entrants must build an app using Atlassian's Forge platform and integrate with at least one Atlassian product or platform capability (Jira, Confluence, Jira Service Management, Bitbucket, Teamwork Graph, Rovo) (each, a 'Project')"

**Categories** (three, exact wording):
- **Apps for Software Teams** — "Give dev teams the context to ship with confidence. Think smarter code reviews, deployment awareness, issue triage that actually understands what matters."
- **Apps for Business Teams** — "Give business teams the context to act decisively. Help colleagues in marketing, sales, HR, finance, support, or legal move faster with the right information in front of them."
- **Apps for Specialized Industries** — "Give experts in healthcare, finance, manufacturing, automotive, or other fields the context to do their best work. Turn insider knowledge into solutions built for your world."

The Sponsor and Administrator reserve the right to reassign a Project from one Category or Bonus Prize to another.

**Bonus prizes** (§4, verbatim technical gates):
- **Best Agents – Rovo/Assignable agents** — a Forge app including the `rovo:agent` module, the `rovo:agentConnector` module, or apps with reusable `rovo:skill` and `rovo:action` modules that other agents can invoke as tools.
- **Best app with Atlassian MCP** — a Forge app that exposes tools via the Atlassian MCP server using the `rovo:mcp` module. "These can also be combined with open-source skill.md files which users can add to their third party agents."
- **Best apps with Teamwork Graph integration** — connects data into the graph and/or consumes data from the Teamwork Graph API.
- **Best Marketplace published app** — published to the Marketplace or submitted for listing; provide either the listing link or the Marketplace review ticket link.

**Functionality clause:** "The Project must be capable of being successfully installed in a judge's test environment via an installation link, it must run consistently on the platform for which it is intended, and it must function as depicted in the video and/or expressed in the text description." This is the single most dangerous clause in the rules because it converts a demo-only app into a disqualification risk.

**New & Existing clause:** projects must be newly created and not published before the Submission Period, OR if pre-existing, updated/rebuilt on Forge after the Submission Period started, with a Forge manifest and at least one Forge module.

**Third-party integrations:** the entrant must be authorized to use any third-party SDKs/APIs/data under their terms.

### 1.6 Submission requirements (§4, extracted in full)

1. A Project built with required tools meeting §4.
2. A demonstration video that:
   - "should be less than five (5) minutes. Judges are not required to watch beyond five minutes";
   - "should include footage that shows the Project functioning on the device for which it was built";
   - "must be uploaded to and made publicly visible on YouTube", link on the form;
   - "must not include third party trademarks, or copyrighted music or other material unless the Entrant has permission".
3. Original, solely owned work that violates no IP rights.
4. An **installation link** for judges and review team, created per "Start sharing your app".
5. **All necessary instructions** to get the app working in a judge's environment; "Detailed instructions must be provided for all configuration steps that must be taken, and any integrations that must be installed and configured."
6. A text description of features and functionality.
7. An explanation of how the project meets the main technology requirement.
8. Category + Bonus selection, with applicable bonus write-ups.

**Multiple submissions:** allowed, but "each Submission must be unique and substantially different from each of the Entrant's other Submissions, as determined by the Sponsor and Devpost in their sole discretion."

**Language:** all materials in English, or English translation supplied for video, text description, testing instructions and all other materials.

**Intellectual property:** entrant may contract third parties for technical assistance provided components remain solely the entrant's work product; open-source use allowed if licensed and the submission "creates software that enhances and builds upon the features and functionality included in the underlying open source product."

**Financial/preferential support:** a Project must not have been developed or derived from one developed with financial or preferential support from Sponsor/Administrator (funding, investment, contract, commercial license) prior to end of the Submission Period.

"Submissions that meet all of the requirements in this Section will be considered 'Eligible Submissions.'"

### 1.7 Judging mechanics (§6 — the part most competitors miss)

**Two stages.** Stage One is **pass/fail viability**: "the Project reasonably fits the theme and reasonably applies the required APIs/SDKs featured in the Hackathon." A submission that is thematically off or that only superficially touches a Forge module can fail here before any criterion is scored.

Stage Two applies the five criteria, **equally weighted**, verbatim:

- **Technological Implementation** — "Does the app feel like a genuine, working, non-trivial implementation when tested, not just a shallow wrapper or a single hardcoded demo path?"
- **Design** — "Does the project deliver a complete, coherent product experience — not just a technical proof of concept?"
- **Potential Impact** — "Does the project make a credible, specific case for solving a real problem for a real audience — and does the solution actually address that problem based on what's demonstrated?"
- **Innovation/Idea** — "How creative and novel is the concept and does the project differ from existing concepts?"
- **Presentation** — "Does the video clearly demonstrate the project working end-to-end? Does the pitch communicate what problem is solved, who it's for, and why it matters? Is the overall presentation easy to follow?"

**Tie-breaking order is explicit and strategically decisive:** the tied submission with the highest score in the **first applicable criterion listed above** wins; if still tied, repeat with the next criterion; if tied on all, the judges vote. The first criterion is **Technological Implementation**. In any close contest, depth of real implementation outranks design polish, impact story, novelty, and video quality — in that order. This is the empirical reason to invest in proper auth, error handling, state, and multiple modules before investing in visual finish.

### 1.8 Prize table and multiple-prize rules (§8)

| Placement | Cash | Quantity | Extras |
|---|---|---|---|
| 1st | $15,000 | 3 (1 per Category) | 2 tickets per winning team to Team 2027 (AMER), travel not included; Atlassian blog recognition; signed limited-edition Atlassian Williams Racing swag |
| 2nd | $8,000 | 3 (1 per Category) | Blog winner-announcement feature |
| 3rd | $5,000 | 3 (1 per Category) | Blog winner-announcement feature |
| 4 bonuses × 6 winners | $1,500 each | 24 total | — |
| Participation | Swag pack | 300 | First-come, first-served to eligible submitters, max 4 per Submission |

Multiple-prize rules: **the same Submission can win up to one Grand Prize and one Bonus Prize**; the same Entrant may submit multiple unique Submissions; the same Entrant can win only one Participation Prize. Prize verification requires identity/qualification/role affidavits; forms due within 10 business days; delivery within 60 days of completed forms; winners bear fees, taxes, W-9/W-8BEN as applicable. Sponsor may substitute equivalent or greater value prizes.

### 1.9 IP, publicity, disputes (§§7, 10, 13)

Entrants retain IP; Sponsor gets a fully paid non-exclusive license to use submissions for judging, plus the right to promote the submission and use contributors' name, likeness, voice and image for three years after the Hackathon Period. Entrants consent to display and promotional use of personal information worldwide without further payment or review right. Disputes: individual binding arbitration under AAA rules, Federal Arbitration Act, governed by New York law, no class action, punitive/incidental/consequential damages waived. Official Rules prevail over all other Hackathon materials; rules may be amended; ambiguity must be raised by written clarification request before the deadline.

### 1.10 Forge LLM note (official overview, verbatim)

> "Using Forge LLMs is completely optional, and you do not need them to enter or win. Forge LLMs are not turned on by default when you install the Forge CLI, and you are only charged if your app's code calls the Forge LLM APIs. Codegeist does not provide credits for Forge LLM usage. Many AI-powered use cases can be built with Rovo instead."

Directly confirmed by Atlassian's Adam Moore on 11 Nov 2026: judges' demo sites include Rovo and "Forge LLM will work as well." Attribution of LLM cost during judging remains unanswered in the thread — **[UNCERTAIN]**: a follow-up question about cheaper Claude models was posted 16 Nov 2026 with no staff reply at research time. Design implication: prefer Rovo for reasoning; use Forge LLM only where a deterministic cheap call is essential and budget it.

---

## 2. Complete technical reference: Forge / Rovo / MCP / Teamwork Graph

### 2.1 The module landscape (as of Oct–Nov 2026 docs)

The Forge manifest module index lists product families (Jira, JSM, Confluence, Bitbucket, Compass, Dashboard, Global, Automation), **Rovo modules** (`rovo:agent`, `rovo:skill` [Preview], `rovo:agentConnector`, `rovo:mcp` [Preview], `action`), and **Teamwork Graph modules** (`graph:connector`, `graph:smartLink`, Connect module equivalents). All five bonus categories map onto Rovo/TWG/MCP modules plus Marketplace listing.

### 2.2 `rovo:agent` (docs last updated 2 Oct 2026)

An app-based Agent is a configurable AI teammate inside Jira/Confluence workflows, defined by a prompt plus optional actions and skills.

**Manifest properties:** `key` (required, regex `^[a-zA-Z0-9_-]+$`); `name` (required, ≤30 chars); `description`; `icon` (resource path or absolute URL); `prompt` (required — string or relative path to a resource; resource form needs Forge CLI ≥10.6.0); `conversationStarters[]`; `actions[]` (action keys); `skills[]` (rovo:skill keys, Preview); `followUpPrompt`.

**Interaction surfaces:** Rovo Chat side panel in Jira and Confluence; `/ai` toolbar in Confluence editor and Jira issue editor; **Automation rules** (agent invoked asynchronously on app events/schedules, response passed to later steps via smart values); programmatic conversation start via Forge bridge `rovo` API.

**Hard constraints:** app-based Agents see only data in the workspace where the app is installed; cross-app data requires multiple-app compatibility configuration. Atlassian performs safety screening and may block deployment or suspend Rovo API use. Compliance with the Atlassian Acceptable Use Policy (including "Artificial intelligence offerings and features") is mandatory. **`rovo:agent` has no work-item-assignment property** — assignment is documented only for `rovo:agentConnector` (community confirmation, 18 Nov 2026). Bonus eligibility does *not* require assignability: the rules accept `rovo:agent`, `rovo:agentConnector`, **or** reusable `rovo:skill` + `rovo:action`.

**Prompt-design guidance from the docs** (this is directly usable, per the prompt-engineering skill): keep the prompt to role, tone, boundaries and high-level behaviour; move task-specific multi-step procedures into `rovo:skill`; move executable operations into `action`; separate jobs with `---` delimiters and a job title; explicitly define when actions are invoked with numbered steps; define output format (the docs' own example uses emoji severity markers). Long inline prompts are a leading cause of manifest-size problems — use prompt resources.

### 2.3 `rovo:agentConnector` (docs last updated 9 Oct 2026)

Integrates a **remote** A2A 1.0 agent hosted on external infrastructure into Jira. Users can assign work items to it, @mention it, and chat with it.

**Required shape:** `productContexts` (only `jira` supported); `protocols.agent2Agent.version` = `1.0`; `jsonRpcTransport.endpoint` (key of an `endpoint` module) and optional `streaming` boolean; `remotes[].baseUrl`; `permissions.scopes` must include `read:jira-work`. Communication is JSON-RPC 2.0; streaming uses A2A 1.0 JSON-RPC with SSE.

**Timeouts:** sync 55 s; SSE streaming 900 s (15 min); chat trigger up to 30 min; work-item trigger up to 60 min. Jira reconnects automatically on streaming timeouts.

**System-user side effect:** adding a connector makes the app's system user no longer mentionable @-mention; the connector user becomes the mentionable identity. CLI ≥13.3 warns and requires approval at deploy. Non-production invocations fail with "I couldn't finish working because of a technical problem on my end" if the triggering user isn't an **app contributor** — fix by adding them as contributor. A2A streaming responses may use GitHub `<details>` blocks (not `<details open>`) to collapse tool calls. Sample: `github.com/ibuchanan/explore-jira-agent-assignment`.

**Strategic read:** the connector is the ONLY route to true assignability but demands external hosting plus A2A — a large new failure domain. For a Codegeist build, prefer `rovo:agent` + skills/actions for the Agents bonus; adopt a connector only if the whole concept is "assign work to an AI teammate" and you can host reliably.

### 2.4 `rovo:skill` — **[PREVIEW]** (docs last updated 29 Oct 2026)

Packages reusable instructions as a `SKILL.md` file plus optional supporting references and `action` dependencies from the same app. Preview is "fully supported" but subject to shorter deprecation windows; deployable to development, staging and production during Preview.

**Manifest:** `key`; `source.dir` (relative path to directory containing `SKILL.md`, unique); optional `dependencies.tools[]` (action keys from the same app; duplicates not allowed).

**SKILL.md:** YAML frontmatter then Markdown. Supported frontmatter: `name` (1–64 chars, lowercase letters/numbers/single hyphens, must match directory name, no leading/trailing hyphen), `description` (1–1024 chars, **use ≥50 chars for reliable discovery**), `compatibility`, `metadata`, `license`, `allowed-tools` (space-separated keys; must include every dependency action). Body ≤500 lines (CLI warns above); directory ≤100 MB uncompressed; **no executable scripts** in Preview; no skill-to-skill dependencies; **explicit invocation by name is not supported in Preview** — the Agent selects by description, so the description is effectively the routing logic. Reference app: `bitbucket.org/atlassian/forge-rovo-skills`.

**Prompt-engineering takeaway:** the `description` field is a semantic router. Write it as "Retrieve and summarize X when the user needs Y" with ≥50 characters, not as a label. This is the single highest-leverage prompt-craft decision in a skill-based build.

### 2.5 `action` (docs last updated 3 Aug 2026)

A Forge function (or Forge Remote endpoint) that a Rovo Agent can invoke.

**Manifest:** `key`; `name`; `function` **or** `endpoint`; `actionVerb` ∈ {`GET`, `CREATE`, `UPDATE`, `DELETE`, `TRIGGER`}; `description` (required — the LLM reads this to decide when to invoke); `inputs` object where each input has `title`, `type` (string/integer/number/boolean), `required`, `description`.

**Critical restrictions:**
- Agents invoked by Automation rules **will not** invoke actions with verb CREATE, UPDATE, DELETE or TRIGGER. Design read-only paths for automation-triggered flows.
- 5 MB data ceiling from the dependency limit.
- `payload` includes LLM-extracted `inputs` plus a deterministic `context` (cloudId, moduleKey, and product identifiers such as issueKey/contentId; `context.accountId`). **Never use inputs for authorization — use `context.accountId`.** Inputs are subject to hallucination; the docs explicitly recommend regex-validating an issue key and falling back to context.
- Return any string or JSON object; the Agent transforms it into natural language.

**MCP bridge:** any action can be exposed as a tool by listing its key in a `rovo:mcp` module's `tools`.

### 2.6 `rovo:mcp` — **[PREVIEW]** (docs last updated 29 Oct 2026)

Exposes actions as MCP tools to custom agents in Rovo Studio and, in Preview, to third-party MCP clients.

**Manifest:** at most **one** `rovo:mcp` per app; `key`; `name` (≤30 chars); `tools[]` — action keys, max 50 actions, each key <64 chars.

**External client access:** disabled by default. A site or org admin enables tools under **Apps > Sites > <site> > Connected apps**, per app installation. Endpoint: `https://mcp.atlassian.com/forge/<appId>` where `<appId>` is the UUID after `ari:cloud:ecosystem::app/`. Client connection opens an **OAuth 2.1** consent screen; tools are subject to the invoking user's own site permissions. Data access remains limited to the workspace where the app is installed; cross-product access needs multiple-app compatibility.

**Constraint for this contest:** a question on the Developer Community asks whether Teamwork Graph data may be returned through `rovo:mcp` to an external client; it is **unanswered at research time [UNCERTAIN]**. The conservative design (adopted by the community participants) is to expose only the app's own stored/derived data through MCP and keep TWG reads inside the in-product experience. Also note the official docs' Runs on Atlassian recommendation for TWG apps: policies will ensure TWG data is not egressed from the Atlassian platform.

### 2.7 Teamwork Graph — **[PREVIEW]** (API entered Preview 15 Oct 2026)

**Status:** Preview, same support level as GA; schemas/fields/behaviour may change with ≥1 month deprecation notice via the TWG changelog. Breaking changes are announced there — check it again immediately before submission.

**Query model.** New apps use **(a) curated queries** — typed GraphQL root fields maintained by Atlassian, no registration, Relay pagination (`first`/`after`), `first` capped at 25 and defaulting to 25 — or **(b) persisted Cypher queries** registered in advance to obtain a `queryKey`, executed at runtime through `customQuery(queryKey, queryParams, first)`. **Raw `cypherQuery` is unavailable to new apps.** Curated queries return typed hydrated objects; broad fields return a union, so select `__typename` and use inline fragments.

**Endpoint and auth.** `POST https://<site>.atlassian.net/gateway/api/graphql/twg`. Backend: `api.asUser().requestTeamworkGraph(query, variables, ...)`. Frontend (since 6 Aug 2026 EAP): `requestTeamworkGraph()` from `@forge/bridge` — **always runs as the current user**, and apps cannot call TWG as the app. Results are permission-filtered for that user; two users can legitimately get different rows.

**Scopes.** Fine-grained per object type: `read:graph:user:atlassian`, `read:graph:team:atlassian`, `read:graph:issue:jira`, `read:graph:page:confluence`, etc. Broad `read:graph:jira` / `read:graph:confluence` are deprecated. Declare a scope for **every object type read, including intermediate hops**. Installing apps with graph scopes **requires organization administrator permissions**. A missing/disabled scope produces **no error** — queries succeed but omit unreadable data, which can yield empty results; allow ~1 minute for scope propagation.

**Curated query catalog (25 fields, verbatim names):** `atlassianUserAssignedJiraWorkItems`, `atlassianUserPullRequests`, `atlassianUserGoalsAndProjects`, `atlassianUserInTeams`, `atlassianTeamMembers`, `spacesByAtlassianTeam`, `atlassianTeamsBySpace`, `atlassianUserReportedJiraWorkItems`, `jiraSpaceWorkItems`, `atlassianGoalUpdates`, `jiraWorkItemGoals`, `jiraWorkItemComments`, `atlassianUserLinkedLoomVideos`, `atlassianUserCreatedLoomVideos`, `confluencePageLinkedConfluencePages`, `confluencePageContributors`, `confluencePageCreator`, `confluencePageOwners`, `jiraWorkItemLinkedExternalDesigns`, `jiraWorkItemLinkedExternalDeployments`, `jiraWorkItemLinkedExternalPullRequests`, `atlassianUserRecentlyViewed`, `atlassianUserLinkedExternalCalendarEvents`, `atlassianUserLinkedLoomMeetings`, `atlassianUserWorkQuery`. All accept `first`/`after`; `since`/`window` use ISO-8601 durations (e.g. `P7D`, `PT12H`); `jiraWorkItemComments` defaults to `P30D`. Discover the live catalog by introspection or `GET https://<site>.atlassian.net/gateway/api/graphql/twg/schema` — the docs explicitly say prefer this over the static table.

**Persisted Cypher.** Register via the TWG Labs Query Builder at `teamwork-graph.atlassian.com/query-builder` while logged in as an app contributor (community report: an API token did not work for registration), or via REST; store the returned `queryKey`; allow ~1 minute propagation; register at setup, not per request. ARIs look like `ari:cloud:identity::user/712020:5fb4febcfacfd60076a1c699`.

**Connectors (ingestion side).** `graph:connector` module with `objectTypes`, `capabilities` (`replicatesPermissions`, `syncFidelity: append`, `supportsIncrementalSync`), `datasource.formConfiguration` (`validateConnection` must be read-only/idempotent/inexpensive; `onConnectionChange` handles CREATED/UPDATED/DELETED), declared external `fetch` permissions. SDK: `@forge/teamwork-graph` ≥5.3.1 for typed responses and reason codes; `graph.setObjects()`, `graph.getObjectByExternalId()`, keyed by `connectionId`; secrets in `@forge/kvs`. Apps using TWG modules must be installed into **Jira**; an org admin configures the connection in Atlassian Administration > Connected apps. Important architectural rule from the docs: **an app can either call the TWG API or provide a custom connector, not both** — this directly constrains "connect data in and consume data out" designs. **[UNCERTAIN]** Whether a single submission can legitimately claim the TWG bonus via a connector while also needing consumption in another app version; the bonus wording uses "and/or", so a connector-only entry clearly qualifies.

**Reported failure modes (community, primary statements):** "App not allowlisted" text still appears in older docs, but a participant reported **no allowlisting required in October 2026**; scope changes are a major version requiring `forge install --upgrade`; rate limiting around 128 calls in 20 seconds followed by ~4 calls/second can return **zero rows indistinguishable from no data**; counts can be short while `hasNextPage` remains true; `atlassianUserInTeams` has produced 20 edges with all nodes null and "teamsV2 status code is: 403" on a Codegeist demo site; `confluencePageOwners` has produced a null user node with a GraphQL non-null violation. Graceful degradation is not optional.

### 2.8 Forge distribution / "Start sharing your app" (docs updated 30 Oct 2026)

Distribution statuses: **Not sharing** (contributors only, via CLI); **Sharing within organization** (anyone with link belonging to any org the app owner belongs to); **Sharing** (anyone with link). Installing users must be admins of the target site.

Procedure: deploy to **production** environment; developer console → app → Distribution → Edit → choose Sharing within organization or Sharing → choose which Atlassian apps users may install onto → copy installation link. Choosing both Jira and Confluence means the user must install on both. Licensed apps and apps submitted for listing **cannot** be shared by link — make a separate unlicensed copy for judge testing.

**Judge-specific clarification (decisive):** Adam Moore (Atlassian, 11 Nov 2026): *"Yes judges will be using the same demo sites which include Rovo. Forge LLM will work as well. The installation link is site agnostic. Judges will use that to install into their own test sites so you don't need to worry about expiry."* **[UNCERTAIN]** He did not explicitly state whether judges are site admins (a 8 Nov thread asked this and is unanswered); design instructions must assume admin because installation itself requires it.

### 2.9 Demo development site (docs updated 14 Aug 2026)

`forge site provision` gives one site per developer, active **90 days**, with realistic seeded data and **enterprise editions of Jira, Confluence, Jira Service Management, and Rovo** (the Codegeist resources page adds Studio). Install with `forge install --demo-site` (`-d`); cannot combine with `--site`. Ctrl+C during provisioning is safe — it continues in the background. Community reports a CLI 14.2.0 quirk where provision printed "Status: FAILED" although the site existed; re-running the command displayed the URL. Codegeist's resources page requires you to verify Jira issue creation, Confluence page creation at `/wiki`, and Rovo Chat availability. **Free developer sites frequently have no Rovo Chat/Agents** — do not test Rovo features there; use the provisioned demo site.

### 2.10 Forge LLM limits (useful if you ignore the Rovo-first advice)

Per installation: 100 requests/minute, 500,000 tokens/minute, 5-minute inference timeout (with Async Events API timeout ≥5 min). Context windows: Haiku 200K in / 64K out; Sonnet and Opus 1M in / 128K out. No free Codegeist credits; charges accrue only when code calls the LLM APIs.

### 2.11 Marketplace listing (for the fourth bonus)

Enable sharing first; publish the developer space; Atlassian "aim to provide a decision within one week" but actual times vary with volume. Be ready to justify **every API scope** and **every remote hostname/IP, what data is sent and why**. Privacy and Security tab, GDPR compliance, End User Terms and DPA expected; production paid-app installations are billed, so test in development/staging. Bitbucket Forge apps use informational listings and can still be distributed via console after listing. **Deadline implication:** a one-week target is not a guarantee — submit for listing by early December at the latest, or rely on the "submitted for listing + review ticket link" path well before 22 December.

---

## 3. Derived high-value problem classes (from the challenge thesis, not invented)

Each problem class below is derived from the exact language of the 2026 challenge and the stated category descriptions. For each: the problem, the context available, the decision/action, why a shallow wrapper fails, and what "shipping with confidence" looks like observably.

### 3.1 Software Teams

**A. Decision-conflict detection at assignment time ("ContextGuard" pattern).**
*Problem:* An engineer is assigned a work item that contradicts a decision already recorded elsewhere — the team has already chosen an approach, deprecated a library, or accepted a risk — and re-litigates it in comments. *Context available:* TWG relationships from work items to goals, Confluence pages, comments, pull requests, deployments and people; curated queries such as `jiraWorkItemComments`, `jiraWorkItemLinkedExternalPullRequests`, `confluencePageLinkedConfluencePages`, `atlassianUserWorkQuery`. *Action:* on assignment or on demand, run a `rovo:agent` whose `rovo:action`s fetch the item, related decisions, and linked artifacts; a `rovo:skill` encodes the conflict-check procedure; post a comment citing each decision ARI/URL. *Why a wrapper fails:* a wrapper that just summarises the ticket fails Technological Implementation (no multi-hop traversal, no state, no auth-aware handling) and Impact (no decision actually changes). *Confidence observable:* the item is blocked or re-scoped before code is written; the comment cites evidence; a judge can change a decision and re-run to see a different answer.

**B. Release sign-off with a sealed evidence record ("Fair Copy" pattern).**
*Problem:* A release is signed off from a spreadsheet of pass/fail cells while requirements and defects keep changing; by the time the release ships, "passed" no longer means passed. *Context:* Jira issues and comments, Confluence pages, TWG links between them. *Action:* generate a brief for the named signer, carry conditions forward into the next release, and create a sealed record page that detects post-seal edits and can restore. *Why a wrapper fails:* a static summary has no seal/integrity mechanism and no cross-release state. *Confidence observable:* after an edit, the page reports "Seal broken", names the exact cell, and restores in one click — a demonstration that works on data variation, not a seeded string.

**C. Test-weakening gate ("Proof of Done" pattern).**
*Problem:* A ticket moves to Done, CI is green, and later the checkout breaks because the PR removed or weakened the test that would have caught it. *Context:* Jira workflow state, Bitbucket PR and diff, linked issues. *Action:* workflow validator / merge check that blocks Done when the linked PR reduces test coverage. *Why a wrapper fails:* requires real cross-product data and a deterministic rule, not a summarizer. *Confidence observable:* the same ticket is blocked, then passes after the test is restored. *Build risk:* Jira site scopes and Bitbucket workspace scopes cannot coexist in one Forge app — plan two install links and say so in JUDGES.md. **[UNCERTAIN]** whether judges will install both; minimise or simulate one side.

**D. Decision archaeology ("why is this the way it is?").**
*Problem:* A new team member cannot reconstruct why an architectural choice was made; the decision lives in a Confluence page, the work item, and a PR description that are not linked. *Context:* `confluencePageLinkedConfluencePages`, `jiraWorkItemGoals`, `atlassianUserPullRequests`, persisted traversals. *Action:* an Agent answers with a cited timeline and named owners. *Why a wrapper fails:* needs traversal plus citation plus permission-filtered results.

**E. Incident correlation and blast radius.**
*Problem:* During an incident, the responder lacks the map from service to owner to recent change to affected goal. *Context:* JSM/Opsgenie teams, Compass components, TWG goals/outcomes, linked deployments. *Action:* produce a one-screen blast-radius brief with owners and evidence. *Why a wrapper fails:* high module count makes reliability the actual challenge; treat as a stretch goal only after a stable core.

### 3.2 Business Teams

**F. Support-answer decay ("Golden Set" pattern).**
*Problem:* A support organisation keeps resolved answers that cite a help article; when the article is edited, the answers silently become wrong. *Context:* JSM requests and comments, Confluence article versions and contributors. *Action:* tie each "golden" answer to the article version it relied on; on article edit, list exactly which answers are now suspect, with a re-test path. *Why a wrapper fails:* needs version-aware state, deterministic diff, and an action the user takes. *Confidence observable:* the outdated count changes by one after a documented edit — measurable in under 30 seconds.

**G. Repeated-decision memory for marketing/sales/legal.**
*Problem:* A team re-decides the same campaign, pricing exception, or contract clause because the prior decision and its rationale are unfindable. *Context:* goals, projects, teams, decisions in Confluence, linked work items. *Action:* before a new request is created, surface the closest prior decision and its owner with citations; let the user record that this request follows it. *Why a wrapper fails:* the value is in the follow-link and the reuse count, not the summary.

**H. Onboarding context companion.**
*Problem:* A new starter needs the right pages, teams, and work. *Context:* `atlassianUserInTeams`, `spacesByAtlassianTeam`, `atlassianUserAssignedJiraWorkItems`. *Action:* an onboarding Agent that answers with links. *Caution:* Atlassian ships a Teamwork Graph-powered Onboarding Assistant example app, so innovation scoring will be weak — use only as a fallback or as secondary surface.

### 3.3 Specialized Industries

**I. Compliance evidence vault with agent tools.**
*Problem:* In a regulated domain, a control is "evidenced" by a document whose later edits invalidate the evidence; auditors need a signed trail. *Context:* Confluence governance records in Forge SQL/KVS, work items, decisions. *Action:* seal evidence, detect changes, expose a narrow read-only MCP tool set so a customer's own agent can query the vault. *Why a wrapper fails:* needs integrity checks, permission-aware retrieval, and a defensible audit story. *Bonus fit:* MCP + potentially Marketplace. *Timing risk:* Marketplace review is not guaranteed within a week.

**J. Domain-specific triage with insider rules (healthcare/finance/manufacturing/automotive).**
*Problem:* A domain expert's checklist (e.g., which fields must be present before a regulated change is approved) is tribal knowledge; generic triage misses it. *Context:* Jira fields and workflow, Confluence standards, linked decisions. *Action:* encode the checklist as a `rovo:skill` backed by read-only `rovo:action`s; produce a pass/fail with reasons and a link to the standard. *Why a wrapper fails:* the differentiated logic is the domain rule set — judges will probe it, so it must be hand-authored and explainable. This is the cleanest way to satisfy Innovation and Potential Impact simultaneously without a hard cross-product build.

---

## 4. Recommended architecture that maximises all five criteria and legitimately claims multiple bonuses

### 4.1 The scoring optimum

Because all five criteria have equal weight and ties break on Technological Implementation first, the optimal build is **deep in one narrow flow, broad enough to show real integration, and honest about degradation**. The scorer output in Section 4.4 ranks two concepts first at 96%; both share the same architecture:

- **Product surface:** one native Jira or Confluence panel (UI Kit for a native feel, Custom UI only if you need a rich canvas). One input, one output, one visible state change.
- **Reasoning:** one `rovo:agent` with 3–5 purpose-built `rovo:action`s (mix of `GET` and one `CREATE`/`UPDATE` that runs only in chat, never via Automation).
- **Reusable logic:** one `rovo:skill` with a ≥50-character semantic `description` encoding the multi-step procedure; the Agent's own prompt stays short and role-only.
- **Context:** Teamwork Graph via **curated queries** first (no registration, typed, stable). Use `api.asUser().requestTeamworkGraph()` in the resolver; declare every object-type scope; degrade silently and explicitly when data is missing. Add a persisted Cypher query only if a curated field genuinely cannot express the traversal.
- **Agent surface bonus:** already claimed by the agent + skill + action combination.
- **TWG bonus:** already claimed by consuming the TWG API. (Do not also add a `graph:connector` in the same app — docs say an app cannot both call the API and provide a connector. Claim "and/or" with consumption alone; optionally put ingestion in a second unique submission if you want a second entry.)
- **MCP bonus (if time):** add one `rovo:mcp` module exposing 3–5 of the same actions as tools, plus an open-source `SKILL.md` users can drop into third-party agents. This is cheap *once the actions exist*, and the rules explicitly bless the skill.md combination. Keep TWG-derived data out of externally exposed tools until the unanswered question is resolved.
- **Marketplace bonus (only if started early):** submit for listing and capture the review ticket link. Do not let Marketplace work displace the core demo.

This single architecture demonstrably exercises **three integrations** (Agents, TWG, MCP) without diluting the product, because each is a different exposure of the same small set of actions. **Correction 27 Nov:** Official Rules §8 allows a submission to win at most **one** bonus prize, so only one bonus may be selected in the Devpost form (recommended: TWG). The fourth (Marketplace) is out of scope. See `AUDIT-2026-11-27.md`.

### 4.2 Minimum viable depth checklist (Technological Implementation, Stage One and Stage Two)

- ≥2 real Forge modules beyond a single panel: e.g. `rovo:agent` + `action` + `rovo:skill` + `rovo:mcp` + UI module.
- Real authenticated REST/GraphQL calls with `asUser()`, not fabricated JSON.
- Persisted state (KVS or Custom Entity Store) so a second run behaves differently from the first.
- Multi-step flow with at least one write action that changes something visible.
- Deterministic handling of: missing scope, empty graph result, rate-limit, Rovo unavailable, non-admin user, and a user without permission to the referenced object.
- No path that works *only* with seeded data. Seed data accelerates the demo; it must not be the only input the code can parse.
- Unit tests for the pure transform/decision logic; resolver tests for the action handlers; a documented 3× manual end-to-end walkthrough.

### 4.3 Design, Impact, Innovation and Presentation mapping

| Criterion | What to build into the architecture |
|---|---|
| Design (20%) | One coherent panel: loading, empty, success, partial, and error states; a step counter for any multi-step sample loader; admin vs end-user view; native AtlasKit/UI Kit tokens; one-click sample data and one-click cleanup. |
| Impact (20%) | Named persona in the video and README ("the engineer who signs off release 2.4"), one observable metric in the demo (e.g. "11 of 12 passed → 8 actually valid"), and a before/after the judge can trigger. |
| Innovation (20%) | Emergent capability from combining modules: "assignment → graph evidence → cited decision → sealed action → same tool in my own agent via MCP." Not a summarizer. The novelty must survive the "isn't this just a search?" probe — the answer is the write/action and the evidence seal. |
| Presentation (20%) | <5-minute public YouTube video; problem ~30% / solution ~70%; end-to-end on realistic data; installation link + JUDGES.md + README so a judge who never watches can still evaluate. |

### 4.4 Idea scoring result (from `idea_scorer.py`, equal weights mirroring the official rubric)

Weights normalised to 0.20 per criterion. Scores are feasibility / impact / innovation / demoability / rubric_fit.

1. **ContextGuard — assignment conflict sentinel** — 96% (4/5/5/5/5). **WINNER.**
2. **Fair Copy — release sign-off evidence seal** — 96% (5/5/4/5/5). **CLOSE CALL:** top two within 10%.
3. Golden Set — support-answer decay detector — 92% (5/5/4/5/4).
4. Proof of Done — test-weakening gate — 84% (4/5/4/4/4).
5. Decision Archaeology Agent — 84% (4/4/4/4/5).
6. Incident blast-radius correlator — 72%; 7. Onboarding companion — 72%; 8. Compliance evidence vault — 72%.

The tie-break rule from the skill (choose the sharper story when scores are within 10%) and the official judge tie-break rule (Technological Implementation first) point in the same direction for a solo/small team: **choose Fair Copy if you want maximum install reliability and independent validation already exists; choose ContextGuard if you can execute the multi-hop graph + cited-action path genuinely.** For a team with a strong backend developer, ContextGuard has the higher ceiling on Innovation; for a solo builder under a hard deadline, Fair Copy's 5/5 feasibility is the rational pick. Both use the architecture in §4.1.

---

## 5. Judge-experience design

### 5.1 Installation path (must survive a fresh site)

1. Deploy the judge-facing build to the **production** environment with a free/unlicensed manifest.
2. Developer console → Distribution → **Sharing** (not "Sharing within organization" — judges are outside your org).
3. Select the Atlassian apps you actually support; if you select both Jira and Confluence, state in JUDGES.md that both must be installed.
4. Copy the installation link; the link is site-agnostic (Adam Moore).
5. Assume the judge is a **site admin**; list every requested scope in plain language with a one-line justification. Broad permissions in a demo are acceptable only if explained — real peer feedback flagged unexplained "Manage Jira global settings / Delete pages / Create and update spaces" as a trust problem.
6. If using TWG scopes, state that an **org admin** performs the install; provide a fallback path if the judge cannot.

### 5.2 One-click sample data and a 10-minute test path

Peer install-test feedback from the Codegeist community (thread 103885, 13–18 Nov 2026) is the most practical judge-experience evidence available. Extracted lessons:

- Set expectations honestly: "about two minutes for install", "about a minute for sample data" — spinners without an ETA read as hangs.
- A visible **step counter** ("Step 2 of 4: creating requirements…") materially reduced uncertainty.
- Write precise confirmations ("8 answers updated"), not silent state returns.
- Do not put a graph-failure line on the most important screen; log the reason, retry once, and place a quiet note at the bottom. Judges read honest errors as bugs on the hero screen.
- Provide **Remove sample data** and state exactly what the sample creates (project, space, issue, comment).
- Name specific records the judge should look at ("GST-52") rather than describing them generically.
- Sort tables by number, not lexicographically (`GST-1, GST-10, GST-11…` was called out).
- Arrange guide steps in the order the state actually changes; peer testers found that asking a Rovo question *after* applying a change produced a stale answer.

Target path: **install (≈2 min) → one-click sample (≈1 min) → one trigger → one visible aha → one restoration/cleanup click ≈10 minutes total.**

### 5.3 JUDGES.md (write this before the final code freeze)

Sections: what the app does in one sentence; named persona; exact install steps with screenshots; every scope and why; sample-data contents and cleanup; the 8-step test path with expected values; Rovo/TWG/MCP prerequisites; "if X fails, you should see Y" fallback table; video link; bonus write-ups (one short paragraph each, quoted against the official bonus wording).

### 5.4 Video script skeleton (<5 minutes, write before the final code)

Using the `pitch-and-demo-playbook` five-part structure:

1. **Problem (~30%, ~60–75 s):** "I'm the engineer who signs off release 2.4. My sheet says 11 of 12 passed — but three of those passes no longer count." Name the persona, state the cost.
2. **Before-state:** show the stale sheet and the workaround; one sentence on why it fails.
3. **Trigger:** "I click *Generate sign-off brief*." Tell the judge exactly what to watch.
4. **Aha (<60 s in):** the app returns 8 valid passes, names the edited requirement and reopened defect, and cites the linked Confluence decision; or the seal breaks on a live edit and restores in one click. This is the single remembered moment.
5. **Close:** "The same decision checks are available as tools to my own agent" (MCP), plus one impact line ("this is the check every release signer currently does by hand"). End on an original sentence, not a slogan.

Record twice. Walk the live path five times looking for break points. If the live demo fails, say "For reliability, here is the recording of the same flow" and continue without breaking narrative.

### 5.5 Calendar-scaled execution plan (57-day event; "starting today" version)

The skill's `timeline_planner.py` covers 12–72-hour events and is inapplicable; this preserves its phase shape in days. As of 18 Nov 2026, ~34 days remain.

| Phase | Dates | Exit gate |
|---|---|---|
| Foundation / charter | 18–20 Nov | Idea locked; demo script drafted; demo site provisioned; repo + roles; installation link works end-to-end with one trivial output. |
| Core build | 21–27 Nov | Real modules called with real auth; the key decision/action runs; skeleton deadline met. |
| Enhance | 28 Nov – 4 Dec | Second surface, state, one-click sample, graceful degradation; **no** new feature after 4 Dec. |
| Test & refine | 5–9 Dec | Three clean end-to-end runs; one independent install-test swap; unit/resolver tests green; README drafted. |
| Demo & deck | 10–12 Dec | Video recorded twice; five-slide deck; JUDGES.md complete; bonus write-ups drafted. |
| Feature freeze / rehearsal | 13–15 Dec | Bug-fixes only; rehearsed pitch; fallback paths verified. |
| Code lock | 16–18 Dec | Production build frozen; installation link re-verified; video re-recorded only if code changed. |
| Submit early | 19–20 Dec | Full Devpost form, public YouTube link, category + bonuses, swag claim by early submission. |
| Buffer | 21–22 Dec | No changes; monitor form; answer clarification requests. |

The hackathon skill's rule holds in day units: the last four days are a separate project (demo, backup video, README, clean submission), not a feature window.

---

## 6. Full risk register with mitigations

| # | Risk | Evidence / source | Concrete mitigation |
|---|---|---|---|
| 1 | App fails Stage One viability (theme/API fit weak) | Official Rules §6 | Make the Teamwork Graph context and a Forge module functionally central, not decorative; state the theme fit in the first README paragraph. |
| 2 | Installation link fails in judge's environment | Rules §4 "Functionality" | Deploy to production, set **Sharing**, verify with an independent admin on a fresh site (community swap thread); document every config step. |
| 3 | Judges are not site admins / cannot install TWG scopes | Community thread 103763 unanswered **[UNCERTAIN]**; TWG docs require org admin | Assume admin in instructions; provide a non-admin read-only fallback page; keep the core flow demoable from a pre-installed judge-facing site. |
| 4 | Rovo missing on judge site | Resolved by Adam Moore: demo sites include Rovo | Still implement a visible "Rovo unavailable" state so a partially configured site does not show a blank screen. |
| 5 | TWG returns empty/partial results silently (missing scope, propagation, rate limit) | Official troubleshooting + community thread 103629 | Declare every hop's scope; wait ~1 min after grants; retry with backoff; paginate until `hasNextPage=false`; return a `notes` array explaining incompleteness; fall back to Jira/Confluence REST for owner data. |
| 6 | TWG known data-quality bugs (403 on teamsV2; null user nodes) | Community threads 103977, 103766 | Never make a null node fatal; select `__typename`; branch on concrete types; show "no data" rather than crashing. |
| 7 | Raw Cypher refused | Official docs: unavailable to new apps | Use curated queries; register persisted Cypher in the Query Builder while logged in as a contributor during setup. |
| 8 | Exposing TWG data through external MCP may be disallowed | Community question unanswered **[UNCERTAIN]**; Runs on Atlassian recommendation | Expose only app-owned/derived data through `rovo:mcp`; keep TWG reads in-product. |
| 9 | Video >5 min or private → automatic loss | Rules §4 | Edit to <4:45; publish publicly; verify playback in an incognito window before submitting. |
| 10 | Hardcoded demo-only path | Rules criterion 1 | Ensure the transform handles at least two different inputs; remove seeded-only branches. |
| 11 | Forge LLM cost during judging | No Codegeist credits; cost question unanswered **[UNCERTAIN]** | Rovo-first; if LLM used, cap calls, cache results, and set a personal budget before the judging window. |
| 12 | Preview modules deprecated or changed | `rovo:skill`, `rovo:mcp` and TWG are Preview (shorter deprecation windows, ≥1 month notice for TWG) | Re-read the Forge changelog and TWG changelog on 15–18 Dec; avoid magic strings by centralising module config. |
| 13 | Scope change invalidates installed version | Community: scope change = major version | Deploy new version and `forge install --upgrade` before re-testing the link; re-verify after every scope edit. |
| 14 | Multiple submissions deemed not substantially different | Rules §4 | If submitting twice, make the second a genuinely different problem/category, not a reskin. |
| 15 | IP / licence violation (third-party assets, open source) | Rules §4 & §7 | Original code, licensed assets only, no copyrighted music/trademarks in video; document OSS licences and your added value. |
| 16 | Marketplace bonus missed by deadline | Listing decision "within one week" target only | Submit for listing by early Dec; capture review-ticket link as the rules permit; never let this block the core submission. |
| 17 | Participation swag missed | First-come, 300 packs, max 4/submission | Submit an eligible draft well before 22 Dec; one Participation Prize per person. |
| 18 | Broken cross-product scope model (Jira + Bitbucket) | Community thread 103715 | Use two install links and document, or avoid the combination; do not promise one link for both. |
| 19 | Agent actions not invocable from Automation (CREATE/UPDATE/DELETE/TRIGGER) | `action` docs | Keep automation paths read-only (`GET` actions); reserve writes for chat-driven flows. |
| 20 | Agent authorisation hallucination | `action` docs: inputs are LLM-extracted | Read `context.accountId`, never trust input-supplied identity; regex-validate keys and fall back to `context`. |
| 21 | Manifest size bloat from long prompts | `rovo:agent` docs | Use prompt resources; move procedures into `rovo:skill`; keep `SKILL.md` body ≤500 lines. |
| 22 | Judge confusion from unclear sample state | Peer install-test notes | Step counters, explicit confirmations, "Remove sample data", named records, plausible timing estimates. |
| 23 | Disputes / eligibility surprises | Rules §§3, 13 | Check country eligibility against the OFAC list early; keep entry representative documented. |

---

## 7. Prioritised primary-source reading list and community clarification log

### 7.1 Primary-source reading order (read in this sequence)

1. `https://codegeist2026.devpost.com/rules` — the controlling document; re-read before submission.
2. `https://codegeist2026.devpost.com/` — challenge thesis, exact category and bonus wording, judging criteria.
3. `https://codegeist2026.devpost.com/resources` — dev-site setup, sample apps, workshop links, help channels.
4. Forge modules: `rovo-agent`, `rovo-agent-connector`, `rovo-skill`, `rovo-action`, `rovo-mcp` reference pages under `developer.atlassian.com/platform/forge/manifest-reference/modules/`.
5. Teamwork Graph: `what-is-teamwork-graph`, `ways-to-integrate`, `limitations-and-considerations`, `scopes`, `curated-queries`, `persisted-cypher-queries`, `call-the-teamwork-graph-api`, `build-a-teamwork-graph-connector`, `connector-requirements-and-best-practices`, `rate-limits`, `changelog`.
6. `distribute-your-apps/#start-sharing-your-app` and `provision-a-demo-development-site`.
7. `marketplace/listing-forge-apps` (bonus 4 only) and `forge/limits-llm` (if using Forge LLM).
8. Example repos: `bitbucket.org/atlassian/forge-rovo-skills`, `bitbucket.org/atlassian/forge-teamwork-graph-examples` (dashboards, onboarding assistant, Google Drive connector), `github.com/ibuchanan/explore-jira-agent-assignment`, `github.com/atlassian/forge-skills`.
9. Workshop repo from the Live Build Session: `bitbucket.org/atlassian/intermediate-forge-development-workshop/src/main/`.
10. `community.developer.atlassian.com/tag/codegeist-2026` — re-check weekly; the recording of the 17 Nov Live Build Session (Danny Thompson, Senior Developer Advocate; Adam Moore, Group PM Forge) is promised on the Atlassian Developer YouTube channel **[UNCERTAIN: not yet located at research time]**.

### 7.2 Community clarification log (primary statements only)

| Date | Source | Clarification |
|---|---|---|
| 28 Oct 2026 | LarsKlint (Atlassian), official announcement | Solo or team both allowed; $120k pool; tag questions #codegeist-2026. |
| 29 Oct–11 Nov 2026 | community threads 103526, 103668, 103575 | Free developer sites often lack Rovo Chat/Agents; use `forge site provision` demo site (enterprise Jira/Confluence/JSM/Rovo, 90 days, one per developer). A Premium trial is not a reliable substitute. |
| 2 Nov 2026 | Mihai_leanzero, thread 103629 | TWG practical failure catalogue: org-admin install; no allowlisting needed in Oct 2026 **[conflicts with stale docs — docs prevail on paper, community observation on practice]**; scope change = major version; raw Cypher refused; `asUser` only; ~128 calls/20 s then ~4/s; 25-row cap; silent scope omissions; `notes` array pattern. |
| 8 Nov 2026 | thread 103763 | Unanswered: are judges site admins, are Preview modules bonus-eligible, may TWG data flow through MCP to external clients. **[UNCERTAIN]** |
| 11 Nov 2026 | **AdamMoore (Atlassian), thread 103823** | "Yes judges will be using the same demo sites which include Rovo. Forge LLM will work as well. The installation link is site agnostic. Judges will use that to install into their own test sites so you don't need to worry about expiry." |
| 11 Nov 2026 | thread 103827 | Unanswered: TWG EAP/allowlist status for install-link apps on judge sites; Preview blocking production deploy/Marketplace. **[UNCERTAIN]** |
| 13–18 Nov 2026 | thread 103885 | Peer install-test swaps produced concrete judge-experience feedback (timings, step counters, error placement, permission justification, cleanup). Not authoritative rules — practice evidence only. |
| 17–18 Nov 2026 | thread 103995 | Community answer: work-item assignment is documented only for `rovo:agentConnector`; `rovo:agent` has no assignment property; **assignability is not required for the bonus**. |
| 17–18 Nov 2026 | threads 103977, 103766 | TWG `atlassianUserInTeams` 403/null nodes; `confluencePageOwners` null user node — degrade gracefully. |

**Explicit uncertainty register:** judge admin status; Preview modules' continued eligibility and deprecation timing; TWG data over external MCP; Forge LLM billing responsibility during judging; the Live Build Session recording URL; whether stale "App not allowlisted" guidance returns. Each is a monitoring item, not a blocker — every one is designed around in §6.

---

## 8. Final submission checklist

**Rules eligibility**
- [ ] Entrant and every team member meet age-of-majority and country eligibility; Representative designated.
- [ ] Project is a Forge app with a manifest and ≥1 Forge module, integrating ≥1 of Jira/Confluence/JSM/Bitbucket/TWG/Rovo.
- [ ] Project is new, or rebuilt on Forge after 27 Oct 2026.
- [ ] All third-party SDK/API usage is licensed/authorised; OSS licences documented and value added.
- [ ] If submitting more than once, each submission is unique and substantially different.

**Technical depth (criterion 1 + Stage One)**
- [ ] ≥2 real modules; real authenticated calls; at least one write action; persisted state.
- [ ] Works on data that was not seeded; fallback logic for scope/empty/rate-limit/Rovo-offline.
- [ ] Unit tests for transform logic; resolver tests; 3× manual end-to-end runs logged.

**Design (criterion 2)**
- [ ] Native-looking panel with loading/empty/success/partial/error states.
- [ ] One-click sample data and one-click cleanup; step counter; explicit confirmations.
- [ ] Admin vs end-user instructions written; permissions justified in plain language.

**Impact (criterion 3)**
- [ ] Named persona; one observable before/after metric triggered live.
- [ ] Demo proves the claim; README explains how to reproduce the measurement.

**Innovation (criterion 4)**
- [ ] Concept is decision/action/evidence with citations, not a summarizer.
- [ ] Novel capability arises from the combination of modules; the hand-authored domain logic can be explained without notes.

**Presentation (criterion 5)**
- [ ] Public YouTube video <5 min, shows the app functioning, no unlicensed media/trademarks.
- [ ] Problem ~30% / solution ~70%; aha within 60 s; recorded twice.
- [ ] JUDGES.md with 8-step test path and expected values; five-slide deck; Q&A list of 5–10 questions with assigned leads.

**Bonuses**
- [ ] Agents: `rovo:agent` and/or `rovo:agentConnector` and/or reusable `rovo:skill` + `rovo:action` — write-up maps to the exact rule wording.
- [ ] MCP: one `rovo:mcp` exposing ≤50 actions; skill.md included; external access enabled by admin if demoing third-party clients.
- [ ] TWG: curated query or connector; scopes declared and granted; degradation documented.
- [ ] Marketplace: listing published or submitted with review-ticket link captured.

**Submission mechanics**
- [ ] Installation link from production, distribution = **Sharing**, re-verified after the final deploy.
- [ ] All configuration steps documented; category and bonuses selected; technology-requirement explanation written.
- [ ] Submitted by **20 December 2026** (30+ hours early) to secure participation swag and avoid deadline failures.
- [ ] Changelogs re-read 15–18 Dec; no code changes after code lock.

---

## Appendix A — Source inventory (all accessed 18 Nov 2026 unless noted)

**Official event:** overview, resources, rules, schedule metadata (JSON-LD), participant count (4,184 at research time), updates page, community tag `codegeist-2026`.

**Official documentation:** Forge manifest module index; Rovo Agent (2 Oct 2026); Rovo Agent Connector (9 Oct 2026); Rovo Skill (29 Oct 2026); Action (3 Aug 2026); Rovo MCP (29 Oct 2026); Teamwork Graph modules index; Build a Teamwork Graph connector; Call the Teamwork Graph API; Curated queries; limitations and considerations; changelog (15 Oct 2026 Preview announcement, 6 Aug 2026 frontend access); provision a demo development site; site CLI reference; distribute your apps (30 Oct 2026); List a Forge app; Forge LLM limits.

**Atlassian staff statements:** LarsKlint (28 Oct 2026 announcement); AdamMoore (11 Nov 2026 judges/demo-site/LLM/install-link clarification).

**Example/workshop repositories:** Atlassian Forge skills; Forge Rovo skills; Forge Teamwork Graph examples (dashboards, onboarding assistant, Google Drive connector); explore-jira-agent-assignment; intermediate-forge-development-workshop.

**Skill-produced artefacts in this workspace:** `codegeist_ideas.json` (scorer input, equal weights) and this dossier. The `idea_scorer.py` and `judging-and-rubrics.md`, `pitch-and-demo-playbook.md`, `execution-timeline.md` references from `hackathon-champion` supplied the scoring method, pitch structure, and phase shape; the `senior-prompt-engineer` skill supplied the structured-output, few-shot and role/prompt-design patterns reflected in the Agent prompt and SKILL.md guidance.

---

*End of dossier. No comparison to other hackathons or past winners has been made; all claims are grounded in the specific 2026 rules, platform documentation and staff clarifications listed above.*
