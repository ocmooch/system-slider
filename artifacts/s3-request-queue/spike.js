'use strict';

const FACTS_BATCH_SIZE = 3;
const FACTS_DEBOUNCE_MS = 500;
const FRAMING_ID = 'spike-framing-001';
const WHEEL_THRESHOLD = 40; // accumulated px before stepping one index

// Set true to call POST /api/facts instead of the mock.
// Requires dev server running at http://localhost:3001.
const USE_REAL_API = false;

// Context sent to the real API — matches the fixture pool (animals by size).
const SYSTEM_CTX = 'Living things and objects by size';
const AXIS_CTX = 'physical size';

const ENTRIES = ALL_ENTRIES; // from shared/fixture.js

// ── State ──
let currentIndex = 7;
let settledIndex = null;

let debounceTimer = null;
let debounceStart = null;
let barRaf = null;

let isInflight = false;
let inflightIds = [];
let inflightIsPriority = false;
let priorityQueue = []; // settled index — processed first, one at a time
let queue = [];          // neighbors — processed after in batches
let entryStates = {};   // id → 'idle' | 'requested' | 'loaded' | 'error' | 'failed'
let factsCache = {};    // 'entryId:framingId' → facts string

let wheelAccum = 0;

// ── Helpers ──
function isEligible(id) {
  const state = entryStates[id];
  const cacheKey = `${id}:${FRAMING_ID}`;
  return (
    factsCache[cacheKey] === undefined &&
    state !== 'loaded' &&
    state !== 'requested' &&
    state !== 'failed' &&
    state !== 'error' // errors are skipped for auto-loading; retry is manual only
  );
}

function getTimeoutMs() {
  return parseInt(document.getElementById('timeout-slider').value, 10);
}

// ── Reset ──
function resetState() {
  clearTimeout(debounceTimer);
  cancelAnimationFrame(barRaf);
  debounceTimer = null;
  debounceStart = null;
  barRaf = null;
  currentIndex = 7;
  settledIndex = null;
  isInflight = false;
  inflightIds = [];
  inflightIsPriority = false;
  priorityQueue = [];
  queue = [];
  factsCache = {};
  entryStates = {};
  wheelAccum = 0;
  ENTRIES.forEach(e => { entryStates[e.id] = 'idle'; });
  document.getElementById('settle-bar').style.width = '0%';
  renderAll();
}

// ── A3 call ──
// In mock mode: simulates delay, error rate, and per-entry error types.
// In real API mode: calls POST /api/facts; per-entry error simulation is bypassed.
async function callA3(ids, framingId) {
  const timeoutMs = getTimeoutMs();

  const responsePromise = USE_REAL_API
    ? callRealA3(ids, framingId)
    : callMockA3(ids, framingId);

  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('timeout')), timeoutMs)
  );

  return Promise.race([responsePromise, timeout]);
}

async function callMockA3(ids, framingId) {
  const delay = parseInt(document.getElementById('delay-slider').value, 10);
  const errorRate = parseFloat(document.getElementById('error-rate').value);

  return new Promise(resolve => {
    setTimeout(() => {
      resolve({
        results: ids.map(id => {
          const isError = Math.random() < errorRate;
          // 30% of errors are permanent (simulate 404 or unresolvable failure)
          const isPermanent = isError && Math.random() < 0.30;
          return {
            id,
            error: isError,
            errorType: isError ? (isPermanent ? 'permanent' : 'transient') : null,
            facts: `Fact for ${id} [${framingId}]`,
          };
        }),
      });
    }, delay);
  });
}

