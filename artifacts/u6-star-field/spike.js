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
  starCount:   [20,  100, 250],  // per layer: foreground, mid, background
  speedMult:   [1.0, 0.5, 0.2], // parallax multiplier per layer
  starRadius:  [1.5, 1.2, 0.8], // px radius per layer
  starOpacity: [0.6, 0.4, 0.3], // opacity per layer
};

let feel = JSON.parse(JSON.stringify(DEFAULTS));

// ─── Scope registrations ──────────────────────────────────────────────────
TuningPanel.register({
  id: 'u6', label: 'u6 · star field', current: true,
  controls: [
    { type: 'toggle',  id: 't-enable',    label: 'ENABLE_STAR_FIELD',                    default: true, onChange: function (v) { feel.ENABLE_STAR_FIELD = v; setup(); } },
    { type: 'section', label: 'star density' },
    { type: 'slider',  id: 't-count-0',   label: 'starCount[0]',   min: 1,   max: 400, step: 1,    decimals: 0, default: 20,  onChange: function (v) { feel.starCount[0]   = Math.round(v); reinitLayer(0); } },
    { type: 'slider',  id: 't-count-1',   label: 'starCount[1]',   min: 1,   max: 400, step: 1,    decimals: 0, default: 100, onChange: function (v) { feel.starCount[1]   = Math.round(v); reinitLayer(1); } },
    { type: 'slider',  id: 't-count-2',   label: 'starCount[2]',   min: 1,   max: 400, step: 1,    decimals: 0, default: 250, onChange: function (v) { feel.starCount[2]   = Math.round(v); reinitLayer(2); } },
    { type: 'section', label: 'parallax speed' },
    { type: 'slider',  id: 't-speed-0',   label: 'speedMult[0]',   min: 0.0, max: 3.0, step: 0.05, decimals: 2, default: 1.0, onChange: function (v) { feel.speedMult[0]   = v; } },
    { type: 'slider',  id: 't-speed-1',   label: 'speedMult[1]',   min: 0.0, max: 3.0, step: 0.05, decimals: 2, default: 0.5, onChange: function (v) { feel.speedMult[1]   = v; } },
    { type: 'slider',  id: 't-speed-2',   label: 'speedMult[2]',   min: 0.0, max: 3.0, step: 0.05, decimals: 2, default: 0.2, onChange: function (v) { feel.speedMult[2]   = v; } },
    { type: 'section', label: 'star radius (px)' },
    { type: 'slider',  id: 't-radius-0',  label: 'starRadius[0]',  min: 0.5, max: 5.0, step: 0.1,  decimals: 1, default: 1.5, onChange: function (v) { feel.starRadius[0]  = v; } },
    { type: 'slider',  id: 't-radius-1',  label: 'starRadius[1]',  min: 0.5, max: 5.0, step: 0.1,  decimals: 1, default: 1.2, onChange: function (v) { feel.starRadius[1]  = v; } },
    { type: 'slider',  id: 't-radius-2',  label: 'starRadius[2]',  min: 0.5, max: 5.0, step: 0.1,  decimals: 1, default: 0.8, onChange: function (v) { feel.starRadius[2]  = v; } },
    { type: 'section', label: 'star opacity' },
    { type: 'slider',  id: 't-opacity-0', label: 'starOpacity[0]', min: 0.0, max: 1.0, step: 0.05, decimals: 2, default: 0.6, onChange: function (v) { feel.starOpacity[0] = v; } },
    { type: 'slider',  id: 't-opacity-1', label: 'starOpacity[1]', min: 0.0, max: 1.0, step: 0.05, decimals: 2, default: 0.4, onChange: function (v) { feel.starOpacity[1] = v; } },
    { type: 'slider',  id: 't-opacity-2', label: 'starOpacity[2]', min: 0.0, max: 1.0, step: 0.05, decimals: 2, default: 0.3, onChange: function (v) { feel.starOpacity[2] = v; } },
  ],
});
TuningPanel.register({
  id: 'u1', label: 'u1 · scroll engine', current: false,
  controls: [
    { type: 'slider', id: 't-dragFriction',   label: 'dragFriction',   min: 0.70, max: 0.99, step: 0.01, decimals: 2, default: 0.94, onChange: function (v) { dragFriction   = v; } },
    { type: 'slider', id: 't-snapLerp',       label: 'snapLerp',       min: 0.01, max: 0.30, step: 0.01, decimals: 2, default: 0.07, onChange: function (v) { snapLerp       = v; } },
    { type: 'slider', id: 't-velocityCap',    label: 'velocityCap',    min: 10,   max: 150,  step: 1,    decimals: 0, default: 60,   onChange: function (v) { velocityCap    = v; } },
    { type: 'slider', id: 't-scaleFalloff',   label: 'scaleFalloff',   min: 0.10, max: 0.90, step: 0.01, decimals: 2, default: 0.48, onChange: function (v) { scaleFalloff   = v; } },
    { type: 'slider', id: 't-opacityFalloff', label: 'opacityFalloff', min: 0.10, max: 0.90, step: 0.01, decimals: 2, default: 0.60, onChange: function (v) { opacityFalloff = v; } },
  ],
});
TuningPanel.register({
  id: 'u2', label: 'u2 · slider chrome', current: false,
  controls: [
    { type: 'slider', id: 't-chromeLerp',      label: 'chromeLerp',      min: 0.01, max: 0.50, step: 0.01, decimals: 2, default: 0.12, onChange: function (v) { chromeLerp      = v; } },
    { type: 'slider', id: 't-dragSensitivity', label: 'dragSensitivity', min: 0.1,  max: 3.0,  step: 0.1,  decimals: 1, default: 1.0,  onChange: function (v) { dragSensitivity = v; } },
  ],
});
TuningPanel.register({
  id: 'u3', label: 'u3 · entry card', current: false,
  controls: [
    { type: 'slider', id: 't-imgScale',  label: 'imageScaleWhenFacts',     min: 0.30, max: 1.00, step: 0.01, decimals: 2, default: 0.65, onChange: function (v) { imageScaleWhenFacts     = v; } },
    { type: 'slider', id: 't-factsDur', label: 'factsTransitionDuration', min: 100,  max: 1000, step: 50,   decimals: 0, default: 300,  onChange: function (v) { factsTransitionDuration = v; } },
  ],
});
TuningPanel.register({
  id: 'u5', label: 'u5 · anchor menu', current: false,
  controls: [
    { type: 'slider', id: 't-menuOpen',     label: 'menuOpenDuration',    min: 50,   max: 600,  step: 10,   decimals: 0, default: 200,  onChange: function (v) { menuOpenDuration    = v; } },
    { type: 'slider', id: 't-menuBackdrop', label: 'menuBackdropOpacity', min: 0.10, max: 1.00, step: 0.05, decimals: 2, default: 0.75, onChange: function (v) { menuBackdropOpacity = v; } },
    { type: 'slider', id: 't-drawerSlide', label: 'drawerSlideDuration', min: 50,   max: 500,  step: 10,   decimals: 0, default: 150,  onChange: function (v) { drawerSlideDuration = v; } },
  ],
});

