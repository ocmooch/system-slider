# Feel Value Defaults

Canonical confirmed values across all spikes. All spike artifacts bake these in as named constants. This table is the single source of truth — new artifacts are generated from these values. Prior artifacts are static snapshots and become stale when values here change; re-engaging a prior spike requires generating a fresh artifact.

| Spike | Parameter | Value | Constant |
|---|---|---|---|
| U1 | Drag friction | 0.94 | `dragFriction` |
| U1 | Snap lerp | 0.07 | `snapLerp` |
| U1 | Velocity cap | 60 | `velocityCap` |
| U1 | Scale falloff | 0.48 | `scaleFalloff` |
| U1 | Opacity falloff | 0.60 | `opacityFalloff` |
| U2 | Chrome lerp | 0.12 | `chromeLerp` |
| U2 | Drag sensitivity | 1.0 | `dragSensitivity` |
| U3 | Image scale when facts open | 0.65 | `imageScaleWhenFacts` |
| U3 | Facts transition duration | 300ms | `factsTransitionDuration` |
| U5 | Menu open duration | 200ms | `menuOpenDuration` |
| U5 | Menu backdrop opacity | 0.75 | `menuBackdropOpacity` |
| U5 | Drawer slide duration | 150ms | `drawerSlideDuration` |
| U6 | Star count — foreground | 20 | `STAR_COUNT[0]` |
| U6 | Star count — mid | 100 | `STAR_COUNT[1]` |
| U6 | Star count — background | 250 | `STAR_COUNT[2]` |
| U6 | Parallax speed — foreground | 1.0 | `STAR_LAYER_SPEEDS[0]` |
| U6 | Parallax speed — mid | 0.5 | `STAR_LAYER_SPEEDS[1]` |
| U6 | Parallax speed — background | 0.2 | `STAR_LAYER_SPEEDS[2]` |
| U6 | Star radius — foreground | 1.5px | `STAR_RADII[0]` |
| U6 | Star radius — mid | 1.2px | `STAR_RADII[1]` |
| U6 | Star radius — background | 0.8px | `STAR_RADII[2]` |
| U6 | Star opacity — foreground | 0.6 | `STAR_OPACITIES[0]` |
| U6 | Star opacity — mid | 0.4 | `STAR_OPACITIES[1]` |
| U6 | Star opacity — background | 0.3 | `STAR_OPACITIES[2]` |
| U6 | Canvas z-stacking | DOM order (first child) | no explicit z-index |
| Phase 4 Step 18 | Shuffle duration | 800ms | `SHUFFLE_DURATION` |
| Phase 4 Step 18 | Shuffle stagger | 0ms | `SHUFFLE_STAGGER` (disabled — simultaneous shuffle preferred) |
| Phase 4 Step 18 | Shuffle z-range | 0 | `SHUFFLE_Z_RANGE` (disabled — clean translate, no layering) |
| Phase 4 Step 18 | Cross-fade out duration | 250ms | `CROSSFADE_OUT_DURATION` |
| Phase 4 Step 18 | Cross-fade in duration | 350ms | `CROSSFADE_IN_DURATION` |
| Phase 4 Step 18 | Skeleton min duration | 1500ms | `SKELETON_MIN_DURATION` |
| Phase 4 Step 18 | Reduced-motion duration | 80ms | `REDUCED_MOTION_DURATION` |
| Phase 4 Step 18 | Transition easing | `cubic-bezier(0.32, 0.72, 0, 1)` | `TRANSITION_EASING` (one shared easing for all change-state transitions) |
