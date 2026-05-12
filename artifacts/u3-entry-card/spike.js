// U3 — Entry Rendering spike

// ── Feel value defaults ───────────────────────────────────────────────────
const DEFAULTS = {
  imageScaleWhenFacts:    0.65,
  factsTransitionDuration: 300,
  scaleFalloff:   0.48,
  opacityFalloff: 0.60,
  snapLerp:       0.07,
  dragFriction:   0.94,
  velocityCap:    60,
  chromeLerp:     0.12,
};
let feel = { ...DEFAULTS };

TuningPanel.register({
  id: 'u3', label: 'u3 · entry rendering', current: true,
  controls: [
    { type: 'slider', id: 't-imgScale',  label: 'imageScaleWhenFacts',    min: 0.30, max: 0.90, step: 0.01, decimals: 2, default: 0.65, onChange: function (v) { feel.imageScaleWhenFacts = v; applyFacts(); } },
    { type: 'slider', id: 't-factsDur',  label: 'factsTransitionDuration', min: 50,   max: 800,  step: 10,   decimals: 0, default: 300,  onChange: function (v) { feel.factsTransitionDuration = v; applyCSSVars(); } },
  ],
});
TuningPanel.register({
  id: 'u1', label: 'u1 · scroll engine', current: false,
  controls: [
    { type: 'slider', id: 't-scaleFalloff',   label: 'scaleFalloff',   min: 0.10, max: 0.90, step: 0.01, decimals: 2, default: 0.48, onChange: function (v) { feel.scaleFalloff = v; } },
    { type: 'slider', id: 't-opacityFalloff', label: 'opacityFalloff', min: 0.10, max: 0.90, step: 0.01, decimals: 2, default: 0.60, onChange: function (v) { feel.opacityFalloff = v; } },
    { type: 'slider', id: 't-snapLerp',       label: 'snapLerp',       min: 0.01, max: 0.30, step: 0.01, decimals: 2, default: 0.07, onChange: function (v) { feel.snapLerp = v; } },
    { type: 'slider', id: 't-dragFriction',   label: 'dragFriction',   min: 0.70, max: 0.99, step: 0.01, decimals: 2, default: 0.94, onChange: function (v) { feel.dragFriction = v; } },
    { type: 'slider', id: 't-velocityCap',    label: 'velocityCap',    min: 10,   max: 150,  step: 1,    decimals: 0, default: 60,   onChange: function (v) { feel.velocityCap = v; } },
  ],
});
TuningPanel.register({
  id: 'u2', label: 'u2 · slider chrome', current: false,
  controls: [
    { type: 'slider', id: 't-chromeLerp', label: 'chromeLerp', min: 0.01, max: 0.50, step: 0.01, decimals: 2, default: 0.12, onChange: function (v) { feel.chromeLerp = v; } },
  ],
});

function isPortrait() { return window.matchMedia('(orientation: portrait)').matches; }
function activeStride() { return S.portrait ? CARD_STRIDE_V : CARD_STRIDE_H; }

// ── Layout constants ──────────────────────────────────────────────────────
const CARD_W          = 260;
const CARD_MARGIN_H   = 32;
const CARD_STRIDE_H   = CARD_W + CARD_MARGIN_H * 2;

const CARD_H_PORTRAIT = 208;
const CARD_MARGIN_V   = 16;
const CARD_STRIDE_V   = CARD_H_PORTRAIT + CARD_MARGIN_V * 2;

const DRAG_THRESHOLD  = 8;

// ── State ─────────────────────────────────────────────────────────────────
let S = {
  entries: [],
  fixtureSize: 15,
  anchorTarget: 8,
  pos: 7,
  targetIndex: 7,
  velocity: 0,
  momentumFriction: 0.94,
  mode: 'idle',
  portrait: false,
  pointerDown: false,
  pointerStartX: 0,
  pointerStartY: 0,
  dragCommitted: false,
  dragStartPos: 0,
  lastDragX: 0,
  lastDragY: 0,
  lastDragT: 0,
  pointerTarget: null,
  chromeDragging: false,
  chromePos: 0,
  factsOpen: false,
  activeImgState: 'loaded',
};

let raf;

// ── Fixture ───────────────────────────────────────────────────────────────
function buildEntries() {
  const n = S.fixtureSize;
  const anchorIdx = Math.min(S.anchorTarget, n) - 1;
  return ALL_ENTRIES.slice(0, n).map((e, i) => ({
    ...e, position: i + 1, anchor: i === anchorIdx,
  }));
}

