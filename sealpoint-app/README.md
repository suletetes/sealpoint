# Sealpoint v2.2: Forge app

A decision in Confluence that reports when its Teamwork Graph evidence stops supporting it.

**Status (18 Dec 2026):** source implementation complete; deployed and installed in development on Confluence and Jira. The walkthrough video and presentation deck are recorded. Submission is an execution task owned by the builder and tracked in local planning documents that are not published in this repository.

## Architecture

```
Confluence byline (native UI Kit modal)
        │  invoke('sealpoint-resolver')
        ▼
src/resolver.js ──► src/evidence.js ──► Teamwork Graph curated queries (asUser)
        │                 └──────────► Confluence REST v2 / Jira REST v3 fingerprints
        ├──► src/decision.js ──► @forge/kvs (setSecret seal + viewer index)
        ├──► src/sample.js ───► creates sample pages/issues through real REST APIs
        └──► src/demo.js ─────► reopens issue + edits runbook through real REST APIs

src/actions.js ──► rovo:agent + rovo:skill + rovo:mcp (read-only GET actions)
```

## Source map

| File | Responsibility |
|---|---|
| `src/frontend/index.jsx` | Full UI Kit modal: empty, assembling, unavailable, unsealed, sealed, checking, supported, unsupported, partial, superseded, sample states |
| `src/resolver.js` | Single UI resolver dispatching all explicit user actions |
| `src/evidence.js` | ARI-based curated-query chain; typed evidence objects with check descriptors; same-user re-observation |
| `src/decision.js` | Seal, tri-state check, re-confirmation, shared read-only evaluation |
| `src/actions.js` | Three GET actions with `canRead()` gate and minimal MCP DTO |
| `src/lib/twg.js` | Exact curated queries, error detection, bounded retry, 25-row pagination |
| `src/lib/kvs.js` | Secret seal + per-actor viewer index; `FAIL_IF_EXISTS`; cursor-safe enumeration |
| `src/lib/identity.js` | Fail-closed identity, keyed HMAC viewer keys and digests |
| `src/lib/diff.js` | Tri-state diff: `unknown` never becomes `unchanged` |
| `src/lib/rest.js` | Confluence/Jira reads and the two real demo mutations |
| `src/lib/access.js` | `authorize().onConfluenceContent(pageId).canRead()` gate |
| `skills/decision-guardian/SKILL.md` | Reusable Rovo skill; semantic description + few-shot output contract |

## Security invariants

- Identity comes only from `context.principal?.accountId ?? context.accountId`; missing identity returns no data.
- `inputs.pageId` is a lookup hint only; `canReadPage()` is the authorisation gate in every action.
- Canonical seals use `kvs.setSecret` (excluded from `kvs.query`); enumeration uses a per-actor regular-KVS index.
- MCP tools return `{decisionId, pageId, status, version, sealedAt, summary, items}`. No ARIs, source URLs, hashes, raw graph nodes or decision text.
- Logs carry a random correlation id, object ARI, outcome and duration. No accountId, names or content.
- All digests are keyed HMACs using `SEALPOINT_HMAC_SECRET`; no bare hash of user content is stored.

## Local verification

```bash
npm install
npm test          # 7 suites, 70 tests, 92.06% line / 93.18% function coverage (verified 18 Dec 2026)
npm run test:pure
npm run test:resolver
npm run test:failure
```

Manual Forge verification requires an org-admin demo site. The executable test plan is a local working document and is not published in this repository.

## Required configuration

Set the HMAC secret in the Forge environment before deploying:

```bash
forge variables set --environment production SEALPOINT_HMAC_SECRET "<random-secret-32+ chars>"
```

Replace `app.id` in `manifest.yml` with the UUID from `forge create`.

## Known boundaries

- Confluence-first install. The development install also covers Jira; a Confluence-only install is enough for judging, because Jira is declared optional for native REST re-checks and TWG cross-product reads work from a Confluence install.
- No Forge LLM calls, no external paid services, zero marginal cost during judging.
- One bonus is selected in the Devpost form (Teamwork Graph); Agents and MCP are capabilities, not additional bonus entries.
