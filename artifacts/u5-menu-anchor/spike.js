// U5 — Menu & Anchor Thumbnail
// Depends on globals: ALL_ENTRIES (fixture.js), TuningPanel (tuning-panel/panel.js)

// ── Feel value defaults ───────────────────────────────────────────────────
const DEFAULTS = {
  menuOpenDuration:    200,
  menuBackdropOpacity: 0.75,
  drawerSlideDuration: 150,
  snapLerp:            0.07,
  scaleFalloff:        0.48,
  opacityFalloff:      0.60,
  dragFriction:        0.94,
  velocityCap:         60,
};
let feel = { ...DEFAULTS };

// ── Scope registrations ───────────────────────────────────────────────────
TuningPanel.register({
  id: 'u5', label: 'u5 · anchor menu', current: true,
  controls: [
    { type: 'slider', id: 't-menuOpenDuration',    label: 'menuOpenDuration',    min: 50,   max: 600,  step: 10,   decimals: 0, default: 200,  onChange: function (v) { feel.menuOpenDuration    = v; applyMenuTransitions(); } },
    { type: 'slider', id: 't-menuBackdropOpacity', label: 'menuBackdropOpacity', min: 0.10, max: 1.00, step: 0.05, decimals: 2, default: 0.75, onChange: function (v) { feel.menuBackdropOpacity  = v; applyBackdropOpacity(); } },
    { type: 'slider', id: 't-drawerSlideDuration', label: 'drawerSlideDuration', min: 50,   max: 500,  step: 10,   decimals: 0, default: 150,  onChange: function (v) { feel.drawerSlideDuration  = v; applyDrawerTransition(); } },
  ],
});
TuningPanel.register({
  id: 'u1', label: 'u1 · scroll engine', current: false,
  controls: [
    { type: 'slider', id: 't-snapLerp',       label: 'snapLerp',       min: 0.01, max: 0.30, step: 0.01, decimals: 2, default: 0.07, onChange: function (v) { feel.snapLerp       = v; } },
    { type: 'slider', id: 't-scaleFalloff',   label: 'scaleFalloff',   min: 0.10, max: 0.90, step: 0.01, decimals: 2, default: 0.48, onChange: function (v) { feel.scaleFalloff   = v; } },
    { type: 'slider', id: 't-opacityFalloff', label: 'opacityFalloff', min: 0.10, max: 0.90, step: 0.01, decimals: 2, default: 0.60, onChange: function (v) { feel.opacityFalloff = v; } },
    { type: 'slider', id: 't-dragFriction',   label: 'dragFriction',   min: 0.70, max: 0.99, step: 0.01, decimals: 2, default: 0.94, onChange: function (v) { feel.dragFriction   = v; } },
    { type: 'slider', id: 't-velocityCap',    label: 'velocityCap',    min: 10,   max: 150,  step: 1,    decimals: 0, default: 60,   onChange: function (v) { feel.velocityCap    = v; } },
  ],
});

// ── Layout constants ──────────────────────────────────────────────────────
const CARD_W         = 220;
const CARD_MARGIN    = 28;
const CARD_STRIDE    = CARD_W + CARD_MARGIN * 2;
const DRAG_THRESHOLD = 8;
const MAX_HISTORY    = 5;

// ── Hardcoded card data ───────────────────────────────────────────────────
const CARDS = [
  { label: 'Dust Mote',   emoji: '🌫️' },
  { label: 'Snowflake',   emoji: '❄️' },
  { label: 'Bicycle',     emoji: '🚲' },
  { label: 'Bison',       emoji: '🦬' },
  { label: 'Blue Whale',  emoji: '🐳' },
];

// ── Framing history pool ──────────────────────────────────────────────────
const HISTORY_POOL = [
  { framing: 'by physical size',         date: 'Yesterday'  },
  { framing: 'by energy consumption',    date: '2 days ago' },
  { framing: 'by mechanical complexity', date: '3 days ago' },
  { framing: 'by cultural impact',       date: '4 days ago' },
  { framing: 'by speed',                 date: '5 days ago' },
];

