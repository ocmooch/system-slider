'use strict';

// ─── Inherited U1 feel values (proximity falloff) ───────────────────────
let scaleFalloff   = 0.48;
let opacityFalloff = 0.60;

// ─── Spike defaults ─────────────────────────────────────────────────────
const DEFAULTS = {
  SHUFFLE_DURATION:        600,
  SHUFFLE_STAGGER:          25,
  SHUFFLE_Z_RANGE:           5,
  CROSSFADE_OUT_DURATION:  250,
  CROSSFADE_IN_DURATION:   350,
  SKELETON_MIN_DURATION:   400,
  REDUCED_MOTION_DURATION:  80,
};
let feel = Object.assign({}, DEFAULTS);
const EASING = 'cubic-bezier(0.32, 0.72, 0, 1)';

let reducedMotion = false;

function effective(ms) { return reducedMotion ? feel.REDUCED_MOTION_DURATION : ms; }

function applyCssDurations() {
  const root = document.documentElement;
  root.style.setProperty('--shuffle-duration', effective(feel.SHUFFLE_DURATION) + 'ms');
  root.style.setProperty('--crossfade-out',    effective(feel.CROSSFADE_OUT_DURATION) + 'ms');
  root.style.setProperty('--crossfade-in',     effective(feel.CROSSFADE_IN_DURATION) + 'ms');
  root.style.setProperty('--reduced-duration', feel.REDUCED_MOTION_DURATION + 'ms');
  root.style.setProperty('--easing', EASING);
}

// ─── Tuning panel registration ──────────────────────────────────────────
TuningPanel.register({
  id: 'change-state-animations',
  label: 'Phase 4 Step 18 · change-state animations',
  current: true,
  controls: [
    { type: 'section', label: 'shuffle (sort)' },
    { type: 'slider', id: 't-shuffleDur',     label: 'SHUFFLE_DURATION',         min: 200, max: 1200, step: 25, decimals: 0, default: 600, onChange: function (v) { feel.SHUFFLE_DURATION = v; applyCssDurations(); } },
    { type: 'slider', id: 't-shuffleStagger', label: 'SHUFFLE_STAGGER',          min: 0,   max: 120,  step: 5,  decimals: 0, default: 25,  onChange: function (v) { feel.SHUFFLE_STAGGER = v; } },
    { type: 'slider', id: 't-shuffleZ',       label: 'SHUFFLE_Z_RANGE',          min: 0,   max: 20,   step: 1,  decimals: 0, default: 5,   onChange: function (v) { feel.SHUFFLE_Z_RANGE = v; } },
    { type: 'section', label: 'cross-fade (reframe / load)' },
    { type: 'slider', id: 't-fadeOut',        label: 'CROSSFADE_OUT_DURATION',   min: 100, max: 600,  step: 25, decimals: 0, default: 250, onChange: function (v) { feel.CROSSFADE_OUT_DURATION = v; applyCssDurations(); } },
    { type: 'slider', id: 't-fadeIn',         label: 'CROSSFADE_IN_DURATION',    min: 100, max: 800,  step: 25, decimals: 0, default: 350, onChange: function (v) { feel.CROSSFADE_IN_DURATION = v; applyCssDurations(); } },
    { type: 'slider', id: 't-skeletonMin',    label: 'SKELETON_MIN_DURATION',    min: 0,   max: 1500, step: 50, decimals: 0, default: 400, onChange: function (v) { feel.SKELETON_MIN_DURATION = v; } },
    { type: 'section', label: 'reduced motion' },
    { type: 'slider', id: 't-reducedDur',     label: 'REDUCED_MOTION_DURATION',  min: 0,   max: 200,  step: 10, decimals: 0, default: 80,  onChange: function (v) { feel.REDUCED_MOTION_DURATION = v; applyCssDurations(); } },
    { type: 'toggle', id: 't-forceReduced',   label: 'Force reduced-motion',                                    default: false, onChange: function (v) {
        reducedMotion = v;
        if (v) document.documentElement.setAttribute('data-reduced', '');
        else   document.documentElement.removeAttribute('data-reduced');
        applyCssDurations();
      } },
  ],
  exitConditions: [
    { id: 'ec-1', label: 'FLIP shuffles play smoothly with stagger; no snap-back; no jitter from proximity RAF.' },
    { id: 'ec-2', label: 'Skeleton cards appear within one frame of fade-out’s transitionend.' },
    { id: 'ec-3', label: 'Reduced-motion path collapses all durations; no shuffle (cross-fade swap instead).' },
    { id: 'ec-4', label: 'Proximity scale/opacity remain visibly active during shuffle (edge cards smaller than center).' },
    { id: 'ec-5', label: 'Orchestration uses transitionend, never setTimeout chains.' },
  ],
});

