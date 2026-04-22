# Components

Stage-level components shared across all spike artifacts.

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
