(() => {
  'use strict';

  const STORAGE_KEY = 'pr7_card_payments_state_v1';
  const START_BALANCE = 2500;

  function createInitialState() {
    return {
      studentName: '',
      studentClass: '',
      transactions: [],
      doneOps: { mobile: false, util: false, p2p: false },
      tariffMatch: '',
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

  function calcTotals() {
    const spent = state.transactions.reduce((s, t) => s + t.amount, 0);
    const fees = state.transactions.reduce((s, t) => s + t.fee, 0);
    const balance = START_BALANCE - spent - fees;
    return { spent, fees, balance };
  }

  function performOp(type, title, amount, fee) {
    const { balance } = calcTotals();
    const total = amount + fee;
    if (amount <= 0) return;
    if (total > balance) { alert('Недостатньо коштів на картці!'); return; }
    state.transactions.push({
      type,
      title,
      amount,
      fee,
      total,
      balanceAfter: balance - total
    });
    state.doneOps[type] = true;
    saveState();
    updateAll();
  }

  function updateAll() {
    const { spent, fees, balance } = calcTotals();
    document.getElementById('card-balance').textContent = fmt(balance);
    document.getElementById('card-holder').textContent = (state.studentName.trim() || 'УЧЕНЬ 8 КЛАСУ').toUpperCase();

    ['mobile', 'util', 'p2p'].forEach((k) => {
      const done = Boolean(state.doneOps[k]);
      document.getElementById(`op-card-${k}`).classList.toggle('is-done', done);
      document.getElementById(`st-${k}`).textContent = done ? '✓ Проведено' : 'Очікує';
      document.getElementById(`btn-pay-${k}`).disabled = done;
    });

    const tbody = document.getElementById('tx-tbody');
    if (state.transactions.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#5A6270;">Операції ще не проведено. Виконайте 3 платежі вище.</td></tr>';
    } else {
      tbody.innerHTML = state.transactions.map((t, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${t.title}</td>
          <td>${fmt(t.amount)}</td>
          <td>${fmt(t.fee)}</td>
          <td><strong>−${fmt(t.total)}</strong></td>
          <td>${fmt(t.balanceAfter)}</td>
        </tr>
      `).join('');
    }

    const checks = {
      student: Boolean(state.studentName.trim() && state.studentClass.trim()),
      op1: Boolean(state.doneOps.mobile),
      op2: Boolean(state.doneOps.util),
      op3: Boolean(state.doneOps.p2p),
      conclusion: Boolean(state.tariffMatch && state.conclusion.trim())
    };
    const doneCount = Object.values(checks).filter(Boolean).length;
    document.getElementById('steps-progress-text').textContent = `${doneCount} з 5 кроків виконано`;
    document.getElementById('steps-progress-fill').style.width = `${Math.round((doneCount / 5) * 100)}%`;
    document.querySelectorAll('.step-pill').forEach((p) => p.classList.toggle('is-done', Boolean(checks[p.dataset.step])));

    const opsDone = Object.values(state.doneOps).filter(Boolean).length;
    document.getElementById('rep-name').textContent = state.studentName.trim() || 'Не вказано';
    document.getElementById('rep-class').textContent = state.studentClass.trim() || '—';
    document.getElementById('rep-ops').textContent = `${opsDone} / 3`;
    document.getElementById('rep-spent').textContent = fmt(spent);
    document.getElementById('rep-fees').textContent = fmt(fees);
    document.getElementById('rep-balance').textContent = fmt(balance);
    document.getElementById('rep-tariff').textContent =
      state.tariffMatch === 'yes' ? 'Так, усі комісії відповідають договору (✓)' : state.tariffMatch === 'no' ? 'Виявлено розбіжність' : '—';
    document.getElementById('rep-conclusion').textContent = state.conclusion.trim() || '—';
    document.getElementById('rep-timestamp').textContent = `Дата формування: ${new Date().toLocaleString('uk-UA')}`;
  }

  function exportPng() {
    const { spent, fees, balance } = calcTotals();
    const opsDone = Object.values(state.doneOps).filter(Boolean).length;
    const w = 1120, h = 620;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3574B9'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#3574B9'; ctx.fillRect(15, 15, w - 30, 86);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 17px Nunito, Arial, sans-serif';
    ctx.fillText('ПРАКТИЧНА РОБОТА № 7 · 8 КЛАС · ФІНАНСОВА ГРАМОТНІСТЬ', 40, 44);
    ctx.font = 'bold 25px Nunito, Arial, sans-serif';
    ctx.fillText('Оплата з карткового рахунку та контроль залишку коштів', 40, 80);

    ctx.fillStyle = '#1E2028'; ctx.font = 'bold 19px Nunito, Arial, sans-serif';
    ctx.fillText(`Учень/учениця: ${state.studentName.trim() || 'Не вказано'}   |   Клас: ${state.studentClass.trim() || '—'}   |   Операцій: ${opsDone} / 3`, 40, 138);

    const kpis = [
      ['Початковий баланс', fmt(START_BALANCE)],
      ['Списано платежів', fmt(spent)],
      ['Сплачено комісій', fmt(fees)],
      ['Кінцевий залишок', fmt(balance)]
    ];
    kpis.forEach(([lbl, val], i) => {
      const x = 40 + i * 262;
      ctx.fillStyle = '#F4F8FC'; ctx.fillRect(x, 165, 250, 74);
      ctx.strokeStyle = '#D5E0EE'; ctx.strokeRect(x, 165, 250, 74);
      ctx.fillStyle = '#5A6270'; ctx.font = 'bold 13px Nunito, Arial, sans-serif'; ctx.fillText(lbl, x + 12, 190);
      ctx.fillStyle = '#2B4D8A'; ctx.font = 'bold 19px Nunito, Arial, sans-serif'; ctx.fillText(val, x + 12, 222);
    });

    // Список операцій
    let y = 272;
    ctx.fillStyle = '#2B4D8A'; ctx.font = 'bold 16px Nunito, Arial, sans-serif';
    ctx.fillText('Проведені операції (виписка):', 40, y);
    y += 26;
    ctx.fillStyle = '#1E2028'; ctx.font = '15px Nunito, Arial, sans-serif';
    if (state.transactions.length === 0) {
      ctx.fillText('Операції не проведено', 40, y);
      y += 24;
    } else {
      state.transactions.forEach((t, idx) => {
        ctx.fillText(`${idx + 1}. ${t.title} — сума ${fmt(t.amount)}, комісія ${fmt(t.fee)}, залишок ${fmt(t.balanceAfter)}`, 40, y);
        y += 24;
      });
    }

    y += 14;
    ctx.fillStyle = '#FAFBFD'; ctx.fillRect(40, y, w - 80, 150);
    ctx.strokeStyle = '#D5E0EE'; ctx.strokeRect(40, y, w - 80, 150);
    ctx.fillStyle = '#2B4D8A'; ctx.font = 'bold 16px Nunito, Arial, sans-serif'; ctx.fillText('Висновок:', 56, y + 28);
    ctx.fillStyle = '#1E2028'; ctx.font = '16px Georgia, serif';
    const words = (state.conclusion.trim() || '—').split(/\s+/);
    let line = '', ly = y + 56;
    words.forEach((word) => {
      if (ctx.measureText(line + word + ' ').width > w - 120) {
        ctx.fillText(line.trim(), 56, ly); line = word + ' '; ly += 23;
      } else line += word + ' ';
    });
    if (line.trim()) ctx.fillText(line.trim(), 56, ly);

    ctx.fillStyle = '#5A6270'; ctx.font = '13px Nunito, Arial, sans-serif';
    ctx.fillText(`Сформовано: ${new Date().toLocaleString('uk-UA')} · Практична робота № 7 (О. Пластун, с. 165)`, 40, h - 26);

    const safe = (state.studentName.trim() || 'Uchen').replace(/[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9_-]+/g, '_');
    const a = document.createElement('a');
    a.download = `PR7_CardPayments_${safe}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  }

  function fillDemo() {
    state = createInitialState();
    state.studentName = 'Поліщук Марія';
    state.studentClass = '8-А';
    performOp('mobile', 'Поповнення мобільного (+380 67 123 45 67)', 10, 0);
    performOp('util', 'Комунальна послуга (Електроенергія / Інтернет)', 350, 3);
    performOp('p2p', 'Переказ на картку (4149 •••• 3910)', 10, 2);
    state.tariffMatch = 'yes';
    state.conclusion = 'Я провела три навчальні безготівкові операції з карткового рахунку на загальну суму 370,00 грн, сплатила 5,00 грн комісій (повністю відповідає договору) та перевірила кінцевий залишок 2 125,00 грн. Регулярний контроль виписки захищає від помилкових або несанкціонованих списань.';
    saveState(); syncInputs(); updateAll();
  }

  function syncInputs() {
    document.getElementById('student-name').value = state.studentName;
    document.getElementById('student-class').value = state.studentClass;
    document.getElementById('conclusion-input').value = state.conclusion;
    document.querySelectorAll('input[name="tariff-match"]').forEach((r) => { r.checked = r.value === state.tariffMatch; });
  }

  document.getElementById('student-name').addEventListener('input', (e) => { state.studentName = e.target.value; saveState(); updateAll(); });
  document.getElementById('student-class').addEventListener('input', (e) => { state.studentClass = e.target.value; saveState(); updateAll(); });
  document.getElementById('conclusion-input').addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); updateAll(); });
  document.querySelectorAll('input[name="tariff-match"]').forEach((r) => r.addEventListener('change', (e) => { state.tariffMatch = e.target.value; saveState(); updateAll(); }));

  document.getElementById('btn-pay-mobile').addEventListener('click', () => {
    const phone = document.getElementById('in-mobile-phone').value.trim() || 'Мобільний';
    const amt = parseFloat(document.getElementById('in-mobile-sum').value) || 0;
    performOp('mobile', `Поповнення мобільного (${phone})`, amt, 0);
  });

  document.getElementById('btn-pay-util').addEventListener('click', () => {
    const name = document.getElementById('in-util-name').value.trim() || 'Комунальна послуга';
    const amt = parseFloat(document.getElementById('in-util-sum').value) || 0;
    performOp('util', `Комунальна послуга (${name})`, amt, 3);
  });

  document.getElementById('btn-pay-p2p').addEventListener('click', () => {
    const card = document.getElementById('in-p2p-card').value.trim() || 'Інша картка';
    const amt = parseFloat(document.getElementById('in-p2p-sum').value) || 0;
    const fee = Math.max(2, Math.round(amt * 0.005 * 100) / 100);
    performOp('p2p', `Переказ на картку (${card})`, amt, fee);
  });

  document.getElementById('btn-fill-demo').addEventListener('click', fillDemo);
  document.getElementById('btn-reset-all').addEventListener('click', () => {
    if (confirm('Скинути всі операції та очистити форму?')) { state = createInitialState(); saveState(); syncInputs(); updateAll(); }
  });
  document.getElementById('btn-generate-report').addEventListener('click', () => {
    updateAll();
    document.getElementById('report-preview').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.getElementById('btn-download-png').addEventListener('click', exportPng);
  document.getElementById('btn-print-pdf').addEventListener('click', () => { updateAll(); window.print(); });

  syncInputs(); updateAll();
})();
