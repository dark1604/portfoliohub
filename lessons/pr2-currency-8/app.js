(() => {
  'use strict';

  const STORAGE_KEY = 'pr2_currency_state_v1';

  function createEmptyRows() {
    return Array.from({ length: 14 }, (_, i) => ({
      date: `День ${i + 1}`,
      usdBuy: '',
      usdSell: '',
      eurBuy: '',
      eurSell: ''
    }));
  }

  function createInitialState() {
    return {
      studentName: '',
      studentClass: '',
      rows: createEmptyRows(),
      factors: '',
      profit: '',
      forecastDir: '',
      forecastReason: '',
      conclusion: ''
    };
  }

  let state = loadState();
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      return { ...createInitialState(), ...parsed, rows: parsed.rows?.length === 14 ? parsed.rows : createEmptyRows() };
    } catch { return createInitialState(); }
  }
  function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} }

  const els = {
    studentName: document.getElementById('student-name'),
    studentClass: document.getElementById('student-class'),
    tbody: document.getElementById('rates-tbody'),
    chartWrap: document.getElementById('svg-chart-wrap'),
    qFactors: document.getElementById('q-factors'),
    qProfit: document.getElementById('q-profit'),
    forecastRadios: document.querySelectorAll('input[name="forecast-dir"]'),
    qReason: document.getElementById('q-forecast-reason'),
    qConclusion: document.getElementById('q-conclusion')
  };

  function num(v) { const n = parseFloat(v); return Number.isFinite(n) && n > 0 ? n : null; }

  function renderTable() {
    els.tbody.innerHTML = '';
    state.rows.forEach((r, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${i + 1}</td>`;
      ['date', 'usdBuy', 'usdSell', 'eurBuy', 'eurSell'].forEach((field) => {
        const td = document.createElement('td');
        const inp = document.createElement('input');
        inp.type = field === 'date' ? 'text' : 'number';
        if (field !== 'date') { inp.step = '0.01'; inp.placeholder = '0.00'; }
        inp.value = r[field];
        inp.addEventListener('input', (e) => {
          state.rows[i][field] = e.target.value;
          saveState();
          updateMetrics();
        });
        td.appendChild(inp);
        tr.appendChild(td);
      });
      els.tbody.appendChild(tr);
    });
  }

  function calcStats() {
    const validUsd = state.rows.map((r, i) => ({ day: r.date || `День ${i + 1}`, buy: num(r.usdBuy), sell: num(r.usdSell) })).filter((x) => x.buy && x.sell);
    const validEur = state.rows.map((r, i) => ({ day: r.date || `День ${i + 1}`, buy: num(r.eurBuy), sell: num(r.eurSell) })).filter((x) => x.buy && x.sell);

    let usd = null;
    if (validUsd.length > 0) {
      const minSell = validUsd.reduce((a, b) => (b.sell < a.sell ? b : a));
      const maxBuy = validUsd.reduce((a, b) => (b.buy > a.buy ? b : a));
      const avgSell = validUsd.reduce((s, x) => s + x.sell, 0) / validUsd.length;
      const maxSell = Math.max(...validUsd.map((x) => x.sell));
      const spread = maxSell - minSell.sell;
      const profit1000 = (maxBuy.buy - minSell.sell) * 1000;
      usd = { minSell, maxBuy, avgSell, spread, profit1000, count: validUsd.length };
    }

    let eur = null;
    if (validEur.length > 0) {
      const minSell = validEur.reduce((a, b) => (b.sell < a.sell ? b : a));
      const maxBuy = validEur.reduce((a, b) => (b.buy > a.buy ? b : a));
      const avgSell = validEur.reduce((s, x) => s + x.sell, 0) / validEur.length;
      const maxSell = Math.max(...validEur.map((x) => x.sell));
      const spread = maxSell - minSell.sell;
      const profit1000 = (maxBuy.buy - minSell.sell) * 1000;
      eur = { minSell, maxBuy, avgSell, spread, profit1000, count: validEur.length };
    }

    return { validUsd, validEur, usd, eur, filledDays: Math.max(validUsd.length, validEur.length) };
  }

  function renderChart(stats) {
    if (stats.validUsd.length < 2 && stats.validEur.length < 2) {
      els.chartWrap.innerHTML = '<p class="empty-msg">Введіть дані хоча б за 2 дні, щоб побудувати графік динаміки.</p>';
      return;
    }
    const W = 760, H = 220, padL = 48, padR = 20, padT = 20, padB = 34;
    const allVals = [...stats.validUsd.map((x) => x.sell), ...stats.validEur.map((x) => x.sell)];
    const minV = Math.floor((Math.min(...allVals) - 0.3) * 10) / 10;
    const maxV = Math.ceil((Math.max(...allVals) + 0.3) * 10) / 10;
    const range = Math.max(0.5, maxV - minV);
    const n = Math.max(stats.validUsd.length, stats.validEur.length);

    const xOf = (idx) => padL + (idx / Math.max(1, n - 1)) * (W - padL - padR);
    const yOf = (v) => padT + (1 - (v - minV) / range) * (H - padT - padB);

    const usdPts = stats.validUsd.map((x, i) => `${xOf(i).toFixed(1)},${yOf(x.sell).toFixed(1)}`).join(' ');
    const eurPts = stats.validEur.map((x, i) => `${xOf(i).toFixed(1)},${yOf(x.sell).toFixed(1)}`).join(' ');

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const y = padT + t * (H - padT - padB);
      const val = (maxV - t * range).toFixed(2);
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#E2EAE0" stroke-dasharray="4 3"/>
              <text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="#5A6270">${val}</text>`;
    }).join('');

    const labels = (stats.validUsd.length >= stats.validEur.length ? stats.validUsd : stats.validEur)
      .map((x, i) => `<text x="${xOf(i)}" y="${H - 10}" text-anchor="middle" font-size="10" fill="#5A6270">${x.day.slice(0, 6)}</text>`)
      .join('');

    els.chartWrap.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:240px;">
        ${gridLines}
        ${stats.validUsd.length >= 2 ? `<polyline fill="none" stroke="#58AD3A" stroke-width="3" points="${usdPts}"/>` : ''}
        ${stats.validEur.length >= 2 ? `<polyline fill="none" stroke="#3574B9" stroke-width="3" points="${eurPts}"/>` : ''}
        ${stats.validUsd.map((x, i) => `<circle cx="${xOf(i)}" cy="${yOf(x.sell)}" r="4" fill="#58AD3A"/>`).join('')}
        ${stats.validEur.map((x, i) => `<circle cx="${xOf(i)}" cy="${yOf(x.sell)}" r="4" fill="#3574B9"/>`).join('')}
        ${labels}
      </svg>`;
  }

  function forecastLabel(v) {
    return v === 'up' ? '📈 Подорожчають' : v === 'down' ? '📉 Подешевшають' : v === 'stable' ? '➡️ Стабільні' : 'Не обрано';
  }

  function updateMetrics() {
    const s = calcStats();

    document.getElementById('kpi-usd-buy').textContent = s.usd ? `${s.usd.minSell.sell.toFixed(2)} грн` : '—';
    document.getElementById('kpi-usd-buy-day').textContent = s.usd ? `Дата: ${s.usd.minSell.day}` : 'Очікує даних';
    document.getElementById('kpi-usd-sell').textContent = s.usd ? `${s.usd.maxBuy.buy.toFixed(2)} грн` : '—';
    document.getElementById('kpi-usd-sell-day').textContent = s.usd ? `Дата: ${s.usd.maxBuy.day}` : 'Очікує даних';
    document.getElementById('kpi-usd-avg').textContent = s.usd ? `${s.usd.avgSell.toFixed(2)} / ±${s.usd.spread.toFixed(2)}` : '—';
    document.getElementById('kpi-usd-spread').textContent = s.usd ? `Прибуток на 1000 $: ${Math.round(s.usd.profit1000)} грн` : 'Прибуток на 1000 $: —';
    document.getElementById('kpi-eur-avg').textContent = s.eur ? `${s.eur.avgSell.toFixed(2)} / ±${s.eur.spread.toFixed(2)}` : '—';
    document.getElementById('kpi-eur-spread').textContent = s.eur ? `Прибуток на 1000 €: ${Math.round(s.eur.profit1000)} грн` : 'Прибуток на 1000 €: —';

    renderChart(s);

    const checks = {
      student: Boolean(state.studentName.trim() && state.studentClass.trim()),
      table: s.filledDays >= 7,
      analysis: Boolean(state.factors.trim() && state.profit.trim()),
      forecast: Boolean(state.forecastDir && state.conclusion.trim()),
      report: false
    };
    checks.report = checks.student && checks.table && checks.analysis && checks.forecast;
    const done = Object.values(checks).filter(Boolean).length;
    document.getElementById('steps-progress-text').textContent = `${done} з 5 кроків виконано`;
    document.getElementById('steps-progress-fill').style.width = `${Math.round((done / 5) * 100)}%`;
    document.querySelectorAll('.step-pill').forEach((p) => p.classList.toggle('is-done', Boolean(checks[p.dataset.step])));

    // Report
    document.getElementById('rep-name').textContent = state.studentName.trim() || 'Не вказано';
    document.getElementById('rep-class').textContent = state.studentClass.trim() || '—';
    document.getElementById('rep-days').textContent = String(s.filledDays);
    document.getElementById('rep-usd-avg').textContent = s.usd ? `${s.usd.avgSell.toFixed(2)} грн` : '—';
    document.getElementById('rep-usd-mm').textContent = s.usd ? `${s.usd.minSell.sell.toFixed(2)} / ${s.usd.maxBuy.buy.toFixed(2)}` : '—';
    document.getElementById('rep-eur-avg').textContent = s.eur ? `${s.eur.avgSell.toFixed(2)} грн` : '—';
    document.getElementById('rep-forecast').textContent = forecastLabel(state.forecastDir);
    document.getElementById('rep-factors').textContent = state.factors.trim() || '—';
    document.getElementById('rep-profit').textContent = state.profit.trim() || '—';
    document.getElementById('rep-reason').textContent = state.forecastReason.trim() || '—';
    document.getElementById('rep-conclusion').textContent = state.conclusion.trim() || '—';
    document.getElementById('rep-timestamp').textContent = `Дата формування: ${new Date().toLocaleString('uk-UA')}`;
  }

  function exportPng() {
    const s = calcStats();
    const w = 1150, h = 720;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#58AD3A'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#58AD3A'; ctx.fillRect(15, 15, w - 30, 86);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 17px Nunito, Arial, sans-serif';
    ctx.fillText('ПРАКТИЧНА РОБОТА № 2 · 8 КЛАС · ФІНАНСОВА ГРАМОТНІСТЬ', 40, 44);
    ctx.font = 'bold 26px Nunito, Arial, sans-serif';
    ctx.fillText('Прогнозування курсу валют (USD / EUR за 14 днів)', 40, 80);

    ctx.fillStyle = '#1E2028'; ctx.font = 'bold 19px Nunito, Arial, sans-serif';
    ctx.fillText(`Учень/учениця: ${state.studentName.trim() || 'Не вказано'}   |   Клас: ${state.studentClass.trim() || '—'}   |   Днів у таблиці: ${s.filledDays}`, 40, 138);

    const kpis = [
      ['USD Середній', s.usd ? `${s.usd.avgSell.toFixed(2)} грн` : '—'],
      ['USD MIN / MAX', s.usd ? `${s.usd.minSell.sell.toFixed(2)} / ${s.usd.maxBuy.buy.toFixed(2)}` : '—'],
      ['EUR Середній', s.eur ? `${s.eur.avgSell.toFixed(2)} грн` : '—'],
      ['Прогноз на завтра', forecastLabel(state.forecastDir)]
    ];
    kpis.forEach(([lbl, val], i) => {
      const x = 40 + i * 268;
      ctx.fillStyle = '#F6F9F4'; ctx.fillRect(x, 160, 254, 72);
      ctx.strokeStyle = '#DCE5D8'; ctx.strokeRect(x, 160, 254, 72);
      ctx.fillStyle = '#5A6270'; ctx.font = 'bold 14px Nunito, Arial, sans-serif'; ctx.fillText(lbl, x + 12, 184);
      ctx.fillStyle = '#1E2028'; ctx.font = 'bold 19px Nunito, Arial, sans-serif'; ctx.fillText(val, x + 12, 214);
    });

    const blocks = [
      ['Фактори валютного ринку:', state.factors.trim() || '—'],
      ['Найвигідніші дні та заробіток:', state.profit.trim() || '—'],
      ['Обґрунтування прогнозу:', state.forecastReason.trim() || '—'],
      ['Висновок:', state.conclusion.trim() || '—']
    ];
    let y = 260;
    blocks.forEach(([title, text]) => {
      ctx.fillStyle = '#FAFBF9'; ctx.fillRect(40, y, w - 80, 92);
      ctx.strokeStyle = '#DCE5D8'; ctx.strokeRect(40, y, w - 80, 92);
      ctx.fillStyle = '#3E7E3E'; ctx.font = 'bold 15px Nunito, Arial, sans-serif'; ctx.fillText(title, 54, y + 24);
      ctx.fillStyle = '#1E2028'; ctx.font = '15px Georgia, serif';
      const words = text.split(/\s+/); let line = '', ly = y + 48, lines = 0;
      for (const word of words) {
        if (ctx.measureText(line + word + ' ').width > w - 120) {
          ctx.fillText(line.trim(), 54, ly); line = word + ' '; ly += 20; lines++;
          if (lines >= 2) break;
        } else line += word + ' ';
      }
      if (lines < 2 && line.trim()) ctx.fillText(line.trim(), 54, ly);
      y += 104;
    });

    ctx.fillStyle = '#5A6270'; ctx.font = '13px Nunito, Arial, sans-serif';
    ctx.fillText(`Сформовано: ${new Date().toLocaleString('uk-UA')} · Практична робота № 2 (О. Пластун, с. 60)`, 40, h - 26);

    const safe = (state.studentName.trim() || 'Uchen').replace(/[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9_-]+/g, '_');
    const a = document.createElement('a');
    a.download = `PR2_Currency_${safe}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  }

  function fillDemo() {
    if (!state.studentName.trim()) state.studentName = 'Бондаренко Ірина';
    if (!state.studentClass.trim()) state.studentClass = '8-Б';
    const sample = [
      ['01.11', 41.20, 41.28, 44.60, 44.72], ['02.11', 41.25, 41.32, 44.68, 44.80],
      ['03.11', 41.18, 41.25, 44.55, 44.66], ['04.11', 41.15, 41.22, 44.50, 44.62],
      ['05.11', 41.22, 41.30, 44.62, 44.75], ['06.11', 41.30, 41.38, 44.75, 44.88],
      ['07.11', 41.35, 41.43, 44.82, 44.95], ['08.11', 41.42, 41.50, 44.90, 45.02],
      ['09.11', 41.48, 41.56, 44.98, 45.10], ['10.11', 41.40, 41.48, 44.85, 44.97],
      ['11.11', 41.45, 41.53, 44.92, 45.05], ['12.11', 41.52, 41.60, 45.05, 45.18],
      ['13.11', 41.58, 41.66, 45.12, 45.24], ['14.11', 41.62, 41.70, 45.18, 45.30]
    ];
    state.rows = sample.map(([date, ub, us, eb, es]) => ({
      date, usdBuy: String(ub), usdSell: String(us), eurBuy: String(eb), eurSell: String(es)
    }));
    state.factors = 'Курс валют зростає, коли попит на валюту перевищує її пропозицію. На ринок впливають валютні інтервенції НБУ, обсяги експорту й імпорту, інфляція та очікування бізнесу.';
    state.profit = 'Найвигідніше було купити USD 04.11 за 41,22 грн і продати 14.11 за 41,62 грн. На 1 000 USD це дало б 400 грн чистого прибутку.';
    state.forecastDir = 'up';
    state.forecastReason = 'Останні 4 дні спостерігається стабільний висхідний тренд обох валют, тому ймовірне незначне подорожчання на 0,05–0,10 грн.';
    state.conclusion = 'За результатами аналізу 14-денної динаміки міжбанку я навчилася визначати мінімальний і максимальний курси, оцінювати спред-прибуток та обґрунтовувати короткостроковий прогноз.';
    saveState(); syncInputs(); renderTable(); updateMetrics();
  }

  function syncInputs() {
    els.studentName.value = state.studentName;
    els.studentClass.value = state.studentClass;
    els.qFactors.value = state.factors;
    els.qProfit.value = state.profit;
    els.forecastRadios.forEach((r) => { r.checked = r.value === state.forecastDir; });
    els.qReason.value = state.forecastReason;
    els.qConclusion.value = state.conclusion;
  }

  els.studentName.addEventListener('input', (e) => { state.studentName = e.target.value; saveState(); updateMetrics(); });
  els.studentClass.addEventListener('input', (e) => { state.studentClass = e.target.value; saveState(); updateMetrics(); });
  els.qFactors.addEventListener('input', (e) => { state.factors = e.target.value; saveState(); updateMetrics(); });
  els.qProfit.addEventListener('input', (e) => { state.profit = e.target.value; saveState(); updateMetrics(); });
  els.forecastRadios.forEach((r) => r.addEventListener('change', (e) => { state.forecastDir = e.target.value; saveState(); updateMetrics(); }));
  els.qReason.addEventListener('input', (e) => { state.forecastReason = e.target.value; saveState(); updateMetrics(); });
  els.qConclusion.addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); updateMetrics(); });

  document.getElementById('btn-fill-demo').addEventListener('click', fillDemo);
  document.getElementById('btn-reset-all').addEventListener('click', () => {
    if (confirm('Очистити всі дані?')) { state = createInitialState(); saveState(); syncInputs(); renderTable(); updateMetrics(); }
  });
  document.getElementById('btn-generate-report').addEventListener('click', () => {
    updateMetrics();
    document.getElementById('report-preview').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.getElementById('btn-download-png').addEventListener('click', exportPng);
  document.getElementById('btn-print-pdf').addEventListener('click', () => { updateMetrics(); window.print(); });

  syncInputs(); renderTable(); updateMetrics();
})();
