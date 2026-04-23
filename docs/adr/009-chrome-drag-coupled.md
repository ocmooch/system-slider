# 009 — Chrome drag: coupled — chrome and scroll move together

Date: —
Status: accepted
Applies to: U2

## Context

Two chrome drag models were available: coupled (chrome thumb and scroll position move together in real time) or decoupled (thumb drags independently, scroll jumps on release). The spec describes chrome as obeying "the same momentum + snap behavior as scroll."

## Decision

Chrome drag is coupled. Dragging the thumb moves the scroll position in real time. Snap resolves on release. The interaction follows the direct manipulation metaphor: the thumb moves with the finger, not independently of it.

## Consequences

Chrome drag must feed through the animation loop as an input source (per ADR 002) — it cannot write position directly. A click-on-track interaction (click to jump to a position) is not constrained by this ADR and may be implemented separately.
