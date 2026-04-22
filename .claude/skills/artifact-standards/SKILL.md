---
name: artifact-standards
description: Standards and templates for spike artifacts, including CSS variables, component patterns, fixture data, and feel value defaults. Auto-invokes when generating any spike artifact for system-slider.
---

Living reference for shared scaffold elements used across spike artifacts. Consulted at spike build time. Updated when a scaffolding element changes in a way that would make a prior artifact look wrong — not for cosmetic refinements within a session.

Source of truth for "good enough to evaluate against." Not a design spec — final visual design lives in the project spec.

---

## Color Palette

```css
:root {
  --bg-deep:        #0a0a0c;
  --bg-card:        #18181b;
  --bg-card-active: #1e1e22;
  --bg-surface:     #111113;
  --border-subtle:  rgba(255,255,255,0.06);
  --border-active:  rgba(255,255,255,0.12);
  --text-primary:   #e4e4e7;
  --text-secondary: #a1a1aa;
  --text-tertiary:  #52525b;
  --text-dim:       #3f3f46;
  --chrome-track:   #27272a;
  --chrome-fill:    #52525b;
  --chrome-thumb:   #d4d4d8;
}
```

---

## Base Reset and Body

```css
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  width: 100%; height: 100%;
  overflow: hidden;
  background: var(--bg-deep);
  color: var(--text-primary);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  user-select: none;
}
```

---

## Entry Cards

Emoji centered above label, both centered within card. Anchor entry shows `"anchor"` in position label.

```css
.entry {
  flex-shrink: 0;
  width: 220px; height: 240px; margin: 0 28px;
  border-radius: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border-subtle);
  display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 12px;
  will-change: transform, opacity;
  pointer-events: none;
}
.entry.active { background: var(--bg-card-active); border-color: var(--border-active); }
.entry-emoji { font-size: 48px; line-height: 1; }
.entry-label { font-size: 15px; font-weight: 600; color: var(--text-primary); text-align: center; letter-spacing: -0.01em; }
.entry-pos { font-size: 11px; color: var(--text-tertiary); letter-spacing: 0.02em; }
```

```html
<div class="entry" id="ecard-{i}">
  <div class="entry-emoji">{emoji}</div>
  <div class="entry-label">{label}</div>
  <div class="entry-pos">{anchor ? "anchor" : "pos " + position}</div>
</div>
```

---

## Slider Chrome

Horizontal bar below the stage. Track with fill, circular thumb, entry labels at each end.

```css
#chrome-wrap {
  padding: 16px 24px 12px;
  display: flex; align-items: center; gap: 14px;
  background: var(--bg-deep);
}
.chrome-label {
  font-size: 11px; color: var(--text-tertiary);
  min-width: 80px; letter-spacing: 0.01em;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.chrome-label-right { text-align: right; }
#chrome-track {
  flex: 1; height: 3px;
  background: var(--chrome-track); border-radius: 2px;
  position: relative; cursor: pointer;
}
#chrome-fill { height: 100%; background: var(--chrome-fill); border-radius: 2px; pointer-events: none; }
#chrome-thumb {
  width: 14px; height: 14px; border-radius: 50%;
  background: var(--chrome-thumb);
  position: absolute; top: 50%; transform: translate(-50%, -50%);
  cursor: grab; transition: box-shadow 0.12s ease;
}
#chrome-thumb:hover { box-shadow: 0 0 0 4px rgba(212,212,216,0.1); }
#chrome-thumb.dragging {
  transform: translate(-50%, -50%) scale(1.25);
  cursor: grabbing; box-shadow: 0 0 0 6px rgba(212,212,216,0.12);
}
```

```html
<div id="chrome-wrap">
  <span class="chrome-label" id="label-left">{first entry label}</span>
  <div id="chrome-track">
    <div id="chrome-fill"></div>
    <div id="chrome-thumb"></div>
  </div>
  <span class="chrome-label chrome-label-right" id="label-right">{last entry label}</span>
</div>
```

---

## Debug Bar

Single monospace status line below chrome. Updates on snap and chrome drag.

```css
#debug {
  font-size: 11px; color: var(--text-dim);
  padding: 0 24px 8px; height: 20px;
  font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', monospace;
  letter-spacing: 0.02em;
}
```

```html
<div id="debug"></div>
```

---

## Tuning Panel

### Structure