// ── State ─────────────────────────────────────────────────────────────────
let S = {
  pos: 2, targetIndex: 2, velocity: 0, mode: 'idle',
  pointerDown: false, pointerStartX: 0, pointerStartY: 0,
  dragCommitted: false, dragStartPos: 0, lastDragX: 0, lastDragT: 0,
  pointerTarget: null,
  menuOpen: false,
  menuView: 'actions',
  anchorIndex: 2,
  historyCount: 4,
  factsVisible: false,
};

let raf;

// ── DOM builders ──────────────────────────────────────────────────────────
function buildTrackDOM() {
  const track = document.getElementById('track');
  track.innerHTML = '';
  CARDS.forEach(function (card, i) {
    const el = document.createElement('div');
    el.className = 'entry';
    el.id = 'ec' + i;
    el.innerHTML =
      '<div class="entry-image-wrap">' +
        '<div class="entry-emoji">' + card.emoji + '</div>' +
      '</div>' +
      '<div class="entry-info">' +
        '<div class="entry-label">' + card.label + '</div>' +
        '<div class="entry-pos">' + (i === S.anchorIndex ? 'anchor' : 'pos ' + i) + '</div>' +
      '</div>';
    track.appendChild(el);
  });
}

function buildHistoryDOM() {
  const list = document.getElementById('history-list');
  list.innerHTML = '';
  HISTORY_POOL.slice(0, S.historyCount).forEach(function (h) {
    const row = document.createElement('div');
    row.className = 'history-row';
    row.innerHTML =
      '<div class="history-framing">' + h.framing + '</div>' +
      '<div class="history-date">' + h.date + '</div>';
    list.appendChild(row);
  });
}

// ── Navigate ──────────────────────────────────────────────────────────────
function navigateToCard(idx) {
  S.targetIndex = Math.max(0, Math.min(CARDS.length - 1, idx));
  S.velocity = 0;
  S.mode = 'lerp';
}

// ── Snap ──────────────────────────────────────────────────────────────────
function snapNearest() {
  S.targetIndex = Math.max(0, Math.min(CARDS.length - 1, Math.round(S.pos)));
  S.velocity = 0;
  S.mode = 'lerp';
}

// ── Animation loop ────────────────────────────────────────────────────────
function loop() {
  if (S.mode === 'momentum') {
    S.velocity *= feel.dragFriction;
    S.pos += S.velocity / CARD_STRIDE;
    S.pos = Math.max(0, Math.min(CARDS.length - 1, S.pos));
    if (Math.abs(S.velocity) < 0.4) snapNearest();
  } else if (S.mode === 'lerp') {
    const diff = S.targetIndex - S.pos;
    S.pos += diff * feel.snapLerp;
    if (Math.abs(diff) < 0.001) { S.pos = S.targetIndex; S.mode = 'idle'; }
  }
  render();
  raf = requestAnimationFrame(loop);
}

// ── Render ────────────────────────────────────────────────────────────────
function render() {
  const vw = document.getElementById('stage').offsetWidth;
  const offset = vw / 2 - CARD_W / 2 - S.pos * CARD_STRIDE;
  document.getElementById('track').style.transform = 'translateX(' + offset.toFixed(2) + 'px)';

  CARDS.forEach(function (_, i) {
    const el = document.getElementById('ec' + i);
    if (!el) return;
    const dist    = Math.abs(S.pos - i);
    const scale   = Math.max(0.28, 1 - feel.scaleFalloff   * dist);
    const opacity = Math.max(0.10, 1 - feel.opacityFalloff * dist);
    el.style.transform = 'scale(' + scale.toFixed(4) + ')';
    el.style.opacity   = opacity.toFixed(4);
    const isActive = i === S.targetIndex;
    if ( isActive && !el.classList.contains('active')) el.classList.add('active');
    if (!isActive &&  el.classList.contains('active')) el.classList.remove('active');
  });

  document.getElementById('debug').textContent =
    'pos: ' + S.pos.toFixed(3) + '  ·  index: ' + S.targetIndex + '  ·  mode: ' + S.mode +
    '  ·  anchor: ' + S.anchorIndex + '  ·  facts: ' + S.factsVisible +
    '  ·  menu: ' + (S.menuOpen ? S.menuView : 'closed');
}

// ── Stage pointer handling ────────────────────────────────────────────────
const stageEl = document.getElementById('stage');

