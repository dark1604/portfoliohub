(() => {
  'use strict';

  const STORAGE_KEY = 'pr4_taxes_state_v1';
  const EXPECTED = {
    vat: 62.99,
    pdfo: 3240,
    vz: 900,
    net: 13860,
    refund: 7200
  };

  function createInitialState() {
    return {
      studentName: '',
      studentClass: '',
      vat: '',
      pdfo: '',
      vz: '',
      net: '',
      refund: '',
      conclusion: '',
      checked: false
    };
  }

  let state = loadState();
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...createInitialState(), ...JSON.parse(raw) } : createInitialState();
    } catch { return createInitialState(); }
  }
  function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} }

  const els = {
    name: document.getElementById('student-name'),
    cls: document.getElementById('student-class'),
    vat: document.getElementById('ans-vat'),
    pdfo: document.getElementById('ans-pdfo'),
    vz: document.getElementById('ans-vz'),
    net: document.getElementById('ans-net'),
    refund: document.getElementById('ans-refund'),
    conclusion: document.getElementById('conclusion-input')
  };

  function isMatch(val, target, tol = 0.05) {
    const n = parseFloat(val);
    return Number.isFinite(n) && Math.abs(n - target) <= tol;
  }

  function calcScore() {
    let ok = 0;
    if (isMatch(state.vat, EXPECTED.vat, 0.02)) ok++;
    if (isMatch(state.pdfo, EXPECTED.pdfo, 1)) ok++;
    if (isMatch(state.vz, EXPECTED.vz, 1)) ok++;
    if (isMatch(state.net, EXPECTED.net, 1)) ok++;
    if (isMatch(state.refund, EXPECTED.refund, 1)) ok++;
    return ok;
  }

  function fmt(v) {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n.toLocaleString('uk-UA', { maximumFractionDigits: 2 }) + ' грн' : '—';
  }

  function showFeedback() {
    const items = [
      ['vat', EXPECTED.vat, 0.02, '62,99 грн (377,96 / 6)'],
      ['pdfo', EXPECTED.pdfo, 1, '3 240 грн (18 000 × 18 %)'],
      ['vz', EXPECTED.vz, 1, '900 грн (18 000 × 5 %)'],
      ['net', EXPECTED.net, 1, '13 860 грн (18 000 − 3 240 − 900)'],
      ['refund', EXPECTED.refund, 1, '7 200 грн (40 000 × 18 %)']
    ];
    items.forEach(([key, exp, tol, hint]) => {
      const fb = document.getElementById(`fb-${key}`);
      if (!state.checked) { fb.hidden = true; return; }
      fb.hidden = false;
      const ok = isMatch(state[key], exp, tol);
      fb.className = 'check-badge ' + (ok ? 'is-ok' : 'is-bad');
      fb.textContent = ok ? '✓ Правильно!' : `✗ Перевірте обчислення (орієнтир: ${hint})`;
    });
    const score = calcScore();
    document.getElementById('score-summary').textContent = state.checked ? `Результат перевірки: ${score} з 5 правильних відповідей` : '';
  }

  function updateAll() {
    document.getElementById('receipt-vat-display').textContent = state.vat ? `${parseFloat(state.vat).toFixed(2)}` : 'XXX.XX';

    const checks = {
      student: Boolean(state.studentName.trim() && state.studentClass.trim()),
      t1: Boolean(state.vat),
      t2: Boolean(state.pdfo && state.vz && state.net),
      t3: Boolean(state.refund && state.conclusion.trim()),
      report: false
    };
    checks.report = checks.student && checks.t1 && checks.t2 && checks.t3;
    const done = Object.values(checks).filter(Boolean).length;
    document.getElementById('steps-progress-text').textContent = `${done} з 5 кроків виконано`;
    document.getElementById('steps-progress-fill').style.width = `${Math.round((done / 5) * 100)}%`;
    document.querySelectorAll('.step-pill').forEach((p) => p.classList.toggle('is-done', Boolean(checks[p.dataset.step])));

    showFeedback();

    document.getElementById('rep-name').textContent = state.studentName.trim() || 'Не вказано';
    document.getElementById('rep-class').textContent = state.studentClass.trim() || '—';
    document.getElementById('rep-score').textContent = `${calcScore()} / 5`;
    document.getElementById('rep-vat').textContent = fmt(state.vat);
    document.getElementById('rep-pdfo').textContent = fmt(state.pdfo);
    document.getElementById('rep-vz').textContent = fmt(state.vz);
    document.getElementById('rep-net').textContent = fmt(state.net);
    document.getElementById('rep-refund').textContent = fmt(state.refund);
    document.getElementById('rep-conclusion').textContent = state.conclusion.trim() || '—';
    document.getElementById('rep-timestamp').textContent = `Дата формування: ${new Date().toLocaleString('uk-UA')}`;
  }

  function exportPng() {
    const w = 1100, h = 540;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#58AD3A'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#58AD3A'; ctx.fillRect(15, 15, w - 30, 86);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 17px Nunito, Arial, sans-serif';
    ctx.fillText('ПРАКТИЧНА РОБОТА № 4 · 8 КЛАС · ФІНАНСОВА ГРАМОТНІСТЬ', 40, 44);
    ctx.font = 'bold 26px Nunito, Arial, sans-serif';
    ctx.fillText('Обчислення суми окремих податків (ПДВ, ПДФО, ВЗ, Податкова знижка)', 40, 80);

    ctx.fillStyle = '#1E2028'; ctx.font = 'bold 19px Nunito, Arial, sans-serif';
    ctx.fillText(`Учень/учениця: ${state.studentName.trim() || 'Не вказано'}   |   Клас: ${state.studentClass.trim() || '—'}   |   Правильно: ${calcScore()} / 5`, 40, 138);

    const kpis = [
      ['ПДВ у чеку (20%)', fmt(state.vat)],
      ['ПДФО (18%)', fmt(state.pdfo)],
      ['Військовий збір (5%)', fmt(state.vz)],
      ['Зарплата «на руки»', fmt(state.net)],
      ['Податкова знижка', fmt(state.refund)]
    ];
    const bw = (w - 80 - 40) / 5;
    kpis.forEach(([lbl, val], i) => {
      const x = 40 + i * (bw + 10);
      ctx.fillStyle = '#F6F9F4'; ctx.fillRect(x, 165, bw, 78);
      ctx.strokeStyle = '#DCE5D8'; ctx.strokeRect(x, 165, bw, 78);
      ctx.fillStyle = '#5A6270'; ctx.font = 'bold 13px Nunito, Arial, sans-serif'; ctx.fillText(lbl, x + 10, 192);
      ctx.fillStyle = '#1E2028'; ctx.font = 'bold 19px Nunito, Arial, sans-serif'; ctx.fillText(val, x + 10, 224);
    });

    ctx.fillStyle = '#FAFBF9'; ctx.fillRect(40, 270, w - 80, 190);
    ctx.strokeStyle = '#DCE5D8'; ctx.strokeRect(40, 270, w - 80, 190);
    ctx.fillStyle = '#3E7E3E'; ctx.font = 'bold 16px Nunito, Arial, sans-serif'; ctx.fillText('Висновок за результатами роботи:', 56, 300);
    ctx.fillStyle = '#1E2028'; ctx.font = '16px Georgia, serif';
    const words = (state.conclusion.trim() || '—').split(/\s+/);
    let line = '', ly = 330;
    words.forEach((word) => {
      if (ctx.measureText(line + word + ' ').width > w - 120) {
        ctx.fillText(line.trim(), 56, ly); line = word + ' '; ly += 24;
      } else line += word + ' ';
    });
    if (line.trim()) ctx.fillText(line.trim(), 56, ly);

    ctx.fillStyle = '#5A6270'; ctx.font = '13px Nunito, Arial, sans-serif';
    ctx.fillText(`Сформовано: ${new Date().toLocaleString('uk-UA')} · Практична робота № 4 (О. Пластун, с. 98)`, 40, h - 28);

    const safe = (state.studentName.trim() || 'Uchen').replace(/[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9_-]+/g, '_');
    const a = document.createElement('a');
    a.download = `PR4_Taxes_${safe}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  }

  function fillDemo() {
    if (!state.studentName.trim()) state.studentName = 'Ткаченко Олександр';
    if (!state.studentClass.trim()) state.studentClass = '8-А';
    state.vat = '62.99';
    state.pdfo = '3240';
    state.vz = '900';
    state.net = '13860';
    state.refund = '7200';
    state.checked = true;
    state.conclusion = 'У ході практичної роботи я обчислив ПДВ 20 % у фіскальному чеку (62,99 грн), визначив утримання із зарплати 18 000 грн (ПДФО 3 240 грн та військовий збір 900 грн, на руки 13 860 грн) і розрахував податкову знижку за навчання (7 200 грн). Знання податкових правил допомагає грамотно планувати власні фінанси.';
    saveState(); syncInputs(); updateAll();
  }

  function syncInputs() {
    els.name.value = state.studentName;
    els.cls.value = state.studentClass;
    els.vat.value = state.vat;
    els.pdfo.value = state.pdfo;
    els.vz.value = state.vz;
    els.net.value = state.net;
    els.refund.value = state.refund;
    els.conclusion.value = state.conclusion;
  }

  [['name', 'studentName'], ['cls', 'studentClass'], ['vat', 'vat'], ['pdfo', 'pdfo'], ['vz', 'vz'], ['net', 'net'], ['refund', 'refund'], ['conclusion', 'conclusion']].forEach(([elKey, stKey]) => {
    els[elKey].addEventListener('input', (e) => { state[stKey] = e.target.value; saveState(); updateAll(); });
  });

  document.getElementById('btn-check-all').addEventListener('click', () => { state.checked = true; saveState(); updateAll(); });
  document.getElementById('btn-fill-demo').addEventListener('click', fillDemo);
  document.getElementById('btn-reset-all').addEventListener('click', () => {
    if (confirm('Очистити всі дані?')) { state = createInitialState(); saveState(); syncInputs(); updateAll(); }
  });
  document.getElementById('btn-generate-report').addEventListener('click', () => {
    updateAll();
    document.getElementById('report-preview').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.getElementById('btn-download-png').addEventListener('click', exportPng);
  document.getElementById('btn-print-pdf').addEventListener('click', () => { updateAll(); window.print(); });

  syncInputs(); updateAll();
})();
