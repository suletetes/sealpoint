# Sealpoint — Design & Technical Specification

**Document:** `desig.md` · **Version:** 1.1 · **Date:** 27 Nov 2026 · **Status:** CONDITIONAL — execution begins only after G0 (including T0.5 UI Kit footer test) passes. Superseded by `AUDIT-2026-11-27.md` where they conflict.
**Contains:** Phase 2 (UX/UI design) and Phase 3 (technical architecture)

---

## 2.0 Skills explicitly applied in this section

- **UX Research & Information Architecture** — task flows, state model, decision-owner mental model.
- **UI/UX Pro Max** — priority order: accessibility → interaction → performance → layout → typography/colour → motion. Applied as constraints, not suggestions.
- **Design System Engineering** — token architecture, no hardcoded hex, typographic hierarchy, chrome stability, motion timing, nested radii discipline.
- **WCAG 2.2 AA Audit Patterns** — automated + manual verification plan, mapping to specific success criteria.
- **Interaction Design** — status transitions, progressive disclosure, destructive-action guardrails.
- **Frontend Component Architecture** — UI Kit modal component tree, state ownership, loading order.
- **System Design & Security Architecture** — data flow, storage schema, authorisation boundaries, resilience.

**Platform constraint that governs all design decisions:** the surface is a **Forge UI Kit modal** launched from `confluence:contentBylineItem` with `viewportContainer: modal`. This is not a standalone web app: there is no URL routing, no custom font loading, no arbitrary CSS, and no control over browser chrome. Every design decision below respects that boundary. A design that assumes a full-page canvas would fail on day one.

---

## Phase 2 — Design Specification

### 2.1 UX & Information Architecture

**Design principle:** the interface is an *instrument*, not a dashboard. It shows one decision at a time, answers one question — "does this still hold?" — and gets out of the way. Density is moderate; whitespace is used to separate evidence states, not to decorate.

#### Primary flow — verify a decision

1. User opens a Confluence page → sees `Sealpoint` in the content byline.
2. Click → modal opens on **Decision overview**.
3. If no decision recorded → **Empty** state with one action: "Record this decision."
4. If recorded but unsealed → **Unsealed** state with evidence preview and "Seal decision."
5. If sealed → Overview shows decision statement, owner, seal age, evidence count, and a primary action "Check decision."
6. Check runs → **Checking** progress (fixed-height status region, step counter).
7. Result → **Supported** or **Unsupported** state.
8. Unsupported → evidence table with `changed / unchanged / unknown`; primary action "Record re-confirmation."
9. Secondary action: "Simulate change (demo data)" — available only on sample pages, visually separated.

#### Secondary flows

- **Load sample data** — 3-step counter, cleanup action.
- **Supersede decision** — select a successor decision; prior seal becomes historical.
- **Rovo cross-decision check** — chat surface, no page open required.
- **MCP check** — external client, JSON result.

#### Information architecture (single modal, five sections)

| Section | Contains | When visible |
|---|---|---|
| Header | Decision title, status lozenge, seal age | Always |
| Statement | Decision text, owner, timestamp | Always |
| Evidence | Table of 1–25 objects, ARI, type, sealed state, current state, source link | After assembly |
| Status | Result summary + per-object reasons | After check |
| Actions | Seal / Check / Re-confirm / Supersede / Simulate / Cleanup | Context-dependent |

There are no tabs. Tabs would hide the evidence table from the judge and add a second interaction to discover the core value. Single scrollable column, fixed action footer.

#### Key interaction patterns

- **Progressive disclosure:** evidence row expands to show sealed vs current values; collapsed by default.
- **Fixed action footer:** primary action never moves as status text changes. This is chrome stability — status text is one line, ellipsised, with reserved height.
- **Destructive-action guardrail:** "Record re-confirmation" requires a second confirmation click and states that a new seal version will be created; no silent overwrite.
- **No colour-only meaning:** every status has an icon, a text label and a lozenge.
- **No emoji as icons:** SVG/icon components from the Atlassian icon set only.

#### State matrix (copy is part of the spec)