function onPointerDown(x, y, target) {
  S.pointerDown   = true;
  S.pointerStartX = x;
  S.pointerStartY = y;
  S.dragCommitted = false;
  S.dragStartPos  = S.pos;
  S.lastDragX     = x;
  S.lastDragT     = performance.now();
  S.pointerTarget = target;
}

function onPointerMove(x) {
  if (!S.pointerDown) return;
  const dx = x - S.pointerStartX;
  if (!S.dragCommitted && Math.abs(dx) > DRAG_THRESHOLD) {
    S.dragCommitted = true;
    S.velocity = 0;
    S.mode = 'idle';
    S.dragStartPos = S.pos + dx / CARD_STRIDE;
    stageEl.classList.add('dragging');
  }
  if (S.dragCommitted) {
    S.pos = Math.max(-0.4, Math.min(CARDS.length - 0.6, S.dragStartPos - dx / CARD_STRIDE));
    const now = performance.now();
    const dt  = now - S.lastDragT;
    if (dt > 0) S.velocity = -(x - S.lastDragX) / dt * 16;
    S.lastDragX = x;
    S.lastDragT = now;
  }
}

function onPointerUp(x) {
  if (!S.pointerDown) return;
  S.pointerDown = false;
  stageEl.classList.remove('dragging');

  if (!S.dragCommitted) {
    const entry = S.pointerTarget && S.pointerTarget.closest('.entry');
    if (entry) {
      navigateToCard(parseInt(entry.id.replace('ec', '')));
    } else {
      const vw = document.getElementById('stage').offsetWidth;
      const posFromClick = S.pos + (S.pointerStartX - vw / 2) / CARD_STRIDE;
      navigateToCard(Math.max(0, Math.min(CARDS.length - 1, Math.round(posFromClick))));
    }
    return;
  }

  const cap = feel.velocityCap;
  S.velocity = Math.max(-cap, Math.min(cap, S.velocity));
  if (Math.abs(S.velocity) > 1) {
    S.mode = 'momentum';
  } else {
    S.velocity = 0;
    S.mode = 'lerp';
  }
}

stageEl.addEventListener('mousedown', function (e) { onPointerDown(e.clientX, e.clientY, e.target); });
window.addEventListener('mousemove',  function (e) { onPointerMove(e.clientX); });
window.addEventListener('mouseup',    function (e) { onPointerUp(e.clientX); });

stageEl.addEventListener('touchstart', function (e) {
  onPointerDown(e.touches[0].clientX, e.touches[0].clientY, e.target);
}, { passive: true });
window.addEventListener('touchmove', function (e) {
  if (S.dragCommitted) onPointerMove(e.touches[0].clientX);
}, { passive: true });
window.addEventListener('touchend', function (e) {
  onPointerUp(e.changedTouches[0].clientX);
});

stageEl.addEventListener('wheel', function (e) {
  e.preventDefault();
  const dir = Math.sign(e.deltaX || e.deltaY);
  navigateToCard(S.targetIndex + dir);
}, { passive: false });

// ── Menu open / close ─────────────────────────────────────────────────────
function openMenu() {
  S.menuOpen = true;
  document.getElementById('menu-overlay').classList.add('open');
  document.getElementById('menu-backdrop').classList.add('visible');
}

function closeMenu() {
  S.menuOpen = false;
  document.getElementById('menu-overlay').classList.remove('open');
  document.getElementById('menu-backdrop').classList.remove('visible');
  setTimeout(resetMenuView, feel.menuOpenDuration + 50);
}

function resetMenuView() {
  S.menuView = 'actions';
  document.getElementById('action-list').style.display = '';
  document.getElementById('reframe-form').style.display = 'none';
  document.getElementById('menu-track').classList.remove('history-open');
  document.getElementById('menu-title').textContent = 'menu';
  const fields = document.querySelector('.reframe-fields');
  if (fields) fields.style.display = '';
  document.getElementById('reframe-building').style.display = 'none';
  document.getElementById('reframe-input').value = '';
  document.getElementById('reframe-submit').disabled = true;
}

// ── Menu transition appliers (JS-owned; not in CSS) ───────────────────────
function applyMenuTransitions() {
  const dur = feel.menuOpenDuration + 'ms';
  document.getElementById('menu-overlay').style.transition  = 'opacity ' + dur + ' ease, transform ' + dur + ' ease';
  document.getElementById('menu-backdrop').style.transition = 'opacity ' + dur + ' ease';
}

