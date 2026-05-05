# Pre-Build Declaration — U6: Star Field Canvas

> **Artifact format:** Browser artifact (HTML/CSS/JS). Served at `http://localhost:3001/artifacts/u6-star-field/`. Evaluated in browser — not terminal. Same format as U1–U5 spikes.

---

## Spike goal

Evaluate a canvas-based parallax star field driven by simulated scroll delta. Confirm that depth layers create a sense of travel through space, not of a list being scrolled. Confirm that `ENABLE_STAR_FIELD = false` cleanly disables the effect with no canvas element or RAF loop overhead.

---

## Hardcoded test input

Simulated scroll delta stream — generated locally within the spike (auto-scroll oscillation or tuning panel drive). No dependency on the live U1 scroll engine for evaluation. The delta value is a float representing frame-to-frame position change; it is the same shape U1 will expose via `offset` at integration.

---

## Exit condition

All four must be observable in the browser:

1. Stars render across all `STAR_LAYERS` depth layers with distinct visual character (size, brightness)
2. Each layer moves at a visibly different rate — foreground layers faster than background
3. The overall effect reads as **travel through space**, not as a list being scrolled
4. Setting `ENABLE_STAR_FIELD = false` (constant or tuning panel toggle) produces a clean dark background with no canvas element and no RAF activity

---

## Dependencies

- [x] **U1** — scroll engine spike complete; `offset` (float, per-frame scroll position) is the known parallax input
- [x] **S1** — constants spike complete; `STAR_LAYERS` and `ENABLE_STAR_FIELD` are already defined

---

## Scope

### In scope

- Canvas 2D rendering (native browser API, no library)
- `STAR_LAYERS` depth layers (default 3 from S1; treat as runtime constant, not hardcoded)
- Parallax: each layer has a speed multiplier; delta × multiplier drives per-frame translation
- Star visual character by layer: foreground = larger, brighter; background = smaller, dimmer
- Star initialization: random x/y positions distributed across canvas area per layer
- `ENABLE_STAR_FIELD` toggle: `false` skips canvas creation and RAF start entirely
- Tuning panel (current spike block): star density per layer, parallax speed multiplier per layer, toggle control
- Canvas resize: reinitialize stars on window resize (debounced ~150ms)

### Out of scope

| Excluded | Reason |
|---|---|
| Live U1 scroll integration | Integration at app assembly step — spike uses simulated delta |
| Star twinkle / opacity pulsing | Adds complexity; evaluate baseline parallax first |
| Non-circle star shapes | Circles sufficient to confirm the travel effect |
| Orientation switching (horizontal ↔ vertical) | U1 deferred this to integration; U6 follows the same pattern |

---

## Key implementation calls

- **RAF loop owns all canvas writes** — no direct canvas operations outside the loop (same discipline as U1 animation loop)
- **Delta computation:** `delta = currentOffset − previousOffset`; store previous offset in a ref updated each frame
- **Layer ordering:** Layer 0 = foreground (fastest, largest, brightest, highest opacity); Layer `STAR_LAYERS - 1` = background (slowest, smallest, dimmest)
- **Speed constants:** foreground multiplier ≈ 1.0; background multiplier ≈ 0.2–0.3; tune in spike
- **Star wrapping:** stars that scroll off one edge reappear on the opposite edge (seamless tiling)
- **Canvas position:** absolute behind the slider stage; `z-index: -1`; 100vw × 100vh
- **Star color:** `rgba(255, 255, 255, opacity)` — opacity varies by layer (foreground ~0.8, background ~0.3)

---

## Tuning panel structure

**Current spike block (expanded):**
- Star density: slider per layer (e.g. 50–300 stars)
- Parallax multiplier: slider per layer (0.05–1.5)
- Enable/disable toggle

**Inherited blocks (collapsed):** U1, U2, U3, U4, U5 feel values — accessible but deprioritized per artifact-standards convention.

**Fixture section:** scroll delta driver (auto-oscillate speed, or manual delta input).

---

## Integration note

At app assembly, U6 consumes the `offset` float exposed by `useSliderScroll` (the same value used for chrome positioning). The canvas element is mounted behind the slider stage at a fixed `z-index`. `ENABLE_STAR_FIELD` from S1 constants gates canvas creation — if `false`, no canvas element is inserted into the DOM.

---

## Provisional adapter contract

**Consumes:** `offset: number` (per-frame float from `useSliderScroll`)

**Exposes:** `<StarField />` React component (or canvas mount function) — accepts `offset` prop; manages its own RAF loop; no output

---

## Open questions

- **Star density sweet spot** — resolved in spike via tuning panel; confirmed values go into `feel-values.md`
- **Multiplier range** — resolved in spike; confirmed values go into `feel-values.md`
- **Performance on mid-range Android** — flagged for Step 16 performance audit; if star field can't hit 60fps, `ENABLE_STAR_FIELD = false` is the mitigation