- **Current spike block** — expanded, full opacity. Contains only feel values this spike introduces.
- **Inherited spike blocks** — one per prior feel-dependent spike, collapsed, 50% opacity. Labeled `inherited · {spike-id} {spike-name}`. Adjustable when expanded; changes are local to this artifact instance only.
- **Fixture section** — array size slider and anchor position stepper.
- **Footer** — Refresh and Reset all defaults buttons.

Each spike exposes only the values it introduced. Changing an inherited value in a later artifact does not propagate back to the originating spike. This is an intentional affordance for testing feel interactions across spikes.

Artifacts are static snapshots. When confirmed feel values change, prior artifacts become stale. This file is the single source of truth.

### Tuning Panel CSS

```css
#tuning-bar { padding: 0 24px 16px; background: var(--bg-deep); }
#tuning-toggle {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 5px 12px; font-size: 11px;
  font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', monospace;
  color: var(--text-dim); background: var(--bg-surface);
  border: 1px solid var(--border-subtle); border-radius: 6px;
  cursor: pointer; letter-spacing: 0.03em;
  transition: color 0.15s, border-color 0.15s;
}
#tuning-toggle:hover { color: var(--text-tertiary); border-color: var(--border-active); }
#tuning-panel {
  max-height: 0; overflow: hidden; opacity: 0; margin-top: 0;
  transition: max-height 0.3s ease, margin 0.3s ease, opacity 0.2s ease;
}
#tuning-panel.open { max-height: 700px; opacity: 1; margin-top: 10px; }
#tuning-inner { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: 8px; overflow: hidden; }
.scope-block { padding: 12px 16px 10px; }
.scope-block + .scope-block { border-top: 1px solid var(--border-subtle); }
.scope-block.inherited { opacity: 0.5; }
.scope-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; cursor: pointer; }
.scope-title { font-size: 10px; font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', monospace; color: var(--text-dim); letter-spacing: 0.05em; text-transform: uppercase; }
.scope-title.current { color: var(--text-tertiary); }
.scope-controls { display: flex; align-items: center; gap: 8px; }
.scope-toggle-btn { font-size: 10px; font-family: 'SF Mono', monospace; color: var(--text-dim); background: none; border: none; cursor: pointer; padding: 0; }
.scope-reset-btn {
  font-size: 10px; font-family: 'SF Mono', monospace;
  color: var(--text-dim); background: none;
  border: 1px solid var(--border-subtle); border-radius: 4px;
  padding: 2px 8px; cursor: pointer;
  transition: color 0.15s, border-color 0.15s;
}
.scope-reset-btn:hover { color: var(--text-tertiary); border-color: var(--border-active); }
.scope-rows { overflow: hidden; transition: max-height 0.2s ease, opacity 0.15s ease; }
.scope-rows.collapsed { max-height: 0; opacity: 0; }
.scope-rows.expanded { max-height: 300px; opacity: 1; }
.tune-section { font-size: 10px; font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', monospace; color: var(--text-dim); letter-spacing: 0.04em; text-transform: uppercase; padding: 6px 0 2px; }
.tune-row { display: flex; align-items: center; gap: 12px; height: 28px; }
.tune-label { font-size: 11px; font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', monospace; color: var(--text-tertiary); width: 150px; flex-shrink: 0; letter-spacing: 0.02em; }
.tune-slider { flex: 1; height: 3px; -webkit-appearance: none; appearance: none; background: var(--chrome-track); border-radius: 2px; outline: none; cursor: pointer; }
.tune-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 10px; height: 10px; border-radius: 50%; background: var(--text-secondary); cursor: grab; }
.tune-value { font-size: 11px; font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', monospace; color: var(--text-tertiary); width: 44px; text-align: right; flex-shrink: 0; transition: color 0.15s; }
.tune-value.changed { color: var(--text-primary); }
```

### Fixture Section CSS