function applyDrawerTransition() {
  document.getElementById('menu-track').style.transition = 'transform ' + feel.drawerSlideDuration + 'ms ease';
}

function applyBackdropOpacity() {
  document.getElementById('menu-backdrop').style.background = 'rgba(0,0,0,' + feel.menuBackdropOpacity + ')';
}

// ── Facts label ───────────────────────────────────────────────────────────
function updateFactsLabel() {
  document.getElementById('action-facts-label').textContent = S.factsVisible ? 'Hide facts' : 'Show facts';
  const pill = document.getElementById('facts-pill');
  if (S.factsVisible) {
    pill.classList.remove('hidden');
  } else {
    pill.classList.add('hidden');
  }
}

// ── History affordance ────────────────────────────────────────────────────
function updateHistoryAffordance() {
  const el = document.getElementById('history-affordance');
  if (S.historyCount === 0) {
    el.style.display = 'none';
  } else {
    el.style.display = '';
    document.getElementById('history-badge').textContent = '(' + S.historyCount + ')';
  }
}

// ── Pill flash helper ─────────────────────────────────────────────────────
function flashPill(id, duration) {
  const el = document.getElementById(id);
  el.classList.remove('hidden');
  setTimeout(function () { el.classList.add('hidden'); }, duration);
}

// ── Action handlers ───────────────────────────────────────────────────────
document.getElementById('action-reprompt').addEventListener('click', function () {
  closeMenu();
  flashPill('reprompt-pill', 1600);
});

document.getElementById('action-reframe').addEventListener('click', function () {
  S.menuView = 'reframe';
  document.getElementById('action-list').style.display = 'none';
  document.getElementById('reframe-form').style.display = '';
  document.getElementById('menu-title').textContent = 're-frame';
});

document.getElementById('action-anchor').addEventListener('click', function () {
  closeMenu();
  navigateToCard(S.anchorIndex);
});

document.getElementById('action-facts').addEventListener('click', function () {
  S.factsVisible = !S.factsVisible;
  updateFactsLabel();
  closeMenu();
});

document.getElementById('action-reset').addEventListener('click', function () {
  S.factsVisible = false;
  navigateToCard(S.anchorIndex);
  closeMenu();
  flashPill('reset-pill', 1200);
  updateFactsLabel();
});

document.getElementById('action-history').addEventListener('click', function () {
  S.menuView = 'history';
  buildHistoryDOM();
  document.getElementById('menu-track').classList.add('history-open');
});

document.getElementById('history-back').addEventListener('click', function () {
  S.menuView = 'actions';
  document.getElementById('menu-track').classList.remove('history-open');
});

// ── Reframe form ──────────────────────────────────────────────────────────
document.getElementById('reframe-input').addEventListener('input', function () {
  document.getElementById('reframe-submit').disabled = this.value.trim() === '';
});

document.getElementById('reframe-submit').addEventListener('click', function () {
  const fields = document.querySelector('.reframe-fields');
  fields.style.display = 'none';
  document.getElementById('reframe-building').style.display = 'flex';
  setTimeout(function () { closeMenu(); }, 1600);
});

document.getElementById('reframe-cancel').addEventListener('click', function () {
  S.menuView = 'actions';
  document.getElementById('reframe-form').style.display = 'none';
  document.getElementById('action-list').style.display = '';
  document.getElementById('menu-title').textContent = 'menu';
});

// ── Anchor thumb ──────────────────────────────────────────────────────────
document.getElementById('anchor-thumb').addEventListener('click', function () {
  if (S.menuOpen) { closeMenu(); } else { openMenu(); }
});

document.getElementById('menu-backdrop').addEventListener('click', closeMenu);
document.getElementById('menu-close').addEventListener('click', closeMenu);

// ── Fixture updaters ──────────────────────────────────────────────────────
function updateHistoryUI() {
  const valEl = document.getElementById('history-val');
  if (!valEl) return;
  const n = S.historyCount;
  valEl.textContent = n;
  document.getElementById('fv-history').textContent = n + ' / ' + MAX_HISTORY;
  const pct = MAX_HISTORY > 0 ? n / MAX_HISTORY : 0;
  document.getElementById('history-fill').style.width = (pct * 100) + '%';
  document.getElementById('history-pip').style.left   = (pct * 100) + '%';
  document.getElementById('history-dec').disabled = n === 0;
  document.getElementById('history-inc').disabled = n === MAX_HISTORY;
}