async function callRealA3(ids) {
  const entries = ids.map((id, i) => {
    const entry = ENTRIES.find(e => e.id === id);
    return { id, label: entry ? entry.label : id, position: i + 1 };
  });

  const res = await fetch('/api/facts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ entries, system: SYSTEM_CTX, axis: AXIS_CTX }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }

  const data = await res.json();
  // Normalise to the shape processQueue expects — no per-result error fields
  return {
    results: (data.results ?? []).map(r => ({ id: r.id, facts: r.facts, error: false })),
  };
}

// ── Enqueue ──
function enqueueBatch(settled) {
  // Settled index → priority queue (fires first, alone)
  const settledEntry = ENTRIES[settled];
  if (isEligible(settledEntry.id) && !priorityQueue.includes(settledEntry.id)) {
    priorityQueue.push(settledEntry.id);
  }

  // Neighbors → normal queue (lazy-loaded after settled completes)
  for (const offset of [-1, 1]) {
    const i = settled + offset;
    if (i < 0 || i >= ENTRIES.length) continue;
    const entry = ENTRIES[i];
    if (isEligible(entry.id) && !queue.includes(entry.id)) {
      queue.push(entry.id);
    }
  }
}

function sortNeighborQueue() {
  const ref = settledIndex !== null ? settledIndex : currentIndex;
  queue.sort((a, b) => {
    const ai = ENTRIES.findIndex(e => e.id === a);
    const bi = ENTRIES.findIndex(e => e.id === b);
    return Math.abs(ref - ai) - Math.abs(ref - bi);
  });
}

// ── Process queue (serial) ──
async function processQueue() {
  if (isInflight) return;
  if (priorityQueue.length === 0 && queue.length === 0) return;

  let batch;
  if (priorityQueue.length > 0) {
    // Priority: take one at a time so settled facts arrive first
    batch = priorityQueue.splice(0, 1);
    inflightIsPriority = true;
  } else {
    sortNeighborQueue();
    batch = queue.splice(0, FACTS_BATCH_SIZE);
    inflightIsPriority = false;
  }

  inflightIds = batch;
  batch.forEach(id => { entryStates[id] = 'requested'; });
  isInflight = true;
  renderAll();

  try {
    const result = await callA3(batch, FRAMING_ID);
    result.results.forEach(r => {
      if (r.error) {
        // Permanent errors (404-like) are terminal — no auto-retry, no manual retry
        // Transient errors can be manually retried by the user
        entryStates[r.id] = r.errorType === 'permanent' ? 'failed' : 'error';
      } else {
        entryStates[r.id] = 'loaded';
        factsCache[`${r.id}:${FRAMING_ID}`] = r.facts;
      }
    });
  } catch {
    // Timeout or network failure → transient, retryable
    batch.forEach(id => { entryStates[id] = 'error'; });
  }

  isInflight = false;
  inflightIds = [];
  inflightIsPriority = false;
  renderAll();

  if (priorityQueue.length > 0 || queue.length > 0) processQueue();
}

// ── Manual retry ──
function retryEntry(id) {
  if (entryStates[id] !== 'error') return;
  entryStates[id] = 'idle';
  // Treat as a new priority request — user explicitly asked for this entry
  if (!priorityQueue.includes(id)) priorityQueue.unshift(id);
  renderAll();
  processQueue();
}

// ── Settlement ──
function onSettle(index) {
  settledIndex = index;
  cancelAnimationFrame(barRaf);
  barRaf = null;
  document.getElementById('settle-bar').style.width = '0%';
  renderControls();
  enqueueBatch(index);
  renderAll();
  processQueue();
}

// ── Step ──
function stepIndex(delta) {
  const next = Math.max(0, Math.min(ENTRIES.length - 1, currentIndex + delta));
  if (next === currentIndex) return;
  currentIndex = next;
  settledIndex = null;

  clearTimeout(debounceTimer);
  cancelAnimationFrame(barRaf);

  debounceStart = performance.now();
  function tickBar(now) {
    const pct = Math.min(100, ((now - debounceStart) / FACTS_DEBOUNCE_MS) * 100);
    document.getElementById('settle-bar').style.width = pct + '%';
    if (pct < 100) barRaf = requestAnimationFrame(tickBar);
    else barRaf = null;
  }
  barRaf = requestAnimationFrame(tickBar);

  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    onSettle(currentIndex);
  }, FACTS_DEBOUNCE_MS);

  renderAll();
}

// ── Render ──
function renderAll() {
  renderControls();
  renderEntries();
  renderQueue();
  renderCache();
}

function renderControls() {
  document.getElementById('index-label').textContent =
    `Index ${currentIndex + 1} / ${ENTRIES.length}`;

  const sl = document.getElementById('settle-label');
  if (settledIndex !== null) {
    sl.textContent = `✓ settled at ${settledIndex + 1}`;
    sl.className = 'settled';
  } else if (debounceTimer) {
    sl.textContent = 'settling…';
    sl.className = 'settling';
  } else {
    sl.textContent = '—';
    sl.className = '';
  }
}

function renderEntries() {
  const list = document.getElementById('entry-list');
  list.innerHTML = '';
  ENTRIES.forEach((entry, i) => {
    const state = entryStates[entry.id] || 'idle';
    const isCurrent  = i === currentIndex;
    const isSettled  = settledIndex !== null && i === settledIndex;
    const isSettling = !!debounceTimer && i === currentIndex;

    const row = document.createElement('div');
    row.className = 'entry-row' +
      (isCurrent  ? ' is-current'  : '') +
      (isSettled  ? ' is-settled'  : '') +
      (isSettling ? ' is-settling' : '');

    // Observability badge shows technical state; user-facing copy is friendlier
    let badgeLabel = state;
    if (state === 'error') badgeLabel = 'retry?';
    if (state === 'failed') badgeLabel = 'failed';

    row.innerHTML =
      `<span class="entry-idx">${i + 1}</span>` +
      `<span class="entry-emoji-sm">${entry.emoji}</span>` +
      `<span class="entry-name">${entry.label}</span>` +
      `<span class="state-badge state-${state}">${badgeLabel}</span>` +
      (state === 'error'
        ? `<button class="retry-btn" data-id="${entry.id}" title="Retry loading facts">↺ Retry</button>`
        : '') +
      (state === 'failed'
        ? `<span class="failed-msg">Facts unavailable</span>`
        : '');

    list.appendChild(row);
  });

  // Attach retry handlers after innerHTML rebuild
  list.querySelectorAll('.retry-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      retryEntry(btn.dataset.id);
    });
  });
}

