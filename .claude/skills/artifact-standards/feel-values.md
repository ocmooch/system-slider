# Feel Value Defaults

Canonical confirmed values across all spikes. All spike artifacts bake these in as named constants. This table is the single source of truth — new artifacts are generated from these values. Prior artifacts are static snapshots and become stale when values here change; re-engaging a prior spike requires generating a fresh artifact.

| Spike | Parameter | Value | Constant |
|---|---|---|---|
| U1 | Drag friction | 0.94 | `dragFriction` |
| U1 | Wheel friction | 0.86 | `wheelFriction` |
| U1 | Snap lerp | 0.07 | `snapLerp` |
| U1 | Velocity cap | 60 | `velocityCap` |
| U1 | Scale falloff | 0.48 | `scaleFalloff` |
| U1 | Opacity falloff | 0.60 | `opacityFalloff` |
| U2 | Chrome lerp | 0.12 | `chromeLerp` |
| U2 | Drag sensitivity | 1.0 | `dragSensitivity` |

*U2 values are starting points pending spike closure. New spikes append their feel values to this table at spike close once confirmed.*
