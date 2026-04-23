# 001 — Adapter pattern for all external dependencies

Date: —
Status: accepted

## Context

The project has four key external dependency boundaries: scroll engine, state management, image sourcing, and server-side cache. Without an explicit adapter boundary at each, components would import implementation details directly, making dependency replacement risky and changes disruptive.

## Decision

Wrap each external dependency behind a named adapter interface. No component imports implementation details directly.

| Dependency | Adapter |
|---|---|
| Scroll engine | `useSliderScroll` hook |
| State management | `useAppState` hook |
| Image sourcing | `fetchEntryImage(searchTerm)` function |
| Server-side cache | `cache.get` / `cache.set` interface |

## Consequences

Replacing a dependency (e.g., Zustand for `useReducer`, Redis for in-memory cache, generative API for Wikimedia) requires changes in one file only. Components remain stable across dependency swaps. The adapter interface is the contract — changes to the interface require re-verification of all consumers.
