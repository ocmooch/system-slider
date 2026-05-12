// Scroll feel — confirmed MDS feel values
export const DRAG_FRICTION = 0.94
export const WHEEL_FRICTION = 0.86
export const SNAP_LERP = 0.07
export const CHROME_LERP = 0.12
export const VELOCITY_CAP = 60
export const DRAG_THRESHOLD = 8

// Entry rendering — confirmed MDS feel values
export const ENTRY_WIDTH = 260
export const ENTRY_HEIGHT_PORTRAIT = 200
export const ENTRY_STRIDE = 324
export const ENTRY_STRIDE_PORTRAIT = 240
export const SCALE_FALLOFF = 0.48
export const OPACITY_FALLOFF = 0.60
export const IMAGE_SCALE_WHEN_FACTS = 0.65
export const FACTS_TRANSITION_DURATION = 300

// Menu transitions — confirmed U5 feel values
export const MENU_OPEN_DURATION = 200
export const DRAWER_SLIDE_DURATION = 150
export const MENU_BACKDROP_OPACITY = 0.75

// Data limits
export const PRELOAD_WINDOW = 3
export const FACTS_DEBOUNCE_MS = 500
export const FACTS_BATCH_SIZE = 3
export const MAX_FRAMING_HISTORY = 5
export const ENTRY_COUNT = 20

// Star field — confirmed U6 feel values
export const STAR_LAYERS = 3
export const STAR_COUNT = [20, 100, 250]           // per layer: foreground, mid, background
export const STAR_LAYER_SPEEDS = [1.0, 0.5, 0.2]  // parallax multiplier per layer
export const STAR_RADII = [1.5, 1.2, 0.8]          // px radius per layer
export const STAR_OPACITIES = [0.6, 0.4, 0.3]      // opacity per layer

// Change-state animations — confirmed Phase 4 Step 18 feel values
export const SHUFFLE_DURATION = 800
export const SHUFFLE_STAGGER = 0
export const SHUFFLE_Z_RANGE = 0
export const CROSSFADE_OUT_DURATION = 250
export const CROSSFADE_IN_DURATION = 350
export const SKELETON_MIN_DURATION = 1500
export const REDUCED_MOTION_DURATION = 80
export const TRANSITION_EASING = 'cubic-bezier(0.32, 0.72, 0, 1)'

// Feature flags
export const ENABLE_STAR_FIELD = true
