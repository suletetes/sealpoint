# Live-test fixes — 2026-12-06

Deployed to `development` on `https://one-atlas-mmdg.atlassian.net` (Confluence install).
Status: `forge lint` clean, `npm test` 68/68, `forge deploy -e development` succeeded.

## Platform deviations from spec (need judge docs update)

1. **18 scopes, not 17.** Added `read:content.permission:confluence`.
   `@forge/api authorize().onConfluenceContent(pageId).canRead()` POSTs
   `/rest/api/content/{id}/permission/check`. Without that scope the call throws
   `Authentication Required` and fail-closed `canReadPage` refused every action.
   This scope is required by the platform's own authorization helper; add a row
   to `JUDGES.md` and update the scope checklist from 17 to 18.
2. Removed `app.name` from `manifest.yml` (CLI 16 `MANIFEST_INVALID_RULE`).
3. Handlers are `resolver.main` etc., **not** `src/resolver.main` (CLI 16
   resolves against `src/`; otherwise bundling produced `src/src/*` errors).

## Runtime/API fixes

- Forge runtime invokes with `{ call: { functionKey, payload }, context, contextToken }`.
  The resolver now accepts both that and the legacy `{ payload, context }` shape.
- All `requestConfluence` / `requestJira` paths now use the `route` tag from
  `@forge/api`. The runtime rejects raw strings (even static ones) with
  "You must create your route using the 'route' export from '@forge/api'".
  This had silently broken evidence reads (`unknown`) and demo mutations.
- `@forge/api` Jest mock gained a `route` tagged-template implementation.
- Sample creation now links its generated Confluence/Jira objects from the
  trigger page, so Teamwork Graph evidence is anchored on that page. Previously
  only the actor appeared, which made sealing meaningless.
- Unsealed view now exposes the statement text field; sealing without a draft
  previously returned "A decision statement is required."

## Verified live

- Sealpoint byline renders; "Sealpoint (Development)" button opens the modal.
- Load sample succeeds; TWG queries return `ok`; evidence becomes typed
  (`atlassian-user` with accountId via ARI).
- Seal succeeds; Check returns `supported` / "All sealed evidence is unchanged."

## Pending live verification

- Re-run sample cycle with the `route` fixes; confirm page links, typed Jira and
  Confluence evidence, `Simulate change` → `changed` (G4).
- G8 clean runs, `kvs.transact` `CONDITIONAL_CHECK_FAILED`, scope-propagation
  `unknown` test, a11y, p95/soak/install timings, token rotation.

Chrome relay was offline at the time of writing; reconnect to continue.
