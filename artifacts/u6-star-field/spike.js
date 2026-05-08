'use strict';

// ─── Inherited feel values ─────────────────────────────────────────────────
// U1 · scroll engine
let dragFriction   = 0.94;
let snapLerp       = 0.07;
let velocityCap    = 60;
let scaleFalloff   = 0.48;
let opacityFalloff = 0.60;
// U2 · slider chrome
let chromeLerp      = 0.12;
let dragSensitivity = 1.0;
// U3 · entry card
let imageScaleWhenFacts     = 0.65;
let factsTransitionDuration = 300;
// U5 · anchor menu
let menuOpenDuration    = 200;
let menuBackdropOpacity = 0.75;
let drawerSlideDuration = 150;

// ─── U6 defaults ──────────────────────────────────────────────────────────
const DEFAULTS = {
  ENABLE_STAR_FIELD: true,
  STAR_LAYERS: 3,
  starCount:   [100, 80, 60],   // per layer: foreground, mid, background
  speedMult:   [1.0, 0.5, 0.2], // parallax multiplier per layer
  starRadius:  [2.5, 1.5, 0.8], // px radius per layer
  starOpacity: [0.8, 0.5, 0.3], // opacity per layer
};

let feel = JSON.parse(JSON.stringify(DEFAULTS));

// ─── Canvas + RAF state ───────────────────────────────────────────────────
let canvas = null;
let ctx    = null;
let layers = [];   // layers[li][j] = { x, y }
let rafId  = null;
let lastTs = 0;

// ─── Scroll simulation state ──────────────────────────────────────────────
let autoEnabled   = true;
let autoSpeed     = 0.5;   // units/sec for sine time advancement
let autoAmplitude = 200;   // px
let autoTime      = 0;
let manualOffset  = 0;     // px; used when autoEnabled = false
let currentOffset = 0;
let prevOffset    = 0;

// ─── Canvas lifecycle ─────────────────────────────────────────────────────
function removeCanvas() {
  const el = document.getElementById('star-canvas');
  if (el) el.remove();
  canvas = ctx = null;
}

function createCanvas() {
  removeCanvas();
  canvas = document.createElement('canvas');
  canvas.id = 'star-canvas';
  const stage = document.getElementById('stage');
  stage.insertBefore(canvas, stage.firstChild);
  ctx = canvas.getContext('2d');
  resizeCanvas();
}

function resizeCanvas() {
  if (!canvas) return;
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  initStars();
}

// ─── Star initialization ──────────────────────────────────────────────────
function initStars() {
  if (!canvas) return;
  layers = Array.from({ length: feel.STAR_LAYERS }, (_, li) =>
    Array.from({ length: feel.starCount[li] }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
    }))
  );
}

function reinitLayer(li) {
  if (!canvas || li >= layers.length) return;
  layers[li] = Array.from({ length: feel.starCount[li] }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
  }));
}

// ─── RAF tick ─────────────────────────────────────────────────────────────
function tick(ts) {
  if (!feel.ENABLE_STAR_FIELD || !canvas || !ctx) { rafId = null; return; }

  // Frame-rate-independent time delta; cap at 50ms to avoid large jumps after tab switch
  const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.05) : 0.016;
  lastTs = ts;

  // Advance simulated scroll offset
  if (autoEnabled) {
    autoTime += dt * autoSpeed;
    currentOffset = Math.sin(autoTime) * autoAmplitude;
  } else {
    currentOffset = manualOffset;
  }

  // delta = how far scroll position moved this frame
  // star.x -= delta * mult: rightward scroll (positive delta) → stars move left
  // This matches writeTransform()'s translateX(-position) convention in U1
  const delta = currentOffset - prevOffset;
  prevOffset = currentOffset;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let li = 0; li < feel.STAR_LAYERS; li++) {
    if (!layers[li]) continue;
    const mult = feel.speedMult[li];
    const r    = feel.starRadius[li];
    // Batch all stars in one path per layer — one fill() call vs. N fill() calls
    ctx.beginPath();
    for (const star of layers[li]) {
      star.x -= delta * mult;
      // Wrap at both edges — seamless tiling
      if (star.x < 0)            star.x += canvas.width;
      if (star.x > canvas.width) star.x -= canvas.width;
      // moveTo arc start prevents implicit connecting line between stars
      ctx.moveTo(star.x + r, star.y);
      ctx.arc(star.x, star.y, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = `rgba(255,255,255,${feel.starOpacity[li]})`;
    ctx.fill();
  }

  updateDebug(delta);
  rafId = requestAnimationFrame(tick);
}

function updateDebug(delta) {
  const el = document.getElementById('debug');
  if (!el) return;
  const total = feel.starCount.reduce((s, n) => s + n, 0);
  el.textContent =
    `offset: ${currentOffset.toFixed(1)}px  ` +
    `delta/frame: ${delta.toFixed(2)}px  ` +
    `stars: ${total}  ` +
    `mode: ${autoEnabled ? 'auto' : 'manual'}`;
}

// ─── Setup / teardown ─────────────────────────────────────────────────────
function setup() {
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }

  if (!feel.ENABLE_STAR_FIELD) {
    removeCanvas();
    const el = document.getElementById('debug');
    if (el) el.textContent = 'ENABLE_STAR_FIELD: false — no canvas element, no RAF activity';
    return;
  }

  createCanvas();
  lastTs = 0;
  prevOffset = currentOffset;
  rafId = requestAnimationFrame(tick);
}

