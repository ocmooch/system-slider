// S4 — Image Sourcing spike
// Exercises fetchEntryImage against six search_term values drawn from example JSON.
// Tests: concrete, proper-noun, abstract/scientific, diagram-type, civic, low-hit.

const TEST_TERMS = [
  'classic bicycle side view',
  'Gossamer Condor human powered plane',
  'observable universe cosmic web large scale structure',
  'proton particle physics diagram',
  'voting booth election ballot',
  'technocracy expert panel governance',
];

// ── Adapter ────────────────────────────────────────────────────────────────

const CACHE_PREFIX = 's4:img:';
const CACHE_NULL   = '__null__';

async function fetchEntryImage(searchTerm) {
  const cacheKey = CACHE_PREFIX + searchTerm;

  const stored = sessionStorage.getItem(cacheKey);
  if (stored !== null) {
    return { url: stored === CACHE_NULL ? null : stored, fromCache: true };
  }

  const endpoint =
    'https://commons.wikimedia.org/w/api.php' +
    '?action=query' +
    '&generator=search' +
    '&gsrsearch=' + encodeURIComponent(searchTerm) +
    '&gsrnamespace=6' +
    '&gsrlimit=20' +
    '&prop=imageinfo' +
    '&iiprop=url' +
    '&iiurlwidth=480' +
    '&format=json' +
    '&origin=*';

  try {
    const resp = await fetch(endpoint);
    if (!resp.ok) { sessionStorage.setItem(cacheKey, CACHE_NULL); return { url: null, fromCache: false }; }

    const data = await resp.json();
    const pages = data?.query?.pages;
    if (!pages) { sessionStorage.setItem(cacheKey, CACHE_NULL); return { url: null, fromCache: false }; }

    // Sort by search-result index so first result wins, not arbitrary object key order
    const sorted = Object.values(pages).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
    const usable = /\.(jpe?g|png|webp)$/i;

    for (const page of sorted) {
      const info = page?.imageinfo?.[0];
      const url  = info?.url;
      // Validate source URL to exclude PDFs/SVGs; thumburl for those ends in .pdf.jpg
      if (url && usable.test(url.split('?')[0])) {
        const displayUrl = info.thumburl || url;
        sessionStorage.setItem(cacheKey, displayUrl);
        return { url: displayUrl, fromCache: false };
      }
    }

    sessionStorage.setItem(cacheKey, CACHE_NULL);
    return { url: null, fromCache: false };
  } catch {
    return { url: null, fromCache: false };
  }
}

// ── DOM helpers ────────────────────────────────────────────────────────────

function createCard(term, index) {
  const card = document.createElement('div');
  card.className = 'result-card';
  card.id = 'card-' + index;

  card.innerHTML =
    '<div class="card-meta">' +
      '<div class="card-term">' + escHtml(term) + '</div>' +
      '<div class="card-status">' +
        '<span class="status-dot loading" id="dot-' + index + '"></span>' +
        '<span class="status-text" id="status-' + index + '">fetching…</span>' +
      '</div>' +
    '</div>' +
    '<div class="card-image-wrap" id="img-wrap-' + index + '">' +
      '<div class="loading-placeholder"><div class="loading-bar"></div></div>' +
    '</div>';

  return card;
}

function resolveCard(index, imageUrl, fromCache) {
  const dot     = document.getElementById('dot-' + index);
  const status  = document.getElementById('status-' + index);
  const imgWrap = document.getElementById('img-wrap-' + index);
  const card    = document.getElementById('card-' + index);

  if (imageUrl) {
    dot.className    = 'status-dot found';
    status.className = 'status-text found';
    // Shorten display URL — keep the path after the /commons/ prefix
    const short = imageUrl.replace('https://upload.wikimedia.org/wikipedia/commons/', '…/commons/');
    status.textContent = short + (fromCache ? '  (cached)' : '');
    card.classList.add('has-image');

    const img  = document.createElement('img');
    img.src    = imageUrl;
    img.alt    = '';
    img.onerror = () => showNull(imgWrap, 'image load error');
    imgWrap.innerHTML = '';
    imgWrap.appendChild(img);
  } else {
    dot.className    = 'status-dot null';
    status.className = 'status-text null-text';
    status.textContent = 'null — no jpg/png/webp found' + (fromCache ? '  (cached)' : '');
    card.classList.add('is-null');
    showNull(imgWrap, 'no usable result');
  }
}

function showNull(wrap, reason) {
  wrap.innerHTML =
    '<div class="null-placeholder">' +
      '<span class="null-label">null</span>' +
      '<span class="null-reason">' + escHtml(reason) + '</span>' +
    '</div>';
}

function escHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ── Init ───────────────────────────────────────────────────────────────────

function init() {
  const grid = document.getElementById('results-grid');

  // Render all cards immediately so the layout is visible during fetch
  TEST_TERMS.forEach((term, i) => grid.appendChild(createCard(term, i)));

  // Fire all six fetches in parallel; each resolves its card independently
  TEST_TERMS.forEach((term, i) => {
    fetchEntryImage(term).then(({ url, fromCache }) => resolveCard(i, url, fromCache));
  });
}

init();
