# system-slider — App Specification (Hub)

> Version 1.3.4 | Phase 4 — Polish (in progress) | Last updated 2026-05-12

This file is the always-loaded spec hub. It contains the **Doc Map** (where to find anything), the project **Overview**, the **Key Invariants** (load-bearing rules the codebase enforces), and the current **Development Status**. Detailed reference content — component contracts, API routes, state, types, constants — lives in modules under `docs/spec/` and is loaded on demand using the Doc Map below.

This hub does not cover rationale (see `docs/adr/`), session history (see `docs/_progress.md`), working practices (see `docs/methodology.md`), or API design detail (see `docs/architecture/api.md`).

---

## Doc Map

The primary navigation surface. When working on a topic, read the listed file using the `Read` tool before answering or editing.

| Read when… | File |
|---|---|
| Working on a UI component (U1–U6); design vision or visual behavior | `docs/spec/components.md` |
| Touching state shape, actions, data types, or constants | `docs/spec/data.md` |
| Working on an adapter (S1–S5) or API route (A1–A3); request/response shapes | `docs/spec/architecture.md` |
| Working on dev tooling — TuningContext, TuningPanel, TuningExport, /api/dev/tuning-export | `docs/spec/architecture.md` (Developer Tooling section) |
| Updating this spec (hub or any module); version bump rules; See also rules | `docs/spec/maintenance.md` |
| Planning, phase questions, "what's next" | `docs/roadmap.md` |
| Session history, recent component work, provisional contract notes | `docs/_progress.md` |
| Adapter doctrine, scroll principles, contract design, integration debugging | `docs/architecture.md` |
| API design detail — JSON schema, image sourcing strategy, loading flow | `docs/architecture/api.md` |
| Working practices, process, methodology | `docs/methodology.md` |
| Rationale behind an invariant or decision | `docs/adr/NNN-*.md` (linked via module See also lines) |

**Spec modules** (under `docs/spec/`) inherit the version from this hub and follow the maintenance protocol in `docs/spec/maintenance.md`. Each module section ends with a **See also** line — full-file references are bare paths; windowed reads use `[offset=N, limit=M]`.

---

## Overview

system-slider is a horizontally-scrolling, snapping entry slider. The user types a concept; the app generates a spectrum of related entries positioned along a thematic axis; the user navigates the spectrum spatially, reading facts about each entry. Entries can be re-framed with an alternate lens to produce a new spectrum.

**Framework:** Next.js 15, App Router, TypeScript  
**State:** `useReducer` + `useContext` via `useAppState` hook  
**Styling:** Tailwind CSS  
**Scroll:** Custom `useSliderScroll` hook  
**Canvas:** Vanilla canvas API (star field — U6)  
**AI:** Anthropic API via `@anthropic-ai/sdk`  
**Images:** Wikimedia Commons via `fetchEntryImage` adapter  
**Hosting:** Vercel  
**Container:** Docker (`node:lts-slim`)

**Current position:** Phase 3 (API Integration) complete. Phase 4 (Polish) in progress: U6 star field integrated; change-state animations integrated (Step 18); mobile testing, performance audit, demo polish remaining. Phase 5 (Hosting & Caching) planned. Phase 6 (Image Fidelity) planned. Phase 7 (Developer Tooling) complete: tuning panel independence (Step 25), tuning panel export & exit condition tracking (Step 26).

---

## Key Invariants

Rules the codebase enforces as of current state. Each links to its ADR where one exists. These rules are load-bearing — code that violates them is a bug.

1. **Entry count is dynamic.** Always `entries.length`. Never reference `ENTRY_COUNT` as the expected output count. Components that hardcode `ENTRY_COUNT` as a length assumption are bugs. — ADR-007

2. **Scroll position lives in `useRef`.** `useSliderScroll` writes position to a ref every animation frame; no React state is updated during scroll. Snap resolution promotes the new index to `ui.activeIndex` via `SET_ACTIVE_INDEX`. — ADR-003

3. **All scroll inputs feed through the animation loop.** Pointer drag, wheel, chrome drag, and programmatic `snapTo` all set velocity or target index; none write scroll position directly. The RAF loop is the only writer. — ADR-002

