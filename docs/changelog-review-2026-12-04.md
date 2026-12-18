# Changelog re-read — T7.7 (4 Dec 2026)

Source of truth re-read on **2026-12-04**, ahead of the scheduled 15–18 Dec window, because correctness matters now. Primary source: `https://developer.atlassian.com/platform/forge/changelog` ("Last updated Dec 2, 2026"). Also re-checked `app.rovo` manifest reference, Jira/Confluence scope lists, `@forge/kvs` (installed 2.1.3) `.d.ts`, and Teamwork Graph preview notes.

**Bottom line: no blocking change for Sealpoint.** `app.rovo` is already present; `nodejs24.x` already set; no Forge LLM; no `HelpLink`; no Feature Flags; no Connect; Confluence-only. **One correction:** set `SEALPOINT_HMAC_SECRET` as an **encrypted** variable.

---

## `app.rovo` (added 27 Nov 2026)

- **Required** for `rovo:skill`/`rovo:mcp`; **deploy-blocking 5 Jan 2027**. Sealpoint already declares `app.rovo`. ✓
- `tag`: short app id, **must not exceed 8 chars**. Sealpoint `sealpt` = 6. ✓ (`sealpoint` = 9 would fail.)
- `description`: **≤100 chars**. `Sealpoint decision integrity checks` = 33. ✓
- `keywords`: string[]; **combined length ≤50**. `[sealpoint, decisions, graph]` = 23. ✓
- **Skill name:** `decision-guardian` = 17, lowercase + single hyphens, **≤55**, matches directory. ✓
- **`rovo:mcp`:** Preview; **at most one per app; ≤50 tools**; external exposure off until admin enables; **OAuth 2.1**. Sealpoint one MCP + 3 tools. ✓
- **`rovo:skill`:** Preview; `app.rovo` required by 5 Jan 2027; `dependencies.tools` aligned with `allowed-tools`. ✓
- Prefixed names `<tag>-<name>` within 64; 55 reserves tag + hyphen. ✓
- **Known community issue:** "Studio agent gets ALL app actions when only one skill added" + **MCP auth bug when app has both Jira+Confluence scopes** → demo in Rovo Studio; Confluence-only install; admin OAuth; verify live. **Not app-fixable.**

## Runtime / CLI

- `app.runtime: nodejs24.x`. `nodejs20.x` EOL; Node 22/24. ✓ (This machine has Node 26 + no Forge CLI; **Forge CLI 16.x + Node 22/24 required to `forge lint/deploy`.**)
- **Forge CLI ≤13.2 unsupported from 3 Feb 2027.** `npm i -g @forge/cli@latest`. ✓
- **CLI 16.0.0:** credentials in local file; `forge login` again; `forge login --token`/`-t` **removed → `--read-token`** or `FORGE_EMAIL`+`FORGE_API_TOKEN`.
- **CLI 16.0.0:** secrets via stdin / hidden prompt; `forge variables set --encrypt --read-secret-value`; **removed positional value for `--encrypt`.**

## `SEALPOINT_HMAC_SECRET` — encrypted variable (correction)

Code reads `process.env.SEALPOINT_HMAC_SECRET` (≥16 chars; fail closed `NO_SECRET`). **Set as encrypted:**

```
forge variables set --environment development SEALPOINT_HMAC_SECRET --encrypt --read-secret-value
forge variables set --environment production  SEALPOINT_HMAC_SECRET --encrypt --read-secret-value
```

(pipe value via stdin or type at prompt.) **NOT** plain `forge variables set ... SEALPOINT_HMAC_SECRET "<secret>"`. `docs/../YOUR-TODO.md` step updated. **`@forge/api` reads it as `process.env`.** 

## Forge KVS `@forge/kvs@2.1.3`

