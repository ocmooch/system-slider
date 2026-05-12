// U4 — Input & Confirmation Flow
// Depends on globals: ALL_ENTRIES (fixture.js), TuningPanel (tuning-panel/panel.js)
// Call 2 never fires — building state is the terminal state in this spike.

// ── Mock responses (fixture B strategy) ──────────────────────────────────
const MOCK_RESPONSES = {
  clean:     { valid: true,  corrected_input: null,      suggestions: null },
  corrected: { valid: true,  corrected_input: 'Bicycle', suggestions: null },
  ambiguous: { valid: false, corrected_input: null,      suggestions: ['Mercury (planet)', 'Mercury (element)'] },
};
const FIXTURE_INPUTS = {
  clean:     'Bicycle',
  corrected: 'Bicicle',
  ambiguous: 'Mercury',
};

// ── State ─────────────────────────────────────────────────────────────────
let S = {
  flowState:          'input',
  mockCase:           'clean',
  inputValue:         'Bicycle',
  selectedSuggestion: null,
  inputHint:          null,
  validationDelay:    800,
};

let validateTimer = null;

// ── Render ────────────────────────────────────────────────────────────────
function showScreen(id) {
  ['screen-input', 'screen-validating', 'screen-corrected', 'screen-ambiguous', 'screen-building']
    .forEach(function (sid) {
      document.getElementById(sid).style.display = sid === id ? 'flex' : 'none';
    });
}

function render() {
  const r = MOCK_RESPONSES[S.mockCase];

  if (S.flowState === 'input') {
    showScreen('screen-input');
    document.getElementById('input-text').value = S.inputValue;
    const hintEl = document.getElementById('input-hint');
    hintEl.textContent = S.inputHint || '';
    hintEl.style.display = S.inputHint ? 'block' : 'none';

  } else if (S.flowState === 'validating') {
    showScreen('screen-validating');

  } else if (S.flowState === 'corrected') {
    showScreen('screen-corrected');
    document.getElementById('corrected-suggestion').textContent = r.corrected_input;

  } else if (S.flowState === 'ambiguous') {
    showScreen('screen-ambiguous');
    const list = document.getElementById('suggestion-list');
    list.innerHTML = '';
    r.suggestions.forEach(function (s) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-ghost suggestion-btn';
      btn.textContent = s;
      btn.addEventListener('click', function () { selectSuggestion(s); });
      list.appendChild(btn);
    });

  } else if (S.flowState === 'building') {
    showScreen('screen-building');
  }

  document.getElementById('debug').textContent =
    'state: ' + S.flowState + '  ·  case: ' + S.mockCase + '  ·  input: "' + S.inputValue + '"' +
    (S.selectedSuggestion ? '  ·  selected: "' + S.selectedSuggestion + '"' : '') +
    (S.inputHint ? '  ·  hint shown' : '');
}

// ── Transitions ───────────────────────────────────────────────────────────
function beginValidation() {
  clearTimeout(validateTimer);
  S.inputHint = null;
  S.flowState = 'validating';
  render();
  validateTimer = setTimeout(function () {
    const r = MOCK_RESPONSES[S.mockCase];
    if (!r.valid) {
      S.flowState = 'ambiguous';
    } else if (r.corrected_input) {
      S.flowState = 'corrected';
    } else {
      S.flowState = 'building';
    }
    S.selectedSuggestion = null;
    render();
  }, S.validationDelay);
}

function confirmCorrection() {
  const r = MOCK_RESPONSES[S.mockCase];
  S.inputValue = r.corrected_input;
  S.flowState = 'building';
  render();
}

function rejectCorrection() {
  S.flowState = 'input';
  S.inputValue = FIXTURE_INPUTS[S.mockCase];
  S.inputHint = 'phrases must be interpretable to continue';
  render();
  document.getElementById('input-text').focus();
}

function selectSuggestion(label) {
  S.selectedSuggestion = label;
  S.inputValue = label;
  S.flowState = 'building';
  render();
}

function reset() {
  clearTimeout(validateTimer);
  S.flowState = 'input';
  S.selectedSuggestion = null;
  S.inputValue = FIXTURE_INPUTS[S.mockCase];
  S.inputHint = null;
  render();
}

// ── Input field ───────────────────────────────────────────────────────────
document.getElementById('input-text').addEventListener('input', function () {
  S.inputValue = this.value;
  if (S.inputHint) {
    S.inputHint = null;
    document.getElementById('input-hint').style.display = 'none';
  }
});
document.getElementById('input-text').addEventListener('keydown', function (e) {
  if (e.key === 'Enter' && S.inputValue.trim()) beginValidation();
});

// ── CTA handlers ──────────────────────────────────────────────────────────
document.getElementById('btn-explore').addEventListener('click', function () {
  if (S.inputValue.trim()) beginValidation();
});
document.getElementById('btn-confirm-correction').addEventListener('click', confirmCorrection);
document.getElementById('btn-reject-correction').addEventListener('click', rejectCorrection);
document.getElementById('btn-back-2').addEventListener('click', reset);

// ── Init ──────────────────────────────────────────────────────────────────
render();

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
        '<div class="eval-tab-row">' +
          '<button class="eval-tab-btn active" data-case="clean">clean</button>' +
          '<button class="eval-tab-btn" data-case="corrected">corrected</button>' +
          '<button class="eval-tab-btn" data-case="ambiguous">ambiguous</button>' +
        '</div>' +
      '</div>' +
      '<div class="fixture-row" style="margin-top:4px">' +
        '<span class="fixture-label">validation delay</span>' +
        '<input class="fixture-slider" type="range" id="sl-delay" min="200" max="2000" step="50" value="800">' +
        '<span class="fixture-value" id="tv-delay">800ms</span>' +
      '</div>' +
    '</div>'
  );

  document.querySelectorAll('.eval-tab-btn[data-case]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.eval-tab-btn[data-case]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      S.mockCase = btn.dataset.case;
      reset();
    });
  });

  document.getElementById('sl-delay').addEventListener('input', function () {
    S.validationDelay = parseInt(this.value);
    document.getElementById('tv-delay').textContent = S.validationDelay + 'ms';
  });
});
