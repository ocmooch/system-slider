// TuningPanel — standalone dev tuning module.
//
// Usage in a spike artifact:
//   1. <link rel="stylesheet" href="../tuning-panel/panel.css"> in <head>
//   2. <script src="../tuning-panel/panel.js"></script> in <head>
//   3. At the TOP LEVEL of spike.js (before DOMContentLoaded), call:
//        TuningPanel.register({ id, label, current, controls })
//      for each scope (current spike first, then inherited scopes).
//   4. The panel mounts itself on DOMContentLoaded — no init call needed.
//
// Control types:
//   { type: 'section', label }
//   { type: 'slider',  id, label, min, max, step, decimals?, default, onChange }
//   { type: 'toggle',  id, label, default, onChange }
//
// Controls with an id are tracked for reset. Section items have no id.

(function () {
  'use strict';

  // ── State ──────────────────────────────────────────────────────────────────
  const _scopes = [];
  const _defaults = {};  // id → default value

  // ── Helpers ────────────────────────────────────────────────────────────────
  function $(id) { return document.getElementById(id); }

  function fmt(v, decimals) {
    if (decimals === undefined || decimals === null) return String(v);
    return typeof v === 'number' ? v.toFixed(decimals) : String(v);
  }

  // ── Reset ──────────────────────────────────────────────────────────────────
  function resetScope(scopeId) {
    const scope = _scopes.find(function (s) { return s.id === scopeId; });
    if (!scope) return;
    scope.controls.forEach(function (ctrl) {
      if (!ctrl.id) return;
      if (ctrl.type === 'slider') {
        const d = ctrl.decimals !== undefined ? ctrl.decimals : 2;
        const el = $(ctrl.id);
        const valEl = $(ctrl.id + '-v');
        if (el) el.value = String(ctrl.default);
        if (valEl) { valEl.textContent = fmt(ctrl.default, d); valEl.classList.remove('changed'); }
        ctrl.onChange(ctrl.default);
      } else if (ctrl.type === 'toggle') {
        const el = $(ctrl.id);
        if (el) el.checked = ctrl.default;
        ctrl.onChange(ctrl.default);
      }
    });
  }

  // ── DOM building ───────────────────────────────────────────────────────────
  function buildControl(ctrl) {
    if (ctrl.type === 'section') {
      return '<div class="tune-section">' + ctrl.label + '</div>';
    }
    if (ctrl.type === 'slider') {
      const d = ctrl.decimals !== undefined ? ctrl.decimals : 2;
      return '<div class="tune-row">' +
        '<span class="tune-label">' + ctrl.label + '</span>' +
        '<input class="tune-slider" type="range" id="' + ctrl.id + '"' +
          ' min="' + ctrl.min + '" max="' + ctrl.max + '" step="' + ctrl.step + '"' +
          ' value="' + ctrl.default + '">' +
        '<span class="tune-value" id="' + ctrl.id + '-v">' + fmt(ctrl.default, d) + '</span>' +
        '</div>';
    }
    if (ctrl.type === 'toggle') {
      return '<div class="tune-row">' +
        '<span class="tune-label">' + ctrl.label + '</span>' +
        '<input class="tune-toggle" type="checkbox" id="' + ctrl.id + '"' +
          (ctrl.default ? ' checked' : '') + '>' +
        '</div>';
    }
    return '';
  }

  function buildScope(scope) {
    const current = scope.current !== false;
    const blockCls = current ? 'scope-block' : 'scope-block inherited';
    const titleCls = current ? 'scope-title current' : 'scope-title';
    const rowsCls  = current ? 'scope-rows expanded' : 'scope-rows collapsed';
    const arrow    = current ? '▾' : '▸';
    const prefix   = current ? '' : 'inherited · ';
    return '<div class="' + blockCls + '" id="scope-' + scope.id + '">' +
      '<div class="scope-header" data-scope="' + scope.id + '">' +
        '<span class="' + titleCls + '">' + prefix + scope.label + '</span>' +
        '<div class="scope-controls">' +
          '<button class="scope-reset-btn" data-reset="' + scope.id + '">defaults</button>' +
          '<span class="scope-toggle-btn" data-arrow="' + scope.id + '">' + arrow + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="' + rowsCls + '" id="rows-' + scope.id + '">' +
        scope.controls.map(buildControl).join('') +
      '</div>' +
    '</div>';
  }

  function buildBar() {
    const bar = document.createElement('div');
    bar.id = 'tuning-bar';
    bar.innerHTML =
      '<button id="tuning-toggle">▸ tuning</button>' +
      '<div id="tuning-panel">' +
        '<div id="tuning-inner">' +
          _scopes.map(buildScope).join('') +
          '<div id="tuning-footer">' +
            '<button class="footer-btn" id="btn-refresh">refresh</button>' +
            '<div class="footer-btns">' +
              '<button class="footer-btn" id="btn-reset-all">reset all defaults</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(bar);
  }

  // ── Wiring ─────────────────────────────────────────────────────────────────
  function wireControls() {
    _scopes.forEach(function (scope) {
      scope.controls.forEach(function (ctrl) {
        if (!ctrl.id) return;
        if (ctrl.type === 'slider') {
          const el     = $(ctrl.id);
          const valEl  = $(ctrl.id + '-v');
          if (!el) return;
          const d = ctrl.decimals !== undefined ? ctrl.decimals : 2;
          el.addEventListener('input', function () {
            const v = parseFloat(el.value);
            if (valEl) {
              const str = fmt(v, d);
              valEl.textContent = str;
              valEl.classList.toggle('changed', str !== fmt(ctrl.default, d));
            }
            ctrl.onChange(v);
          });
        } else if (ctrl.type === 'toggle') {
          const el = $(ctrl.id);
          if (!el) return;
          el.addEventListener('change', function () { ctrl.onChange(el.checked); });
        }
      });
    });
  }

  function wireScopeCollapse() {
    document.querySelectorAll('.scope-header').forEach(function (h) {
      h.addEventListener('click', function (e) {
        if (e.target.classList && e.target.classList.contains('scope-reset-btn')) return;
        const id   = h.dataset.scope;
        const rows = $('rows-' + id);
        const arrow = h.querySelector('[data-arrow]');
        if (!rows) return;
        const nowCollapsed = rows.classList.toggle('collapsed');
        rows.classList.toggle('expanded', !nowCollapsed);
        if (arrow) arrow.textContent = nowCollapsed ? '▸' : '▾';
      });
    });
  }

  function wireResetBtns() {
    document.querySelectorAll('.scope-reset-btn').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        resetScope(btn.dataset.reset);
      });
    });
  }

  function wireTuningToggle() {
    const toggle = $('tuning-toggle');
    const panel  = $('tuning-panel');
    if (!toggle || !panel) return;
    toggle.addEventListener('click', function () {
      const open = panel.classList.toggle('open');
      toggle.textContent = (open ? '▾' : '▸') + ' tuning';
    });
  }

  function wireFooter() {
    const refreshBtn  = $('btn-refresh');
    const resetAllBtn = $('btn-reset-all');
    if (refreshBtn)  refreshBtn.addEventListener('click', function () { location.reload(); });
    if (resetAllBtn) resetAllBtn.addEventListener('click', function () {
      _scopes.forEach(function (s) { resetScope(s.id); });
    });
  }

  // ── Mount ──────────────────────────────────────────────────────────────────
  function mount() {
    buildBar();
    wireControls();
    wireScopeCollapse();
    wireResetBtns();
    wireTuningToggle();
    wireFooter();
  }

  document.addEventListener('DOMContentLoaded', mount);

  // ── Public API ─────────────────────────────────────────────────────────────
  window.TuningPanel = {
    // Register a scope. Must be called synchronously before DOMContentLoaded.
    register: function (scope) {
      _scopes.push(scope);
      scope.controls.forEach(function (ctrl) {
        if (ctrl.id !== undefined) _defaults[ctrl.id] = ctrl.default;
      });
    },
  };
})();
