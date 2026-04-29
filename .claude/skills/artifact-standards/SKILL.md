---
name: artifact-standards
description: Standards and templates for spike artifacts, including CSS variables, component patterns, fixture data, and feel value defaults. Auto-invokes when generating or regenerating a spike artifact for system-slider.
---

Living reference for shared scaffold elements used across spike artifacts. Before generating any spike artifact, read all five companion files. Updated when a scaffolding element changes in a way that would make a prior artifact look wrong — not for cosmetic refinements within a session.

Source of truth for "good enough to evaluate against." Not a design spec — final visual design lives in the project spec.

## Exit condition

artifact-standards is satisfied for a generated spike when:
1. CSS custom properties from `css-variables.md` are present in the artifact's `<style>` block
2. Confirmed feel values from `feel-values.md` are baked in as named constants matching the constant names in that table
3. Component markup follows the patterns in `components.md`
4. Fixture data is sourced from `fixture.md`
5. If a tuning panel is present, it matches the template in `tuning-panel.md`

If a user request conflicts with a feel-values.md default, surface the conflict before generating — do not silently override confirmed values.

## Adjacent files

| File | Contents |
|---|---|
| [`css-variables.md`](css-variables.md) | Color palette (CSS custom properties) and base reset |
| [`components.md`](components.md) | Entry cards, slider chrome, debug bar — CSS and markup |
| [`tuning-panel.md`](tuning-panel.md) | Tuning panel — structure, all CSS, markup template, control behaviors |
| [`feel-values.md`](feel-values.md) | Confirmed feel value defaults table |
| [`fixture.md`](fixture.md) | Fixture data pool, runtime behavior, boundary test cases |
