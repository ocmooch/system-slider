// U4 — Input & Confirmation Flow
// Depends on globals: ALL_ENTRIES (fixture.js), initTuningToggle (tuning-panel.js)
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
// flowState: 'input' | 'validating' | 'corrected' | 'ambiguous' | 'building'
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
    .forEach(sid => {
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
    r.suggestions.forEach(s => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-ghost suggestion-btn';
      btn.textContent = s;
      btn.addEventListener('click', () => selectSuggestion(s));
      list.appendChild(btn);
    });

  } else if (S.flowState === 'building') {
    showScreen('screen-building');
  }

  document.getElementById('debug').textContent =
    `state: ${S.flowState}  ·  case: ${S.mockCase}  ·  input: "${S.inputValue}"` +
    (S.selectedSuggestion ? `  ·  selected: "${S.selectedSuggestion}"` : '') +
    (S.inputHint ? '  ·  hint shown' : '');
}

// ── Transitions ───────────────────────────────────────────────────────────
function beginValidation() {
  clearTimeout(validateTimer);
  S.inputHint = null;
  S.flowState = 'validating';
  render();
  validateTimer = setTimeout(() => {
    const r = MOCK_RESPONSES[S.mockCase];
    if (!r.valid) {
      S.flowState = 'ambiguous';
    } else if (r.corrected_input) {
      S.flowState = 'corrected';
    } else {
      // clean — safe to build directly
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
document.getElementById('input-text').addEventListener('input', function() {
  S.inputValue = this.value;
  if (S.inputHint) {
    S.inputHint = null;
    document.getElementById('input-hint').style.display = 'none';
  }
});
document.getElementById('input-text').addEventListener('keydown', e => {
  if (e.key === 'Enter' && S.inputValue.trim()) beginValidation();
});

// ── CTA handlers ──────────────────────────────────────────────────────────
document.getElementById('btn-explore').addEventListener('click', () => {
  if (S.inputValue.trim()) beginValidation();
});
document.getElementById('btn-confirm-correction').addEventListener('click', confirmCorrection);
document.getElementById('btn-reject-correction').addEventListener('click', rejectCorrection);
document.getElementById('btn-back-2').addEventListener('click', reset);

// ── Fixture controls ──────────────────────────────────────────────────────
document.querySelectorAll('.eval-tab-btn[data-case]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.eval-tab-btn[data-case]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    S.mockCase = btn.dataset.case;
    reset();
  });
});

document.getElementById('sl-delay').addEventListener('input', function() {
  S.validationDelay = parseInt(this.value);
  document.getElementById('tv-delay').textContent = S.validationDelay + 'ms';
});

document.getElementById('btn-refresh').addEventListener('click', reset);

// ── Init ──────────────────────────────────────────────────────────────────
initTuningToggle();
render();
