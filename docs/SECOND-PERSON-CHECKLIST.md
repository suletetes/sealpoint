# Second-person checklist (T8.2, G8, screen reader, scope toggle)

Everything here needs someone other than the submitter, or a screen reader.
Site: `https://one-atlas-mmdg.atlassian.net` · App: Sealpoint
`ari:cloud:ecosystem::app/98ed8742-4622-4f54-910c-30c63462d71b`

## 1. T8.2 - independent admin install (≤120 s)

Ask another **organization admin** with their own Atlassian account:

1. Start a timer, open the final **production Sharing link** on a site that does
   not have Sealpoint installed.
2. Approve all requested scopes (18). Note every scope shown.
3. Stop the timer when the install confirmation appears. Target: **≤120 s**.
4. Open any Confluence page and confirm the **Sealpoint** byline renders.
5. Report: elapsed time, scope list, any warning shown.

## 2. G8 - clean runs on a page you did not create

Ask a teammate to create a fresh Confluence page (give them the site URL).

On that page, with Sealpoint installed:

1. Byline → **Load sample**. Wait until evidence is assembled (~5 min for new
   graph objects; the seal button stays disabled until then).
2. Enter a statement, then **Seal decision**. Record the object count.
3. **Check decision** immediately: expect `supported` and every object
   `unchanged`.
4. **Simulate change (demo data)** → **Check decision**: expect `unsupported`
   with a named object and field transition.
5. **Record re-confirmation** → version increments, prior version retained.
6. Repeat the seal/check pair twice more on two more fresh pages. Log times.

Pass: 3 runs, no refusal caused by code, no `unknown` reported as unchanged.

## 3. Screen-reader pass (NVDA or VoiceOver)

With the Sealpoint modal open on a page that has a sealed decision:

- NVDA (Windows) or VoiceOver (macOS) announces the dialog name "Sealpoint"
  when it opens.
- Tab order: Close → Check decision → Record re-confirmation → successor input
  → View seal record → sample buttons → back to Close. Focus never escapes the
  modal.
- During a Check, the progress region (`role="status"`) is announced.
- Escape closes the modal and focus returns to the Sealpoint byline button.
- Evidence table headers are announced.
- Record exact announcements for any control that sounds unlabeled or wrong.

## 4. Scope-toggle consent test (optional)

1. In the Confluence admin consent screen for Sealpoint, revoke one graph scope
   (e.g. `read:graph:issue:jira`) or uninstall and reinstall with that scope
   removed from the manifest.
2. Wait ~60 s, open a page with a sealed decision, run **Check decision**.
3. Expect every affected object `unknown`, never `unchanged`, and the summary
   "object(s) could not be checked".
4. Restore the scope, reinstall, wait ~60 s, run Check again: expect
   `supported`/`unsupported` with real data.

Note: changing the manifest alone does not revoke an already granted scope
(verified 2026-12-08); an admin re-consent is required.

## 5. MCP surface (optional, admin)

External MCP clients need an admin to enable Sealpoint tools at
**Apps → Sites → <site> → Connected apps**, then OAuth 2.1 consent. Without
that, use **Rovo Chat** and @mention **Decision Integrity Checker** (verified
working 2026-12-16).