```css
.fixture-section { padding: 10px 16px 12px; border-top: 1px solid var(--border-subtle); }
.fixture-title { font-size: 10px; font-family: 'SF Mono', monospace; color: var(--text-tertiary); letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 8px; }
.fixture-row { display: flex; align-items: center; gap: 12px; height: 28px; }
.fixture-label { font-size: 11px; font-family: 'SF Mono', monospace; color: var(--text-tertiary); width: 150px; flex-shrink: 0; letter-spacing: 0.02em; }
.fixture-slider { flex: 1; height: 3px; -webkit-appearance: none; appearance: none; background: var(--chrome-track); border-radius: 2px; outline: none; cursor: pointer; }
.fixture-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 10px; height: 10px; border-radius: 50%; background: var(--text-secondary); cursor: grab; }
.fixture-value { font-size: 11px; font-family: 'SF Mono', monospace; color: var(--text-tertiary); width: 44px; text-align: right; flex-shrink: 0; }
.stepper-wrap { display: flex; align-items: center; gap: 6px; flex: 1; }
.step-btn {
  width: 22px; height: 22px; border-radius: 4px; background: none;
  border: 1px solid var(--border-subtle); color: var(--text-tertiary);
  font-size: 14px; cursor: pointer; display: flex; align-items: center;
  justify-content: center; line-height: 1; flex-shrink: 0;
  transition: border-color 0.15s, color 0.15s;
}
.step-btn:hover { border-color: var(--border-active); color: var(--text-primary); }
.step-btn:disabled { opacity: 0.25; cursor: default; }
.step-value { font-size: 13px; font-family: 'SF Mono', monospace; color: var(--text-primary); min-width: 28px; text-align: center; flex-shrink: 0; }
.step-track { flex: 1; height: 3px; background: var(--chrome-track); border-radius: 2px; position: relative; }
.step-fill { height: 100%; background: var(--chrome-fill); border-radius: 2px; pointer-events: none; }
.step-pip { width: 8px; height: 8px; border-radius: 50%; background: var(--chrome-thumb); position: absolute; top: 50%; transform: translate(-50%, -50%); pointer-events: none; }
```

### Footer CSS

```css
#tuning-footer { display: flex; justify-content: space-between; align-items: center; padding: 10px 16px 12px; border-top: 1px solid var(--border-subtle); gap: 8px; }
.footer-btn {
  font-size: 11px; font-family: 'SF Mono', monospace;
  color: var(--text-dim); background: none;
  border: 1px solid var(--border-subtle); border-radius: 5px;
  padding: 4px 12px; cursor: pointer; letter-spacing: 0.02em; white-space: nowrap;
  transition: color 0.15s, border-color 0.15s;
}
.footer-btn:hover { color: var(--text-tertiary); border-color: var(--border-active); }
.footer-btns { display: flex; gap: 8px; }
```

### Tuning Panel Markup Template

```html
<div id="tuning-bar">
  <button id="tuning-toggle">▸ tuning</button>
  <div id="tuning-panel">
    <div id="tuning-inner">

      <!-- Current spike — expanded, full opacity -->
      <div class="scope-block" id="scope-{spike-id}">
        <div class="scope-header" data-scope="{spike-id}">
          <span class="scope-title current">{spike-id} · {spike name}</span>
          <div class="scope-controls">
            <button class="scope-reset-btn" data-reset="{spike-id}">defaults</button>
            <span class="scope-toggle-btn" data-arrow="{spike-id}">▾</span>
          </div>
        </div>
        <div class="scope-rows expanded" id="rows-{spike-id}">
          <!-- feel value rows for this spike -->
        </div>
      </div>

      <!-- Inherited scope — collapsed, reduced opacity; repeat per prior spike -->
      <div class="scope-block inherited" id="scope-{prior-id}">
        <div class="scope-header" data-scope="{prior-id}">
          <span class="scope-title">inherited · {prior-id} {prior spike name}</span>
          <div class="scope-controls">
            <button class="scope-reset-btn" data-reset="{prior-id}">defaults</button>
            <span class="scope-toggle-btn" data-arrow="{prior-id}">▸</span>
          </div>
        </div>
        <div class="scope-rows collapsed" id="rows-{prior-id}">
          <!-- inherited feel value rows -->
        </div>
      </div>

      <!-- Fixture section -->
      <div class="fixture-section">
        <div class="fixture-title">fixture</div>
        <div class="fixture-row">
          <span class="fixture-label">array size</span>
          <input class="fixture-slider" type="range" id="f-size" min="3" max="15" step="1" value="15">
          <span class="fixture-value" id="fv-size">15</span>
        </div>
        <div class="fixture-row" style="margin-top:4px;">
          <span class="fixture-label">anchor position</span>
          <div class="stepper-wrap">
            <button class="step-btn" id="anchor-dec">−</button>
            <span class="step-value" id="anchor-val">8</span>
            <button class="step-btn" id="anchor-inc">+</button>
            <div class="step-track">
              <div class="step-fill" id="anchor-fill"></div>
              <div class="step-pip" id="anchor-pip"></div>
            </div>
          </div>
          <span class="fixture-value" id="fv-anchor">8 / 15</span>
        </div>
      </div>

      <!-- Footer -->
      <div id="tuning-footer">
        <button class="footer-btn" id="btn-refresh">refresh</button>
        <div class="footer-btns">
          <button class="footer-btn" id="btn-reset-all">reset all defaults</button>
        </div>
      </div>

    </div>
  </div>
</div>
```