4. **Chrome position is derived, not stored.** `SliderChrome` thumb position is calculated from `currentIndex` and applied by the animation loop. No separate chrome position state exists. — ADR-008

5. **Chrome drag is coupled.** The chrome thumb moves with the user's finger in real time; snap resolves on pointer release using the same momentum + snap mechanics as the main scroll. — ADR-009

6. **Facts are framing-aware.** Facts are written through the active framing lens. Cache key = `entryId:framingId`. Applying a new framing invalidates all cached facts. — ADR-006

7. **User input is never interpolated into system prompts.** All three API routes place user-supplied content exclusively in the user turn. Input length capped at 200 chars at route boundary before forwarding to Claude. API responses are validated against Zod schemas before hydration into state. — ADR-012

8. **Two-tier axis principle.** The default axis orients (natural, grounding, expected). Reframe suggestions and user-supplied framings should be surprising — creative, lateral, or contrarian — not incremental variations of the default. — ADR-005

9. **All limits are named constants.** No magic numbers in component or hook logic. Any scroll feel value, entry rendering parameter, or timing constant not defined in `app/constants.ts` is a gap.

10. **Sort is client-side and non-destructive.** `APPLY_SORT` reorders the `entries` array but never mutates `entry.position`. The position field always reflects the original axis position and is the restore key for `CLEAR_SORT`. — ADR-013

---

## Development Status

### Phase matrix

| Phase | Steps | Work | Status |
|---|---|---|---|
| Phase 0 — Foundation | 1–3 | Scaffolding, constants, state design | complete |
| Phase 1 — MDS Components | 4–7 | U1, U2, U3, assembly | complete |
| Phase 2 — Feature Layer | 8–9 | U4, U5 | complete |
| Phase 3 — API Integration | 10–13 | S4, A1–A3, S5, prompt engineering, S3 | complete |
| Phase 4 — Polish | 14–19 | U6 star field, mobile testing, performance audit, change-state animations, demo polish | in progress |
| Phase 5 — Hosting & Caching | 20–22 | Rate limiting, Redis/Upstash cache swap, CACHE_MAX_SIZE review | not started |
| Phase 6 — Image Fidelity | 23–24 | Image representation consistency, image display refinement | not started |
| Phase 7 — Developer Tooling | 25–26 | Tuning panel independence, tuning panel export & return prompt | complete |

Phase 4 pre-build declarations live in `docs/todo/`.

### Component status matrix

| ID | Name | File(s) | Status | Contract | Module |
|---|---|---|---|---|---|
| U1 | Scroll Engine | `app/hooks/useSliderScroll.ts` | integrated | provisional | `docs/spec/components.md` |
| U2 | Slider Chrome | `app/components/SliderChrome.tsx` | integrated | provisional | `docs/spec/components.md` |
| U3 | Entry Card | `app/components/EntryCard.tsx` | integrated | provisional | `docs/spec/components.md` |
| U4 | Input Flow | `app/components/InputFlow.tsx` | integrated | provisional | `docs/spec/components.md` |
| U5 | Anchor Menu | `app/components/AnchorMenu.tsx` | integrated | provisional | `docs/spec/components.md` |
| U6 | Star Field Canvas | `app/components/StarField.tsx` | integrated | provisional | `docs/spec/components.md` |
| S1 | Constants & Schema | `app/constants.ts`, `lib/*/types.ts` | integrated | — | `docs/spec/architecture.md` |
| S2 | State Management | `app/state/` | integrated | provisional | `docs/spec/architecture.md` |
| S3 | Request Queue | `app/hooks/useFactsQueue.ts` | integrated | provisional | `docs/spec/architecture.md` |
| S4 | Image Sourcing | `lib/images/fetchEntryImage.ts` | integrated | provisional | `docs/spec/architecture.md` |
| S5 | Server-side Cache | `lib/spectrum/cache.ts` | integrated | provisional | `docs/spec/architecture.md` |
| A1 | /api/validate | `app/api/validate/`, `lib/validate/` | integrated | **verified** | `docs/spec/architecture.md` |
| A2 | /api/spectrum | `app/api/spectrum/`, `lib/spectrum/` | integrated | provisional | `docs/spec/architecture.md` |
| A3 | /api/facts | `app/api/facts/`, `lib/facts/` | integrated | provisional | `docs/spec/architecture.md` |