// ─── Canvas + RAF state ───────────────────────────────────────────────────
let canvas = null;
let ctx    = null;
let layers = [];
let rafId  = null;
let lastTs = 0;

// ─── Scroll simulation state ──────────────────────────────────────────────
let autoEnabled   = true;
let autoSpeed     = 0.5;
let autoAmplitude = 200;
let autoTime      = 0;
let manualOffset  = 0;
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
  layers = Array.from({ length: feel.STAR_LAYERS }, function (_, li) {
    return Array.from({ length: feel.starCount[li] }, function () {
      return { x: Math.random() * canvas.width, y: Math.random() * canvas.height };
    });
  });
}

function reinitLayer(li) {
  if (!canvas || li >= layers.length) return;
  layers[li] = Array.from({ length: feel.starCount[li] }, function () {
    return { x: Math.random() * canvas.width, y: Math.random() * canvas.height };
  });
}

// ─── RAF tick ─────────────────────────────────────────────────────────────
function tick(ts) {
  if (!feel.ENABLE_STAR_FIELD || !canvas || !ctx) { rafId = null; return; }

  const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.05) : 0.016;
  lastTs = ts;

  if (autoEnabled) {
    autoTime += dt * autoSpeed;
    currentOffset = Math.sin(autoTime) * autoAmplitude;
  } else {
    currentOffset = manualOffset;
  }

  const delta = currentOffset - prevOffset;
  prevOffset = currentOffset;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let li = 0; li < feel.STAR_LAYERS; li++) {
    if (!layers[li]) continue;
    const mult = feel.speedMult[li];
    const r    = feel.starRadius[li];
    ctx.beginPath();
    for (const star of layers[li]) {
      star.x -= delta * mult;
      if (star.x < 0)            star.x += canvas.width;
      if (star.x > canvas.width) star.x -= canvas.width;
      ctx.moveTo(star.x + r, star.y);
      ctx.arc(star.x, star.y, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = 'rgba(255,255,255,' + feel.starOpacity[li] + ')';
    ctx.fill();
  }

  updateDebug(delta);
  rafId = requestAnimationFrame(tick);
}

function updateDebug(delta) {
  const el = document.getElementById('debug');
  if (!el) return;
  const total = feel.starCount.reduce(function (s, n) { return s + n; }, 0);
  el.textContent =
    'offset: ' + currentOffset.toFixed(1) + 'px  ' +
    'delta/frame: ' + delta.toFixed(2) + 'px  ' +
    'stars: ' + total + '  ' +
    'mode: ' + (autoEnabled ? 'auto' : 'manual');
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
window.addEventListener('resize', function () {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resizeCanvas, 150);
});

// ─── Init ─────────────────────────────────────────────────────────────────
setup();

// ─── Tuning panel fixture injection ───────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  // U6 uses body as flex container — no bar relocation needed

  var footer = document.getElementById('tuning-footer');
  if (footer) footer.insertAdjacentHTML('beforebegin',
    '<div class="fixture-section">' +
      '<div class="fixture-title">fixture</div>' +
      '<div class="fixture-row">' +
        '<span class="fixture-label">auto oscillate</span>' +
        '<input type="checkbox" id="f-auto" checked>' +
      '</div>' +
      '<div id="fixture-auto-section">' +
        '<div class="fixture-row" style="margin-top:4px">' +
          '<span class="fixture-label">osc speed</span>' +
          '<input class="fixture-slider" type="range" id="f-osc-speed" min="0.05" max="2.0" step="0.05" value="0.5">' +
          '<span class="fixture-value" id="fv-osc-speed">0.50</span>' +
        '</div>' +
        '<div class="fixture-row" style="margin-top:4px">' +
          '<span class="fixture-label">osc amplitude</span>' +
          '<input class="fixture-slider" type="range" id="f-osc-amp" min="0" max="600" step="10" value="200">' +
          '<span class="fixture-value" id="fv-osc-amp">200</span>' +
        '</div>' +
      '</div>' +
      '<div id="fixture-manual-section" style="display:none">' +
        '<div class="fixture-row" style="margin-top:4px">' +
          '<span class="fixture-label">manual offset</span>' +
          '<input class="fixture-slider" type="range" id="f-manual" min="-600" max="600" step="1" value="0">' +
          '<span class="fixture-value" id="fv-manual">0</span>' +
        '</div>' +
      '</div>' +
    '</div>'
  );

  var autoToggle    = document.getElementById('f-auto');
  var autoSection   = document.getElementById('fixture-auto-section');
  var manualSection = document.getElementById('fixture-manual-section');

  if (autoToggle) {
    autoToggle.addEventListener('change', function () {
      autoEnabled = autoToggle.checked;
      if (autoSection)   autoSection.style.display   = autoEnabled ? '' : 'none';
      if (manualSection) manualSection.style.display = autoEnabled ? 'none' : '';
      if (!autoEnabled) { prevOffset = manualOffset; currentOffset = manualOffset; }
    });
  }

  document.getElementById('f-osc-speed').addEventListener('input', function () {
    autoSpeed = parseFloat(this.value);
    document.getElementById('fv-osc-speed').textContent = autoSpeed.toFixed(2);
  });
  document.getElementById('f-osc-amp').addEventListener('input', function () {
    autoAmplitude = parseInt(this.value);
    document.getElementById('fv-osc-amp').textContent = autoAmplitude;
  });
  document.getElementById('f-manual').addEventListener('input', function () {
    manualOffset = parseInt(this.value);
    document.getElementById('fv-manual').textContent = manualOffset;
  });

  // Additional listener to reset fixture state when panel fires btn-reset-all
  var resetAllBtn = document.getElementById('btn-reset-all');
  if (resetAllBtn) {
    resetAllBtn.addEventListener('click', function () {
      autoEnabled = true; autoSpeed = 0.5; autoAmplitude = 200;
      manualOffset = 0; autoTime = 0;
      if (autoToggle) autoToggle.checked = true;
      document.getElementById('f-osc-speed').value = '0.5';
      document.getElementById('fv-osc-speed').textContent = '0.50';
      document.getElementById('f-osc-amp').value = '200';
      document.getElementById('fv-osc-amp').textContent = '200';
      document.getElementById('f-manual').value = '0';
      document.getElementById('fv-manual').textContent = '0';
      if (autoSection)   autoSection.style.display   = '';
      if (manualSection) manualSection.style.display = 'none';
    });
  }
});