// ── DOM ───────────────────────────────────────────────────────────────────
function buildDOM() {
  const track = document.getElementById('track');
  track.innerHTML = '';
  S.entries.forEach((entry, i) => {
    const el = document.createElement('div');
    el.className = 'entry';
    el.id = 'ec' + i;
    const posLabel = entry.anchor ? 'anchor' : 'pos ' + entry.position;
    el.innerHTML =
      `<div class="entry-image-wrap" id="iw${i}">` +
        `<div class="entry-image-area" id="ia${i}">` +
          `<div class="entry-emoji">${entry.emoji}</div>` +
          `<div class="entry-skeleton"></div>` +
          `<div class="entry-error-content">` +
            `<div class="entry-error-icon">✕</div>` +
            `<div class="entry-error-label">unavailable</div>` +
          `</div>` +
        `</div>` +
      `</div>` +
      `<div class="entry-info">` +
        `<div class="entry-label">${entry.label}</div>` +
        `<div class="entry-pos">${posLabel}</div>` +
      `</div>` +
      `<div class="entry-facts">` +
        `<div class="entry-facts-text">${entry.facts}</div>` +
        `<div class="entry-facts-hint">tap to close</div>` +
      `</div>`;
    track.appendChild(el);
  });
  document.getElementById('label-left').textContent  = S.entries[0]?.label || '';
  document.getElementById('label-right').textContent = S.entries[S.entries.length - 1]?.label || '';
  applyImgState();
}

// ── Image state ───────────────────────────────────────────────────────────
function applyImgState() {
  S.entries.forEach((_, i) => {
    const ia = document.getElementById('ia' + i);
    if (!ia) return;
    ia.classList.remove('img-loading', 'img-error');
    if (i === S.targetIndex) {
      if (S.activeImgState === 'loading') ia.classList.add('img-loading');
      else if (S.activeImgState === 'error')   ia.classList.add('img-error');
    }
  });
}

// ── Facts ─────────────────────────────────────────────────────────────────
function toggleFacts() {
  S.factsOpen = !S.factsOpen;
  applyFacts();
}
function closeFacts() {
  if (!S.factsOpen) return;
  S.factsOpen = false;
  applyFacts();
}
function applyFacts() {
  const baseH   = S.portrait ? 140 : 180;
  const targetH = Math.round(baseH * feel.imageScaleWhenFacts);
  S.entries.forEach((_, i) => {
    const el = document.getElementById('ec' + i);
    const iw = document.getElementById('iw' + i);
    if (!el || !iw) return;
    if (i === S.targetIndex && S.factsOpen) {
      el.classList.add('facts-open');
      iw.style.height = targetH + 'px';
    } else {
      el.classList.remove('facts-open');
      iw.style.height = baseH + 'px';
    }
  });
}

// ── Snap ──────────────────────────────────────────────────────────────────
function snapNearest() {
  const n = S.entries.length;
  S.targetIndex = Math.max(0, Math.min(n - 1, Math.round(S.pos)));
  S.velocity = 0;
  S.mode = 'lerp';
}

// ── Animation loop ────────────────────────────────────────────────────────
function loop() {
  if (S.mode === 'momentum') {
    S.velocity *= S.momentumFriction;
    S.pos += S.velocity / activeStride();
    S.pos = Math.max(0, Math.min(S.entries.length - 1, S.pos));
    if (Math.abs(S.velocity) < 0.4) snapNearest();
  } else if (S.mode === 'lerp') {
    const diff = S.targetIndex - S.pos;
    S.pos += diff * feel.snapLerp;
    if (Math.abs(diff) < 0.001) { S.pos = S.targetIndex; S.mode = 'idle'; }
  }

  const n = S.entries.length;
  const pct = n > 1 ? S.pos / (n - 1) : 0;
  S.chromePos += (pct - S.chromePos) * feel.chromeLerp;

  render();
  raf = requestAnimationFrame(loop);
}