### Control Behaviors

**Footer:**
- **Refresh** — full DOM rebuild and state reset, preserving current tuning values. Does not reset feel values.
- **Reset all defaults** — resets all feel values across all scopes. No DOM rebuild.
- **Scope defaults** — resets feel values for that scope only. No DOM rebuild, no effect on other scopes.

**Fixture controls:**
- **Array size** — continuous slider, 3–15. Triggers state reset: velocity cleared, snap to anchor, chrome thumb at anchor's proportional position. DOM rebuilt to new length.
- **Anchor position** — stepper, 1–N (current array size). Triggers state reset landing on new anchor.
- **Anchor memory** — `anchorTarget` tracks intended anchor (1-indexed) independently of array size. If array size shrinks below `anchorTarget`, displayed anchor clamps to N; it restores when size grows back. Clamping is a temporary constraint, not a reassignment. Stepper buttons operate on the clamped value and update `anchorTarget`.

---

## Feel Value Defaults

Canonical confirmed values. All spike artifacts bake these in as named constants. This table is the single source of truth — new artifacts are generated from these values. Prior artifacts are static snapshots and become stale when values here change.

| Spike | Parameter | Value | Constant |
|---|---|---|---|
| U1 | Drag friction | 0.94 | `dragFriction` |
| U1 | Wheel friction | 0.86 | `wheelFriction` |
| U1 | Snap lerp | 0.07 | `snapLerp` |
| U1 | Velocity cap | 60 | `velocityCap` |
| U1 | Scale falloff | 0.48 | `scaleFalloff` |
| U1 | Opacity falloff | 0.60 | `opacityFalloff` |
| U2 | Chrome lerp | 0.12 | `chromeLerp` |
| U2 | Drag sensitivity | 1.0 | `dragSensitivity` |

*U2 values are starting points pending spike closure. New spikes append their feel values to this table at spike close.*

---

## Fixture Data

Full 15-entry pool. Artifacts slice to `fixtureSize`, reassign positions 1–N, and assign `anchor: true` to index `Math.min(anchorTarget, fixtureSize) - 1`.

```javascript
const ALL_ENTRIES = [
  { id: "entry-01", label: "Dust Mote",      position: 1,  emoji: "🌫️" },
  { id: "entry-02", label: "Snowflake",       position: 2,  emoji: "❄️" },
  { id: "entry-03", label: "Pebble",          position: 3,  emoji: "🪨" },
  { id: "entry-04", label: "Acorn",           position: 4,  emoji: "🌰" },
  { id: "entry-05", label: "Sparrow",         position: 5,  emoji: "🐦" },
  { id: "entry-06", label: "Fox",             position: 6,  emoji: "🦊" },
  { id: "entry-07", label: "Wolf",            position: 7,  emoji: "🐺" },
  { id: "entry-08", label: "Horse",           position: 8,  emoji: "🐴" },
  { id: "entry-09", label: "Bison",           position: 9,  emoji: "🦬" },
  { id: "entry-10", label: "Bear",            position: 10, emoji: "🐻" },
  { id: "entry-11", label: "Elephant",        position: 11, emoji: "🐘" },
  { id: "entry-12", label: "Orca",            position: 12, emoji: "🐋" },
  { id: "entry-13", label: "T-Rex",           position: 13, emoji: "🦖" },
  { id: "entry-14", label: "Brachiosaurus",   position: 14, emoji: "🦕" },
  { id: "entry-15", label: "Blue Whale",      position: 15, emoji: "🐳" },
];
```

**Boundary test cases:**
- 3-entry, anchor at 1 or 3 — minimum array, extremes
- 15-entry, anchor at 1 or 15 — full array, extremes
- 15-entry, anchor at 8 — full array, center (default)
- Mid-size (7–10) with off-center anchors

---

*Source: U2 slider chrome spike. Updated: 2026-04-08.*