// ─── Resize handler ───────────────────────────────────────────────────────
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resizeCanvas, 150);
});

// ─── Tuning panel utilities ───────────────────────────────────────────────
const $ = id => document.getElementById(id);

function bindSlider(inputId, valId, onChange, decimals) {
  const input = $(inputId);
  if (!input) return;
  input.addEventListener('input', () => {
    const v = parseFloat(input.value);
    onChange(v);
    const valEl = $(valId);
    if (valEl) {
      valEl.textContent = decimals === 0 ? String(Math.round(v)) : v.toFixed(decimals ?? 2);
      valEl.classList.add('changed');
    }
  });
}

function setSlider(id, value) {
  const el = $(id);
  if (el) el.value = value;
}

function setVal(id, value, decimals) {
  const el = $(id);
  if (!el) return;
  el.textContent = decimals === 0 ? String(Math.round(value)) : value.toFixed(decimals ?? 2);
}

// ─── Scope reset ──────────────────────────────────────────────────────────
function resetScope(scopeId) {
  if (scopeId === 'u6') {
    feel = JSON.parse(JSON.stringify(DEFAULTS));
    const enableEl = $('t-enable');
    if (enableEl) enableEl.checked = DEFAULTS.ENABLE_STAR_FIELD;
    for (let li = 0; li < 3; li++) {
      setSlider(`t-count-${li}`,   DEFAULTS.starCount[li]);
      setSlider(`t-speed-${li}`,   DEFAULTS.speedMult[li]);
      setSlider(`t-radius-${li}`,  DEFAULTS.starRadius[li]);
      setSlider(`t-opacity-${li}`, DEFAULTS.starOpacity[li]);
      setVal(`tv-count-${li}`,   DEFAULTS.starCount[li],   0);
      setVal(`tv-speed-${li}`,   DEFAULTS.speedMult[li]);
      setVal(`tv-radius-${li}`,  DEFAULTS.starRadius[li],  1);
      setVal(`tv-opacity-${li}`, DEFAULTS.starOpacity[li]);
    }
    setup();
  } else if (scopeId === 'u1') {
    dragFriction = 0.94;    setSlider('t-drag-friction',   0.94); setVal('tv-drag-friction',   0.94);
    snapLerp     = 0.07;    setSlider('t-snap-lerp',       0.07); setVal('tv-snap-lerp',       0.07);
    velocityCap  = 60;      setSlider('t-velocity-cap',    60);   setVal('tv-velocity-cap',    60, 0);
    scaleFalloff  = 0.48;   setSlider('t-scale-falloff',   0.48); setVal('tv-scale-falloff',   0.48);
    opacityFalloff = 0.60;  setSlider('t-opacity-falloff', 0.60); setVal('tv-opacity-falloff', 0.60);
  } else if (scopeId === 'u2') {
    chromeLerp      = 0.12; setSlider('t-chrome-lerp',      0.12); setVal('tv-chrome-lerp',      0.12);
    dragSensitivity = 1.0;  setSlider('t-drag-sensitivity', 1.0);  setVal('tv-drag-sensitivity', 1.0);
  } else if (scopeId === 'u3') {
    imageScaleWhenFacts     = 0.65; setSlider('t-image-scale',      0.65); setVal('tv-image-scale',      0.65);
    factsTransitionDuration = 300;  setSlider('t-facts-transition',  300); setVal('tv-facts-transition',  300, 0);
  } else if (scopeId === 'u5') {
    menuOpenDuration    = 200;  setSlider('t-menu-open',     200);  setVal('tv-menu-open',     200, 0);
    menuBackdropOpacity = 0.75; setSlider('t-menu-backdrop', 0.75); setVal('tv-menu-backdrop', 0.75);
    drawerSlideDuration = 150;  setSlider('t-drawer-slide',  150);  setVal('tv-drawer-slide',  150, 0);
  }
}

