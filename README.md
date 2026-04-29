# system-slider

An AI-powered demo that takes any user-inputted concept and places it within a greater system. Claude determines the appropriate system, selects a scale axis, populates a spectrum of peer entries, and provides contextual facts and imagery for each. The UI renders as a fullscreen, spatial, momentum-scroll slider — horizontal on desktop and landscape mobile, vertical on portrait mobile — letting users traverse the spectrum and explore neighbors.

The MVP establishes baseline functionality as a portfolio piece demonstrating creative Claude-in-Claude app development.

## How it works

1. User inputs a concept (e.g. "Bicycle")
2. Claude determines the system and axis (e.g. mechanical complexity), places the concept on a spectrum of peers, and returns structured JSON
3. The UI renders the spectrum as a snapping, momentum-scroll slider — the anchor concept centered, neighbors visible and recessed
4. Scrolling reveals neighbors; settling on an entry fetches one-sentence, axis-aware facts on demand

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js (App Router) |
| State | Native useReducer + useContext (`useAppState` hook) |
| Styling | Tailwind CSS |
| Animation / scroll | Custom implementation (`useSliderScroll` hook) |
| Canvas (star field) | Vanilla canvas API |
| AI | Anthropic API via `@anthropic-ai/sdk` |
| Images | Wikimedia Commons API (MVP) via `fetchEntryImage` adapter |
| Hosting | Vercel |
| Container | Docker (node:lts-slim) |

## Development

Work happens through spike artifacts — standalone HTML files generated from shared scaffold references and evaluated before values are locked in. No application source code exists yet; artifacts are generated on demand from `.claude/skills/artifact-standards/`.

See `docs/roadmap.md` for the current development position and phase plan.

## Docs

| File | Contents |
|---|---|
| `docs/architecture.md` | Adapter pattern, design vision, state, scroll, constants, adapter contracts |
| `docs/architecture/api.md` | API calls, JSON schema, image sourcing, loading strategy |
| `docs/design/` | Component specs, feature specs, UI layout |
| `docs/adr/` | Architecture Decision Records |
| `docs/decisions/` | Session-level implementation calls |
| `docs/_progress.md` | Component statuses, session notes, provisional adapter contracts |
| `docs/roadmap.md` | Phase-by-phase development sequence |
