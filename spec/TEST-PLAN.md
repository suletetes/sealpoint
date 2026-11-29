# Sealpoint v2.2 — executable test plan

**Version:** 1.0 · **Date:** 27 Nov 2026 · **Owner:** solo builder
**Basis:** primary-source Forge testing/reliability research; `req.md` §7 acceptance criteria; `task.md` E8.
**Constraint:** there is **no `forge invoke` command** and **no official Forge unit-test library** in 2026. Use `forge tunnel` and Jest manual mocks. UI Kit has no DOM, so automated axe/Lighthouse cannot audit its internals.

---

## Setup (one time)

- Node 22.x or 24.x; `npm i -g @forge/cli@latest` (CLI 16.x current; ≤13.2.0 unsupported from 3 Feb 2027).
- Provisioned demo site with Rovo, **org-admin** access for TWG scopes.
- `.gitignore` must contain `.forge/`.
- Jest + `jest-when` installed. Manual mocks in `__mocks__/@forge/{api,kvs,bridge}`.
- Test exported plain callbacks with `{payload, context}`; never mock `Resolver` itself.
- Keep `@forge/api` / `@forge/bridge` imports out of shared definition files.

---

## Ten-day sequence

| Day | Work | Commands | Pass criteria |
|---|---|---|---|
| 1 | Baseline: parity, lint, deploy, install | `node -v`; `forge lint`; `forge deploy -e development`; `forge install --demo-site` | Node 22/24; lint clean; "(DEVELOPMENT)" suffix; `storage:app` + all `read:graph:*` granted by org admin |
| 2 | Pure logic | `npx jest --coverage --testPathPattern=pure` | 100% branch coverage on `ok/unknown/unchanged`; `first>25` rejected; short page with `hasNextPage:true` still paged; `errors[]` with `data` → not ok; hash order-independent; union >25 refuses |
| 3 | Resolver tests | `npx jest --testPathPattern=resolver --coverage` | ≥90% backend coverage; TWG via `asUser()` only; exact Confluence v2 / Jira v3 URLs asserted; KVS `setSecret/getSecret` round-trip; no test imports real Forge runtime |
| 4 | Failure paths | `npx jest --testPathPattern=failure --runInBand` | HTTP 200 + `errors[]`, `RATE_LIMIT_EXCEEDED`, 429, empty-with-scope-off, bad operation name → all `unknown` + notes; **zero** `unchanged`; retries ≤3 with 200/400/800 ms + jitter (fake timers) |
| 5 | E2E happy path | `forge tunnel -e development`; `forge logs --grouped` in another shell | Byline → modal → 3 invokes succeed; each <25 s; payloads <500 KB; secrets not returned by `kvs.query`; correlation id in logs |
| 6 | Scope propagation | Same tunnel; toggle one scope off in Atlassian Administration, wait 60 s, rerun, restore, wait 60 s. If manifest changed: `forge deploy -e development` → `forge install --upgrade` | Exactly two-state behaviour: `unknown` → data. UI never says `unchanged` during the gap. Screenshots archived |
| 7 | Rovo + MCP | `forge console` Logs/Metrics; Rovo chat prompts; Rovo Studio tools | 3/3 actions succeed, each observed <20 s, responses <1 MB (aim <100 KB); `actionVerb: GET`; actions stateless; identity from context not inputs |
| 8 | Accessibility | Manual keyboard-only + NVDA/VoiceOver on the real modal; axe/Lighthouse on the **host page only**, labelled as such | Modal accessible name; Tab reaches all controls; Esc/Cancel/X/backdrop close; focus returns to byline; no disabled buttons without explanation; statuses announced; zero critical manual violations |
| 9 | Reliability soak | `forge webtrigger create --functionKey <key>`; `for i in $(seq 1 30); do curl -s "$URL"; done` | 0 timeouts, 0 OOM, <100 log lines/invocation, <100 egress/min, 100% success; timings recorded |
| 10 | Final gate | `npx jest --coverage`; `forge lint`; `forge deploy -e development`; `forge logs --grouped` | All suites green; ≥90% backend coverage; 3 E2E logs + screenshots + timings archived; a11y checklist signed; go/no-go recorded |

---

## Mock shapes

```
__mocks__/@forge/api.js     -> { asUser: () => ({ requestTeamworkGraph, requestConfluence, requestJira }), asApp: () => ({ ...no TWG }) }
__mocks__/@forge/kvs.js     -> in-memory Map; set/get/setSecret/getSecret/query/WhereConditions.beginsWith
__mocks__/@forge/bridge.js  -> invoke(fn, payload) -> registry; requestConfluence; requestJira; view
```

`asApp()` deliberately lacks `requestTeamworkGraph` — any call through it must fail a test.

---

## Assertions that protect the core claim

1. **Unknown never equals unchanged** — table-driven over all failure cases.
2. **No cross-user disclosure** — `listUnsupportedDecisions` with two seeded users; B sees zero of A's seals.
3. **Fail closed** — invoke with no identity in context; expect empty result, not an error that leaks data.
4. **No raw graph in MCP** — snapshot tool output; assert absence of ARI/label/url/hash fields.
5. **Idempotent seal** — concurrent seal attempts produce one version.
6. **Graph is load-bearing** — with graph queries mocked to empty, `sealDecision` refuses.

---

## Known infeasible / excluded

- UI Kit component unit tests and Storybook — not supported in 2026 (Atlassian backlog, no date).
- Local resolver invocation — no CLI command; use tunnel or web trigger.
- A hard TWG query-rate SLA — no official number published; test behaviour, not a numeric limit.
- Explicit skill invocation by name — unsupported in Preview; test via natural-language prompts.
- `forge logs` for frontend `console.log` — only `console.error`/uncaught errors are captured; use `console.error` markers.
