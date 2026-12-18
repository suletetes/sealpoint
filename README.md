# Sealpoint

Sealpoint is an Atlassian Forge app for Codegeist 2026. It records a decision in Confluence, assembles the evidence behind it from Teamwork Graph, seals the state of that evidence, and reports exactly when the decision is no longer supported.

**Submission:** Apps for Software Teams, with one bonus prize selected: Best apps with Teamwork Graph integration.
**Deadline:** 22 December 2026, 12:00 pm Pacific Time. Target submission date: 20 December 2026.
**Current status:** Source implementation is complete and tested. The app is deployed and installed in development on Confluence and Jira, and the walkthrough video and presentation deck are recorded. Detailed task status and the remaining user actions are kept in local planning documents and are not published in this repository.

## Contents

1. [Why Sealpoint exists](#why-sealpoint-exists)
2. [What the app does](#what-the-app-does)
3. [Architecture](#architecture)
4. [Walkthrough video and deck](#walkthrough-video-and-deck)
5. [Repository layout](#repository-layout)
6. [Prerequisites](#prerequisites)
7. [Local verification](#local-verification)
8. [Configuration](#configuration)
9. [Deploy and install](#deploy-and-install)
10. [Judge walkthrough](#judge-walkthrough)
11. [Security and privacy](#security-and-privacy)
12. [Testing](#testing)
13. [Documentation in this repository](#documentation-in-this-repository)
14. [License](#license)

## Why Sealpoint exists

A Confluence decision page records what a team decided. It does not record what was true when the team decided it. Six weeks later, a linked defect can be reopened, a runbook can be edited, or an owner can change. The page still looks current, and the team only discovers the mismatch when a downstream change fails.

The Codegeist 2026 challenge asks for an app that uses connected context to help teams ship with confidence. Sealpoint answers that directly. It turns graph connected evidence into a decision that can report when it stopped being true, and it requires an explicit re-confirmation before the decision is treated as current again.

## What the app does

The app provides three surfaces over one verification implementation:

| Surface | Question it answers |
|---|---|
| Confluence content byline modal | Is this specific decision still supported by its evidence? |
| Rovo agent and reusable skill | Which of all my decisions are no longer supported? |
| MCP tools | Let a customer's own agent ask the same question without opening Confluence |

The core flow has five steps:

1. A user records a decision statement on a Confluence page.
2. The app assembles evidence with Teamwork Graph curated queries. It follows page owners, linked pages, assigned work items, goals and linked pull requests. Every evidence object carries an ARI.
3. The app writes a sealed snapshot to Forge KVS. The snapshot contains a keyed HMAC fingerprint, a server timestamp and the calling user's opaque identifier.
4. On demand, the app re-issues the identical graph queries as the same user and re-reads Confluence and Jira fingerprints. It then produces a tri-state result: `changed`, `unchanged` or `unknown`.
5. If evidence changed, the banner names the objects and their sealed and current values. A re-confirmation writes a new version and keeps the old seal in the chain.

The app refuses to seal an empty evidence set. That behaviour makes the graph load bearing rather than decorative, and it is demonstrated in the video.

## Architecture

The diagrams are hand authored SVG source files with no external assets. Four small views replace one dense image, so each one stays readable in a README or a slide.

| View | What it shows |
|---|---|
| [Overview](docs/diagrams/overview.svg) | Five stage flow and the three entry points |
| [Seal flow](docs/diagrams/seal-flow.svg) | Curated query chain, evidence objects and KVS seal |
| [Check flow](docs/diagrams/check-flow.svg) | Same user re-query, tri-state diff and refusal rules |
| [Surfaces](docs/diagrams/surfaces.svg) | One verification core behind Confluence, Rovo and MCP |

![Sealpoint overview](docs/diagrams/overview.svg)

The request path runs from the Confluence byline into a single UI resolver. The resolver dispatches explicit user actions to the evidence collector, the seal and check services, the sample loader and the demo helper. Read only actions are exposed to Rovo and MCP through one shared evaluation function. Teamwork Graph supplies cross product context without requiring a Jira installation, so judges install the app on Confluence only.

![Evidence assembly and sealing](docs/diagrams/seal-flow.svg)

![Decision check flow](docs/diagrams/check-flow.svg)

![Three surfaces over one core](docs/diagrams/surfaces.svg)

### Detailed diagram set

The submission diagram set goes one level deeper on the same system: how evidence is assembled, the seal and check lifecycle, the security model, and the surface split.

![Evidence assembly](submission/diagrams/evidence-assembly.svg)

![Seal and check lifecycle](submission/diagrams/seal-check-lifecycle.svg)

![Security model](submission/diagrams/security-model.svg)

![Surfaces](submission/diagrams/surfaces.svg)

## Walkthrough video and deck

| Artifact | Path |
|---|---|
| Walkthrough video, 4:46, 1280x720 | [`submission/video/sealpoint-walkthrough-final.mp4`](submission/video/sealpoint-walkthrough-final.mp4) |
| Presentation deck, 8 slides | [`submission/presentation/presentation.html`](submission/presentation/presentation.html) |
| Voiceover script and storyboard | [`submission/video/voiceover-script.md`](submission/video/voiceover-script.md), [`submission/video/walkthrough-storyboard.md`](submission/video/walkthrough-storyboard.md) |
| Devpost submission text | [`submission/02-project-story.md`](submission/02-project-story.md) |

The deck opens in any browser: arrow keys navigate, `N` toggles speaker notes and `Esc` shows the slide overview.

## Repository layout

| Path | Purpose |
|---|---|
| `sealpoint-app/` | Deployable Forge application source |
| `sealpoint-app/manifest.yml` | App manifest with modules, scopes and resources |
| `sealpoint-app/src/frontend/index.jsx` | Native UI Kit modal with every documented state |
| `sealpoint-app/src/resolver.js` | UI action dispatcher |
| `sealpoint-app/src/evidence.js` | Curated query chain and same user re observation |
| `sealpoint-app/src/decision.js` | Seal, check, re confirmation and supersession |
| `sealpoint-app/src/actions.js` | Three read only Rovo and MCP actions |
| `sealpoint-app/src/lib/` | Identity, KVS, hashing, tri state diff, REST and graph clients |
| `sealpoint-app/tests/` | Jest suites with manual Forge module mocks |
| `docs/diagrams/` | Four hand authored SVG diagrams |
| `submission/` | Devpost package: project story, diagrams, deck, walkthrough video |
| `LICENSE` | MIT license text |

Requirements, research, audits, task status and submission notes are kept locally and are not part of this repository.

## Prerequisites

Install these before running Forge commands:

- Node.js 22.23.4 or later, or Node.js 24.22.1 or later. Node 20 reached end of life on 30 April 2026.
- Forge CLI 16.0.0 or later.
- An Atlassian account and an API token with Forge scopes.
- A provisioned demo site with Confluence, Jira, Rovo and Teamwork Graph.
- Organization administrator access for granting graph scopes.

Check the toolchain:

```bash
node --version
forge --version
forge whoami
```

## Local verification

The test suite needs no Atlassian site. It uses manual mocks for `@forge/api`, `@forge/kvs` and `@forge/bridge`.

```bash
cd sealpoint-app
npm install
npm test
```

Current result: 7 suites, 70 tests, 92.06 percent line coverage and 93.18 percent function coverage. A green run confirms the pure transform logic, the tri state rules, authorisation gates, idempotent sealing, MCP data boundaries and retry behaviour.

## Configuration

Set the HMAC secret in both environments before deploying. The app fails closed when the secret is missing.

```bash
forge variables set --environment development SEALPOINT_HMAC_SECRET "<random-secret>"
forge variables set --environment production  SEALPOINT_HMAC_SECRET "<random-secret>"
```

Replace `app.id` in `sealpoint-app/manifest.yml` with the UUID returned by `forge create`. No other code change is required.

The app declares Confluence scopes, Jira read scope, Forge KVS scope and object level Teamwork Graph scopes. The full scope list, with a one line justification for each, is kept in the local judge guide and is not published here.

## Deploy and install

```bash
cd sealpoint-app
forge lint
forge deploy -e development
forge install --demo-site
```

For the judge facing build:

1. Run `forge deploy -e production`.
2. In the developer console, open Distribution and choose Edit.
3. Select Sharing, not Sharing within organization.
4. Select Confluence only. Selecting Jira as well would force a dual install.
5. Copy the installation link and record it. Never click Generate new link after submission because that invalidates the previous link.

Create fresh Confluence content for testing. Seeded demo site data is not indexed by Teamwork Graph, and new items appear after about five minutes.

## Judge walkthrough

A detailed step by step guide is kept locally and is not published in this repository. The short version is:

1. Install from the link as an organization admin.
2. Load the sample data and wait for the graph ready state.
3. Open the decision page and inspect the evidence objects with their ARIs.
4. Seal the decision.
5. Run the demo helper, which reopens a Jira issue and edits a Confluence page through real REST calls.
6. Check the decision and read the named changes.
7. Ask the Rovo agent which decisions are unsupported.
8. Call the MCP tools in Rovo Studio and confirm the same result.

The expected aha message names two objects, for example ORB-41 reopened and the Pricing migration runbook edited. The evidence count depends on the graph, so the named objects are the point, not the number.

## Security and privacy

Identity comes only from server provided function context. The app reads `context.principal.accountId` with a resolver fallback and fails closed when no identity is present. LLM extracted inputs are lookup hints only, never an authorisation source. Every action calls `authorize().onConfluenceContent(pageId).canRead()` before returning data.

Forge KVS is tenant scoped but not user scoped. The canonical seal is stored with `kvs.setSecret`, which is excluded from `kvs.query`. Enumeration uses a per actor index keyed by an HMAC of the account identifier. A user cannot list another user's seals inside the same site.

MCP tools return a minimal DTO containing decision id, page id, status, version, timestamp, summary and per object status lines. They do not return raw graph nodes, ARIs, source URLs, hashes or decision text.

Logs carry a random correlation id, object ARI, outcome and duration. They contain no account identifiers, names, emails or user generated content. All digests are keyed HMAC values, never bare hashes of user content.

## Testing

| Level | Tool | Gate |
|---|---|---|
| Pure logic | Jest | Order independent hash, ten of ten injected changes, no false unchanged |
| Resolver | Jest manual mocks | Ninety percent backend coverage, idempotent seal, cross user denial |
| Failure paths | Jest | HTTP 200 with errors, rate limit, empty scope result all become unknown |
| End to end | Forge tunnel | Three clean runs on a page the builder did not create |
| Scope propagation | Live site | Toggle a scope off, wait 60 seconds, assert unknown, restore |
| Accessibility | Manual | Keyboard only and screen reader pass on the real modal |
| Reliability | Forge web trigger | Thirty invocations with no timeouts and no unhandled rate limits |

A ten day executable test plan is kept locally and is not published in this repository.

## Documentation in this repository

| Document | Contents |
|---|---|
| [README.md](README.md) | This overview and quick reference |
| [LICENSE](LICENSE) | MIT license text |
| [Overview diagram](docs/diagrams/overview.svg) | Five stage flow and entry points |
| [Seal flow](docs/diagrams/seal-flow.svg) | Evidence assembly and sealing |
| [Check flow](docs/diagrams/check-flow.svg) | Same user re-query and tri-state diff |
| [Surfaces](docs/diagrams/surfaces.svg) | One core behind three entry points |
| [Evidence assembly](submission/diagrams/evidence-assembly.svg) | Curated query chain and typed evidence objects |
| [Seal and check lifecycle](submission/diagrams/seal-check-lifecycle.svg) | Seal, re-check and named change states |
| [Security model](submission/diagrams/security-model.svg) | Fail-closed access, HMAC seals, minimal MCP DTO |
| [Architecture graph](submission/architecture.mmd) | Mermaid source of the request path ([render](submission/architecture.png)) |
| [Project story](submission/02-project-story.md) | The Devpost write-up: problem, design, evidence chain, lessons |
| [Recording report](submission/video/recording-report.md) | How the walkthrough video was recorded and edited |
| [App README](sealpoint-app/README.md) | Deployable app structure and configuration |

The detailed requirements, design, task plan, research dossier, audits, skill log, task status and submission checklist are local working documents. They are deliberately excluded from version control and from this remote repository.

## License

This project is released under the MIT License. See [LICENSE](LICENSE) for the full text.

Copyright (c) 2026 Suleiman Abdulkadir.
