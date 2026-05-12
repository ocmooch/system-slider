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
  ],
  exitConditions: [
    { id: 'u6-ec-1', label: 'Stars render across all depth layers with distinct visual character' },
    { id: 'u6-ec-2', label: 'Each layer moves at a visibly different rate' },
  ]
});
```

The panel builds and mounts its own HTML on DOMContentLoaded. No `initTuningToggle()` or `initScopeCollapse()` calls are needed.

**Control types:** `slider` (range input + live value display), `toggle` (checkbox), `section` (label row, no id).

**`exitConditions`** — optional array of `{ id, label }` objects. When present, the panel renders a pass/fail evaluation block at the bottom of the scope rows. Exit condition ids should match the pre-build.md exit condition section for that spike (copy them verbatim). Omit for inherited scopes.

### App integration

The same panel design is available in the running Next.js app as a fixed overlay via `app/components/dev/TuningPanel.tsx`, backed by `TuningProvider` + `useTuning()`. Active when `NEXT_PUBLIC_DEV_TOOLS=true`. Currently covers U6 star field values; extended as Phase 7 retrofit proceeds.

### Scope organization

- **Current spike block** — `current: true`, expanded, full opacity. Contains only the feel values this spike introduces.
- **Inherited spike blocks** — `current: false`, collapsed, 50% opacity. Labeled `inherited · {spike-id} {spike-name}`. Adjustable when expanded; changes are local to this artifact instance only.
- **Fixture section** — array size slider, anchor position stepper, and any spike-specific controls (e.g. U4 tab row, U6 oscillate toggle). Not in the programmatic API — injected by each spike's `DOMContentLoaded` listener via `footer.insertAdjacentHTML('beforebegin', html)` after the panel builds its structure.
- **Footer** — Refresh and Reset all defaults buttons, plus the export section below them.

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
#tuning-footer { display: flex; flex-direction: column; border-top: 1px solid var(--border-subtle); }
#tuning-footer-btns { display: flex; justify-content: space-between; align-items: center; padding: 10px 16px 8px; gap: 8px; }
.footer-btn {
  font-size: 11px; font-family: 'SF Mono', monospace;
  color: var(--text-dim); background: none;
  border: 1px solid var(--border-subtle); border-radius: 5px;
  padding: 4px 12px; cursor: pointer; letter-spacing: 0.02em; white-space: nowrap;
  transition: color 0.15s, border-color 0.15s;
}
.footer-btn:hover { color: var(--text-tertiary); border-color: var(--border-active); }
```

### Exit conditions

```css
.exit-conditions { border-top: 1px solid var(--border-subtle); margin-top: 8px; padding-top: 8px; }
.exit-conditions-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.exit-conditions-label { font-size: 10px; font-family: 'SF Mono', monospace; color: var(--text-dim); letter-spacing: 0.04em; text-transform: uppercase; }
.scope-badge { font-size: 10px; font-family: 'SF Mono', monospace; background: var(--bg-deep); padding: 1px 6px; border-radius: 10px; border: 1px solid var(--border-subtle); color: var(--text-dim); margin-left: 6px; }
.scope-badge.all-pass { border-color: #4ade80; color: #4ade80; }
.scope-badge.has-fail { border-color: #f87171; color: #f87171; }
.ec-row { display: flex; align-items: flex-start; gap: 8px; padding: 3px 0; }
.ec-toggle { display: flex; gap: 4px; flex-shrink: 0; padding-top: 1px; }
.ec-btn { width: 18px; height: 18px; border-radius: 3px; background: none; border: 1px solid var(--border-subtle); color: var(--text-dim); font-size: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: border-color 0.15s, color 0.15s; padding: 0; flex-shrink: 0; }
.ec-btn:hover { border-color: var(--border-active); color: var(--text-tertiary); }
.ec-btn.active-pass { border-color: #4ade80; color: #4ade80; }
.ec-btn.active-fail { border-color: #f87171; color: #f87171; }
.ec-label { font-size: 11px; font-family: 'SF Mono', monospace; color: var(--text-tertiary); flex: 1; line-height: 1.4; }
.ec-note { display: none; width: 100%; margin-top: 2px; margin-bottom: 4px; font-size: 11px; font-family: 'SF Mono', monospace; background: var(--bg-deep); border: 1px solid var(--border-subtle); border-radius: 4px; color: var(--text-secondary); padding: 6px 8px; resize: vertical; min-height: 48px; max-height: 120px; outline: none; }
```

### Export section

