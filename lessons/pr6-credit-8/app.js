(() => {
  'use strict';

  const STORAGE_KEY = 'pr6_credit_state_v1';
  const MONTH_NAMES = ['Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень', 'Січень', 'Лютий'];

  function createInitialState() {
    return {
      studentName: '',
      studentClass: '',
      scheme: 'classic',
      amount: 200000,
      rate: 36.5,
      months: 12,
      banks: [
        { name: '', rate: '', notes: '' },
        { name: '', rate: '', notes: '' },
        { name: '', rate: '', notes: '' }
      ],
      cheaperChoice: '',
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

  function calcClassic(amount, rate, n) {
    const S = Math.max(0, Number(amount) || 0);
    const mRate = (Math.max(0, Number(rate) || 0) / 100) / 12;
    const months = Math.max(1, Math.min(36, Math.round(Number(n) || 12)));
    const body = S / months;
    let rem = S;
    let totInt = 0, totPay = 0;
    const rows = [];
    for (let i = 0; i < months; i++) {
      const interest = rem * mRate;
      const pay = body + interest;
      rows.push({ label: MONTH_NAMES[i % 12] + (months > 12 ? ` (${i + 1})` : ''), rem, interest, body, pay });
      totInt += interest;
      totPay += pay;
      rem = Math.max(0, rem - body);
    }
    return { rows, totInt, totBody: S, totPay };
  }

  function calcAnnuity(amount, rate, n) {
    const S = Math.max(0, Number(amount) || 0);
    const mRate = (Math.max(0, Number(rate) || 0) / 100) / 12;
    const months = Math.max(1, Math.min(36, Math.round(Number(n) || 12)));
    const pay = mRate > 0 ? S * (mRate * Math.pow(1 + mRate, months)) / (Math.pow(1 + mRate, months) - 1) : S / months;
    let rem = S;
    let totInt = 0, totPay = 0;
    const rows = [];
    for (let i = 0; i < months; i++) {
      const interest = rem * mRate;
      const body = pay - interest;
      rows.push({ label: MONTH_NAMES[i % 12] + (months > 12 ? ` (${i + 1})` : ''), rem, interest, body, pay });
      totInt += interest;
      totPay += pay;
      rem = Math.max(0, rem - body);
    }
    return { rows, totInt, totBody: S, totPay, monthlyPay: pay };
  }

  function renderBanks() {
    const tbody = document.getElementById('banks-tbody');
    tbody.innerHTML = '';
    state.banks.forEach((b, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${i + 1}</td>`;
      const tdN = document.createElement('td');
      const inN = document.createElement('input'); inN.type = 'text'; inN.placeholder = 'Назва банку'; inN.value = b.name;
      inN.addEventListener('input', (e) => { state.banks[i].name = e.target.value; saveState(); updateAll(); });
      tdN.appendChild(inN);

      const tdR = document.createElement('td');
      const inR = document.createElement('input'); inR.type = 'number'; inR.step = '0.5'; inR.placeholder = '36.5'; inR.value = b.rate;
      inR.addEventListener('input', (e) => { state.banks[i].rate = e.target.value; saveState(); updateAll(); });
      tdR.appendChild(inR);

      const tdC = document.createElement('td');
      const inC = document.createElement('input'); inC.type = 'text'; inC.placeholder = 'Ануїтет / Класична, комісія...'; inC.value = b.notes;
      inC.addEventListener('input', (e) => { state.banks[i].notes = e.target.value; saveState(); });
      tdC.appendChild(inC);

      tr.append(tdN, tdR, tdC);
      tbody.appendChild(tr);
    });
  }

  function updateAll() {
    const cl = calcClassic(state.amount, state.rate, state.months);
    const an = calcAnnuity(state.amount, state.rate, state.months);
    const save = Math.max(0, an.totInt - cl.totInt);

    document.getElementById('kpi-classic-int').textContent = fmt(cl.totInt);
    document.getElementById('kpi-classic-first').textContent = `1-й платіж: ${fmt(cl.rows[0]?.pay || 0)}`;
    document.getElementById('kpi-annuity-int').textContent = fmt(an.totInt);
    document.getElementById('kpi-annuity-pay').textContent = `Щомісяця: ${fmt(an.monthlyPay)}`;
    document.getElementById('kpi-save').textContent = fmt(save);

    const active = state.scheme === 'classic' ? cl : an;
    document.getElementById('schedule-tbody').innerHTML = active.rows.map((r) => `
      <tr>
        <td>${r.label}</td>
        <td>${fmt(r.rem)}</td>
        <td>${fmt(r.interest)}</td>
        <td>${fmt(r.body)}</td>
        <td><strong>${fmt(r.pay)}</strong></td>
      </tr>
    `).join('');
    document.getElementById('schedule-tfoot').innerHTML = `
      <tr>
        <td>Усього за строк</td><td>0,00 грн</td>
        <td>${fmt(active.totInt)}</td><td>${fmt(active.totBody)}</td><td>${fmt(active.totPay)}</td>
      </tr>
    `;

    const fb = document.getElementById('scheme-feedback');
    if (state.cheaperChoice) {
      fb.hidden = false;
      const ok = state.cheaperChoice === 'classic';
      fb.className = 'type-feedback ' + (ok ? 'is-ok' : 'is-warn');
      fb.textContent = ok
        ? `✓ Правильно! Стандартна (класична) схема дає меншу переплату (економія ${fmt(save)}).`
        : 'Зверніть увагу: порівняйте підсумкові відсотки в обох таблицях — менша переплата саме за класичною схемою.';
    } else {
      fb.hidden = true;
    }

    const filledBanks = state.banks.filter((b) => b.name.trim() && parseFloat(b.rate) > 0).length;
    const checks = {
      student: Boolean(state.studentName.trim() && state.studentClass.trim()),
      banks: filledBanks >= 2,
      calc: state.amount > 0 && state.rate > 0,
      conclusion: Boolean(state.cheaperChoice && state.conclusion.trim()),
      report: false
    };
    checks.report = checks.student && checks.banks && checks.calc && checks.conclusion;
    const done = Object.values(checks).filter(Boolean).length;
    document.getElementById('steps-progress-text').textContent = `${done} з 5 кроків виконано`;
    document.getElementById('steps-progress-fill').style.width = `${Math.round((done / 5) * 100)}%`;
    document.querySelectorAll('.step-pill').forEach((p) => p.classList.toggle('is-done', Boolean(checks[p.dataset.step])));

    document.getElementById('rep-name').textContent = state.studentName.trim() || 'Не вказано';
    document.getElementById('rep-class').textContent = state.studentClass.trim() || '—';
    document.getElementById('rep-params').textContent = `${Number(state.amount).toLocaleString('uk-UA')} грн · ${state.rate}% · ${state.months} міс`;
    document.getElementById('rep-cl').textContent = fmt(cl.totInt);
    document.getElementById('rep-an').textContent = fmt(an.totInt);
    document.getElementById('rep-save').textContent = fmt(save);
    document.getElementById('rep-choice').textContent =
      state.cheaperChoice === 'classic' ? 'Класична ✓' : state.cheaperChoice === 'annuity' ? 'Ануїтетна' : '—';
    document.getElementById('rep-conclusion').textContent = state.conclusion.trim() || '—';
    document.getElementById('rep-timestamp').textContent = `Дата формування: ${new Date().toLocaleString('uk-UA')}`;
  }

  function exportPng() {
    const cl = calcClassic(state.amount, state.rate, state.months);
    const an = calcAnnuity(state.amount, state.rate, state.months);
    const save = Math.max(0, an.totInt - cl.totInt);
    const w = 1120, h = 560;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3574B9'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#3574B9'; ctx.fillRect(15, 15, w - 30, 86);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 17px Nunito, Arial, sans-serif';
    ctx.fillText('ПРАКТИЧНА РОБОТА № 6 · 8 КЛАС · ФІНАНСОВА ГРАМОТНІСТЬ', 40, 44);
    ctx.font = 'bold 25px Nunito, Arial, sans-serif';
    ctx.fillText('Порівняння ануїтетної та стандартної (класичної) схем кредиту', 40, 80);

    ctx.fillStyle = '#1E2028'; ctx.font = 'bold 19px Nunito, Arial, sans-serif';
    ctx.fillText(`Учень/учениця: ${state.studentName.trim() || 'Не вказано'}   |   Клас: ${state.studentClass.trim() || '—'}   |   Кредит: ${Number(state.amount).toLocaleString('uk-UA')} грн (${state.rate}%)`, 40, 138);

    const kpis = [
      ['Переплата (Класична)', fmt(cl.totInt)],
      ['Переплата (Ануїтетна)', fmt(an.totInt)],
      ['Економія (Класична)', fmt(save)],
      ['Вигідніша схема', state.cheaperChoice === 'classic' ? 'Класична ✓' : state.cheaperChoice || '—']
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
    ctx.fillText(`Сформовано: ${new Date().toLocaleString('uk-UA')} · Практична робота № 6 (О. Пластун, с. 148–153)`, 40, h - 28);

    const safe = (state.studentName.trim() || 'Uchen').replace(/[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9_-]+/g, '_');
    const a = document.createElement('a');
    a.download = `PR6_Credit_${safe}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  }

  function fillDemo() {
    if (!state.studentName.trim()) state.studentName = 'Савченко Богдан';
    if (!state.studentClass.trim()) state.studentClass = '8-Б';
    state.amount = 200000; state.rate = 36.5; state.months = 12;
    state.banks = [
      { name: 'ПриватБанк', rate: '34.5', notes: 'Ануїтет, кредит готівкою' },
      { name: 'ПУМБ', rate: '36.0', notes: 'Ануїтет, без прихованих комісій' },
      { name: 'Ощадбанк', rate: '32.0', notes: 'Класична або ануїтетна схема' }
    ];
    state.cheaperChoice = 'classic';
    const clDemo = calcClassic(200000, 36.5, 12);
    const anDemo = calcAnnuity(200000, 36.5, 12);
    state.conclusion = `Для кредиту 200 000 грн під 36,5 % на 12 місяців стандартна (класична) схема вигідніша: переплата становить ${fmt(clDemo.totInt)} проти ${fmt(anDemo.totInt)} за ануїтетною схемою (економія ${fmt(anDemo.totInt - clDemo.totInt)}). Однак ануїтетна схема забезпечує стабільний однаковий платіж (${fmt(anDemo.monthlyPay)}/міс), що зручно для бюджету.`;
    saveState(); syncInputs(); renderBanks(); updateAll();
  }

  function syncInputs() {
    document.getElementById('student-name').value = state.studentName;
    document.getElementById('student-class').value = state.studentClass;
    document.getElementById('cr-amount').value = state.amount;
    document.getElementById('cr-rate').value = state.rate;
    document.getElementById('cr-months').value = state.months;
    document.getElementById('conclusion-input').value = state.conclusion;
    document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.scheme === state.scheme));
    document.querySelectorAll('input[name="cheaper-scheme"]').forEach((r) => { r.checked = r.value === state.cheaperChoice; });
  }

  document.getElementById('student-name').addEventListener('input', (e) => { state.studentName = e.target.value; saveState(); updateAll(); });
  document.getElementById('student-class').addEventListener('input', (e) => { state.studentClass = e.target.value; saveState(); updateAll(); });
  document.getElementById('cr-amount').addEventListener('input', (e) => { state.amount = parseFloat(e.target.value) || 0; saveState(); updateAll(); });
  document.getElementById('cr-rate').addEventListener('input', (e) => { state.rate = parseFloat(e.target.value) || 0; saveState(); updateAll(); });
  document.getElementById('cr-months').addEventListener('input', (e) => { state.months = parseInt(e.target.value, 10) || 12; saveState(); updateAll(); });
  document.getElementById('conclusion-input').addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); updateAll(); });
  document.querySelectorAll('.mode-btn').forEach((b) => b.addEventListener('click', () => { state.scheme = b.dataset.scheme; saveState(); syncInputs(); updateAll(); }));
  document.querySelectorAll('input[name="cheaper-scheme"]').forEach((r) => r.addEventListener('change', (e) => { state.cheaperChoice = e.target.value; saveState(); updateAll(); }));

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