// ─── Tuning panel wiring ──────────────────────────────────────────────────
function initTuningWiring() {
  // U6: enable toggle
  const enableEl = $('t-enable');
  if (enableEl) {
    enableEl.addEventListener('change', () => {
      feel.ENABLE_STAR_FIELD = enableEl.checked;
      setup();
    });
  }

  // U6: per-layer sliders
  for (let li = 0; li < 3; li++) {
    const l = li; // capture for closure
    bindSlider(`t-count-${l}`,   `tv-count-${l}`,   v => { feel.starCount[l]   = Math.round(v); reinitLayer(l); }, 0);
    bindSlider(`t-speed-${l}`,   `tv-speed-${l}`,   v => { feel.speedMult[l]   = v; });
    bindSlider(`t-radius-${l}`,  `tv-radius-${l}`,  v => { feel.starRadius[l]  = v; }, 1);
    bindSlider(`t-opacity-${l}`, `tv-opacity-${l}`, v => { feel.starOpacity[l] = v; });
  }

  // Inherited U1
  bindSlider('t-drag-friction',   'tv-drag-friction',   v => { dragFriction    = v; });
  bindSlider('t-snap-lerp',       'tv-snap-lerp',       v => { snapLerp        = v; });
  bindSlider('t-velocity-cap',    'tv-velocity-cap',    v => { velocityCap     = v; }, 0);
  bindSlider('t-scale-falloff',   'tv-scale-falloff',   v => { scaleFalloff    = v; });
  bindSlider('t-opacity-falloff', 'tv-opacity-falloff', v => { opacityFalloff  = v; });

  // Inherited U2
  bindSlider('t-chrome-lerp',      'tv-chrome-lerp',      v => { chromeLerp      = v; });
  bindSlider('t-drag-sensitivity', 'tv-drag-sensitivity', v => { dragSensitivity  = v; });

  // Inherited U3
  bindSlider('t-image-scale',      'tv-image-scale',      v => { imageScaleWhenFacts       = v; });
  bindSlider('t-facts-transition', 'tv-facts-transition', v => { factsTransitionDuration   = v; }, 0);

  // Inherited U5
  bindSlider('t-menu-open',     'tv-menu-open',     v => { menuOpenDuration    = v; }, 0);
  bindSlider('t-menu-backdrop', 'tv-menu-backdrop', v => { menuBackdropOpacity = v; });
  bindSlider('t-drawer-slide',  'tv-drawer-slide',  v => { drawerSlideDuration = v; }, 0);

  // Scope reset buttons
  document.querySelectorAll('.scope-reset-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      resetScope(btn.dataset.reset);
    });
  });

  // Fixture: auto-oscillate toggle
  const autoToggle    = $('f-auto');
  const autoSection   = $('fixture-auto-section');
  const manualSection = $('fixture-manual-section');

  if (autoToggle) {
    autoToggle.addEventListener('change', () => {
      autoEnabled = autoToggle.checked;
      if (autoSection)   autoSection.style.display   = autoEnabled ? '' : 'none';
      if (manualSection) manualSection.style.display = autoEnabled ? 'none' : '';
      // Sync prevOffset to avoid a position jump on mode switch
      if (!autoEnabled) { prevOffset = manualOffset; currentOffset = manualOffset; }
    });
  }

  bindSlider('f-osc-speed', 'fv-osc-speed', v => { autoSpeed     = v; });
  bindSlider('f-osc-amp',   'fv-osc-amp',   v => { autoAmplitude = v; }, 0);
  bindSlider('f-manual',    'fv-manual',     v => { manualOffset  = v; }, 0);

  // Footer buttons
  const refreshBtn  = $('btn-refresh');
  const resetAllBtn = $('btn-reset-all');

  if (refreshBtn)  refreshBtn.addEventListener('click', () => location.reload());
  if (resetAllBtn) resetAllBtn.addEventListener('click', () => {
    ['u6', 'u1', 'u2', 'u3', 'u5'].forEach(resetScope);
    // Reset fixture state
    autoEnabled = true; autoSpeed = 0.5; autoAmplitude = 200;
    manualOffset = 0; autoTime = 0;
    const at = $('f-auto'); if (at) at.checked = true;
    setSlider('f-osc-speed', 0.5);  setVal('fv-osc-speed', 0.5);
    setSlider('f-osc-amp',   200);  setVal('fv-osc-amp',   200, 0);
    setSlider('f-manual',    0);    setVal('fv-manual',    0, 0);
    if (autoSection)   autoSection.style.display   = '';
    if (manualSection) manualSection.style.display = 'none';
    document.querySelectorAll('.tune-value.changed').forEach(el => el.classList.remove('changed'));
  });
}

// ─── Init ─────────────────────────────────────────────────────────────────
initTuningToggle();    // shared/tuning-panel.js
initScopeCollapse();   // shared/tuning-panel.js
initTuningWiring();
setup();
