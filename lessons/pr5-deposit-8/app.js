(() => {
  'use strict';

  const STORAGE_KEY = 'pr5_deposit_state_v1';
  const MONTHS = [
    ['Березень', 28], ['Квітень', 31], ['Травень', 30], ['Червень', 31],
    ['Липень', 30], ['Серпень', 31], ['Вересень', 31], ['Жовтень', 30],
    ['Листопад', 31], ['Грудень', 30], ['Січень', 31], ['Лютий', 31]
  ];

  function createInitialState() {
    return {
      studentName: '',
      studentClass: '',
      scheme: 'simple',
      amount: 200000,
      rate: 15.85,
      banks: [
        { name: '', rate: '', fgvfo: 'Так', notes: '' },
        { name: '', rate: '', fgvfo: 'Так', notes: '' },
        { name: '', rate: '', fgvfo: 'Так', notes: '' }
      ],
      conclusion: ''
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

  function fmt(v) {
    return Number(v || 0).toLocaleString('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' грн';
  }

  function calcSchedule(amount, rate, compound) {
    let principal = Math.max(0, Number(amount) || 0);
    const r = Math.max(0, Number(rate) || 0);
    const rows = [];
    let totGross = 0, totTax = 0, totNet = 0;

    MONTHS.forEach(([month, days]) => {
      const gross = principal * (r / 100) * (days / 365);
      const tax = gross * 0.23; // 18% ПДФО + 5% ВЗ
      const net = gross - tax;
      rows.push({ month, days, principal, rate: r, gross, tax, net });
      totGross += gross;
      totTax += tax;
      totNet += net;
      if (compound) principal += net;
    });
    return { rows, totGross, totTax, totNet };
  }

  function renderBanks() {
    const tbody = document.getElementById('banks-tbody');
    tbody.innerHTML = '';
    state.banks.forEach((b, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${i + 1}</td>`;

      const tdName = document.createElement('td');
      const inName = document.createElement('input');
      inName.type = 'text'; inName.placeholder = 'Наприклад: ПриватБанк'; inName.value = b.name;
      inName.addEventListener('input', (e) => { state.banks[i].name = e.target.value; saveState(); updateAll(); });
      tdName.appendChild(inName);

      const tdRate = document.createElement('td');
      const inRate = document.createElement('input');
      inRate.type = 'number'; inRate.step = '0.1'; inRate.placeholder = '15.0'; inRate.value = b.rate;
      inRate.addEventListener('input', (e) => { state.banks[i].rate = e.target.value; saveState(); updateAll(); });
      tdRate.appendChild(inRate);

      const tdFg = document.createElement('td');
      const selFg = document.createElement('select');
      selFg.innerHTML = '<option value="Так">Так (учасник)</option><option value="Ні">Ні</option>';
      selFg.value = b.fgvfo;
      selFg.addEventListener('change', (e) => { state.banks[i].fgvfo = e.target.value; saveState(); updateAll(); });
      tdFg.appendChild(selFg);

      const tdNotes = document.createElement('td');
      const inNotes = document.createElement('input');
      inNotes.type = 'text'; inNotes.placeholder = 'Без поповнення / капіталізація'; inNotes.value = b.notes;
      inNotes.addEventListener('input', (e) => { state.banks[i].notes = e.target.value; saveState(); });
      tdNotes.appendChild(inNotes);

      tr.append(tdName, tdRate, tdFg, tdNotes);
      tbody.appendChild(tr);
    });
  }

  function getBestBank() {
    const filled = state.banks.filter((b) => b.name.trim() && parseFloat(b.rate) > 0 && b.fgvfo === 'Так');
    if (filled.length === 0) return '—';
    const best = filled.reduce((a, b) => (parseFloat(b.rate) > parseFloat(a.rate) ? b : a));
    return `${best.name} (${best.rate} %)`;
  }

  function updateAll() {
    const simple = calcSchedule(state.amount, state.rate, false);
    const comp = calcSchedule(state.amount, state.rate, true);
    const diff = comp.totNet - simple.totNet;

    document.getElementById('kpi-simple-net').textContent = fmt(simple.totNet);
    document.getElementById('kpi-simple-tax').textContent = `Податок 23 %: ${fmt(simple.totTax)}`;
    document.getElementById('kpi-comp-net').textContent = fmt(comp.totNet);
    document.getElementById('kpi-comp-tax').textContent = `Податок 23 %: ${fmt(comp.totTax)}`;
    document.getElementById('kpi-diff').textContent = '+' + fmt(diff);

    const active = state.scheme === 'simple' ? simple : comp;
    const tbody = document.getElementById('schedule-tbody');
    tbody.innerHTML = active.rows.map((r) => `
      <tr>
        <td>${r.month}</td><td>${r.days}</td>
        <td>${fmt(r.principal)}</td><td>${r.rate.toFixed(2)} %</td>
        <td>${fmt(r.gross)}</td><td>${fmt(r.tax)}</td><td><strong>${fmt(r.net)}</strong></td>
      </tr>
    `).join('');

    document.getElementById('schedule-tfoot').innerHTML = `
      <tr>
        <td>Усього за рік</td><td>365</td><td>—</td><td>${Number(state.rate).toFixed(2)} %</td>
        <td>${fmt(active.totGross)}</td><td>${fmt(active.totTax)}</td><td>${fmt(active.totNet)}</td>
      </tr>
    `;

    const filledBanks = state.banks.filter((b) => b.name.trim() && parseFloat(b.rate) > 0).length;
    const checks = {
      student: Boolean(state.studentName.trim() && state.studentClass.trim()),
      banks: filledBanks >= 2,
      calc: state.amount > 0 && state.rate > 0,
      conclusion: Boolean(state.conclusion.trim()),
      report: false
    };
    checks.report = checks.student && checks.banks && checks.calc && checks.conclusion;
    const done = Object.values(checks).filter(Boolean).length;
    document.getElementById('steps-progress-text').textContent = `${done} з 5 кроків виконано`;
    document.getElementById('steps-progress-fill').style.width = `${Math.round((done / 5) * 100)}%`;
    document.querySelectorAll('.step-pill').forEach((p) => p.classList.toggle('is-done', Boolean(checks[p.dataset.step])));

    document.getElementById('rep-name').textContent = state.studentName.trim() || 'Не вказано';
    document.getElementById('rep-class').textContent = state.studentClass.trim() || '—';
    document.getElementById('rep-params').textContent = `${Number(state.amount).toLocaleString('uk-UA')} грн під ${state.rate} %`;
    document.getElementById('rep-simple').textContent = fmt(simple.totNet);
    document.getElementById('rep-comp').textContent = fmt(comp.totNet);
    document.getElementById('rep-diff').textContent = '+' + fmt(diff);
    document.getElementById('rep-best-bank').textContent = getBestBank();
    document.getElementById('rep-conclusion').textContent = state.conclusion.trim() || '—';
    document.getElementById('rep-timestamp').textContent = `Дата формування: ${new Date().toLocaleString('uk-UA')}`;
  }

  function exportPng() {
    const simple = calcSchedule(state.amount, state.rate, false);
    const comp = calcSchedule(state.amount, state.rate, true);
    const diff = comp.totNet - simple.totNet;
    const w = 1120, h = 560;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3574B9'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#3574B9'; ctx.fillRect(15, 15, w - 30, 86);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 17px Nunito, Arial, sans-serif';
    ctx.fillText('ПРАКТИЧНА РОБОТА № 5 · 8 КЛАС · ФІНАНСОВА ГРАМОТНІСТЬ', 40, 44);
    ctx.font = 'bold 25px Nunito, Arial, sans-serif';
    ctx.fillText('Порівняння умов розміщення депозиту та обчислення доходу', 40, 80);

    ctx.fillStyle = '#1E2028'; ctx.font = 'bold 19px Nunito, Arial, sans-serif';
    ctx.fillText(`Учень/учениця: ${state.studentName.trim() || 'Не вказано'}   |   Клас: ${state.studentClass.trim() || '—'}   |   Вклад: ${Number(state.amount).toLocaleString('uk-UA')} грн (${state.rate}%)`, 40, 138);

    const kpis = [
      ['Прості відсотки (чистими)', fmt(simple.totNet)],
      ['З капіталізацією (чистими)', fmt(comp.totNet)],
      ['Вигода капіталізації', '+' + fmt(diff)],
      ['Найвигідніший банк', getBestBank()]
    ];
    kpis.forEach(([lbl, val], i) => {
      const x = 40 + i * 262;
      ctx.fillStyle = '#F4F8FC'; ctx.fillRect(x, 165, 250, 76);
      ctx.strokeStyle = '#D5E0EE'; ctx.strokeRect(x, 165, 250, 76);
      ctx.fillStyle = '#5A6270'; ctx.font = 'bold 13px Nunito, Arial, sans-serif'; ctx.fillText(lbl, x + 12, 190);
      ctx.fillStyle = '#2B4D8A'; ctx.font = 'bold 18px Nunito, Arial, sans-serif'; ctx.fillText(val, x + 12, 222);
    });

    ctx.fillStyle = '#FAFBFD'; ctx.fillRect(40, 270, w - 80, 210);
    ctx.strokeStyle = '#D5E0EE'; ctx.strokeRect(40, 270, w - 80, 210);
    ctx.fillStyle = '#2B4D8A'; ctx.font = 'bold 16px Nunito, Arial, sans-serif'; ctx.fillText('Висновок за результатами роботи:', 56, 300);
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
    ctx.fillText(`Сформовано: ${new Date().toLocaleString('uk-UA')} · Практична робота № 5 (О. Пластун, с. 132–135)`, 40, h - 28);

    const safe = (state.studentName.trim() || 'Uchen').replace(/[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9_-]+/g, '_');
    const a = document.createElement('a');
    a.download = `PR5_Deposit_${safe}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  }

  function fillDemo() {
    if (!state.studentName.trim()) state.studentName = 'Кравченко Дарина';
    if (!state.studentClass.trim()) state.studentClass = '8-А';
    state.amount = 200000;
    state.rate = 15.85;
    state.banks = [
      { name: 'ПриватБанк', rate: '13.5', fgvfo: 'Так', notes: 'Стандарт, без дострокового зняття' },
      { name: 'monobank', rate: '15.5', fgvfo: 'Так', notes: 'Щомісячна капіталізація' },
      { name: 'Ощадбанк', rate: '14.0', fgvfo: 'Так', notes: 'Мій депозит, виплата щомісяця' }
    ];
    const sDemo = calcSchedule(200000, 15.85, false);
    const cDemo = calcSchedule(200000, 15.85, true);
    state.conclusion = `Серед порівняних банків найвигіднішу ставку на 1 рік пропонує monobank (15,5 %), усі три банки є учасниками ФГВФО. За розрахунками з підручника (200 000 грн під 15,85 %) прості відсотки дають ${fmt(sDemo.totNet)} чистого доходу, а щомісячна капіталізація — ${fmt(cDemo.totNet)} (+${fmt(cDemo.totNet - sDemo.totNet)} додаткової вигоди за рік).`;
    saveState(); syncInputs(); renderBanks(); updateAll();
  }

  function syncInputs() {
    document.getElementById('student-name').value = state.studentName;
    document.getElementById('student-class').value = state.studentClass;
    document.getElementById('dep-amount').value = state.amount;
    document.getElementById('dep-rate').value = state.rate;
    document.getElementById('conclusion-input').value = state.conclusion;
    document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.scheme === state.scheme));
  }

  document.getElementById('student-name').addEventListener('input', (e) => { state.studentName = e.target.value; saveState(); updateAll(); });
  document.getElementById('student-class').addEventListener('input', (e) => { state.studentClass = e.target.value; saveState(); updateAll(); });
  document.getElementById('dep-amount').addEventListener('input', (e) => { state.amount = parseFloat(e.target.value) || 0; saveState(); updateAll(); });
  document.getElementById('dep-rate').addEventListener('input', (e) => { state.rate = parseFloat(e.target.value) || 0; saveState(); updateAll(); });
  document.getElementById('conclusion-input').addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); updateAll(); });
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => { state.scheme = btn.dataset.scheme; saveState(); syncInputs(); updateAll(); });
  });

  document.getElementById('btn-fill-demo').addEventListener('click', fillDemo);
  document.getElementById('btn-reset-all').addEventListener('click', () => {
    if (confirm('Очистити всі дані?')) { state = createInitialState(); saveState(); syncInputs(); renderBanks(); updateAll(); }
  });
  document.getElementById('btn-generate-report').addEventListener('click', () => {
    updateAll();
    document.getElementById('report-preview').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.getElementById('btn-download-png').addEventListener('click', exportPng);
  document.getElementById('btn-print-pdf').addEventListener('click', () => { updateAll(); window.print(); });

  syncInputs(); renderBanks(); updateAll();
})();