| State | Trigger | Visual | Primary copy | Action |
|---|---|---|---|---|
| Empty | No decision on page | Centred illustration placeholder, one button | "No decision recorded on this page." | Record this decision |
| Assembling | Graph queries running | Skeleton rows matching final table height | "Assembling evidence from Teamwork Graph…" | Disabled |
| Evidence unavailable | Graph refused/empty | Inline warning, no seal button | "Evidence could not be assembled. No seal was created." | Retry |
| Unsealed | Evidence ready, no seal | Neutral lozenge | "N evidence objects ready to seal" (count is graph-dependent). | Seal decision |
| Seal confirmation | Seal written | Success inline message | "Sealed at 14:32 UTC · 5 objects." | Check decision |
| Checking | REST re-check running | Fixed-height progress, step counter | "Checking 3 of 5 objects…" | Disabled |
| Supported | All unchanged | Success banner | "All sealed evidence is unchanged." | Re-check |
| Unsupported | ≥1 changed | Warning banner + change table | "2 of the sealed evidence objects changed" (count is graph-dependent) | Record re-confirmation |
| Partial/unknown | ≥1 unknown | Amber rows, excluded count | "1 object could not be checked. It is not counted as unchanged." | Retry unknown |
| Superseded | Decision has successor | Historical lozenge, muted styling | "This decision was superseded by <title>." | View successor |
| Permission denied | User lacks object access | Specific error near object | "You cannot view this object. It is marked unknown." | None |

#### Accessibility (WCAG 2.2 AA minimum — non-negotiable)

| Criterion | Implementation |
|---|---|
| 1.4.3 Contrast (Minimum) | All text ≥4.5:1; use Atlassian token pairs, never custom low-contrast greys |
| 1.4.11 Non-text Contrast | Lozenge borders, focus rings and status icons ≥3:1 against adjacent surface |
| 2.1.1 Keyboard | Every action reachable and operable by keyboard; modal focus trapped, Escape closes |
| 2.4.3 Focus Order | DOM order = visual order: header → statement → evidence → status → actions |
| 2.4.7 Focus Visible | Visible focus ring on all interactive elements; never remove outline |
| 2.4.11 Focus Not Obscured | Fixed footer must not overlap focused row; scroll container has bottom padding |
| 2.5.8 Target Size | All controls ≥24×24 CSS px; primary buttons ≥32 px height |
| 3.3.1 Error Identification | Errors are text, tied to the specific object or field, not a generic toast |
| 4.1.3 Status Messages | Result summary announced via `role="status"` / `aria-live="polite"`; no focus steal |
| 1.3.1 Info and Relationships | Evidence table uses semantic table markup with row/column headers |
| 2.3.1 / reduced motion | Transitions respect `prefers-reduced-motion`; state conveyed by text and icon, never animation alone |

**Verification method:** automated scan (axe/Lighthouse) on the rendered modal UI Kit tree where supported, plus manual keyboard-only and screen-reader passes. Automated alone is insufficient. Document results and residual risk.

---

### 2.2 Visual & UI Design Direction

**Philosophy: "calm authority."** This is an evidence instrument used at decision points. It should feel like a well-made measuring tool: restrained, legible, unambiguous, slightly formal. No gradients, no glass, no decorative motion, no marketing voice. The visual system earns trust by being quiet and exact.

**Colour system — token-based, no hardcoded hex.**

- Use **Atlassian Design System tokens** supplied by UI Kit. Foreground: primary/secondary/muted text. Background: base/raised/overlay. Border: subtle/default/emphasis. Semantic: success/warning/danger/info.
- **Colour carries meaning only**: neutral builds structure; semantic tokens mark status. One accent (primary action), not five.
- Status mapping: `unchanged` = success, `changed` = danger/warning, `unknown` = warning with distinct icon, `superseded` = neutral/muted.
- Every status label includes text, e.g. "Changed — ORB-41 reopened", so colour is redundant, not primary.
- Interactive states gain contrast on hover/focus; never lighten toward the background.
- Contrast decisions: WCAG 2 ratio as compliance floor, perceptual judgement for comfort.

**Typography scale.**

- Use UI Kit `Text` and `Heading` components; do not load custom fonts or override families.
- Hierarchy: Heading (decision title) → Body (statement, reasons) → Caption (ARI, timestamps, object type).
- Evidence identifiers (ORB-41, ARIs) are monospaced with tabular alignment **because they are data**, not decoration. Decorative monospace microtext is prohibited.
- Body line-height ~1.5; measure limited to ~75 characters in the statement block.
- Sizes follow the host product's scale; no independent pixel scale.

**Spacing & layout.**

- 8-point spacing system (4/8/16/24/32). Comfortable density; no cramped rows.
- Single column, max content width ~720 px inside the modal.
- Evidence table columns: Object (flex) | Type (fixed) | State (fixed) | Reason (flex). Source link in the expanded row.
- Nested radii rule: child radius ≤ parent radius; concentric where possible.
- Fixed action footer; scroll only the content region.

**Elevation, depth, motion.**

