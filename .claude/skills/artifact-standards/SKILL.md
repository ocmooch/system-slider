---
name: artifact-standards
description: Standards and templates for spike artifacts, including CSS variables, component patterns, fixture data, and feel value defaults. Auto-invokes when generating any spike artifact for system-slider.
---

Living reference for shared scaffold elements used across spike artifacts. Consulted at spike build time. Updated when a scaffolding element changes in a way that would make a prior artifact look wrong — not for cosmetic refinements within a session.

Source of truth for "good enough to evaluate against." Not a design spec — final visual design lives in the project spec.

## Adjacent files

| File | Contents |
|---|---|
| [`css-variables.md`](css-variables.md) | Color palette (CSS custom properties) and base reset |
| [`components.md`](components.md) | Entry cards, slider chrome, debug bar — CSS and markup |
| [`tuning-panel.md`](tuning-panel.md) | Tuning panel — structure, all CSS, markup template, control behaviors |
| [`feel-values.md`](feel-values.md) | Confirmed feel value defaults table |
| [`fixture.md`](fixture.md) | Fixture data pool, runtime behavior, boundary test cases |
