# Sealpoint — threat model (STRIDE)

**Scope:** `sealpoint-app/` (Atlassian Forge). **Date:** 4 Dec 2026. **Method:** STRIDE per trust boundary. **Non-goal (from `spec/req.md` §1):** not a notarisation service; no cryptographic immutability claim.

## Assets

- Sealed decision records (statement, evidence ARIs + sealedState, keyed-HMAC hash, sealer identity, supersession) in encrypted Forge KVS (`setSecret`).
- Per-actor enumeration index (`{decisionId, pageId, state, sealedAt}` only) in regular KVS.
- `SEALPOINT_HMAC_SECRET` (Forge encrypted environment variable; ≥16 chars; never in code/logs/KVS).
- Sample data (created Confluence pages + Jira issues; `sample:v1:<pageId>` record).
- `context.principal.accountId` / `context.accountId`.
- No third-party egress. No Forge LLM. No external DB.

## Trust boundaries

1. **User/browser → `@forge/bridge` → resolver.** Untrusted payload. Only `payload.action` + non-identity hints (`pageId` is a lookup hint, never authorization; `statement` sliced ≤500; `supersededBy` validated; `projectKey` filter). Identity only from server context.
2. **App → Teamwork Graph** `api.asUser()`. Permission-filtered per user; missing scope → successful empty (mapped `unknown`). `asApp` not used.
3. **App → Confluence REST v2 / Jira REST v3** `api.asUser()`. Reads + **demo-helper mutations on sample-only** data + **sample lifecycle** creates/deletes.
4. **App → Forge KVS.** Tenant-scoped, not user-scoped. Canonical seal `setSecret`; index `set`. Per-actor prefix + `canRead()`.
5. **Rovo agent / `rovo:mcp`.** `GET` read-only actions. `rovo:mcp` external off by default; admin enable + OAuth 2.1. **No graph egress; minimal DTO.**
6. **MCP external client.** Untrusted caller; must have user's permissions; `canRead()` re-checked; app-owned DTO only.

## STRIDE

### Spoofing
- **Identity only from server-provided context.** `getActor` ignores `payload.context.accountId` order vs `context.principal.accountId` first; `payload.context` last; never `inputs`. No identity → `NO_IDENTITY` → refused. No `asApp` graph path. **A typed `pageId` cannot grant access** (`canRead()`; context page id wins). `supersededBy` can't spoof a successor into another actor's seal (same page `readSeal` + `canRead`; no cross-page read).
- **`SEALPOINT_HMAC_SECRET`** missing/<16 → `NO_SECRET`, fail closed.

### Tampering
- **Canonical seal** keyed HMAC-SHA256 over canonical JSON (sorted keys, order-independent evidence). `version` + `sealedAt`. `setSecret`.
- **`setSecret keyPolicy`:** `FAIL_IF_EXISTS` new, `OVERRIDE` update. **Gap:** no atomic version check; `kvs.transact` has no `setSecret`; concurrent reconfirm could lose an update. (`spec` FR-17b not fully met.) Mitigation: read-then-write `version+1`; `previousVersion`; human re-seal; no silent `unchanged`. Treat as residual risk; verify live.
- **No destructive GET.** Writes only from resolver UI / explicit UPDATE; **not** `rovo:action`/`rovo:mcp`. `recordDecision` is a separate non-seal draft write (still authorized + readable-page gated).
- **Demo helper** mutates only `sample:v1`-registered data; **`removeSample` readability-gated**; `simulate-change` readability + sample-gated. Real REST; no fabricated result.
- **Sample creation** `assertReadable` + `write:*` scopes; real APIs.

### Repudiation
- **FR-21 logging** (`lib/log.js`): structured `correlationId`, `event`, `decisionId`, `outcome`, `durationMs`, `changed/unknown/total`. **Blocked:** `accountId`, names, emails, page content, `statement`, `text`, `body`, `variables`, `query`, `token`, `secret`, `hash`, `url`, `sealer*`, `viewerKey`. Per-invocation correlation. **Partial** vs full FR-21; <100 lines/200KB target; logging never throws. `sealedAt`/`version`. Supersession records `supersededViewerKey`. **Gap:** `getSealRecord` exposes `hashPrefix` to **resolver UI only**, not MCP.
- **Non-goal:** no audit-grade non-repudiation (`spec` §8).

