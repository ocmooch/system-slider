// TuningPanel — standalone dev tuning module.
//
// Usage in a spike artifact:
//   1. <link rel="stylesheet" href="../tuning-panel/panel.css"> in <head>
//   2. <script src="../tuning-panel/panel.js"></script> in <head>
//   3. At the TOP LEVEL of spike.js (before DOMContentLoaded), call:
//        TuningPanel.register({ id, label, current, controls, exitConditions? })
//      for each scope (current spike first, then inherited scopes).
//   4. The panel mounts itself on DOMContentLoaded — no init call needed.
//
// Control types:
//   { type: 'section', label }
//   { type: 'slider',  id, label, min, max, step, decimals?, default, onChange }
//   { type: 'toggle',  id, label, default, onChange }
//
// Exit conditions (optional per scope):
//   exitConditions: [{ id, label }]
//
// Controls with an id are tracked for reset and export. Section items have no id.

(function () {
  'use strict';

  // ── State ──────────────────────────────────────────────────────────────────
  var _scopes              = [];
  var _defaults            = {};   // controlId  → default value
  var _exitConditionDefs   = {};   // scopeId    → [{id, label}]
  var _exitConditionStates = {};   // scopeId    → {condId: {passed, note}}

  // ── Helpers ────────────────────────────────────────────────────────────────
  function $(id) { return document.getElementById(id); }

  function fmt(v, decimals) {
    if (decimals === undefined || decimals === null) return String(v);
    return typeof v === 'number' ? v.toFixed(decimals) : String(v);
  }

  // ── Reset ──────────────────────────────────────────────────────────────────
  function resetScope(scopeId) {
    var scope = _scopes.find(function (s) { return s.id === scopeId; });
    if (!scope) return;
    scope.controls.forEach(function (ctrl) {
      if (!ctrl.id) return;
      if (ctrl.type === 'slider') {
        var d     = ctrl.decimals !== undefined ? ctrl.decimals : 2;
        var el    = $(ctrl.id);
        var valEl = $(ctrl.id + '-v');
        if (el)    el.value = String(ctrl.default);
        if (valEl) { valEl.textContent = fmt(ctrl.default, d); valEl.classList.remove('changed'); }
        ctrl.onChange(ctrl.default);
      } else if (ctrl.type === 'toggle') {
        var el = $(ctrl.id);
        if (el) el.checked = ctrl.default;
        ctrl.onChange(ctrl.default);
      }
    });
    updateAutoStatusLabel();
  }

  // ── Exit conditions ────────────────────────────────────────────────────────
  function setExitCondition(scopeId, ecId, passed) {
    if (!_exitConditionStates[scopeId]) _exitConditionStates[scopeId] = {};
    var existing  = _exitConditionStates[scopeId][ecId] || {};
    var newPassed = existing.passed === passed ? null : passed;
    _exitConditionStates[scopeId][ecId] = { passed: newPassed, note: existing.note };
    updateExitConditionUI(scopeId, ecId);
    updateBadge(scopeId);
    updateAutoStatusLabel();
  }

  function resetExitConditions(scopeId) {
    _exitConditionStates[scopeId] = {};
    var defs = _exitConditionDefs[scopeId] || [];
    defs.forEach(function (ec) { updateExitConditionUI(scopeId, ec.id); });
    updateBadge(scopeId);
    updateAutoStatusLabel();
  }

  function updateExitConditionUI(scopeId, ecId) {
    var state   = (_exitConditionStates[scopeId] || {})[ecId] || { passed: null };
    var passBtn = document.querySelector('[data-ec-pass="' + ecId + '"]');
    var failBtn = document.querySelector('[data-ec-fail="' + ecId + '"]');
    var noteEl  = $('ec-note-' + ecId);
    if (passBtn) passBtn.classList.toggle('active-pass', state.passed === true);
    if (failBtn) failBtn.classList.toggle('active-fail', state.passed === false);
    if (noteEl)  noteEl.style.display = state.passed === false ? 'block' : 'none';
  }

  function updateBadge(scopeId) {
    var defs   = _exitConditionDefs[scopeId] || [];
    var states = _exitConditionStates[scopeId] || {};
    var passed = defs.filter(function (ec) { return (states[ec.id] || {}).passed === true;  }).length;
    var failed = defs.filter(function (ec) { return (states[ec.id] || {}).passed === false; }).length;
    var total  = defs.length;
    var badge  = $('ec-badge-' + scopeId);
    if (!badge) return;
    badge.textContent = (passed === total && total > 0) ? 'all pass' : failed > 0 ? failed + ' fail' : passed + '/' + total;
    badge.className   = 'scope-badge' + ((passed === total && total > 0) ? ' all-pass' : failed > 0 ? ' has-fail' : '');
  }

  // ── Export ─────────────────────────────────────────────────────────────────
  function suggestStatus(scopeId) {
    var defs       = _exitConditionDefs[scopeId] || [];
    var states     = _exitConditionStates[scopeId] || {};
    var conditions = defs.map(function (ec) { return states[ec.id] || { passed: null }; });
    var allPassed  = conditions.length > 0 && conditions.every(function (c) { return c.passed === true; });
    var anyFailed  = conditions.some(function (c) { return c.passed === false; });
    var anyEval    = conditions.some(function (c) { return c.passed !== null; });

    var hasChanges = false;
    _scopes.forEach(function (scope) {
      scope.controls.forEach(function (ctrl) {
        if (!ctrl.id) return;
        var el = $(ctrl.id);
        if (!el) return;
        var cur = ctrl.type === 'toggle' ? el.checked : parseFloat(el.value);
        if (cur !== _defaults[ctrl.id]) hasChanges = true;
      });
    });

    if (allPassed) return 'exit-conditions-met';
    if (anyEval) {
      if (anyFailed && !hasChanges) return 'prompt-only';
      if (anyFailed &&  hasChanges) return 'values-ready';
    }
    if (conditions.some(function (c) { return c.passed === null; })) return 'in-progress';
    return hasChanges ? 'values-ready' : 'in-progress';
  }

  function updateAutoStatusLabel() {
    var statusSel    = $('export-status');
    if (!statusSel) return;
    var currentScope = _scopes.find(function (s) { return s.current !== false; });
    if (!currentScope) return;
    var autoOpt = statusSel.querySelector('[value="auto"]');
    if (autoOpt) autoOpt.textContent = 'auto \xb7 ' + suggestStatus(currentScope.id);
  }

  function buildExport() {
    var currentScope = _scopes.find(function (s) { return s.current !== false; });
    var scopeId    = currentScope ? currentScope.id    : 'unknown';
    var scopeLabel = currentScope ? currentScope.label : 'unknown';

    var statusSel     = $('export-status');
    var contextSel    = $('export-context-select');
    var artifactInput = $('export-artifact-id');
    var promptArea    = $('export-prompt');

    var statusOverride = statusSel    ? statusSel.value                                        : 'auto';
    var exportCtx      = contextSel   ? contextSel.value                                       : 'app';
    var artifactId     = artifactInput && artifactInput.value.trim() ? artifactInput.value.trim() : null;
    var promptText     = promptArea   && promptArea.value.trim()    ? promptArea.value.trim()    : null;

    var changed  = {};
    var unchanged = [];
    var defaults = {};
    _scopes.forEach(function (scope) {
      scope.controls.forEach(function (ctrl) {
        if (!ctrl.id) return;
        var el = $(ctrl.id);
        if (!el) return;
        var cur = ctrl.type === 'toggle' ? el.checked : parseFloat(el.value);
        var def = _defaults[ctrl.id];
        if (cur !== def) {
          changed[ctrl.id]  = cur;
          defaults[ctrl.id] = def;
        } else {
          unchanged.push(ctrl.id);
        }
      });
    });

    var defs     = _exitConditionDefs[scopeId] || [];
    var states   = _exitConditionStates[scopeId] || {};
    var conditions = defs.map(function (ec) {
      var s = states[ec.id] || { passed: null };
      var c = { id: ec.id, label: ec.label, passed: s.passed };
      if (s.note) c.note = s.note;
      return c;
    });
    var allPassed    = conditions.length > 0 && conditions.every(function (c) { return c.passed === true; });
    var anyEvaluated = conditions.some(function (c) { return c.passed !== null; });

    var effectiveStatus = statusOverride === 'auto' ? suggestStatus(scopeId) : statusOverride;

    return {
      schema: 'tuning-export/v1',
      meta: {
        timestamp:   new Date().toISOString(),
        scope:       scopeId,
        scope_label: scopeLabel,
        context:     exportCtx,
        artifact_id: exportCtx === 'spike' && artifactId ? artifactId : null,
      },
      status: effectiveStatus,
      exit_conditions: {
        conditions:    conditions,
        all_passed:    allPassed,
        any_evaluated: anyEvaluated,
      },
      values:  { changed: changed, unchanged: unchanged, defaults: defaults },
      prompt:  promptText,
    };
  }

  // ── DOM building ───────────────────────────────────────────────────────────
  function buildControl(ctrl) {
    if (ctrl.type === 'section') {
      return '<div class="tune-section">' + ctrl.label + '</div>';
    }
    if (ctrl.type === 'slider') {
      var d = ctrl.decimals !== undefined ? ctrl.decimals : 2;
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

  function buildExitConditions(scope) {
    var defs = _exitConditionDefs[scope.id];
    if (!defs || !defs.length) return '';
    var rows = defs.map(function (ec) {
      return '<div class="ec-row" id="ec-row-' + ec.id + '">' +
          '<div class="ec-toggle">' +
            '<button class="ec-btn" data-ec-pass="' + ec.id + '" data-ec-scope="' + scope.id + '" title="pass">✓</button>' +
            '<button class="ec-btn" data-ec-fail="' + ec.id + '" data-ec-scope="' + scope.id + '" title="fail">✗</button>' +
          '</div>' +
          '<span class="ec-label">' + ec.label + '</span>' +
        '</div>' +
        '<textarea class="ec-note" id="ec-note-' + ec.id + '" placeholder="Note what’s wrong…"></textarea>';
    }).join('');
    return '<div class="exit-conditions" id="exit-conditions-' + scope.id + '">' +
        '<div class="exit-conditions-header">' +
          '<span class="exit-conditions-label">exit conditions ' +
            '<span class="scope-badge" id="ec-badge-' + scope.id + '">0/' + defs.length + '</span>' +
          '</span>' +
          '<button class="scope-reset-btn" data-ec-reset="' + scope.id + '" style="font-size:9px">clear</button>' +
        '</div>' +
        rows +
      '</div>';
  }

  function buildScope(scope) {
    var current  = scope.current !== false;
    var blockCls = current ? 'scope-block' : 'scope-block inherited';
    var titleCls = current ? 'scope-title current' : 'scope-title';
    var rowsCls  = current ? 'scope-rows expanded' : 'scope-rows collapsed';
    var arrow    = current ? '▾' : '▸';
    var prefix   = current ? '' : 'inherited \xb7 ';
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
        buildExitConditions(scope) +
      '</div>' +
    '</div>';
  }

  function buildExportSection() {
    return '<div id="export-section">' +
      '<div id="export-status-row">' +
        '<span class="export-label">export</span>' +
        '<select id="export-status">' +
          '<option value="auto">auto</option>' +
          '<option value="values-ready">values-ready</option>' +
          '<option value="prompt-only">prompt-only</option>' +
          '<option value="exit-conditions-met">exit-conditions-met</option>' +
          '<option value="in-progress">in-progress</option>' +
        '</select>' +
        '<select id="export-context-select">' +
          '<option value="app">app</option>' +
          '<option value="spike">spike</option>' +
        '</select>' +
        '<button id="export-prompt-toggle">▸ prompt</button>' +
      '</div>' +
      '<div class="export-help"><strong>status</strong> tells the handler what action to take — <strong>auto</strong> = inferred from exit conditions and value changes \xb7 <strong>values-ready</strong> = apply changed feel values to the target \xb7 <strong>prompt-only</strong> = no value changes, handler reads prompt text only \xb7 <strong>exit-conditions-met</strong> = all conditions passed, spike ready to close \xb7 <strong>in-progress</strong> = session snapshot, no action taken</div>' +
      '<div class="export-help"><strong>context</strong> sets where values are applied — <strong>app</strong> = feel values target the running Next.js app (app/constants.ts) \xb7 <strong>spike</strong> = values stay within this artifact only, requires an artifact id</div>' +
      '<input id="export-artifact-id" placeholder="artifact-id (e.g. u6-star-field)">' +
      '<div class="export-help" id="export-prompt-help" style="display:none"><strong>prompt</strong> is included verbatim in the export. Describe what you observed, what to adjust next session, or the reason this export was triggered. The handler reads this when deciding how to proceed.</div>' +
      '<textarea id="export-prompt" placeholder="Describe what you observed, what needs to change, or any context for the next session…"></textarea>' +
      '<div id="export-actions">' +
        '<button id="btn-export">export JSON</button>' +
        '<span id="export-confirm">copied ✓</span>' +
      '</div>' +
      '<div class="export-help">Copies a JSON payload to clipboard. Paste it into a Claude Code session — the tuning-export-handler skill reads <strong>status</strong> and routes to the correct action automatically.</div>' +
    '</div>';
  }

  function buildBar() {
    var bar = document.createElement('div');
    bar.id = 'tuning-bar';
    bar.innerHTML =
      '<button id="tuning-toggle">▸ tuning</button>' +
      '<div id="tuning-panel">' +
        '<div id="tuning-inner">' +
          _scopes.map(buildScope).join('') +
          '<div id="tuning-footer">' +
            '<div id="tuning-footer-btns">' +
              '<button class="footer-btn" id="btn-refresh">refresh</button>' +
              '<button class="footer-btn" id="btn-reset-all">reset all defaults</button>' +
            '</div>' +
            buildExportSection() +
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
          var el    = $(ctrl.id);
          var valEl = $(ctrl.id + '-v');
          if (!el) return;
          var d = ctrl.decimals !== undefined ? ctrl.decimals : 2;
          el.addEventListener('input', function () {
            var v = parseFloat(el.value);
            if (valEl) {
              var str = fmt(v, d);
              valEl.textContent = str;
              valEl.classList.toggle('changed', str !== fmt(ctrl.default, d));
            }
            ctrl.onChange(v);
            updateAutoStatusLabel();
          });
        } else if (ctrl.type === 'toggle') {
          var el = $(ctrl.id);
          if (!el) return;
          el.addEventListener('change', function () {
            ctrl.onChange(el.checked);
            updateAutoStatusLabel();
          });
        }
      });
    });
  }

  function wireScopeCollapse() {
    document.querySelectorAll('.scope-header').forEach(function (h) {
      h.addEventListener('click', function (e) {
        if (e.target.classList && e.target.classList.contains('scope-reset-btn')) return;
        var id    = h.dataset.scope;
        var rows  = $('rows-' + id);
        var arrow = h.querySelector('[data-arrow]');
        if (!rows) return;
        var nowCollapsed = rows.classList.toggle('collapsed');
        rows.classList.toggle('expanded', !nowCollapsed);
        if (arrow) arrow.textContent = nowCollapsed ? '▸' : '▾';
      });
    });
  }

  function wireResetBtns() {
    document.querySelectorAll('.scope-reset-btn[data-reset]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        resetScope(btn.dataset.reset);
      });
    });
  }

  function wireTuningToggle() {
    var toggle = $('tuning-toggle');
    var panel  = $('tuning-panel');
    if (!toggle || !panel) return;
    toggle.addEventListener('click', function () {
      var open = panel.classList.toggle('open');
      toggle.textContent = (open ? '▾' : '▸') + ' tuning';
    });
  }

  function wireFooter() {
    var refreshBtn  = $('btn-refresh');
    var resetAllBtn = $('btn-reset-all');
    if (refreshBtn)  refreshBtn.addEventListener('click', function () { location.reload(); });
    if (resetAllBtn) resetAllBtn.addEventListener('click', function () {
      _scopes.forEach(function (s) { resetScope(s.id); });
    });
  }

  function wireExitConditions() {
    document.querySelectorAll('[data-ec-pass]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setExitCondition(btn.dataset.ecScope, btn.dataset.ecPass, true);
      });
    });
    document.querySelectorAll('[data-ec-fail]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setExitCondition(btn.dataset.ecScope, btn.dataset.ecFail, false);
      });
    });
    document.querySelectorAll('[data-ec-reset]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        resetExitConditions(btn.dataset.ecReset);
      });
    });
    document.querySelectorAll('.ec-note').forEach(function (ta) {
      ta.addEventListener('input', function () {
        var ecId = ta.id.replace('ec-note-', '');
        for (var scopeId in _exitConditionDefs) {
          var defs = _exitConditionDefs[scopeId];
          if (defs.some(function (ec) { return ec.id === ecId; })) {
            if (!_exitConditionStates[scopeId]) _exitConditionStates[scopeId] = {};
            if (!_exitConditionStates[scopeId][ecId]) _exitConditionStates[scopeId][ecId] = { passed: null };
            _exitConditionStates[scopeId][ecId].note = ta.value;
            break;
          }
        }
      });
    });
  }

  function wireExport() {
    var statusSel     = $('export-status');
    var contextSel    = $('export-context-select');
    var promptToggle  = $('export-prompt-toggle');
    var artifactInput = $('export-artifact-id');
    var promptArea    = $('export-prompt');
    var exportBtn     = $('btn-export');
    var exportConfirm = $('export-confirm');
    var confirmTimer;

    updateAutoStatusLabel();

    if (contextSel) {
      contextSel.addEventListener('change', function () {
        if (artifactInput) artifactInput.style.display = contextSel.value === 'spike' ? 'block' : 'none';
      });
    }

    if (promptToggle) {
      promptToggle.addEventListener('click', function () {
        if (!promptArea) return;
        var visible = promptArea.style.display !== 'none';
        promptArea.style.display   = visible ? 'none' : 'block';
        promptToggle.textContent   = visible ? '▸ prompt' : '▾ prompt';
        var promptHelp = $('export-prompt-help');
        if (promptHelp) promptHelp.style.display = visible ? 'none' : 'block';
      });
    }

    if (statusSel) statusSel.addEventListener('change', updateAutoStatusLabel);

    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var payload = buildExport();
        var json    = JSON.stringify(payload, null, 2);

        function flash() {
          if (exportConfirm) {
            exportConfirm.classList.add('visible');
            clearTimeout(confirmTimer);
            confirmTimer = setTimeout(function () { exportConfirm.classList.remove('visible'); }, 1800);
          }
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(json).then(flash).catch(function () {
            window.open('data:application/json,' + encodeURIComponent(json));
          });
        } else {
          window.open('data:application/json,' + encodeURIComponent(json));
          flash();
        }
      });
    }
  }

  // ── Mount ──────────────────────────────────────────────────────────────────
  function mount() {
    buildBar();
    wireControls();
    wireScopeCollapse();
    wireResetBtns();
    wireTuningToggle();
    wireFooter();
    wireExitConditions();
    wireExport();
  }

  document.addEventListener('DOMContentLoaded', mount);

  // ── Public API ─────────────────────────────────────────────────────────────
  window.TuningPanel = {
    register: function (scope) {
      _scopes.push(scope);
      scope.controls.forEach(function (ctrl) {
        if (ctrl.id !== undefined) _defaults[ctrl.id] = ctrl.default;
      });
      if (scope.exitConditions && scope.exitConditions.length) {
        _exitConditionDefs[scope.id]   = scope.exitConditions;
        _exitConditionStates[scope.id] = {};
      }
    },
  };
})();