TuningPanel.register({
  id: 'u1', label: 'u1 · scroll engine (proximity)', current: false,
  controls: [
    { type: 'slider', id: 't-scaleFalloff',   label: 'scaleFalloff',   min: 0.10, max: 0.90, step: 0.01, decimals: 2, default: 0.48, onChange: function (v) { scaleFalloff   = v; } },
    { type: 'slider', id: 't-opacityFalloff', label: 'opacityFalloff', min: 0.10, max: 0.90, step: 0.01, decimals: 2, default: 0.60, onChange: function (v) { opacityFalloff = v; } },
  ],
});

// ─── Fixture pool ───────────────────────────────────────────────────────
const ALL_ENTRIES = [
  { id: 'entry-01', label: 'Dust Mote',     emoji: '🌫️' },
  { id: 'entry-02', label: 'Snowflake',     emoji: '❄️' },
  { id: 'entry-03', label: 'Pebble',        emoji: '🪨' },
  { id: 'entry-04', label: 'Acorn',         emoji: '🌰' },
  { id: 'entry-05', label: 'Sparrow',       emoji: '🐦' },
  { id: 'entry-06', label: 'Fox',           emoji: '🦊' },
  { id: 'entry-07', label: 'Wolf',          emoji: '🐺' },
  { id: 'entry-08', label: 'Horse',         emoji: '🐴' },
  { id: 'entry-09', label: 'Bison',         emoji: '🦬' },
  { id: 'entry-10', label: 'Bear',          emoji: '🐻' },
  { id: 'entry-11', label: 'Elephant',      emoji: '🐘' },
  { id: 'entry-12', label: 'Orca',          emoji: '🐋' },
  { id: 'entry-13', label: 'T-Rex',         emoji: '🦖' },
  { id: 'entry-14', label: 'Brachiosaurus', emoji: '🦕' },
  { id: 'entry-15', label: 'Blue Whale',    emoji: '🐳' },
];

let fixtureSize  = 15;
let anchorTarget = 8;
let entries      = [];

function buildEntries(size) {
  return ALL_ENTRIES.slice(0, size).map(function (e, i) {
    return { id: e.id, label: e.label, emoji: e.emoji, position: i + 1 };
  });
}

// Deterministic-ish shuffle (Fisher–Yates), used by sort + reframe
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
}

// ─── Phase / debug ──────────────────────────────────────────────────────
let phase = 'idle';
function setPhase(p) {
  phase = p;
  const track = document.getElementById('track');
  if (track) track.setAttribute('data-phase', p);
  updateDebug();
  // suppress-until-idle: action buttons disabled while non-idle
  document.querySelectorAll('.action-btn').forEach(function (b) { b.disabled = p !== 'idle'; });
}

function updateDebug() {
  const el = document.getElementById('debug');
  if (!el) return;
  el.textContent =
    'phase: ' + phase +
    '   scrollPos: ' + scrollPos.toFixed(2) + '/' + (entries.length - 1) +
    '   scrollMode: ' + scrollMode +
    '   anchor: ' + anchorTarget + '/' + fixtureSize +
    '   reducedMotion: ' + reducedMotion;
}

// ─── Scroll engine (minimal) ────────────────────────────────────────────
// Mid-spike addition. Wheel + pointer drag + momentum + snap-to-nearest.
// Drives `scrollPos` (fractional index). Proximity RAF reads scrollPos.
let scrollPos     = anchorTarget - 1;
let scrollTarget  = scrollPos;
let scrollVel     = 0;
let scrollMode    = 'idle';   // 'idle' | 'drag' | 'momentum' | 'snap'
let dragState     = null;

