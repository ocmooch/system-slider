# Pre-Build: Mobile Portrait Propagation

**Status:** Ready — shared scaffold updated, mds-assembly verified  
**Target session:** Port portrait layout to all desktop-built artifacts (u1–u5, s3, s4)

---

## What the shared scaffold now provides

`artifacts/shared/components.css` includes a `@media (orientation: portrait)` block that handles:

| Component | Portrait behavior |
|-----------|------------------|
| `#chrome-wrap` | `position: absolute; right: 0; top: 0; bottom: 0; width: 40px` — vertical right sidebar |
| `.chrome-label` | `display: none` |
| `#chrome-track` | `flex: 1; width: 3px; height: auto` — vertical track |
| `#chrome-fill` | `width: 100%; height: 0%` — JS writes `height` instead of `width` |
| `#chrome-thumb` | `left: 50%; top: 0; transform: translateX(-50%)` — JS writes `top` instead of `left` |
| `#chrome-thumb.dragging` | Scale without Y-axis displacement |
| `.entry` | `width: calc(100% - 32px); margin: 16px 0; height: auto` — full-width vertical stack |

**Prerequisite for every artifact:** `#chrome-wrap` is `position: absolute` in portrait, so each artifact's `spike.css` must add:

```css
@media (orientation: portrait) {
  #layout { position: relative; }
  /* artifact-specific portrait overrides below */
}
```

mds-assembly establishes the reference pattern for this.

---

## Per-artifact work

### u1-scroll-engine

**Most involved.** This is the scroll/snap/drag engine — needs full dual-axis JS.

**spike.css additions:**
```css
@media (orientation: portrait) {
  #layout { position: relative; }
  #stage { padding-right: 44px; cursor: default; }
  #track { flex-direction: column; align-items: center; width: 100%; height: auto; }
}
```

**spike.js additions (reference mds-assembly/spike.js):**
- `isPortrait()` utility: `window.matchMedia('(orientation: portrait)').matches`
- `activeStride()`: returns `CARD_STRIDE_V` or `CARD_STRIDE_H` based on `S.portrait`
- Portrait card constants: `CARD_H_PORTRAIT`, `CARD_MARGIN_V`, `CARD_STRIDE_V`
- `S.portrait` state field (initialized with `isPortrait()`)
- `render()`: branch on `S.portrait` → use `translateY` + `offsetHeight` vs `translateX` + `offsetWidth`
- Chrome render: branch on `S.portrait` → write `height`/`top` vs `width`/`left`
- Pointer move handler: use `S.pointerStartY` when `S.portrait`
- Touch scrubber: use `clientY`/`rect.height` vs `clientX`/`rect.width`
- Resize handler: detect orientation flip, clear stale `width`/`height`/`left`/`top` on `chrome-fill` and `chrome-thumb`

---

### u2-slider-chrome

**CSS only + minor JS.** Chrome is already in shared — just needs the positioning anchor and JS axis branch.

**spike.css additions:**
```css
@media (orientation: portrait) {
  #layout { position: relative; }
  /* shared handles all chrome overrides */
}
```

**spike.js additions:**
- `isPortrait()` + `S.portrait` state
- Chrome render branch: `height`/`top` vs `width`/`left`
- Resize handler to clear stale transform properties on orientation flip

---

### u3-entry-card

**Mostly shared.** Entry card full-width is already handled by shared. Only image height needs a portrait override.

**spike.css additions:**
```css
@media (orientation: portrait) {
  #layout { position: relative; }
  #stage { padding-right: 44px; cursor: default; }
  #track { flex-direction: column; align-items: center; width: 100%; height: auto; }
  .entry-image-wrap,
  .entry-image-area { height: 140px; }  /* tune if u3 image height differs */
}
```

**spike.js additions:**
- `isPortrait()` + `S.portrait` state
- Render/chrome branches matching u1 pattern
- Touch events for `facts-open` toggle should work without axis changes

---

### u4-input-flow

**Light lift.** The input modal is already `max-width: calc(100vw - 48px)` and centers on screen — it works at mobile widths structurally.

**spike.css additions:**
```css
@media (orientation: portrait) {
  #layout { position: relative; }
  /* verify modal centering and button tap targets at 390px width */
}
```

**spike.js:** No scroll-axis changes needed. Verify touch events on the submit button and input focus/keyboard behavior.

---

### u5-menu-anchor

**Light lift.** The FAB is `position: fixed` — unaffected by portrait layout. Menu overlay may need z-index or position review.

**spike.css additions:**
```css
@media (orientation: portrait) {
  #layout { position: relative; }
  /* verify overlay menu doesn't clip behind chrome sidebar */
}
```

**spike.js:** Menu open/close gesture should work on touch. No scroll-axis changes needed.

---

### s3-request-queue

**Layout rewrite.** Desktop uses three fixed-width columns that won't fit portrait viewports.

**spike.css additions:**
```css
@media (orientation: portrait) {
  #layout { position: relative; }
  /* Stack three-column layout vertically — specific selectors depend on s3 markup */
  /* Left panel, center panel, right panel → full-width stacked rows */
  /* Confirm target column selector names from s3/index.html before writing */
}
```

**spike.js:** No scroll-axis changes. Verify request queue UI interactions at portrait width.

---

### s4-image-sourcing

**Grid fix.** The auto-fill grid uses `minmax(340px, 1fr)` — at portrait widths ≤ 390px this produces zero columns.

**spike.css additions:**
```css
@media (orientation: portrait) {
  #layout { position: relative; }
  /* Override grid min to fit portrait width: */
  /* .image-grid { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); } */
  /* Confirm selector name from s4/index.html */
}
```

**spike.js:** No changes needed.

---

## Exit criteria

A propagation session is complete when:

- [ ] All 7 artifacts (u1–u5, s3, s4) render without layout breakage at portrait 390 × 844px (iPhone 14 emulation)
- [ ] Chrome sidebar appears on right in portrait for every slider artifact
- [ ] Entry cards stack full-width in portrait for u1–u3
- [ ] No desktop/landscape regression for any artifact (verify at 1280 × 800)
- [ ] s3 columns stack cleanly without overflow or hidden content
- [ ] s4 image grid displays at least 1 column at 390px width
- [ ] All portrait orientation flip transitions (resize event) clear stale transforms

## Reference

mds-assembly portrait implementation is the canonical pattern. All JS branches and CSS structure should match it.  
Shared portrait block: `artifacts/shared/components.css` lines 107–151 (approximate, verify after edits).