```css
#export-section { padding: 10px 16px 12px; border-top: 1px solid var(--border-subtle); }
#export-status-row { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }
.export-label { font-size: 10px; font-family: 'SF Mono', monospace; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.04em; white-space: nowrap; }
#export-status { font-size: 11px; font-family: 'SF Mono', monospace; background: var(--bg-deep); border: 1px solid var(--border-subtle); border-radius: 4px; color: var(--text-secondary); padding: 3px 6px; flex: 1; cursor: pointer; outline: none; }
#export-context-select { font-size: 11px; font-family: 'SF Mono', monospace; background: var(--bg-deep); border: 1px solid var(--border-subtle); border-radius: 4px; color: var(--text-secondary); padding: 3px 6px; cursor: pointer; outline: none; }
#export-prompt-toggle { font-size: 10px; font-family: 'SF Mono', monospace; background: none; border: none; color: var(--text-dim); cursor: pointer; padding: 2px 4px; white-space: nowrap; }
#export-artifact-id { display: none; width: 100%; font-size: 11px; font-family: 'SF Mono', monospace; background: var(--bg-deep); border: 1px solid var(--border-subtle); border-radius: 4px; color: var(--text-secondary); padding: 3px 8px; margin-bottom: 6px; outline: none; }
#export-prompt { display: none; width: 100%; font-size: 11px; font-family: 'SF Mono', monospace; background: var(--bg-deep); border: 1px solid var(--border-subtle); border-radius: 4px; color: var(--text-secondary); padding: 6px 8px; resize: vertical; min-height: 52px; max-height: 120px; outline: none; margin-bottom: 6px; }
#export-actions { display: flex; align-items: center; gap: 8px; }
#btn-export { font-size: 11px; font-family: 'SF Mono', monospace; background: none; border: 1px solid var(--border-subtle); border-radius: 5px; color: var(--text-secondary); padding: 5px 14px; cursor: pointer; letter-spacing: 0.02em; transition: color 0.15s, border-color 0.15s; }
#btn-export:hover { color: var(--text-primary); border-color: var(--border-active); }
#export-confirm { font-size: 11px; font-family: 'SF Mono', monospace; color: #4ade80; opacity: 0; transition: opacity 0.2s; }
#export-confirm.visible { opacity: 1; }
.export-help { font-size: 10px; font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', monospace; color: var(--text-dim); line-height: 1.6; margin-bottom: 6px; padding: 0 2px; }
.export-help strong { color: var(--text-tertiary); font-style: normal; }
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
        <div id="tuning-footer-btns">
          <button class="footer-btn" id="btn-refresh">refresh</button>
          <button class="footer-btn" id="btn-reset-all">reset all defaults</button>
        </div>
        <!-- Export section — built by panel.js, shown below footer buttons -->
        <div id="export-section">
          <div id="export-status-row">
            <span class="export-label">export</span>
            <select id="export-status">
              <option value="auto">auto · in-progress</option>
              <option value="values-ready">values-ready</option>
              <option value="prompt-only">prompt-only</option>
              <option value="exit-conditions-met">exit-conditions-met</option>
              <option value="in-progress">in-progress</option>
            </select>
            <select id="export-context-select">
              <option value="app">app</option>
              <option value="spike">spike</option>
            </select>
            <button id="export-prompt-toggle">▸ prompt</button>
          </div>
          <!-- Help text: status values -->
          <div class="export-help"><strong>status</strong> tells the handler what action to take — <strong>auto</strong> = inferred from exit conditions and value changes · <strong>values-ready</strong> = apply changed feel values to the target · <strong>prompt-only</strong> = no value changes, handler reads prompt text only · <strong>exit-conditions-met</strong> = all conditions passed, spike ready to close · <strong>in-progress</strong> = session snapshot, no action taken</div>
          <!-- Help text: context -->
          <div class="export-help"><strong>context</strong> sets where values are applied — <strong>app</strong> = feel values target the running Next.js app (app/constants.ts) · <strong>spike</strong> = values stay within this artifact only, requires an artifact id</div>
          <input id="export-artifact-id" placeholder="artifact-id (e.g. u6-star-field)">
          <!-- Help text: prompt — shown/hidden with the textarea -->
          <div class="export-help" id="export-prompt-help" style="display:none"><strong>prompt</strong> is included verbatim in the export. Describe what you observed, what to adjust next session, or the reason this export was triggered. The handler reads this when deciding how to proceed.</div>
          <textarea id="export-prompt" placeholder="Describe what you observed…"></textarea>
          <div id="export-actions">
            <button id="btn-export">export JSON</button>
            <span id="export-confirm">copied ✓</span>
          </div>
          <!-- Help text: export action -->
          <div class="export-help">Copies a JSON payload to clipboard. Paste it into a Claude Code session — the tuning-export-handler skill reads <strong>status</strong> and routes to the correct action automatically.</div>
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

**Exit conditions (inside scope rows):**
- **✓ / ✗ buttons** — toggle pass/fail for each condition. Clicking the active state again returns it to `null`. Badge updates live.
- **Note textarea** — shown only when a condition is failed. Captured in the export's `exit_conditions.conditions[].note`.
- **clear** — resets all conditions for that scope to `null`.

**Export section (bottom of footer):**
- **Status select** — `auto` derives status from exit condition and value state; manual override available. Auto label updates live as you evaluate. Inline help text below the row lists all values: `values-ready` = apply changed feel values · `prompt-only` = no value changes, context only · `exit-conditions-met` = all conditions passed, spike ready to close · `in-progress` = snapshot only.
- **Context select** — `app` or `spike`. `app` = feel values target the running Next.js app (`app/constants.ts`). `spike` = values stay within this artifact only; selecting `spike` reveals the artifact-id input (populates `meta.artifact_id`). Inline help text below the row explains both options.
- **▸ prompt** — toggle to show/hide the free-text prompt textarea for developer notes. Opening the textarea also reveals a help text (`export-prompt-help`) explaining that prompt content is included verbatim in the export and read by the handler.
- **export JSON** — builds a `tuning-export/v1` payload, copies it to clipboard, and flashes "copied ✓". Falls back to opening a data URI if clipboard access is unavailable. Inline help text below the button explains: paste the payload into a Claude Code session to invoke the `tuning-export-handler` skill, which reads `status` and routes automatically.

**Fixture controls:**
- **Array size** — continuous slider, 3–15. Triggers state reset: velocity cleared, snap to anchor, chrome thumb at anchor's proportional position. DOM rebuilt to new length.
- **Anchor position** — stepper, 1–N (current array size). Triggers state reset landing on new anchor.
- **Anchor memory** — `anchorTarget` tracks intended anchor (1-indexed) independently of array size. If array size shrinks below `anchorTarget`, displayed anchor clamps to N; it restores when size grows back. Clamping is a temporary constraint, not a reassignment. Stepper buttons operate on the clamped value and update `anchorTarget`.
- **State reset on fixture change** — a deliberate development choice. Velocity cleared, snap to anchor. Full DOM rebuild is available via Refresh when needed.
