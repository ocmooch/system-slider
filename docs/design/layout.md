# UI Layout

Responsive layout rules for system-slider across desktop and mobile orientations.

---

## Slider Chrome

- Traditional slider track centered near the viewport edge
- **Bottom edge:** horizontal layout (desktop / landscape mobile)
- **Right edge:** vertical layout (portrait mobile)
- Draggable control point reflects current scroll position
- Click on track jumps smoothly to that position
- Provides visual affordance for scroll behavior
- Obeys snap behavior — control point always settles at an entry position

---

## Desktop / Landscape Mobile

- Horizontal scroll; entries left/right
- Slider chrome: bottom-centered
- Anchor thumbnail: fixed top-left corner
- Facts panel: below or beside the current entry image

---

## Portrait Mobile

- Vertical scroll; entries up/down
- Slider chrome: right edge, centered vertically
- Anchor thumbnail: fixed top corner
- Facts panel: below the current entry image
- Image stays prominent; text secondary

---

## General

- Entry image scales down smoothly (CSS transition) when the facts panel opens; returns to full size on scroll
- All transitions CSS-animated
- Facts panel opens after `FACTS_DEBOUNCE_MS` of scroll inactivity; closes on scroll resume
