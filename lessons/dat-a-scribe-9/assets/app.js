(function () {
  const STORAGE_KEY = 'datA_scribe_progress_v1';

  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveProgress(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }

  // Lightbox setup
  function initLightbox() {
    const lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML = '<button class="lightbox-close" aria-label="Закрити">&times;</button><img src="" alt="Збільшений скріншот">';
    document.body.appendChild(lb);

    const lbImg = lb.querySelector('img');
    const closeLb = () => lb.classList.remove('open');

    lb.addEventListener('click', closeLb);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeLb();
    });

    document.querySelectorAll('.shot-frame img').forEach((img) => {
      img.closest('.shot-frame').addEventListener('click', () => {
        lbImg.src = img.src;
        lbImg.alt = img.alt;
        lb.classList.add('open');
      });
    });
  }

  // Copy code blocks
  function initCopyButtons() {
    document.querySelectorAll('.copy-code-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pre = btn.parentElement.querySelector('.code-block');
        if (!pre) return;
        try {
          await navigator.clipboard.writeText(pre.textContent.trim());
          const orig = btn.textContent;
          btn.textContent = '✓ Скопійовано';
          setTimeout(() => (btn.textContent = orig), 1600);
        } catch {}
      });
    });

    // Copy direct link buttons (for teacher on index & lab pages)
    document.querySelectorAll('[data-copy-link]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const rel = btn.getAttribute('data-copy-link');
        const fullUrl = rel ? new URL(rel, window.location.href).href : window.location.href;
        try {
          await navigator.clipboard.writeText(fullUrl);
          const orig = btn.textContent;
          btn.textContent = '✓ Посилання скопійовано';
          setTimeout(() => (btn.textContent = orig), 1800);
        } catch {
          prompt('Скопіюйте посилання:', fullUrl);
        }
      });
    });
  }

  // Lab step checklist
  function initLabChecklist() {
    const labId = document.body.getAttribute('data-lab-id');
    if (!labId) return;

    const steps = Array.from(document.querySelectorAll('.scribe-step'));
    const countEl = document.getElementById('progress-count');
    const fillEl = document.getElementById('progress-fill');
    const resetBtn = document.getElementById('reset-progress');

    const progress = loadProgress();
    const checkedMap = progress[labId] || {};

    function updateUI() {
      let done = 0;
      steps.forEach((step, idx) => {
        const cb = step.querySelector('.step-check input');
        const isDone = Boolean(checkedMap[idx]);
        if (cb) cb.checked = isDone;
        step.classList.toggle('completed', isDone);
        if (isDone) done++;
      });
      const pct = steps.length ? Math.round((done / steps.length) * 100) : 0;
      if (countEl) countEl.textContent = `Виконано ${done} з ${steps.length} кроків (${pct}%)`;
      if (fillEl) fillEl.style.width = `${pct}%`;
    }

    steps.forEach((step, idx) => {
      const cb = step.querySelector('.step-check input');
      if (!cb) return;
      cb.addEventListener('change', () => {
        checkedMap[idx] = cb.checked;
        progress[labId] = checkedMap;
        saveProgress(progress);
        updateUI();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        progress[labId] = {};
        saveProgress(progress);
        Object.keys(checkedMap).forEach((k) => delete checkedMap[k]);
        updateUI();
      });
    }

    updateUI();
  }

  // Index progress bars
  function initIndexProgress() {
    const cards = document.querySelectorAll('[data-card-lab]');
    if (!cards.length) return;
    const progress = loadProgress();

    cards.forEach((card) => {
      const labId = card.getAttribute('data-card-lab');
      const total = Number(card.getAttribute('data-total-steps') || 0);
      const map = progress[labId] || {};
      const done = Object.values(map).filter(Boolean).length;
      const pct = total ? Math.round((done / total) * 100) : 0;

      const label = card.querySelector('.mini-progress-val');
      const fill = card.querySelector('.progress-fill');
      if (label) label.textContent = `${done}/${total}`;
      if (fill) fill.style.width = `${pct}%`;
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initLightbox();
    initCopyButtons();
    initLabChecklist();
    initIndexProgress();
  });
})();
