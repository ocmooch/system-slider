'use strict'

// ── Mock data ─────────────────────────────────────────────────────────────────

const AXIS = 'mechanical complexity'

const ENTRIES = [
  { id: 'kick-scooter',       label: 'Kick Scooter',       pos: 1 },
  { id: 'penny-farthing',     label: 'Penny-Farthing',     pos: 2 },
  { id: 'bicycle',            label: 'Bicycle',            pos: 3, anchor: true },
  { id: 'recumbent-bicycle',  label: 'Recumbent Bicycle',  pos: 4 },
  { id: 'velomobile',         label: 'Velomobile',         pos: 5 },
]

const SORT_OPTIONS = [
  {
    label: 'By Invention Date',
    description: 'Earliest to most recently invented',
    entry_order: ['penny-farthing', 'bicycle', 'kick-scooter', 'recumbent-bicycle', 'velomobile'],
  },
  {
    label: 'By Mechanical Complexity',
    description: 'Simplest to most sophisticated mechanisms',
    entry_order: ['kick-scooter', 'penny-farthing', 'bicycle', 'velomobile', 'recumbent-bicycle'],
  },
  {
    label: 'By Cultural Footprint',
    description: 'From niche to globally iconic',
    entry_order: ['velomobile', 'recumbent-bicycle', 'penny-farthing', 'kick-scooter', 'bicycle'],
  },
]

// ── State ─────────────────────────────────────────────────────────────────────

const S = {
  menuOpen: false,
  menuView: 'actions',  // 'actions' | 'sort'
  activeSort: null,     // SortOption | null
  orderedEntries: [...ENTRIES],
}

// ── DOM refs ──────────────────────────────────────────────────────────────────

const $ = id => document.getElementById(id)

// ── Init ──────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  $('anchor-thumb').addEventListener('click', openMenu)
  $('menu-backdrop').addEventListener('click', closeMenu)

  render()
})

// ── Actions ───────────────────────────────────────────────────────────────────

function applySort(opt) {
  S.activeSort = opt
  S.orderedEntries = opt.entry_order.map(id => ENTRIES.find(e => e.id === id))
  closeMenu()
  render()
  logAction(`APPLY_SORT → "${opt.label}"`)
}

function clearSort() {
  S.activeSort = null
  S.orderedEntries = [...ENTRIES]
  closeMenu()
  render()
  logAction('CLEAR_SORT → default order')
}

function openMenu() {
  S.menuOpen = true
  S.menuView = 'actions'
  $('menu-backdrop').classList.add('open')
  $('menu-overlay').classList.add('open')
  renderMenu()
}

function closeMenu() {
  S.menuOpen = false
  $('menu-backdrop').classList.remove('open')
  $('menu-overlay').classList.remove('open')
}

function switchView(view) {
  S.menuView = view
  renderMenu()
}

// ── Render ────────────────────────────────────────────────────────────────────

function render() {
  renderAxisArea()
  renderTrack()
}

// Treatment B: label replacement
function renderAxisArea() {
  const el = $('axis-label')
  if (S.activeSort) {
    el.classList.add('sorted')
    el.innerHTML = `<span class="sort-icon">↕</span><span>${S.activeSort.label.toUpperCase()}</span>`
  } else {
    el.classList.remove('sorted')
    el.textContent = AXIS.toUpperCase()
  }
}

function renderTrack() {
  const track = $('track')
  track.innerHTML = ''

  const anchorIdx = S.orderedEntries.findIndex(e => e.anchor)

  S.orderedEntries.forEach((entry, i) => {
    const dist = Math.abs(i - anchorIdx)
    const scale   = dist === 0 ? 1.0  : dist === 1 ? 0.82 : 0.65
    const opacity = dist === 0 ? 1.0  : dist === 1 ? 0.45 : 0.20

    const div = document.createElement('div')
    div.className = 'entry' + (entry.anchor ? ' active' : '')
    div.style.transform = `scale(${scale})`
    div.style.opacity = opacity

    div.innerHTML = `
      <span class="entry-label">${entry.label}</span>
      <span class="entry-pos">${i + 1} / ${S.orderedEntries.length}</span>
    `
    track.appendChild(div)
  })
}

function renderMenu() {
  const viewActions = $('view-actions')
  const viewSort    = $('view-sort')

  viewActions.style.display = S.menuView === 'actions' ? 'block' : 'none'
  viewSort.style.display    = S.menuView === 'sort'    ? 'block' : 'none'

  if (S.menuView === 'actions') renderActionsView(viewActions)
  if (S.menuView === 'sort')    renderSortView(viewSort)
}

function renderActionsView(container) {
  const sortSub = S.activeSort ? S.activeSort.label : null

  container.innerHTML = `
    <div class="menu-wrap">
      ${actionRow('Re-prompt', 'start over', false, true)}
      ${actionRow('Re-frame', AXIS, false, true)}
      ${actionRow('Return to anchor', null, false, true)}
      ${actionRow('Show facts', null, false, true)}
      ${actionRow('Sort entries', sortSub, false, false, 'js-sort')}
    </div>
  `

  container.querySelector('.js-sort').addEventListener('click', () => switchView('sort'))
}

function actionRow(label, sub, disabled, dimmed, cls = '') {
  return `
    <button class="menu-action${dimmed ? ' dimmed' : ''}${cls ? ' ' + cls : ''}" ${disabled ? 'disabled' : ''}>
      <span class="menu-action-label">${label}</span>
      ${sub ? `<span class="menu-action-sub">${sub}</span>` : ''}
    </button>
  `
}

function renderSortView(container) {
  const noSort   = !S.activeSort
  const activeId = S.activeSort?.label ?? null

  container.innerHTML = `
    <div class="menu-wrap">
      <div class="menu-section-label">Sort by</div>

      <button class="sort-row js-default" ${noSort ? 'disabled' : ''}>
        <span class="sort-row-header">
          Default order
          ${noSort ? '<span class="sort-check">✓</span>' : ''}
        </span>
        <span class="sort-row-desc">by ${AXIS}</span>
      </button>

      <div class="menu-divider"></div>

      ${SORT_OPTIONS.map(opt => `
        <button class="sort-row js-opt" data-label="${opt.label}">
          <span class="sort-row-header">
            ${opt.label}
            ${activeId === opt.label ? '<span class="sort-check">✓</span>' : ''}
          </span>
          <span class="sort-row-desc">${opt.description}</span>
        </button>
      `).join('')}

      <div class="menu-divider"></div>

      <button class="menu-back js-back">← Back</button>
    </div>
  `

  container.querySelector('.js-default').addEventListener('click', () => {
    if (S.activeSort) clearSort()
  })

  container.querySelectorAll('.js-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      const opt = SORT_OPTIONS.find(o => o.label === btn.dataset.label)
      if (opt) applySort(opt)
    })
  })

  container.querySelector('.js-back').addEventListener('click', () => switchView('actions'))
}

// ── Action log ────────────────────────────────────────────────────────────────

function logAction(msg) {
  const list = $('log-list')
  const el = document.createElement('div')
  el.className = 'log-entry'
  el.textContent = msg
  list.appendChild(el)

  if (list.children.length > 4) list.removeChild(list.firstChild)

  setTimeout(() => el.classList.add('fade'), 2000)
  setTimeout(() => { if (el.parentNode) list.removeChild(el) }, 3500)
}
