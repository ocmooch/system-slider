# Tuning Panel

---

## Structure

The tuning panel is a standalone module at `artifacts/tuning-panel/` (`panel.css`, `panel.js`). All spike artifacts load it and declare their scopes programmatically via `TuningPanel.register()`. `panel.css` is the complete source for all tuning panel styles, including the fixture section (`.fixture-section` block and stepper classes).

### New spike pattern

In the artifact `<head>`:
```html
<link rel="stylesheet" href="../tuning-panel/panel.css">
<script src="../tuning-panel/panel.js"></script>
```

At the **top level** of `spike.js` (before DOMContentLoaded), register scopes current-first:
```js
TuningPanel.register({
  id: 'u6',
  label: 'u6 · star field canvas',
  current: true,   // expanded, full opacity; omit or false for inherited
  controls: [
    { type: 'toggle',  id: 't-enable',  label: 'ENABLE_STAR_FIELD', default: true,  onChange: v => { ... } },
    { type: 'section', label: 'star density' },
    { type: 'slider',  id: 't-count-0', label: 'starCount[0] foreground',
      min: 5, max: 400, step: 1, decimals: 0, default: 100, onChange: v => { ... } },
  ]
});
```

The panel builds and mounts its own HTML on DOMContentLoaded. No `initTuningToggle()` or `initScopeCollapse()` calls are needed.

**Control types:** `slider` (range input + live value display), `toggle` (checkbox), `section` (label row, no id).

### App integration

The same panel design is available in the running Next.js app as a fixed overlay via `app/components/dev/TuningPanel.tsx`, backed by `TuningProvider` + `useTuning()`. Active when `NEXT_PUBLIC_DEV_TOOLS=true`. Currently covers U6 star field values; extended as Phase 7 retrofit proceeds.

### Scope organization

- **Current spike block** — `current: true`, expanded, full opacity. Contains only the feel values this spike introduces.
- **Inherited spike blocks** — `current: false`, collapsed, 50% opacity. Labeled `inherited · {spike-id} {spike-name}`. Adjustable when expanded; changes are local to this artifact instance only.
- **Fixture section** — array size slider, anchor position stepper, and any spike-specific controls (e.g. U4 tab row, U6 oscillate toggle). Not in the programmatic API — injected by each spike's `DOMContentLoaded` listener via `footer.insertAdjacentHTML('beforebegin', html)` after the panel builds its structure.
- **Footer** — Refresh and Reset all defaults buttons.

Each spike exposes only the values it introduced. Changing an inherited value in a later artifact does not propagate back to the originating spike — intentional affordance for testing feel interactions across spikes.

Artifacts are static snapshots. When confirmed feel values change, prior artifacts become stale. `feel-values.md` is the single source of truth; re-engaging a prior spike requires generating a fresh artifact from current values.

---

## CSS

### Panel shell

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
```

### Scope blocks

```css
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
```

### Feel value rows

```css
.tune-section { font-size: 10px; font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', monospace; color: var(--text-dim); letter-spacing: 0.04em; text-transform: uppercase; padding: 6px 0 2px; }
.tune-row { display: flex; align-items: center; gap: 12px; height: 28px; }
.tune-label { font-size: 11px; font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', monospace; color: var(--text-tertiary); width: 150px; flex-shrink: 0; letter-spacing: 0.02em; }
.tune-slider { flex: 1; height: 3px; -webkit-appearance: none; appearance: none; background: var(--chrome-track); border-radius: 2px; outline: none; cursor: pointer; }
.tune-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 10px; height: 10px; border-radius: 50%; background: var(--text-secondary); cursor: grab; }
.tune-value { font-size: 11px; font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', monospace; color: var(--text-tertiary); width: 44px; text-align: right; flex-shrink: 0; transition: color 0.15s; }
.tune-value.changed { color: var(--text-primary); }
```

### Fixture section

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

### Footer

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

---

## Markup Template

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

---

## Control Behaviors

**Footer:**
- **Refresh** — full DOM rebuild and state reset, preserving current tuning values. Does not reset feel values.
- **Reset all defaults** — resets all feel values across all scopes. No DOM rebuild.
- **Scope defaults** — resets feel values for that scope only. No DOM rebuild, no effect on other scopes.

**Fixture controls:**
- **Array size** — continuous slider, 3–15. Triggers state reset: velocity cleared, snap to anchor, chrome thumb at anchor's proportional position. DOM rebuilt to new length.
- **Anchor position** — stepper, 1–N (current array size). Triggers state reset landing on new anchor.
- **Anchor memory** — `anchorTarget` tracks intended anchor (1-indexed) independently of array size. If array size shrinks below `anchorTarget`, displayed anchor clamps to N; it restores when size grows back. Clamping is a temporary constraint, not a reassignment. Stepper buttons operate on the clamped value and update `anchorTarget`.
- **State reset on fixture change** — a deliberate development choice. Velocity cleared, snap to anchor. Full DOM rebuild is available via Refresh when needed.
