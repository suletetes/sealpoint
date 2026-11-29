# Sealpoint v2 — demo script (written before the code)

## The five lines

1. **Problem (~30%).** "I approved a decision to retire the legacy pricing service. Six weeks later, the evidence behind it quietly stopped being true — a defect was reopened and the runbook it relied on was edited. Nobody noticed until we shipped."
2. **Before-state.** "Decision pages are static. To check one, I open five different links, compare them to what I remember deciding, and hope I didn't miss one."
3. **Trigger.** "I open the decision and click *Check decision*." Say exactly what to watch for.
4. **Aha (<60 s in).** *"Decision no longer supported — ORB-41 reopened after sign-off; 'Pricing migration runbook' edited after sign-off. 2 of the sealed evidence objects changed."* (Count is graph-dependent; the aha is the two **named** objects, not the number.) Hold three seconds. Then click *View evidence* to show each object with its sealed and current state.
5. **Close.** "The same check runs across every decision in Rovo Chat and from my own MCP client. A decision should be able to tell you when it stopped being true."

## 4-minute storyboard

| Time | Screen | Action |
|---|---|---|
| 0:00–0:40 | Title → decision page | Named persona; "five links, one decision, six weeks later". No product yet. |
| 0:40–0:55 | The static decision page | Show the decision text plus its evidence links (typically 3–5, graph-dependent). Ask: which of these still holds? |
| 0:55–1:10 | Byline → panel | "I click Check decision." Step indicator visible. |
| 1:10–1:25 | Live detection | Graph calls + REST re-checks resolve. No spinner longer than a few seconds; cache evidence. |
| 1:25–1:50 | **Aha** | Invalidated banner with two named objects. Hold. |
| 1:50–2:10 | Evidence list | Each row: object, sealed state, current state, source link. Click one to prove it is real. |
| 2:10–2:30 | Restore / acknowledge | "Record re-confirmation" writes a new decision version, keeping the old seal in the chain. |
| 2:30–2:55 | Rovo Chat | Ask *"Which of my decisions are no longer supported?"* Two decisions listed, with reasons. |
| 2:55–3:15 | MCP client | Call `listUnsupportedDecisions`; same JSON result. |
| 3:15–3:40 | Close | Impact line + original closing sentence. |

## Why every surface earns its place

- **Confluence panel** answers "is *this* decision still valid?" — single decision, deep evidence.
- **Rovo agent** answers "which of *all my* decisions are invalid?" — impossible from a single page.
- **MCP** lets a customer's own agent ask the same question without opening Confluence.
- **Teamwork Graph** builds the evidence list in the first place. Remove it and the panel has nothing to seal — which is exactly what you show in the fallback slide of the video, briefly and honestly.

## Q&A prep

- **"Isn't this just a link checker?"** A link checker tells you a URL is dead. This tells you a *decision* is unsupported because an object still exists but changed meaning — a defect reopened, a linked runbook edited, an owner removed.
- **"Why not just re-read the decision page?"** The page records what you decided, not what was true at the time. The seal is the difference between those two states.
- **"Where does the graph actually matter?"** It supplies the evidence set: linked work items, pull requests, goals, pages, owners. We query it with curated queries; the panel is then a view over graph results, not a manual list.
- **"What if the graph is unavailable?"** The panel says evidence could not be assembled and does not offer a seal. That is deliberate — sealing an incomplete evidence set would be worse than showing nothing.
- **"What if someone legitimately changes an object?"** They can re-confirm the decision, which writes a new seal and keeps the old one in the chain. Nothing is silently overwritten.
- **"Which parts did AI write?"** Boilerplate and scaffolding. The diff, seal and supersession logic were hand-written and have unit tests.
- **"Why Confluence only?"** Deliberate solo scope. The graph supplies cross-product context without requiring the judge to install three products.

## Demo defence

- Record twice. Run the live path five times, once on a decision page you did not create.
- The "simulate change" helper calls the **real** Jira and Confluence APIs to mutate sample data; the detector then reads real state. Say that out loud in the video so nobody thinks the result is canned.
- If the live run fails: "For reliability, here is the recording of the same flow" — continue without breaking narrative.
- The video must explicitly demonstrate the MCP and TWG bonuses. A quiet config line will not do.