- Elevation: modal overlay only; no stacked card shadows inside. Separate by border and spacing, not shadow.
- Motion: 150 ms for micro-interactions, 200–250 ms for state transitions, ease-out. Transform/opacity only. Respect `prefers-reduced-motion`. No animation is required to understand a state.
- Chrome stability: the status line is one line, `nowrap` + ellipsis, with reserved height. Status text must never resize the footer or move the primary action.

**Light/dark mode.** Inherit the host Confluence theme via tokens. No custom theme switching, no hardcoded colours. Both modes verified before submission.

---

### 2.3 Key Screens & States (detailed)

**Screen A — Decision overview (default).**
Top: decision title as Heading, status lozenge top-right, "Sealed 6 days ago" caption. Statement block in body text. Small owner line. Evidence section header with count. Evidence table collapsed rows. Footer: primary "Check decision", secondary "View seal record". Micro-interaction: hovering an evidence row raises border contrast only — no movement, no scale.

**Screen B — Seal confirmation.**
Inline success message below header: "Sealed at 14:32 UTC · 5 objects." Evidence rows switch from candidate styling to sealed styling with a small lock icon. Lozenge changes from "Unsealed" to "Sealed". Primary action changes to "Check decision". No celebratory animation.

**Screen C — Evidence detail (expanded row).**
Shows sealed value vs current value as two aligned rows, object ARI in monospace, source link as a proper link component, and a one-line explanation of why this object was selected from the graph. This screen is the proof that the graph is load-bearing — a judge can see *where each object came from*.

**Screen D — Unsupported result (the aha).**
Warning banner: "Decision no longer supported." Sub-line: "2 of the sealed evidence objects changed" (count is graph-dependent). Changed rows show exact text: `ORB-41 — sealed "Done", found "In Progress"` and `Page "Pricing migration runbook" — sealed version 7, found version 8`. Goals may appear as a graph-derived state change (`goalType.state` / latest `AtlassianGoalUpdate.newState`) but "goal unlinked" is not a demo path: no documented mutation unlinks a work item from a goal. Unchanged rows are subdued. Unknown rows are amber and explicitly excluded from the count. Footer: "Record re-confirmation" (primary), "View seal record" (secondary). Screen-reader announcement carries the summary only, not every row.

**Screen E — Evidence unavailable / degraded.**
Inline warning at the point of assembly: "Evidence could not be assembled from Teamwork Graph. No seal was created." No disabled-looking primary button with a mystery reason; the reason is on screen. Retry is secondary. This state is shown briefly in the video to prove the graph is load-bearing, then dismissed.

**Screen F — Superseded / historical.**
Muted lozenge, decision text remains readable, banner: "This decision was superseded by <title> on <date>." Evidence check is still available but labelled historical. Prevents a judge from treating an old decision as live.

---

### 2.4 Design System Notes

**Decision: adopt the Atlassian Design System / UI Kit primitives. Do not create a custom design system.** Rationale: native feel inside Confluence, accessible defaults, theme inheritance, and zero font-loading risk. A bespoke system would fight the host, cost days, and score worse on Design.

**Reusable components to build (thin wrappers over UI Kit):**

| Component | Purpose |
|---|---|
| `DecisionHeader` | Title, lozenge, seal age |
| `EvidenceTable` | Semantic table, expandable rows, ARI/type/state columns |
| `EvidenceRow` | One object with sealed/found comparison |
| `StatusBanner` | Supported / Unsupported / Unknown / Unavailable, with icon + text |
| `ProgressRegion` | Fixed-height step counter, announced politely |
| `ActionFooter` | Primary/secondary actions, stable geometry |
| `SealRecordDialog` | Timestamp, hash prefix, sealer, chain |

**Anti-patterns explicitly prohibited:** emoji icons; colour-only status; layout-shifting status text; custom fonts; hardcoded hex; generic toasts for object-specific errors; tabs hiding evidence; decorative animation; " AI-powered" marketing copy in the UI.

---

## Phase 3 — Technical Design & Architecture

### 3.1 High-level architecture

```
Confluence page (byline item)
        │  UI Kit modal (resource: main, render: native)
        ▼
Forge resolver functions ────────┐
        │                        │
        ├── Teamwork Graph API   │  curated queries, api.asUser().requestTeamworkGraph()
        │      (evidence assembly, load-bearing)
        ├── Confluence REST v2   │  read page, write re-confirmation/sample
        ├── Jira REST            │  re-check sample issue state
        └── Forge KVS            │  seals, snapshots, supersession chain
                                 ▼
                     rovo:agent + rovo:skill + 3 actions
                                 │
                          rovo:mcp (3 tools)
                                 │
                    external MCP client (admin-enabled)
```

### 3.2 Frontend architecture

