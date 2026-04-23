# 002 — Animation loop: two explicit modes; all inputs feed through loop

Date: —
Status: accepted
Applies to: U1

## Context

The scroll engine's animation loop initially allowed input handlers to write scroll position directly. This caused two bugs: a chrome drag animation bypass (position written outside the loop) and a wheel/trackpad rubber-band effect (competing writes during lerp resolution).

## Decision

The animation loop runs in two explicit modes: **momentum** (velocity-driven deceleration) and **lerp** (snap resolution). All input sources — touch drag, mouse drag, wheel/trackpad, chrome drag — feed through the loop by setting velocity or target position. No input handler writes scroll position directly.

## Consequences

All motion is loop-mediated, eliminating competing writes. The two-mode structure is the stable extension point for new input types. Any future input source must conform: feed into the loop, do not write position directly.
