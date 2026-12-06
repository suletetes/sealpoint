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

## Verified live (2026-12-06, page 4325379)

- Sealpoint byline renders; "Sealpoint (Development)" button opens the modal.
- **G1** Load sample creates 2 Confluence pages + 2 Jira issues and links them
  from the trigger page; evidence becomes typed with ARIs
  (`atlassian-user`, `jira-work-item`, previously `confluence-page`).
- **G2** Seal succeeds (`hmac-sha256`, 3 objects); re-seal is idempotent.
- **G3** Check returns `supported` / "All sealed evidence is unchanged" with
  named states; `unknown` is never reported as `unchanged`.
- **G4** `Simulate change` reopens ORB-41 (`ENGS-33`) via Jira REST v3; Check
  returns `unsupported`, "1 of 3 sealed evidence objects changed", named
  `restStatus: Open -> In Review; status: Open -> In Review`.
- **FR-12** `Record re-confirmation` produces version 2 with prior retained.
- **FR-07** `Mark as superseded` sets `superseded` status with successor id.
- **G5** Escape closes the modal and focus returns to the byline button.
- `npm test` 68/68, `forge lint` clean, `forge deploy -e development` clean.

## Additional live findings (2026-12-06)

- Sample page links now render (`ri:page`); Confluence-page evidence appears
  (`confluence-page` with `status`, `lastUpdatedAt`, `restVersion`).
- Jira issue links must use the Confluence `jira` macro
  (`<ac:structured-macro ac:name="jira"><ac:parameter ac:name="key">…</ac:parameter></ac:structured-macro>`);
  plain `<a href="/browse/…">` links are stripped by storage format.
- The demo site has no `PAY` project. Default sample project is now `ENGS`,
  which has an `issuetype` named `Bug`.
- Browser POST to `/rest/api/3/issue` succeeds (201), but Forge `asUser()`
  returned **403** until Jira scopes are granted. A Confluence-only install
  does **not** grant `write:jira-work`; run
  `forge install -p Jira -s <site> -e development` for the sample helper
  (still `app.compatibility.jira.required: false`).

- TWG keeps stale edges to deleted sample pages; the linked-pages query then
  returns `NullValueInNonNullableField` GraphQL errors. Evidence assembly now
  keeps owners authoritative, records a partial note, and continues instead of
  refusing the whole check. No missing page is invented.

## Pending live verification

- G8 three clean end-to-end runs on a page you did not create.
- `kvs.transact` optimistic-lock `CONDITIONAL_CHECK_FAILED`.
- Scope-propagation `unknown` test (toggle one graph scope off ~60 s, then on).
- G5 full keyboard-only + screen-reader pass; reduced motion and contrast.
- T8 p95, timed install ≤120 s by an independent admin, soak (30 invocations),
  token rotation (the token pasted in chat must be revoked and replaced).