function renderQueue() {
  const totalCount = priorityQueue.length + queue.length;
  document.getElementById('queue-count').textContent =
    totalCount ? `(${totalCount})` : '';

  // In-flight indicator
  const ir = document.getElementById('inflight-row');
  if (isInflight && inflightIds.length) {
    const labels = inflightIds.map(id => {
      const e = ENTRIES.find(e => e.id === id);
      return e ? e.label : id;
    }).join(', ');
    const tag = inflightIsPriority ? '★ ' : '⟳ ';
    ir.textContent = `${tag}${labels}`;
    ir.className = inflightIsPriority ? 'active priority' : 'active';
  } else {
    ir.textContent = '';
    ir.className = '';
  }

  // Priority section
  const pl = document.getElementById('priority-list');
  pl.innerHTML = '';
  priorityQueue.forEach(id => {
    const entry = ENTRIES.find(e => e.id === id);
    const item = document.createElement('div');
    item.className = 'queue-item queue-item-priority';
    item.innerHTML =
      `<span class="queue-rank">★</span>` +
      `<span class="queue-label">${entry ? entry.emoji + ' ' + entry.label : id}</span>` +
      `<span class="queue-delta">Δ0</span>`;
    pl.appendChild(item);
  });

  // Neighbor queue section
  const ql = document.getElementById('queue-list');
  ql.innerHTML = '';

  if (queue.length === 0) {
    if (priorityQueue.length === 0 && !isInflight) {
      const el = document.createElement('div');
      el.className = 'empty-state';
      el.textContent = '— empty —';
      ql.appendChild(el);
    }
    return;
  }

  const ref = settledIndex !== null ? settledIndex : currentIndex;
  const displayQueue = [...queue].sort((a, b) => {
    const ai = ENTRIES.findIndex(e => e.id === a);
    const bi = ENTRIES.findIndex(e => e.id === b);
    return Math.abs(ref - ai) - Math.abs(ref - bi);
  });

  displayQueue.forEach((id, rank) => {
    const ei = ENTRIES.findIndex(e => e.id === id);
    const entry = ENTRIES[ei];
    const delta = Math.abs(ref - ei);
    const item = document.createElement('div');
    item.className = 'queue-item';
    item.innerHTML =
      `<span class="queue-rank">${rank + 1}.</span>` +
      `<span class="queue-label">${entry ? entry.emoji + ' ' + entry.label : id}</span>` +
      `<span class="queue-delta">Δ${delta}</span>`;
    ql.appendChild(item);
  });
}

function renderCache() {
  const keys = Object.keys(factsCache);
  document.getElementById('cache-count').textContent =
    keys.length ? `(${keys.length})` : '';

  const cl = document.getElementById('cache-list');
  cl.innerHTML = '';
  if (keys.length === 0) {
    const el = document.createElement('div');
    el.className = 'empty-state';
    el.textContent = '— empty —';
    cl.appendChild(el);
    return;
  }

  keys.forEach(key => {
    const item = document.createElement('div');
    item.className = 'cache-item';
    item.innerHTML =
      `<span class="cache-key" title="${key}">${key}</span>` +
      `<span class="cache-check">✓</span>`;
    cl.appendChild(item);
  });
}

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
  ENTRIES.forEach(e => { entryStates[e.id] = 'idle'; });

  // Keyboard navigation
  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft')  { e.preventDefault(); stepIndex(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); stepIndex(1); }
  });

  // Wheel scroll on center column — simulates rapid production UI movement
  const centerCol = document.getElementById('center-col');
  centerCol.addEventListener('wheel', e => {
    e.preventDefault();
    let delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 20;   // lines → px
    if (e.deltaMode === 2) delta *= 300;  // pages → px
    wheelAccum += delta;
    const steps = Math.trunc(wheelAccum / WHEEL_THRESHOLD);
    if (steps !== 0) {
      wheelAccum -= steps * WHEEL_THRESHOLD;
      stepIndex(steps);
    }
  }, { passive: false });

  document.getElementById('delay-slider').addEventListener('input', function () {
    document.getElementById('delay-val').textContent = this.value + 'ms';
  });

  document.getElementById('timeout-slider').addEventListener('input', function () {
    document.getElementById('timeout-val').textContent = this.value + 'ms';
  });

  document.getElementById('btn-prefill').addEventListener('click', () => {
    ENTRIES.forEach(e => {
      const key = `${e.id}:${FRAMING_ID}`;
      if (factsCache[key] === undefined) {
        factsCache[key] = `Pre-filled facts for ${e.label}`;
        entryStates[e.id] = 'loaded';
      }
    });
    renderAll();
  });

  document.getElementById('btn-reset').addEventListener('click', resetState);

  renderAll();
});