function updateAnchorUI() {
  const valEl = document.getElementById('anchor-val');
  if (!valEl) return;
  const n   = CARDS.length - 1;
  const idx = S.anchorIndex;
  valEl.textContent = idx;
  document.getElementById('fv-anchor').textContent  = idx + ' / ' + n;
  const pct = n > 0 ? idx / n : 0;
  document.getElementById('anchor-fill').style.width = (pct * 100) + '%';
  document.getElementById('anchor-pip').style.left   = (pct * 100) + '%';
  document.getElementById('anchor-dec').disabled = idx === 0;
  document.getElementById('anchor-inc').disabled = idx === n;
}

// ── Reset state ───────────────────────────────────────────────────────────
function resetState() {
  S.pos = S.anchorIndex; S.targetIndex = S.anchorIndex;
  S.velocity = 0; S.mode = 'idle';
  S.pointerDown = false; S.dragCommitted = false;
  S.menuOpen = false; S.menuView = 'actions';
  S.factsVisible = false;
  document.getElementById('menu-backdrop').classList.remove('visible');
  document.getElementById('menu-overlay').classList.remove('open');
  resetMenuView();
  updateFactsLabel();
  document.getElementById('facts-pill').classList.add('hidden');
  document.getElementById('reprompt-pill').classList.add('hidden');
  document.getElementById('reset-pill').classList.add('hidden');
}

// ── Init ──────────────────────────────────────────────────────────────────
resetState();
buildTrackDOM();
updateHistoryAffordance();
applyMenuTransitions();
applyBackdropOpacity();
applyDrawerTransition();
cancelAnimationFrame(raf);
loop();

// ── Tuning panel fixture injection ────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  var bar    = document.getElementById('tuning-bar');
  var layout = document.getElementById('layout');
  if (bar && layout) layout.appendChild(bar);

  var footer = document.getElementById('tuning-footer');
  if (footer) footer.insertAdjacentHTML('beforebegin',
    '<div class="fixture-section">' +
      '<div class="fixture-title">fixture</div>' +
      '<div class="fixture-row">' +
        '<span class="fixture-label">history count</span>' +
        '<div class="stepper-wrap">' +
          '<button class="step-btn" id="history-dec">−</button>' +
          '<span class="step-value" id="history-val">4</span>' +
          '<button class="step-btn" id="history-inc">+</button>' +
          '<div class="step-track">' +
            '<div class="step-fill" id="history-fill"></div>' +
            '<div class="step-pip" id="history-pip"></div>' +
          '</div>' +
        '</div>' +
        '<span class="fixture-value" id="fv-history">4 / 5</span>' +
      '</div>' +
      '<div class="fixture-row" style="margin-top:4px">' +
        '<span class="fixture-label">anchor position</span>' +
        '<div class="stepper-wrap">' +
          '<button class="step-btn" id="anchor-dec">−</button>' +
          '<span class="step-value" id="anchor-val">2</span>' +
          '<button class="step-btn" id="anchor-inc">+</button>' +
          '<div class="step-track">' +
            '<div class="step-fill" id="anchor-fill"></div>' +
            '<div class="step-pip" id="anchor-pip"></div>' +
          '</div>' +
        '</div>' +
        '<span class="fixture-value" id="fv-anchor">2 / 4</span>' +
      '</div>' +
    '</div>'
  );

  updateHistoryUI();
  updateAnchorUI();

  document.getElementById('history-dec').addEventListener('click', function () {
    if (S.historyCount > 0) { S.historyCount--; updateHistoryUI(); updateHistoryAffordance(); }
  });
  document.getElementById('history-inc').addEventListener('click', function () {
    if (S.historyCount < MAX_HISTORY) { S.historyCount++; updateHistoryUI(); updateHistoryAffordance(); }
  });
  document.getElementById('anchor-dec').addEventListener('click', function () {
    if (S.anchorIndex > 0) { S.anchorIndex--; updateAnchorUI(); }
  });
  document.getElementById('anchor-inc').addEventListener('click', function () {
    if (S.anchorIndex < CARDS.length - 1) { S.anchorIndex++; updateAnchorUI(); }
  });
});