- `kvs.set/setSecret(key,value,{keyPolicy:'OVERRIDE'|'FAIL_IF_EXISTS'})`. New seal `FAIL_IF_EXISTS`; update `OVERRIDE`. ✓
- `kvs.getSecret`/`deleteSecret`; **secrets excluded from `kvs.query`.** ✓ (`setSecret` canonical + `set` index.)
- `kvs.query().where(key, WhereConditions.beginsWith(prefix)).limit(20).cursor(...).getMany()`. ✓
- **`kvs.transact().set/delete/check` — NO `setSecret`.** FR-17a "same transaction" + FR-17b "transaction + version check" **cannot** include the encrypted seal; only index/secret separate writes + read-then-write `version+1`. **Residual.** `storage:app` scope. ✓
- value ≤240 KiB; transact ≤25 ops / ≤4MB. Seal <240KiB. ✓

## Teamwork Graph

- **Preview** (since 15 Oct 2026); not EAP. `api.asUser().requestTeamworkGraph`. **`asApp` not supported** for TWG. ✓
- Object-level `read:graph:<type>:<vendor>`; **missing scope → successful + empty, not error** → `unknown`, refuse. ✓
- **25-row cap per query; `first`/`after`; `hasNextPage`.** Union cap handled app-side. ✓
- **Curated query typos/unknown field → error** (not silent empty); only missing-scope empties. `runGraphQuery` `isGraphOk`. ✓
- **min 1-month deprecation** for curated-query changes. Verify live schema `GET /gateway/api/graphql/twg/schema`. ✓
- **TWG-from-action permission quirk** (`api.asUser()` inside action needs the caller's scope; identity from server context). **External MCP TWG egress uncertain.** `rovo:mcp` app-owned DTO only. ✓
- **Seeded demo data not in graph; new items ~5 min.** `loadSample` graph-ready; `unknown`. ✓

## Confluence / Jira scopes

- `read:page:confluence`, `write:page:confluence`, `delete:page:confluence`, `read:space:confluence`, `read:content.permission:confluence` (needed by `authorize().canRead()`. `read:jira-work`, `read:jira-user`, `write:jira-work` ("create and edit issues, post comments, create worklogs, **delete issues**"). `storage:app`. **Org-admin** for graph scopes. Confluence-only. ✓
- **No Bitbucket scope** with site scopes; **no deprecated `read:graph:jira`/`read:graph:confluence`.** ✓

## UI Kit / bridge

- `@forge/react`; `render:native`; `viewportContainer:modal`; UI Kit reserved footer + `role=status`; **`HelpLink`→`HelpButton`, removed 23 Dec 2026** (not used). **UI Kit worker runtime EAP** (not enabled). `useProductContext`. `@forge/bridge` `invoke`. **Anonymous Feature Flags removed 1 Dec 2026** (not used; authenticated app).
- **No anonymous users**; identity from server context; fail closed. ✓

## Forge LLMs

- **Sealpoint uses none.** `@forge/llm` not used; no credits; no external provider. (Claude Sonnet 4.5 removal etc. irrelevant.)

## Platform limits (NFR-10, verify T8.3)

- `rovo:mcp` ≤50 tools; `SKILL.md` body ≤500 lines; manifest <200KB; KVS value ≤240KiB; action payload ≤5MB; **UI resolver ≤25s; action ≤55s; ~20s Rovo; ≤100 egress/min; ≤100 log lines + 200KB/invocation.** 
- **Non-production env TTL 1 Feb 2027** (90d dev/180d staging; `production` unaffected; redeploy resets; Sealpoint production). Deploy production before 16 Dec; **never regenerate install link after submit.**
- **Codegeist deadline 22 Dec 2026 12:00 PT; re-check rules/updates 19–20 Dec; `app.rovo` enforcement 5 Jan 2027 inside judging.** (`AUDIT-2026-11-27.md`, `SUBMISSION-CHECK.md`.)

## Sealpoint actions taken

- `app.rovo.tag` `sealpt`, desc, keywords; `app.rovo`; `nodejs24.x`; `app.rovo` deploy-block. 
- Added `read:jira-user`, `write:jira-work`, `delete:page:confluence`. FR-11/FR-18 sample + demo writes. (JUDGES + `manifest.corrected.yml` updated.)
- FR-21 logging no-PII; FR-17 hardening (this audit).
- **Not runnable here:** no Forge CLI, no Atlassian org, Node 26 vs required 24; **`forge lint`/`forge deploy` + live verification required.**
