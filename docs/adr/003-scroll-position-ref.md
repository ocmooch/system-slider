# 003 — Scroll position in useRef; promoted to state on snap only

Date: —
Status: accepted
Applies to: U1, U2, S2

## Context

Scroll position changes on every animation frame during momentum and lerp. Storing it in React state would trigger a component re-render on every frame. Chrome position has the same problem — tracking it per-frame in state would cause re-renders during drag and introduce a second source of truth that could diverge from `currentIndex`.

## Decision

Scroll position lives in `useRef` inside `useSliderScroll`. It is promoted to state (`currentIndex`) only when snap resolves to a new entry. Chrome position follows the same pattern — derived from `currentIndex` at render time via CSS, not tracked per-frame in state. Chrome lerp is applied continuously in the animation loop so the thumb tracks rapid scroll without teleporting.

## Consequences

No re-renders occur during scroll animation. Components re-render only on settled state changes (snap resolution). This pattern is binding for any future position-adjacent value: keep in ref during animation, promote to state on resolution only. `currentIndex` is the single source of truth for both stage and chrome position.