### Information disclosure
- **`getDecision` (shared agent + MCP):** `dto()`; app-owned `{decisionId, pageId, status, version, sealedAt, summary, items[]}`; `sealedItems` **label+type only** (no `sealedState`, no `restDescription`, no `accountId`, no `hmac`, no ARI, no URL). `statement` returned but **not** raw TWG. **`listUnsupportedDecisions`:** `dto` no ARI/URL/hash; no `sealerAccountId`. **No `listViewerStubs` full scan.** `kvs.query` only on **non-secret** index; secrets `setSecret` excluded.
- **`getState`/`getSealRecord`:** resolver-only; readability enforced; `viewerKey` (truncated HMAC), not accountId; `hashPrefix` UI-only.
- **No graph egress via external MCP.** No third-party analytics. No external egress. `hmac` keyed.
- **FR-16 vs FR-14 tension** noted: strict `{decisionId,status,pageId}` conflicts with "reasons"; implementation uses minimal app-owned DTO (no graph data) — see audit.
- **`sealerAccountId`** stored in encrypted canonical seal (FR-05) but never in DTO/logs/index.
- **No PII in logs.**
- **Remaining:** `listUnsupportedDecisions` `items[].reason` contains sealed/found **object state** (not user identity); `getDecision` `statement`. Revoked seal not deleted.

### Denial of service
- **TWG 25-row cap + pagination; union cap 25; refuse oversized** (not silent truncate). `MAX_WORK_ITEMS=5`. `first:25`.
- **Retry/backoff ≤3**; transient only; no infinite. **Bounded concurrency 5.** `collectConnection` `pages<20`.
- **`listViewerStubs` `MAX_PAGES=20`, `limit=20`, in-memory cursor.** `listUnsupportedDecisions` per-actor.
- **KVS value ≤240 KiB; key.** Action ≤5MB; **UI resolver ≤25s; action ≤55s; ~20s Rovo**. **No caching currently** (NFR-01 30s evidence cache **not** implemented) → repeated checks re-query; rate-limit maps `unknown`. Check not cached (correct).
- **Frontend** bounded poll `MAX_POLLS=60`; `clearTimeout`.
- `listUnsupportedDecisions` per-seal `evaluateRecord` concurrency at action level; **no global rate limit in app** (platform).

### Elevation of privilege
- **Fail closed.** `requireActor`; `canReadPage` `/^\d+$/` + `authorize().onConfluenceContent().canRead()`; result **enforced** in `resolver.main`, `assertReadable`, `canReadPage`, `collectFromGraph`, `getDecision`, `listUnsupported`, `verify`, `seal/check/reconfirm/supersede`, `simulate`, `load/removeSample`, `removeSample`. `getDecision` `pageIdFrom` prefers `context.extension` + `payload.context`. `pageIdFrom` non-numeric → deny.
- **`getState`/`getSealRecord`/`recordDecision`/`collectEvidence`** now readability-gated (were not in original). `collect-evidence` standalone gated. `list-unsupported` per-seal `canRead`. **`removeSample`** gated (was not).
- **No `asApp`.** No new scope on LLM input. `rovo:mcp` external off.
- **Original `canReadPage`-result-ignored bug fixed.**

## Residual risks / open items

- Not verified on a **live Atlassian site**; `app.id`, scope grant, `forge lint/deploy`, TWG schema echo, UI Kit footer, a11y manual, external MCP auth (known **Jira+Confluence-scope MCP auth bug** → Rovo Studio; Confluence-only; admin OAuth 2.1) require live testing.
- **FR-12/FR-07/FR-17b** retention/chain/transaction gaps (documented).
- **FR-21** partial. **NFR-01** no cache. **Goal re-check** not via `atlassianGoal`+`atlassianGoalUpdates`. **Sample-on-current-page** G4 needs live verification.
- `getSealRecord` `hashPrefix`; `listUnsupported` `reason` state values. No `forge` CLI run. `SEALPOINT_HMAC_SECRET` rotation invalidates viewerKeys + HMAC hashes (seal `hash` recomputed? No—stored; viewerKey recomputed on read paths). 
- `rest` description hmac canonical now; Confluence `content` hmac `getConfluencePage` (not sealed for page evidence; `restVersion` used).
- `removeSample` after user can't read → NOT_VISIBLE; sample records may retain if platform delete fails (counts reported).

## Hard lines check

- Never hide actions / not reduce oversight. No log tampering. No external hiding. Fail closed. Transparent. No claim of immutability. No PII leakage.