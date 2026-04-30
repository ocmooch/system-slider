// Shared tuning panel behaviors. Call both init functions once after DOM load.

function initTuningToggle() {
  const toggle = document.getElementById('tuning-toggle');
  const panel  = document.getElementById('tuning-panel');
  toggle.addEventListener('click', () => {
    const open = panel.classList.toggle('open');
    toggle.textContent = (open ? '▾' : '▸') + ' tuning';
  });
}

function initScopeCollapse() {
  document.querySelectorAll('.scope-header').forEach(h => {
    h.addEventListener('click', e => {
      if (e.target.classList.contains('scope-reset-btn')) return;
      const id   = h.dataset.scope;
      const rows = document.getElementById('rows-' + id);
      const arrow = h.querySelector('.scope-toggle-btn');
      const collapsed = rows.classList.toggle('collapsed');
      rows.classList.toggle('expanded', !collapsed);
      arrow.textContent = collapsed ? '▸' : '▾';
    });
  });
}