const CARD_WIDTH = 220 + 28 * 2; // .card width + horizontal margins (matches .card CSS)
const SNAP_LERP  = 0.12;
const DECEL      = 0.92;

function clampPos(p) { return Math.max(0, Math.min(entries.length - 1, p)); }

function updateScroll() {
  if (scrollMode === 'snap') {
    scrollPos += (scrollTarget - scrollPos) * SNAP_LERP;
    if (Math.abs(scrollTarget - scrollPos) < 0.002) {
      scrollPos = scrollTarget;
      scrollMode = 'idle';
    }
  } else if (scrollMode === 'momentum') {
    scrollVel *= DECEL;
    scrollPos = clampPos(scrollPos + scrollVel);
    if (Math.abs(scrollVel) < 0.004) {
      scrollVel = 0;
      scrollTarget = clampPos(Math.round(scrollPos));
      scrollMode = 'snap';
    }
  }
  // 'idle' and 'drag' modes: scrollPos written elsewhere (drag handler) or steady
}

function snapToAnchor() {
  scrollTarget = clampPos(anchorTarget - 1);
  scrollMode = 'snap';
}

function bindScrollInput() {
  const stage = document.getElementById('stage');
  if (!stage) return;

  stage.addEventListener('wheel', function (e) {
    if (phase !== 'idle') return;
    const primary = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const step = Math.sign(primary);
    if (step === 0) return;
    e.preventDefault();
    const base = scrollMode === 'snap' ? scrollTarget : Math.round(scrollPos);
    scrollTarget = clampPos(base + step);
    scrollMode = 'snap';
  }, { passive: false });

  stage.addEventListener('pointerdown', function (e) {
    if (phase !== 'idle') return;
    if (e.button !== undefined && e.button !== 0) return;
    dragState = {
      startX:    e.clientX,
      startPos:  scrollPos,
      lastX:     e.clientX,
      lastTime:  performance.now(),
      vel:       0,
      moved:     false,
    };
    scrollMode = 'drag';
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', function (e) {
    if (!dragState) return;
    const totalDx = e.clientX - dragState.startX;
    if (Math.abs(totalDx) > 4) dragState.moved = true;
    scrollPos = clampPos(dragState.startPos - totalDx / CARD_WIDTH);
    const now    = performance.now();
    const dt     = Math.max(now - dragState.lastTime, 1);
    const stepDx = e.clientX - dragState.lastX;
    const instV  = -(stepDx / CARD_WIDTH) * (16.67 / dt);
    dragState.vel    = dragState.vel * 0.7 + instV * 0.3;
    dragState.lastX  = e.clientX;
    dragState.lastTime = now;
  });
  function endDrag(e) {
    if (!dragState) return;
    const wasMoved = dragState.moved;
    scrollVel = dragState.vel;
    dragState = null;
    if (Math.abs(scrollVel) > 0.05) {
      scrollMode = 'momentum';
    } else {
      scrollTarget = clampPos(Math.round(scrollPos));
      scrollMode = 'snap';
    }
    if (e && e.pointerId !== undefined) {
      try { document.getElementById('stage').releasePointerCapture(e.pointerId); } catch (_) {}
    }
  }
  stage.addEventListener('pointerup',     endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('pointerleave',  endDrag);
}

// ─── Proximity RAF ──────────────────────────────────────────────────────
// Drives both per-card proximity (scale/opacity) and the track's horizontal
// shift so the active card stays centered. Disjoint from FLIP's --flip-dx
// write surface — composes cleanly during shuffle.
function proximityTick() {
  updateScroll();

  const fractionalIndex = scrollPos;
  const cards = document.querySelectorAll('#track .card');
  cards.forEach(function (el, i) {
    const d       = Math.abs(fractionalIndex - i);
    const scale   = Math.max(0.20, 1 - scaleFalloff   * d * 0.20);
    const opacity = Math.max(0.25, 1 - opacityFalloff * d * 0.18);
    el.style.setProperty('--proximity-scale',   scale.toFixed(3));
    el.style.setProperty('--proximity-opacity', opacity.toFixed(3));
  });

  // Track horizontal shift: midpoint of the flex container is at screen center,
  // so we offset by (midpoint - fractionalIndex) * CARD_WIDTH.
  // During skeleton phase, entries[] may be briefly empty — use fixtureSize so
  // the skeleton placeholder track stays centered on the anchor.
  const track = document.getElementById('track');
  const count = phase === 'skeleton' ? fixtureSize : entries.length;
  if (track && count > 0) {
    const midpoint = (count - 1) / 2;
    const shift = (midpoint - fractionalIndex) * CARD_WIDTH;
    track.style.setProperty('--shift-x', shift + 'px');
  }

  updateDebug();
  requestAnimationFrame(proximityTick);
}

// ─── Rendering ──────────────────────────────────────────────────────────
function renderTrack() {
  const track = document.getElementById('track');
  // Build a map of existing nodes to reuse (preserves them for FLIP)
  const existing = {};
  track.querySelectorAll('.card').forEach(function (el) {
    const id = el.getAttribute('data-id');
    if (id) existing[id] = el;
  });
  // Detach all (do NOT remove from existing map)
  Array.from(track.children).forEach(function (el) { track.removeChild(el); });
  // Append in new order, reusing nodes by data-id when possible
  entries.forEach(function (e) {
    let el = existing[e.id];
    if (!el) {
      el = document.createElement('div');
      el.className = 'card';
      el.setAttribute('data-id', e.id);
      el.innerHTML =
        '<div class="card-emoji">' + e.emoji + '</div>' +
        '<div class="card-label">' + e.label + '</div>' +
        '<div class="card-pos">pos ' + e.position + '</div>';
    } else {
      const pos = el.querySelector('.card-pos');
      if (pos) pos.textContent = 'pos ' + e.position;
    }
    track.appendChild(el);
  });
}

function renderSkeleton() {
  const track = document.getElementById('track');
  Array.from(track.children).forEach(function (el) { track.removeChild(el); });
  for (let i = 0; i < fixtureSize; i++) {
    const el = document.createElement('div');
    el.className = 'card card--skeleton';
    el.setAttribute('data-id', 'sk-' + i);
    el.innerHTML = '<div class="card-skel-emoji"></div><div class="card-skel-line"></div>';
    track.appendChild(el);
  }
}

// ─── Sort (FLIP) ────────────────────────────────────────────────────────
function doSort() {
  if (phase !== 'idle') return;

  // Force-snap any in-flight scroll so the rect snapshot is stable
  scrollPos = Math.round(scrollPos);
  scrollTarget = scrollPos;
  scrollVel = 0;
  scrollMode = 'idle';

  setPhase('sorting');

  const track = document.getElementById('track');

  // 1. First — snapshot rects
  const first = {};
  track.querySelectorAll('.card').forEach(function (el) {
    first[el.getAttribute('data-id')] = el.getBoundingClientRect();
  });

  // 2. Mutate model — shuffle entries, then re-assign position fields
  shuffle(entries);
  entries.forEach(function (e, i) { e.position = i + 1; });

  // 3. Re-render (DOM nodes reused via data-id; reorder, not rebuild)
  renderTrack();

  // 4. Last — snapshot rects
  const cards = Array.from(track.querySelectorAll('.card'));
  const last  = {};
  cards.forEach(function (el) { last[el.getAttribute('data-id')] = el.getBoundingClientRect(); });

  // Reduced-motion: no shuffle — DOM already swapped, return immediately
  if (reducedMotion) {
    setPhase('idle');
    return;
  }

  // 5. Identify moving cards (dx !== 0) — these are the only ones that will fire transitionend.
  //    Apply inverted offsets + z-index variance for all cards (visual consistency under proximity),
  //    but only listen on moving cards. Cards with dx === 0 are no-ops for FLIP.
  const moving = [];
  cards.forEach(function (el) {
    const id = el.getAttribute('data-id');
    const dx = first[id].left - last[id].left;
    const z  = Math.floor(Math.random() * (feel.SHUFFLE_Z_RANGE * 2 + 1)) - feel.SHUFFLE_Z_RANGE;
    el.style.setProperty('--flip-dx', dx + 'px');
    el.style.zIndex = String(z);
    if (Math.abs(dx) > 0.5) moving.push(el);
  });

  // If nothing actually moved (e.g. small fixture, no reshuffle), settle immediately
  if (moving.length === 0) {
    cards.forEach(function (el) {
      el.style.zIndex = '';
      el.style.removeProperty('--flip-dx');
    });
    setPhase('idle');
    return;
  }

  // Force reflow so the inverted state is committed before transition is enabled
  void track.offsetHeight;

  // 6. RAF — enable transition, apply stagger, clear --flip-dx → cards animate to 0
  let resolved = 0;
  const total  = moving.length;
  let settleTimer = null;

  function settle() {
    if (phase !== 'sorting') return;
    if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; }
    cards.forEach(function (el) {
      el.removeEventListener('transitionend', onCardEnd);
      el.classList.remove('flip-active');
      el.style.transitionDelay = '';
      el.style.zIndex          = '';
      el.style.removeProperty('--flip-dx');
    });
    setPhase('idle');
  }

  function onCardEnd(e) {
    // Registered @property fires transitionend with propertyName = '--flip-dx'
    if (e.propertyName !== '--flip-dx') return;
    const el = e.currentTarget;
    el.removeEventListener('transitionend', onCardEnd);
    resolved++;
    if (resolved >= total) settle();
  }

  requestAnimationFrame(function () {
    cards.forEach(function (el, i) {
      el.style.transitionDelay = (i * feel.SHUFFLE_STAGGER) + 'ms';
      el.classList.add('flip-active');
    });
    moving.forEach(function (el) { el.addEventListener('transitionend', onCardEnd); });
    // Now write the target to start transitions
    cards.forEach(function (el) { el.style.setProperty('--flip-dx', '0px'); });

    // Defensive backstop: per integration plan's Promise.race mitigation.
    // Max total duration = SHUFFLE_DURATION + (cards.length-1)*SHUFFLE_STAGGER, plus buffer.
    const maxMs = feel.SHUFFLE_DURATION + (cards.length - 1) * feel.SHUFFLE_STAGGER + 200;
    settleTimer = setTimeout(settle, maxMs);
  });
}

