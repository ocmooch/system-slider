---
name: artifact-standards
description: Standards and templates for spike artifacts, including CSS variables, component patterns, fixture data, and feel value defaults. Auto-invokes when generating any spike artifact for system-slider.
---

Living reference for shared scaffold elements used across spike artifacts. Consulted at spike build time. Updated when a scaffolding element changes in a way that would make a prior artifact look wrong — not for cosmetic refinements within a session.

Source of truth for "good enough to evaluate against." Not a design spec — final visual design lives in the project spec.

## Adjacent files

| File | Contents |
|---|---|
| [`components.md`](components.md) | Entry cards, slider chrome, debug bar — CSS and markup |
| [`tuning-panel.md`](tuning-panel.md) | Tuning panel — structure, all CSS, markup template, control behaviors |
| [`feel-values.md`](feel-values.md) | Confirmed feel value defaults table |
| [`fixture.md`](fixture.md) | Fixture data pool, runtime behavior, boundary test cases |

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
