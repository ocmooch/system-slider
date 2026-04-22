# CSS Variables and Base Reset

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