// ─── Reframe (fade-out → skeleton → fade-in) ────────────────────────────
function doReframe()    { if (phase !== 'idle') runFadeBlockedWarning(); else runFade(true); }
function doRegenerate() { if (phase !== 'idle') runFadeBlockedWarning(); else runFade(false); }
function runFadeBlockedWarning() { /* suppressed until idle */ }

function runFade(includeFadeOut) {
  const track = document.getElementById('track');

  function onFadeOutDone(e) {
    if (e.propertyName !== 'opacity' || e.target !== track) return;
    track.removeEventListener('transitionend', onFadeOutDone);
    startSkeleton();
  }

  function startSkeleton() {
    // Re-pin scroll to anchor so skeleton + new entries land centered on the anchor.
    scrollPos    = clampPos(anchorTarget - 1);
    scrollTarget = scrollPos;
    scrollVel    = 0;
    scrollMode   = 'idle';

    setPhase('skeleton');
    renderSkeleton();

    // Simulated fetch + min visibility floor
    const fetchDelay = 200 + Math.random() * 300;
    Promise.all([
      new Promise(function (r) { setTimeout(r, fetchDelay); }),
      new Promise(function (r) { setTimeout(r, feel.SKELETON_MIN_DURATION); }),
    ]).then(function () {
      // Build new entries — for reframe, simulate a different framing producing a new ordering
      entries = buildEntries(fixtureSize);
      shuffle(entries);
      entries.forEach(function (e, i) { e.position = i + 1; });

      // Sequence: skeleton (opacity 1) → fade-out → swap DOM (opacity 0) → fade-in → idle.
      // Use transitionend, not RAF chains, per anti-pattern #4.
      function onSkeletonFadeOut(e) {
        if (e.propertyName !== 'opacity' || e.target !== track) return;
        track.removeEventListener('transitionend', onSkeletonFadeOut);
        renderTrack();                              // swap to real entries while invisible
        requestAnimationFrame(function () {
          setPhase('fading-in');
          function onFadeInDone(ev) {
            if (ev.propertyName !== 'opacity' || ev.target !== track) return;
            track.removeEventListener('transitionend', onFadeInDone);
            setPhase('idle');
          }
          track.addEventListener('transitionend', onFadeInDone);
        });
      }
      track.addEventListener('transitionend', onSkeletonFadeOut);
      setPhase('fading-out');
    });
  }

  if (includeFadeOut) {
    setPhase('fading-out');
    track.addEventListener('transitionend', onFadeOutDone);
    // If reducedMotion is active, transition durations are tiny but transitionend still fires
  } else {
    // Regenerate / initial-load: clear entries, skeleton immediately
    entries = [];
    startSkeleton();
  }
}

