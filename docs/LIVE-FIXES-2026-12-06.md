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

## G5 accessibility findings 2026-12-08

- AX audit of the live modal: `role="dialog"`, `aria-modal="true"`,
  `aria-labelledby` present; all buttons have accessible names; the evidence
  table has header cells; no unnamed controls.
- Fixed after the audit: removed a redundant inner `Heading` (H1 → H3 → H2
  order), and gave both text fields explicit `label` + `name`.
- Keyboard-only: Tab cycles within the modal (Close → Check → re-confirm →
  successor input → View seal record → sample buttons → back to Close), never
  escaping to the page behind; Escape closes and focus returns to the byline
  button. `role="status"` is on the progress region.
- Contrast: body text is ~14:1 (passes AA). UI Kit's link colour is ~4.2:1 at
  14px, platform-owned.
- Reduced motion: the preference is detected, but the app cannot suppress UI
  Kit's own micro-transitions. Sealpoint runs in an iframe while UI Kit renders
  into the product document, so an injected override never reaches it. Sealpoint
  itself defines no animation; every state is readable without motion.

## `unknown` verified live 2026-12-08

Deleted one sealed sample Jira issue (`ENGS-34`), then ran Check on the 5-object
seal. Server log: `outcome: partial, changed: 0, unknown: 1, total: 5` (699 ms).
The deleted object was reported `unknown`, never `unchanged`, and `unknown` was
excluded from the changed count. This exercises the same FR-08 rule as a
missing scope (an empty re-query must not be read as "link removed" or
"unchanged"). The scope-toggle variant still requires admin re-consent.

## Additional live results 2026-12-08

- **G8-style run on a page not created by me**: the sample helper's
  `Decision: retire the legacy pricing service` page (3932220) sealed 5 objects
  and Check returned `supported` with every object `unchanged`. The strict G8
  wording (page authored by a different user) still needs a second account.
- **T8.2 timing**: `forge install --upgrade` for Confluence took **9.6 s**
  (limit 120 s), measured by me, not an independent admin.
- **Heading order** after the AX fix is H1 "Sealpoint" → H2 (SectionMessage);
  the redundant H3 was removed.

## Rovo agent verified live 2026-12-16

In Rovo Chat on `one-atlas-mmdg.atlassian.net`, @mentioning **Decision
Integrity Checker** (the `rovo:agent` module) returned "No unsupported
decisions found." The agent is reachable and its actions run.

## Rovo Studio tools verified live 2026-12-17

Rovo Studio (`studio.atlassian.com`) → Tools lists a **Sealpoint** category
with all six tools from the manifest: Get decision, List unsupported
decisions, Verify decision, MCP get decision, MCP list unsupported decisions,
MCP verify decision (all "(development)"). The `rovo:mcp` tool surface is
registered and discoverable. Tool execution was exercised through the agent;
external MCP clients still need an admin to enable connections and complete
OAuth consent.

## Token rotation 2026-12-09 (DONE)

- Atlassian step-up was completed in the browser; a new Forge-scoped token
  (`FORGE_ROTATED_2026-12-08`, 16 Forge scopes, expires 2027-12-08) replaced the
  exposed `API_TOKEN`, which was revoked.
- The new token lives only in the gitignored `.env` and was never printed. The
  CLI stored session was logged out, so Forge commands need `FORGE_EMAIL` +
  `FORGE_API_TOKEN` from `.env` (or a fresh `forge login`) in each shell.

## Scope-toggle attempt 2026-12-06 (inconclusive)

Removing `read:graph:issue:jira` from the manifest, deploying with a major-version
approval, and running `forge install --upgrade` did **not** revoke the already
granted scope: Check still returned `supported` for all three objects. The
installation keeps prior grants until an admin re-consents, so this could not
prove the `unknown` path live. The scope was restored and the app re-deployed
immediately. The `unknown`-on-graph-failure behaviour remains covered by unit
tests (`tests/failure.test.js`, `tests/regression.test.js`) and by the
`NullValueInNonNullableField` partial-note path observed live.

## Measured 2026-12-06

- **T8.1 p95 (server-side)**: 5 checks on a 3-object seal gave
  `durationMs` 866, 595, 578, 579, 562 → p95 866 ms, median 579 ms, against
  NFR-01 p95 ≤3 s. (5-object p95 was not directly measured.)
- **T8.3 soak**: 30 Check invocations completed with no timeout or OOM;
  structured logs are 2–3 lines per invocation (cap `<100`) and each line is
  far below 200 KB. Egress is bounded by 1 graph query + ≤1 REST call per
  object per check.
- **kvs.transact**: covered by `tests/transaction.test.js` (optimistic-lock
  `CONDITIONAL_CHECK_FAILED` surfaces; clean transaction writes the viewer
  index + version entity). `npm test` 70/70.