// ── Render ────────────────────────────────────────────────────────────────
function render() {
  const stageEl2 = document.getElementById('stage');
  if (S.portrait) {
    const vh = stageEl2.offsetHeight;
    const offset = vh / 2 - CARD_H_PORTRAIT / 2 - S.pos * CARD_STRIDE_V;
    document.getElementById('track').style.transform = `translateY(${offset.toFixed(2)}px)`;
  } else {
    const vw = stageEl2.offsetWidth;
    const offset = vw / 2 - CARD_W / 2 - S.pos * CARD_STRIDE_H;
    document.getElementById('track').style.transform = `translateX(${offset.toFixed(2)}px)`;
  }

  S.entries.forEach((_, i) => {
    const el = document.getElementById('ec' + i);
    if (!el) return;
    const dist = Math.abs(S.pos - i);
    const scale   = Math.max(0.28, 1 - feel.scaleFalloff   * dist);
    const opacity = Math.max(0.10, 1 - feel.opacityFalloff * dist);
    el.style.transform = `scale(${scale.toFixed(4)})`;
    el.style.opacity   = opacity.toFixed(4);

    const isActive = i === S.targetIndex;
    const wasActive = el.classList.contains('active');
    if (isActive && !wasActive) {
      el.classList.add('active');
      closeFacts();
      applyImgState();
    } else if (!isActive && wasActive) {
      el.classList.remove('active');
    }
  });

  const chromeTrackElR = document.getElementById('chrome-track');
  if (S.portrait) {
    const th = chromeTrackElR.offsetHeight;
    document.getElementById('chrome-fill').style.height = (S.chromePos * 100).toFixed(2) + '%';
    document.getElementById('chrome-thumb').style.top   = (S.chromePos * th).toFixed(1) + 'px';
  } else {
    const tw = chromeTrackElR.offsetWidth;
    document.getElementById('chrome-fill').style.width = (S.chromePos * 100).toFixed(2) + '%';
    document.getElementById('chrome-thumb').style.left = (S.chromePos * tw).toFixed(1) + 'px';
  }

  document.getElementById('debug').textContent =
    `pos: ${S.pos.toFixed(3)}  ·  index: ${S.targetIndex}  ·  dist: ${(S.pos - S.targetIndex).toFixed(3)}  ·  mode: ${S.mode}  ·  facts: ${S.factsOpen ? 'open' : 'closed'}  ·  img: ${S.activeImgState}`;
}

// ── Stage pointer handling (unified drag + tap) ───────────────────────────
const stageEl = document.getElementById('stage');

function onPointerDown(x, y, target) {
  if (S.chromeDragging) return;
  S.pointerDown    = true;
  S.pointerStartX  = x;
  S.pointerStartY  = y;
  S.dragCommitted  = false;
  S.dragStartPos   = S.pos;
  S.lastDragX      = x;
  S.lastDragY      = y;
  S.lastDragT      = performance.now();
  S.pointerTarget  = target;
}

function onPointerMove(coord) {
  if (!S.pointerDown || S.chromeDragging) return;
  const startCoord = S.portrait ? S.pointerStartY : S.pointerStartX;
  const delta = coord - startCoord;
  if (!S.dragCommitted && Math.abs(delta) > DRAG_THRESHOLD) {
    S.dragCommitted = true;
    S.velocity = 0;
    S.mode = 'idle';
    S.dragStartPos = S.pos + delta / activeStride();
    stageEl.classList.add('dragging');
  }
  if (S.dragCommitted) {
    S.pos = Math.max(-0.4, Math.min(S.entries.length - 0.6, S.dragStartPos - delta / activeStride()));
    const now = performance.now();
    const dt  = now - S.lastDragT;
    const lastCoord = S.portrait ? S.lastDragY : S.lastDragX;
    if (dt > 0) S.velocity = -(coord - lastCoord) / dt * 16;
    if (S.portrait) S.lastDragY = coord; else S.lastDragX = coord;
    S.lastDragT = now;
  }
}

function onPointerUp(coord) {
  if (!S.pointerDown) return;
  S.pointerDown = false;
  stageEl.classList.remove('dragging');

  if (!S.dragCommitted) {
    const entry = S.pointerTarget?.closest('.entry');
    if (entry) {
      const idx = parseInt(entry.id.replace('ec', ''));
      if (idx === S.targetIndex) {
        toggleFacts();
      } else {
        S.targetIndex = idx;
        S.velocity = 0;
        S.mode = 'lerp';
        closeFacts();
      }
    } else {
      const stageSize  = S.portrait
        ? document.getElementById('stage').offsetHeight
        : document.getElementById('stage').offsetWidth;
      const startCoord = S.portrait ? S.pointerStartY : S.pointerStartX;
      const posFromTap = S.pos + (startCoord - stageSize / 2) / activeStride();
      const n = S.entries.length;
      S.targetIndex = Math.max(0, Math.min(n - 1, Math.round(posFromTap)));
      S.velocity = 0;
      S.mode = 'lerp';
    }
    return;
  }

  S.momentumFriction = feel.dragFriction;
  const cap = feel.velocityCap;
  S.velocity = Math.max(-cap, Math.min(cap, S.velocity));
  if (Math.abs(S.velocity) > 1) {
    S.mode = 'momentum';
  } else {
    S.velocity = 0;
    S.mode = 'lerp';
  }
}