- **Framework:** UI Kit (`@forge/react`) inside a `confluence:contentBylineItem` modal. No custom UI/iframe — avoids sandbox link restrictions and theme drift.
- **State:** component-local `useState` + `useEffect`; a single `viewModel` object (`decision`, `evidence[]`, `checkResult`, `uiState`). No external state library; no router.
- **Loading order:** request decision + evidence on modal open; render skeleton rows sized to the final table to prevent layout shift; never show an empty table that later fills.
- **Component tree:** `App → DecisionHeader → Statement → EvidenceTable → StatusBanner → ActionFooter → SealRecordDialog`.
- **Context:** `useProductContext()` for page id, space key and account context; authorisation always from resolver-side `context.accountId`.
- **Error boundary:** any uncaught error renders a recoverable state with a specific message, never a blank modal.

### 3.3 Backend / data architecture

**Storage (Forge KVS):**

```
key: seal::<pageId>::<decisionId>
{
  decisionId, pageId, statement,
  sealerAccountId, sealedAt (ISO-8601),
  evidence: [ { ari, type, label, url, sealedState: {...} } ],
  hash: "sha256:<hex>",
  version: integer,
  supersededBy: decisionId | null,
  previousVersion: decisionId | null
}
```

Hash input is canonicalised: sorted ARIs followed by sorted key/value pairs of each state object. A change in key order must not produce a false change.

**Graph evidence assembly:** curated queries only. Start with `jiraWorkItemGoals`, `confluencePageLinkedConfluencePages`, and related typed fields. Declare `read:graph:<type>:<vendor>` per object type, including intermediates. Paginate with `first`/`after`; 25-row cap; propagate ~1 min after scope changes. Query the live schema at `GET https://<site>.atlassian.net/gateway/api/graphql/twg/schema` on Day 1 — do not trust a static field list.

**State re-check:** parallel REST calls per evidence object with a bounded concurrency of 5 and retry-with-backoff. Each result is `changed | unchanged | unknown` with a reason. Unknown never counts as unchanged.

**Agent/MCP actions:** `getDecision`, `listUnsupportedDecisions`, `verifyDecision`. All are `GET` (read-only). Writes happen only in resolver-driven UI flows. `listUnsupportedDecisions` iterates seals visible to the caller and reuses the same check function — one implementation, three surfaces.

### 3.4 Key decisions & rationale

| Decision | Rationale | Rejected alternative |
|---|---|---|
| Confluence only | Solo feasibility; TWG works for Confluence-installed apps | Jira + Confluence install (two products, double setup friction) |
| Curated queries | No registration delay; typed; stability guarantee | Persisted Cypher (extra setup) / raw Cypher (unavailable to new apps) |
| UI Kit modal | Native feel, theme inheritance, accessible defaults | Custom UI iframe (sandbox link restrictions, theme drift) |
| Seal ARIs + states, not page HTML | Detects meaning changes in linked objects; distinguishes "page changed" from "decision unsupported" | Hash page content (v1, scored 68%) |
| Unknown as third state | Prevents silent false-negatives on missing scopes/rate limits | Binary changed/unchanged |
| Refuse to seal without evidence | Makes graph load-bearing and demonstrable | Seal empty set (decorative graph, v1 flaw) |
| No graph data through external MCP | Conservative on an unanswered community question | Return raw graph results |
| No Forge LLM | No credits; cost during judging uncertain | LLM-based reasoning |

### 3.5 Third-party services / APIs

Atlassian Teamwork Graph API (Preview), Confluence Cloud REST v2, Jira Cloud REST, Forge KVS, Rovo agent/MCP modules, Atlassian Design System / UI Kit. No external paid services, no external hosting.

### 3.6 Security & privacy

- All graph calls `asUser()`; permission-filtered results.
- Authorisation from `context.accountId`, never LLM inputs.
- External MCP exposure disabled by default; admin enables; OAuth 2.1 consent; user's own permissions apply.
- No PII in logs beyond `accountId`; no graph data egress.
- Scope list documented in `JUDGES.md`; org-admin requirement stated.
- Re-confirmation is explicit and versioned; no silent overwrite.

### 3.7 Performance strategy

Parallel evidence fetch (max 5 concurrent); 30 s in-memory cache of evidence assembly; fixed-height progress region; skeleton sized to final table; check target p95 ≤3 s for 5 objects; sample load ≤60 s with step counter.

### 3.8 Offline / resilience strategy

No offline mode. Resilience: missing scope → refuse; rate limit → retry with backoff, then `unknown`; timeout → `unknown`; empty graph → refuse; expired seal version → report explicitly. The app must degrade to *honest refusal*, never to a fabricated success.
