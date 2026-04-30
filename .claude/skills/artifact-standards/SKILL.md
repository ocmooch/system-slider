---
name: artifact-standards
description: Standards and templates for spike artifacts, including CSS variables, component patterns, fixture data, and feel value defaults. Auto-invokes when generating or regenerating a spike artifact for system-slider.
---

Living reference for shared scaffold elements used across spike artifacts. Before generating any spike artifact, read all five companion files. Updated when a scaffolding element changes in a way that would make a prior artifact look wrong — not for cosmetic refinements within a session.

Source of truth for "good enough to evaluate against." Not a design spec — final visual design lives in the project spec.

## Artifact construction standard

Every artifact lives in `artifacts/{spike-id}/` and is fully self-contained within that directory. Shared scaffold files are never referenced by absolute path or by reaching outside the artifact root.

**Directory structure:**
```
artifacts/
  shared/                    ← canonical scaffold source of truth
  {spike-id}/
    shared  →  ../shared     ← symlink, created at generation time
    index.html               ← references shared/* (relative, no leading slash)
    spike.css                ← spike-specific styles only
    spike.js                 ← spike-specific logic only
```

**Construction step:** before writing any artifact files, create the symlink:
```
ln -s ../shared artifacts/{spike-id}/shared
```

**Path convention in `index.html`:** all scaffold references use `shared/filename` — never `/artifacts/shared/filename`, never `../shared/filename`.

**Propagation:** because `{spike-id}/shared` is a symlink to the live `artifacts/shared/`, updates to scaffold files propagate to all artifacts immediately without any rebuild.

## Exit condition

artifact-standards is satisfied for a generated spike when:
1. A `shared/` symlink to `../shared` exists in the artifact root; `index.html` references scaffold files as `shared/base.css`, `shared/components.css`, etc.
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