stageEl.addEventListener('mousedown', e => {
  if (!e.target.closest('#chrome-track')) onPointerDown(e.clientX, e.clientY, e.target);
});
window.addEventListener('mousemove',  e => onPointerMove(S.portrait ? e.clientY : e.clientX));
window.addEventListener('mouseup',    e => onPointerUp(S.portrait ? e.clientY : e.clientX));

stageEl.addEventListener('touchstart', e => {
  if (!e.target.closest('#chrome-track') && !e.target.closest('#chrome-thumb')) {
    onPointerDown(e.touches[0].clientX, e.touches[0].clientY, e.target);
  }
}, { passive: true });
window.addEventListener('touchmove', e => {
  if (S.chromeDragging) {
    const rect = chromeTrackEl.getBoundingClientRect();
    const pct  = S.portrait
      ? Math.max(0, Math.min(1, (e.touches[0].clientY - rect.top)  / rect.height))
      : Math.max(0, Math.min(1, (e.touches[0].clientX - rect.left) / rect.width));
    S.pos = pct * (S.entries.length - 1);
    S.targetIndex = Math.round(S.pos);
  } else if (S.dragCommitted) {
    onPointerMove(S.portrait ? e.touches[0].clientY : e.touches[0].clientX);
  }
}, { passive: true });
window.addEventListener('touchend', e => {
  if (S.chromeDragging) {
    S.chromeDragging = false;
    thumbEl.classList.remove('dragging');
    snapNearest();
  } else {
    onPointerUp(S.portrait ? e.changedTouches[0].clientY : e.changedTouches[0].clientX);
  }
});

// ── Wheel — one tick = one card, rapid ticks accumulate ──────────────────
stageEl.addEventListener('wheel', e => {
  e.preventDefault();
  const dir = Math.sign(e.deltaX || e.deltaY);
  const n = S.entries.length;
  S.targetIndex = Math.max(0, Math.min(n - 1, S.targetIndex + dir));
  S.velocity = 0;
  S.mode = 'lerp';
}, { passive: false });

// ── Chrome drag ───────────────────────────────────────────────────────────
const thumbEl       = document.getElementById('chrome-thumb');
const chromeTrackEl = document.getElementById('chrome-track');

thumbEl.addEventListener('mousedown', e => {
  e.stopPropagation();
  S.chromeDragging = true;
  thumbEl.classList.add('dragging');
  S.velocity = 0; S.mode = 'idle';
});
thumbEl.addEventListener('touchstart', e => {
  e.stopPropagation();
  S.chromeDragging = true;
  thumbEl.classList.add('dragging');
  S.velocity = 0; S.mode = 'idle';
}, { passive: true });
window.addEventListener('mousemove', e => {
  if (!S.chromeDragging) return;
  const rect = chromeTrackEl.getBoundingClientRect();
  const pct  = S.portrait
    ? Math.max(0, Math.min(1, (e.clientY - rect.top)  / rect.height))
    : Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  S.pos         = pct * (S.entries.length - 1);
  S.targetIndex = Math.round(S.pos);
});
window.addEventListener('mouseup', () => {
  if (S.chromeDragging) {
    S.chromeDragging = false;
    thumbEl.classList.remove('dragging');
    snapNearest();
  }
});
chromeTrackEl.addEventListener('click', e => {
  if (S.chromeDragging) return;
  const rect = chromeTrackEl.getBoundingClientRect();
  const pct  = S.portrait
    ? Math.max(0, Math.min(1, (e.clientY - rect.top)  / rect.height))
    : Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  S.targetIndex = Math.round(pct * (S.entries.length - 1));
  S.velocity = 0; S.mode = 'lerp';
  closeFacts();
});

// ── CSS vars ──────────────────────────────────────────────────────────────
function applyCSSVars() {
  const r = document.documentElement.style;
  r.setProperty('--facts-ms',  feel.factsTransitionDuration + 'ms');
  r.setProperty('--img-scale', feel.imageScaleWhenFacts);
}

// ── Fixture UI ────────────────────────────────────────────────────────────
function updateAnchorUI() {
  const valEl = document.getElementById('anchor-val');
  if (!valEl) return;
  const n       = S.fixtureSize;
  const clamped = Math.min(S.anchorTarget, n);
  valEl.textContent = clamped;
  document.getElementById('fv-anchor').textContent   = clamped + ' / ' + n;
  const pct = n > 1 ? (clamped - 1) / (n - 1) : 0;
  document.getElementById('anchor-fill').style.width = (pct * 100) + '%';
  document.getElementById('anchor-pip').style.left   = (pct * 100) + '%';
  document.getElementById('anchor-dec').disabled = clamped <= 1;
  document.getElementById('anchor-inc').disabled = clamped >= n;
}

