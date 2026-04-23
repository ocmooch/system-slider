# 010 — Fixture controls: slider for array size, stepper with anchor memory

Date: —
Status: accepted
Applies to: all spike artifacts (via artifact-standards)

## Context

Spike artifacts need controls for testing structural boundary conditions across variable array sizes and anchor positions. Each parameter has different precision requirements: array size benefits from continuous range coverage; anchor position requires discrete, unambiguous selection.

## Decision

**Array size:** continuous slider, range 3–15. Continuous range gives granular insight into how entry lists of every in-range length behave; discrete step buttons were too coarse.

**Anchor position:** stepper (± buttons) with `anchorTarget` memory. `anchorTarget` stores the intended anchor position independently of array size. If array size shrinks below `anchorTarget`, the displayed value clamps to N temporarily and restores when size grows back. Stepper increments operate on the clamped value and update `anchorTarget`. Clamping is a temporary constraint, not a reassignment.

State resets (velocity cleared, snap to anchor) trigger on any fixture control change.

## Consequences

Testers can adjust array size freely without losing their intended anchor position. The `anchorTarget` / displayed-value distinction must be maintained in all artifact implementations. Boundary test cases (3-entry extreme start, 15-entry extreme end, mid-size off-center) are verified via these controls.
