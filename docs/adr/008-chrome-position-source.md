# 008 — Chrome position derived from currentIndex at render time

Date: —
Status: accepted
Applies to: U2

## Context

The slider chrome thumb must reflect the current scroll position. Tracking chrome position in its own state would cause re-renders on every drag frame and introduce a second source of truth that could diverge from `currentIndex`.

## Decision

Chrome position is always derived from `currentIndex` at render time via CSS — no separate chrome position lives in state. Chrome lerp is applied continuously in the animation loop (not only on snap resolution) so the thumb smoothly tracks rapid stage scroll without teleporting between index steps.

## Consequences

`currentIndex` is the single source of truth for both stage and chrome position (extending ADR 003). Continuous loop-applied lerp is required for smooth tracking — applying lerp only on snap resolution is insufficient. Chrome and stage can never diverge.