// ── Init ──────────────────────────────────────────────────────────────────
function resetState() {
  S.portrait        = isPortrait();
  const anchorIdx   = Math.min(S.anchorTarget, S.fixtureSize) - 1;
  S.entries         = buildEntries();
  S.pos             = anchorIdx;
  S.targetIndex     = anchorIdx;
  S.velocity        = 0;
  S.mode            = 'idle';
  S.pointerDown     = false;
  S.dragCommitted   = false;
  S.chromeDragging  = false;
  S.factsOpen       = false;
  S.chromePos       = S.entries.length > 1 ? anchorIdx / (S.entries.length - 1) : 0;
  updateAnchorUI();
  const fvSize = document.getElementById('fv-size');
  if (fvSize) fvSize.textContent = S.fixtureSize;
}

applyCSSVars();
resetState();
buildDOM();
cancelAnimationFrame(raf);
loop();

window.addEventListener('resize', () => {
  const wasPortrait = S.portrait;
  S.portrait = isPortrait();
  if (wasPortrait !== S.portrait) {
    document.getElementById('chrome-fill').style.width  = '';
    document.getElementById('chrome-fill').style.height = '';
    document.getElementById('chrome-thumb').style.left  = '';
    document.getElementById('chrome-thumb').style.top   = '';
  }
});

// ── Deferred: panel bar relocation + fixture injection ────────────────────
document.addEventListener('DOMContentLoaded', function () {
  const bar    = document.getElementById('tuning-bar');
  const layout = document.getElementById('layout');
  if (bar && layout) layout.appendChild(bar);

  const footer = document.getElementById('tuning-footer');
  if (footer) footer.insertAdjacentHTML('beforebegin',
    '<div class="fixture-section">' +
      '<div class="fixture-title">fixture</div>' +
      '<div class="fixture-row">' +
        '<span class="fixture-label">array size</span>' +
        '<input class="fixture-slider" type="range" id="f-size" min="3" max="15" step="1" value="15">' +
        '<span class="fixture-value" id="fv-size">15</span>' +
      '</div>' +
      '<div class="fixture-row" style="margin-top:4px">' +
        '<span class="fixture-label">anchor position</span>' +
        '<div class="stepper-wrap">' +
          '<button class="step-btn" id="anchor-dec">−</button>' +
          '<span class="step-value" id="anchor-val">8</span>' +
          '<button class="step-btn" id="anchor-inc">+</button>' +
          '<div class="step-track">' +
            '<div class="step-fill" id="anchor-fill"></div>' +
            '<div class="step-pip" id="anchor-pip"></div>' +
          '</div>' +
        '</div>' +
        '<span class="fixture-value" id="fv-anchor">8 / 15</span>' +
      '</div>' +
      '<div class="fixture-row" style="margin-top:4px">' +
        '<span class="fixture-label">active entry state</span>' +
        '<div class="eval-tab-row">' +
          '<button class="eval-tab-btn active" data-state="loaded">loaded</button>' +
          '<button class="eval-tab-btn" data-state="loading">loading</button>' +
          '<button class="eval-tab-btn" data-state="error">error</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );

  const fvSize = document.getElementById('fv-size');
  if (fvSize) fvSize.textContent = S.fixtureSize;
  updateAnchorUI();

  document.getElementById('f-size').addEventListener('input', function () {
    S.fixtureSize = parseInt(this.value);
    document.getElementById('fv-size').textContent = S.fixtureSize;
    resetState();
    buildDOM();
  });
  document.getElementById('anchor-dec').addEventListener('click', function () {
    const c = Math.min(S.anchorTarget, S.fixtureSize);
    if (c > 1) { S.anchorTarget = c - 1; updateAnchorUI(); resetState(); buildDOM(); }
  });
  document.getElementById('anchor-inc').addEventListener('click', function () {
    const c = Math.min(S.anchorTarget, S.fixtureSize);
    if (c < S.fixtureSize) { S.anchorTarget = c + 1; updateAnchorUI(); resetState(); buildDOM(); }
  });
  document.querySelectorAll('.eval-tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.eval-tab-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      S.activeImgState = btn.dataset.state;
      applyImgState();
    });
  });
});
