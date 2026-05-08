# Post-Build — U6: Star Field Canvas

> Completed 2026-05-08

---

## Confirmed feel values

| Parameter | Layer 0 (foreground) | Layer 1 (mid) | Layer 2 (background) |
|---|---|---|---|
| `starCount` | 20 | 100 | 250 |
| `speedMult` | 1.0 | 0.5 | 0.2 |
| `starRadius` (px) | 1.5 | 1.2 | 0.8 |
| `starOpacity` | 0.6 | 0.4 | 0.3 |

**Density inversion:** background layer has more stars (250) than foreground (20). This creates the correct depth illusion — the "distant" layer is dense and dim; the "close" layer is sparse, larger, and moves fast. The opposite of the starting-default assumption.

---

## Non-obvious implementation calls

1. **z-index stacking:** Do not use `z-index: -1` on the canvas. It renders the canvas below the parent element's own background fill, making stars invisible. Position canvas as the first child of the stage element with `position: absolute; inset: 0` — DOM order places it behind subsequent siblings. No explicit `z-index` required.

2. **Delta direction:** `star.x -= delta * mult` (subtraction, not addition). Rightward scroll produces positive delta; stars must move leftward to match the entry track's `translateX(-position)` behavior in U1.

3. **Per-frame delta, not per-frame position:** The RAF loop reads the absolute offset each frame and computes `delta = currentOffset - prevOffset`. This is the correct shape for integration — `useSliderScroll` will expose an absolute `position` ref; `StarField` computes its own delta internally.

4. **Batched canvas draw:** One `ctx.beginPath()` + `ctx.fill()` per layer (not per star). Use `ctx.moveTo(star.x + r, star.y)` before each `ctx.arc()` to prevent implicit connecting lines between stars.

5. **Resize:** Debounced 150ms; reinitializes all star positions on new canvas dimensions.

---

## Integration contract

**Consumes:** `scrollOffsetRef: React.RefObject<number>` — the same `position` ref from `useSliderScroll`, renamed for intent clarity.

**Exposes:** `<StarField scrollOffsetRef={scrollOffsetRef} />` — manages its own RAF loop; no output.

**Mount:** First child of the stage `<div>` in `SliderView`, before the entry track wrapper. No explicit `z-index` on canvas.
