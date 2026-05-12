# 015 — CSS-variable composition for compound transforms

Date: 2026-05-12
Status: accepted
Applies to: U1, U3, Phase 4 Step 18 (change-state animations)

## Context

The slider has two motion systems that need to write to the same DOM elements:

1. **Per-frame proximity RAF** in `useSliderScroll` — writes scale and opacity on every entry card each animation frame based on distance from the active fractional index.
2. **Change-state animations** — FLIP shuffle (sort), cross-fade (reframe), and skeleton fade-in (initial load).

A prior integration attempt at change-state animations broke more than it fixed. The most likely cause was collision at the `transform` write surface: when the RAF loop wrote `element.style.transform = scale(...)` every frame, any other system trying to write `transform: translateX(...)` via a CSS transition was clobbered on the next RAF tick, restarting the transition every 16 ms.

## Decision

Per-frame RAF writes and animation-system writes must occupy **disjoint CSS custom property surfaces**, with the animation system's surface registered via `@property` so transform interpolation happens at the variable level rather than the computed-transform level.

Concretely:

```css
@property --flip-dx {
  syntax: '<length>';
  inherits: false;
  initial-value: 0px;
}

.entry-card {
  transform: translateX(var(--flip-dx, 0px)) scale(var(--proximity-scale, 1));
  opacity: var(--proximity-opacity, 1);
}

.entry-card.flip-active {
  transition: --flip-dx var(--shuffle-duration) var(--easing);
}
```

Write surfaces and ownership:

| Custom property | Owner | Write cadence | Registered via `@property`? |
|---|---|---|---|
| `--flip-dx` | FLIP orchestrator | On phase entry; transition resolves over duration | Yes (`<length>`) |
| `--proximity-scale` | `useSliderScroll` RAF | Every frame | No (no transition needed; written each tick) |
| `--proximity-opacity` | `useSliderScroll` RAF | Every frame | No (same reason) |
| Track-level CSS `opacity` | Cross-fade orchestrator (via `data-transition` attribute) | On phase entry; transition resolves over duration | n/a (native property) |

Because the variables are independent, the browser does not invalidate or restart the FLIP transition when the RAF writes proximity values every frame, even though both contribute to the same `transform` string.

## Consequences

- **Load-bearing.** Removing the `@property --flip-dx` registration regresses to the prior failure mode: any change to `--proximity-scale` triggers a `transform` recompute, which (without per-variable interpolation) restarts the FLIP transition.
- The proximity RAF and the FLIP transition are independent clocks, composed only at the CSS variable layer. They cannot collide.
- Track-level cross-fade uses native `opacity` (multiplies through children naturally) rather than another custom property — chosen to avoid registering another `@property` for no compositional benefit.
- Any future visual effect that needs to compose with the per-frame proximity RAF must follow this pattern: register its animatable contribution as a `@property` custom variable, never write `transform` or `opacity` shorthand directly on the card.
- Browser support is required for `@property` (Chromium 85+, Safari 16.4+, Firefox 128+). Older browsers degrade to the un-transitioned end state (still functionally correct, no shuffle animation).
- This ADR is the inverse of an anti-pattern in the Step 18 plan: "Do not pause or otherwise gate the RAF scroll loop on the transition system. The two clocks must remain independent; compose via CSS variables." Compose-via-variables is now the codified default.