// ─── Fixture controls (wired after panel mounts) ────────────────────────
function wireFixture() {
  const sizeSlider = document.getElementById('f-size');
  const sizeVal    = document.getElementById('fv-size');
  const anchorDec  = document.getElementById('anchor-dec');
  const anchorInc  = document.getElementById('anchor-inc');
  const anchorVal  = document.getElementById('anchor-val');
  const anchorPip  = document.getElementById('anchor-pip');
  const anchorFill = document.getElementById('anchor-fill');
  const fvAnchor   = document.getElementById('fv-anchor');

  function refreshAnchorUI() {
    const effectiveAnchor = Math.min(anchorTarget, fixtureSize);
    const pct = ((effectiveAnchor - 1) / Math.max(fixtureSize - 1, 1)) * 100;
    if (anchorVal)  anchorVal.textContent  = String(effectiveAnchor);
    if (anchorPip)  anchorPip.style.left   = pct + '%';
    if (anchorFill) anchorFill.style.width = pct + '%';
    if (fvAnchor)   fvAnchor.textContent   = effectiveAnchor + ' / ' + fixtureSize;
    if (anchorDec)  anchorDec.disabled = effectiveAnchor <= 1;
    if (anchorInc)  anchorInc.disabled = effectiveAnchor >= fixtureSize;
  }

  if (sizeSlider) {
    sizeSlider.addEventListener('input', function () {
      fixtureSize = parseInt(sizeSlider.value, 10);
      if (sizeVal) sizeVal.textContent = String(fixtureSize);
      entries = buildEntries(fixtureSize);
      // Reset scroll to (clamped) anchor so the new fixture lands at the anchor
      scrollPos    = clampPos(anchorTarget - 1);
      scrollTarget = scrollPos;
      scrollVel    = 0;
      scrollMode   = 'idle';
      renderTrack();
      refreshAnchorUI();
      updateDebug();
    });
  }
  if (anchorDec) anchorDec.addEventListener('click', function () {
    anchorTarget = Math.max(1, Math.min(anchorTarget, fixtureSize) - 1);
    refreshAnchorUI();
    updateDebug();
  });
  if (anchorInc) anchorInc.addEventListener('click', function () {
    anchorTarget = Math.min(fixtureSize, Math.min(anchorTarget, fixtureSize) + 1);
    refreshAnchorUI();
    updateDebug();
  });

  refreshAnchorUI();
}

// ─── Init ───────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', function () {
  entries = buildEntries(fixtureSize);
  scrollPos = anchorTarget - 1;
  scrollTarget = scrollPos;
  applyCssDurations();
  renderTrack();
  setPhase('idle');

  document.getElementById('btn-resort').addEventListener('click', doSort);
  document.getElementById('btn-reframe').addEventListener('click', doReframe);
  document.getElementById('btn-regen').addEventListener('click', doRegenerate);
  document.getElementById('btn-anchor').addEventListener('click', function () {
    if (phase !== 'idle') return;
    snapToAnchor();
  });

  bindScrollInput();

  // Panel mounts on its own DOMContentLoaded handler. Wire fixture controls
  // and auto-open the panel on next tick so the panel DOM is present.
  setTimeout(function () {
    wireFixture();
    const panel = document.getElementById('tuning-panel');
    const toggle = document.getElementById('tuning-toggle');
    if (panel && !panel.classList.contains('open')) {
      panel.classList.add('open');
      if (toggle) toggle.textContent = '▾ tuning';
    }
  }, 0);

  requestAnimationFrame(proximityTick);
});
