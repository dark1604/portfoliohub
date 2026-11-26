(() => {
  'use strict';

  const STORAGE_KEY = 'pr3_budget_state_v1';

  const DEFAULT_DATA = {
    family: {
      title: 'Складання сімейного бюджету',
      incomes: [
        { label: 'Заробітна плата', amount: '', custom: false },
        { label: 'Пенсія', amount: '', custom: false },
        { label: 'Стипендія', amount: '', custom: false },
        { label: 'Соціальні виплати, допомога', amount: '', custom: false },
        { label: 'Власний бізнес', amount: '', custom: false },
        { label: 'Депозити', amount: '', custom: false },
        { label: 'Кредит', amount: '', custom: false },
        { label: 'Гонорар', amount: '', custom: false },
        { label: 'Цінні папери', amount: '', custom: false },
        { label: 'Страхові виплати', amount: '', custom: false },
        { label: 'Інші доходи', amount: '', custom: false }
      ],
      expenses: [
        { label: 'Комунальні послуги', amount: '', custom: false },
        { label: 'Харчування', amount: '', custom: false },
        { label: 'Одяг, взуття', amount: '', custom: false },
        { label: 'Заправка, ремонт автомобіля', amount: '', custom: false },
        { label: 'Оренда', amount: '', custom: false },
        { label: 'Погашення кредиту', amount: '', custom: false },
        { label: 'Мобільний зв’язок', amount: '', custom: false },
        { label: 'Ліки та лікування', amount: '', custom: false },
        { label: 'Проїзд у громадському транспорті', amount: '', custom: false },
        { label: 'Засоби особистої гігієни', amount: '', custom: false },
        { label: 'Інші витрати', amount: '', custom: false }
      ]
    },
    personal: {
      title: 'Складання особистого бюджету',
      incomes: [
        { label: 'Кошти, отримані від батьків чи інших родичів або опікунів', amount: '', custom: false },
        { label: 'Соціальні виплати', amount: '', custom: false },
        { label: 'Інші доходи', amount: '', custom: false }
      ],
      expenses: [
        { label: 'Витрати, пов’язані з навчанням (канцелярські товари тощо)', amount: '', custom: false },
        { label: 'Солодощі', amount: '', custom: false },
        { label: 'Інші витрати', amount: '', custom: false }
      ]
    }
  };

  function cloneDefaults(mode) {
    return {
      incomes: DEFAULT_DATA[mode].incomes.map((item) => ({ ...item })),
      expenses: DEFAULT_DATA[mode].expenses.map((item) => ({ ...item }))
    };
  }

  function createInitialState() {
    return {
      mode: 'family',
      studentName: '',
      studentClass: '',
      budgetMonth: 'Листопад 2026',
      tables: {
        family: cloneDefaults('family'),
        personal: cloneDefaults('personal')
      },
      analysis: {
        selectedType: '',
        optimization: '',
        savingsAmount: '',
        conclusion: ''
      }
    };
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      const base = createInitialState();
      return {
        ...base,
        ...parsed,
        tables: {
          family: parsed.tables?.family || base.tables.family,
          personal: parsed.tables?.personal || base.tables.personal
        },
        analysis: {
          ...base.analysis,
          ...(parsed.analysis || {})
        }
      };
    } catch {
      return createInitialState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  function formatMoney(num) {
    const val = Math.round(Number(num) || 0);
    return val.toLocaleString('uk-UA') + ' грн';
  }

  function parseAmount(val) {
    const n = parseFloat(val);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function getActiveTable() {
    return state.tables[state.mode];
  }

  function computeMetrics() {
    const tbl = getActiveTable();
    const totalIncome = tbl.incomes.reduce((sum, r) => sum + parseAmount(r.amount), 0);
    const totalExpense = tbl.expenses.reduce((sum, r) => sum + parseAmount(r.amount), 0);
    const incomeCount = tbl.incomes.filter((r) => parseAmount(r.amount) > 0).length;
    const expenseCount = tbl.expenses.filter((r) => parseAmount(r.amount) > 0).length;
    const balance = totalIncome - totalExpense;

    let actualType = 'none';
    if (totalIncome > 0 || totalExpense > 0) {
      if (balance > 0) actualType = 'surplus';
      else if (balance < 0) actualType = 'deficit';
      else actualType = 'balanced';
    }

    const savingsRate = totalIncome > 0 ? Math.round((balance / totalIncome) * 100) : 0;

    return {
      totalIncome,
      totalExpense,
      incomeCount,
      expenseCount,
      balance,
      actualType,
      savingsRate
    };
  }

  // DOM elements
  const els = {
    studentName: document.getElementById('student-name'),
    studentClass: document.getElementById('student-class'),
    budgetMonth: document.getElementById('budget-month'),
    modeBtns: document.querySelectorAll('.mode-btn'),
    tableSectionTitle: document.getElementById('table-section-title'),
    incomeTbody: document.getElementById('income-tbody'),
    expenseTbody: document.getElementById('expense-tbody'),
    incomeTotalCell: document.getElementById('income-total-cell'),
    expenseTotalCell: document.getElementById('expense-total-cell'),
    tableIncomeSum: document.getElementById('table-income-sum'),
    tableExpenseSum: document.getElementById('table-expense-sum'),
    kpiTotalIncome: document.getElementById('kpi-total-income'),
    kpiIncomeCount: document.getElementById('kpi-income-count'),
    kpiTotalExpense: document.getElementById('kpi-total-expense'),
    kpiExpenseCount: document.getElementById('kpi-expense-count'),
    kpiBalanceCard: document.getElementById('kpi-balance-card'),
    kpiBalance: document.getElementById('kpi-balance'),
    kpiStatusBadge: document.getElementById('kpi-status-badge'),
    kpiSavingsRate: document.getElementById('kpi-savings-rate'),
    expenseBars: document.getElementById('expense-bars'),
    ruleActualText: document.getElementById('rule-actual-text'),
    typeRadios: document.querySelectorAll('input[name="student-budget-type"]'),
    typeFeedback: document.getElementById('type-feedback'),
    optimizationInput: document.getElementById('optimization-input'),
    savingsAmountInput: document.getElementById('savings-amount-input'),
    savingsYearlyValue: document.getElementById('savings-yearly-value'),
    conclusionInput: document.getElementById('conclusion-input'),
    stepsProgressText: document.getElementById('steps-progress-text'),
    stepsProgressFill: document.getElementById('steps-progress-fill'),
    stepPills: document.querySelectorAll('.step-pill'),
    // Report preview
    repTitle: document.getElementById('rep-title'),
    repStudentName: document.getElementById('rep-student-name'),
    repStudentClass: document.getElementById('rep-student-class'),
    repMonth: document.getElementById('rep-month'),
    repIncome: document.getElementById('rep-income'),
    repExpense: document.getElementById('rep-expense'),
    repBalance: document.getElementById('rep-balance'),
    repType: document.getElementById('rep-type'),
    repSavings: document.getElementById('rep-savings'),
    repIncomeList: document.getElementById('rep-income-list'),
    repExpenseList: document.getElementById('rep-expense-list'),
    repOptimization: document.getElementById('rep-optimization'),
    repConclusion: document.getElementById('rep-conclusion'),
    repTimestamp: document.getElementById('rep-timestamp')
  };

  function renderTables() {
    const tbl = getActiveTable();
    els.tableSectionTitle.textContent =
      state.mode === 'family'
        ? 'Хід роботи: Таблиця сімейного бюджету (Кроки 1–3)'
        : 'Хід роботи: Таблиця особистого бюджету (Кроки 1–3)';

    renderRows(els.incomeTbody, tbl.incomes, 'incomes');
    renderRows(els.expenseTbody, tbl.expenses, 'expenses');
  }

  function renderRows(tbody, rows, listKey) {
    tbody.innerHTML = '';
    rows.forEach((row, idx) => {
      const tr = document.createElement('tr');

      const tdLabel = document.createElement('td');
      if (row.custom) {
        const wrap = document.createElement('div');
        wrap.className = 'row-label-cell';

        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'label-input';
        inp.value = row.label;
        inp.placeholder = listKey === 'incomes' ? 'Назва доходу...' : 'Назва витрати...';
        inp.addEventListener('input', (e) => {
          state.tables[state.mode][listKey][idx].label = e.target.value;
          saveState();
          updateReportPreview();
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'remove-row-btn no-print';
        delBtn.textContent = '✕';
        delBtn.title = 'Видалити рядок';
        delBtn.addEventListener('click', () => {
          state.tables[state.mode][listKey].splice(idx, 1);
          saveState();
          renderTables();
          updateAllMetrics();
        });

        wrap.appendChild(inp);
        wrap.appendChild(delBtn);
        tdLabel.appendChild(wrap);
      } else {
        tdLabel.textContent = row.label;
      }

      const tdAmount = document.createElement('td');
      tdAmount.className = 'col-amount';
      const amountInp = document.createElement('input');
      amountInp.type = 'number';
      amountInp.min = '0';
      amountInp.step = '10';
      amountInp.placeholder = '0';
      amountInp.className = 'amount-input';
      amountInp.value = row.amount;
      amountInp.setAttribute('aria-label', `${row.label}, сума в грн`);
      amountInp.addEventListener('input', (e) => {
        state.tables[state.mode][listKey][idx].amount = e.target.value;
        saveState();
        updateAllMetrics();
      });

      tdAmount.appendChild(amountInp);
      tr.appendChild(tdLabel);
      tr.appendChild(tdAmount);
      tbody.appendChild(tr);
    });
  }

  function updateAllMetrics() {
    const m = computeMetrics();

    els.incomeTotalCell.textContent = formatMoney(m.totalIncome);
    els.expenseTotalCell.textContent = formatMoney(m.totalExpense);
    els.tableIncomeSum.textContent = formatMoney(m.totalIncome);
    els.tableExpenseSum.textContent = formatMoney(m.totalExpense);

    els.kpiTotalIncome.textContent = formatMoney(m.totalIncome);
    els.kpiIncomeCount.textContent = `${m.incomeCount} заповнених джерел`;
    els.kpiTotalExpense.textContent = formatMoney(m.totalExpense);
    els.kpiExpenseCount.textContent = `${m.expenseCount} заповнених категорій`;

    els.kpiBalance.textContent = (m.balance > 0 ? '+' : '') + formatMoney(m.balance);
    els.kpiBalanceCard.classList.remove('is-surplus', 'is-deficit', 'is-balanced');

    if (m.actualType === 'surplus') {
      els.kpiBalanceCard.classList.add('is-surplus');
      els.kpiStatusBadge.textContent = 'Профіцитний (є залишок)';
    } else if (m.actualType === 'deficit') {
      els.kpiBalanceCard.classList.add('is-deficit');
      els.kpiStatusBadge.textContent = 'Дефіцитний (витрати більші)';
    } else if (m.actualType === 'balanced') {
      els.kpiBalanceCard.classList.add('is-balanced');
      els.kpiStatusBadge.textContent = 'Збалансований (0 грн)';
    } else {
      els.kpiStatusBadge.textContent = 'Заповніть таблицю';
    }

    els.kpiSavingsRate.textContent = `${m.savingsRate} %`;
    els.ruleActualText.textContent =
      m.totalIncome > 0 ? `${m.savingsRate} % (${formatMoney(Math.max(0, m.balance))})` : '—';

    renderChart(m.totalExpense);
    updateTypeFeedback(m);
    updateProgressTracker(m);
    updateReportPreview(m);
  }

  function renderChart(totalExpense) {
    const tbl = getActiveTable();
    const activeExpenses = tbl.expenses
      .map((r) => ({ label: r.label || 'Без назви', amount: parseAmount(r.amount) }))
      .filter((r) => r.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    if (activeExpenses.length === 0 || totalExpense <= 0) {
      els.expenseBars.innerHTML =
        '<p class="empty-chart-msg">Введіть витрати у таблицю, щоб побачити діаграму за категоріями.</p>';
      return;
    }

    els.expenseBars.innerHTML = '';
    activeExpenses.slice(0, 7).forEach((item) => {
      const pct = Math.round((item.amount / totalExpense) * 100);
      const row = document.createElement('div');
      row.className = 'bar-row';
      row.innerHTML = `
        <div class="bar-meta">
          <span>${escapeHtml(item.label)}</span>
          <span>${formatMoney(item.amount)} (${pct}%)</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width: ${pct}%"></div>
        </div>
      `;
      els.expenseBars.appendChild(row);
    });
  }

  function updateTypeFeedback(metrics) {
    const selected = state.analysis.selectedType;
    if (!selected || metrics.actualType === 'none') {
      els.typeFeedback.hidden = true;
      return;
    }

    els.typeFeedback.hidden = false;
    els.typeFeedback.classList.remove('is-ok', 'is-warn');

    if (selected === metrics.actualType) {
      els.typeFeedback.classList.add('is-ok');
      els.typeFeedback.textContent = '✓ Правильно! Тип бюджету визначено точно відповідно до ваших розрахунків.';
    } else {
      const map = {
        surplus: 'профіцитний (доходи > витрат)',
        balanced: 'збалансований (доходи = витратам)',
        deficit: 'дефіцитний (витрати > доходів)'
      };
      els.typeFeedback.classList.add('is-warn');
      els.typeFeedback.textContent = `Зверніть увагу: за вашою таблицею бюджет зараз ${map[metrics.actualType]}.`;
    }
  }

  function updateProgressTracker(metrics) {
    const checks = {
      student: Boolean(state.studentName.trim() && state.studentClass.trim()),
      income: metrics.incomeCount > 0,
      expense: metrics.expenseCount > 0,
      analysis: Boolean(
        state.analysis.selectedType &&
          state.analysis.optimization.trim() &&
          state.analysis.conclusion.trim()
      ),
      report: false
    };
    checks.report = checks.student && checks.income && checks.expense && checks.analysis;

    const doneCount = Object.values(checks).filter(Boolean).length;
    const pct = Math.round((doneCount / 5) * 100);

    els.stepsProgressText.textContent = `${doneCount} з 5 кроків виконано`;
    els.stepsProgressFill.style.width = `${pct}%`;

    els.stepPills.forEach((pill) => {
      const key = pill.dataset.step;
      pill.classList.toggle('is-done', Boolean(checks[key]));
    });
  }

  function getTypeLabel(type) {
    if (type === 'surplus') return 'Профіцитний';
    if (type === 'balanced') return 'Збалансований';
    if (type === 'deficit') return 'Дефіцитний';
    return 'Не визначено';
  }

  function updateReportPreview(metrics = computeMetrics()) {
    const tbl = getActiveTable();
    els.repTitle.textContent = `Звіт: ${DEFAULT_DATA[state.mode].title}`;
    els.repStudentName.textContent = state.studentName.trim() || 'Не вказано';
    els.repStudentClass.textContent = state.studentClass.trim() || '—';
    els.repMonth.textContent = state.budgetMonth.trim() || '—';

    els.repIncome.textContent = formatMoney(metrics.totalIncome);
    els.repExpense.textContent = formatMoney(metrics.totalExpense);
    els.repBalance.textContent = (metrics.balance > 0 ? '+' : '') + formatMoney(metrics.balance);
    els.repType.textContent = getTypeLabel(state.analysis.selectedType || metrics.actualType);

    const sav = parseAmount(state.analysis.savingsAmount);
    els.repSavings.textContent = `${formatMoney(sav)}/міс`;

    renderReportList(els.repIncomeList, tbl.incomes);
    renderReportList(els.repExpenseList, tbl.expenses);

    els.repOptimization.textContent = state.analysis.optimization.trim() || '—';
    els.repConclusion.textContent = state.analysis.conclusion.trim() || '—';

    const now = new Date();
    els.repTimestamp.textContent = `Дата формування: ${now.toLocaleDateString('uk-UA')} ${now.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit'
    })}`;
  }

  function renderReportList(ul, items) {
    const filled = items.filter((r) => parseAmount(r.amount) > 0);
    if (filled.length === 0) {
      ul.innerHTML = '<li class="rep-empty">Дані ще не введені</li>';
      return;
    }
    ul.innerHTML = '';
    filled.forEach((item) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${escapeHtml(item.label || 'Інше')}</span><strong>${formatMoney(item.amount)}</strong>`;
      ul.appendChild(li);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Генерація чіткого PNG-скріншота звіту через Canvas (працює повністю офлайн)
  function exportReportToPng() {
    const m = computeMetrics();
    const tbl = getActiveTable();
    const filledIncomes = tbl.incomes.filter((r) => parseAmount(r.amount) > 0);
    const filledExpenses = tbl.expenses.filter((r) => parseAmount(r.amount) > 0);

    const width = 1200;
    const maxListRows = Math.max(filledIncomes.length, filledExpenses.length, 1);
    const listHeight = maxListRows * 30 + 60;
    const height = Math.max(820, 440 + listHeight + 210);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Фон
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    // Рамка
    ctx.strokeStyle = '#58AD3A';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, width - 24, height - 24);

    // Зелена шапка
    ctx.fillStyle = '#58AD3A';
    ctx.fillRect(15, 15, width - 30, 88);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px Nunito, Arial, sans-serif';
    ctx.fillText('ПРАКТИЧНА РОБОТА № 3 · 8 КЛАС · ФІНАНСОВА ГРАМОТНІСТЬ', 42, 46);
    ctx.font = 'bold 28px Nunito, Arial, sans-serif';
    ctx.fillText(DEFAULT_DATA[state.mode].title, 42, 82);

    // Дані учня
    ctx.fillStyle = '#1E2028';
    ctx.font = 'bold 20px Nunito, Arial, sans-serif';
    const studentText = `Учень/учениця: ${state.studentName.trim() || 'Не вказано'}   |   Клас: ${
      state.studentClass.trim() || '—'
    }   |   Період: ${state.budgetMonth.trim() || '—'}`;
    ctx.fillText(studentText, 42, 142);

    // KPI смуга
    const kpis = [
      { label: 'Усього доходів', val: formatMoney(m.totalIncome), color: '#3E7E3E', bg: '#E9F4E3' },
      { label: 'Усього витрат', val: formatMoney(m.totalExpense), color: '#3574B9', bg: '#E6F0FA' },
      {
        label: 'Баланс',
        val: (m.balance > 0 ? '+' : '') + formatMoney(m.balance),
        color: m.balance < 0 ? '#D14343' : '#3E7E3E',
        bg: m.balance < 0 ? '#FDECEC' : '#E9F4E3'
      },
      {
        label: 'Тип бюджету',
        val: getTypeLabel(state.analysis.selectedType || m.actualType),
        color: '#1E2028',
        bg: '#F4F7F2'
      },
      {
        label: 'Заощадження',
        val: formatMoney(parseAmount(state.analysis.savingsAmount)) + '/міс',
        color: '#1F6E65',
        bg: '#E6F4F1'
      }
    ];

    const boxW = (width - 84 - 40) / 5;
    kpis.forEach((k, i) => {
      const x = 42 + i * (boxW + 10);
      const y = 165;
      ctx.fillStyle = k.bg;
      ctx.fillRect(x, y, boxW, 74);
      ctx.strokeStyle = '#DCE5D8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, boxW, 74);

      ctx.fillStyle = '#5A6270';
      ctx.font = 'bold 14px Nunito, Arial, sans-serif';
      ctx.fillText(k.label, x + 12, y + 26);

      ctx.fillStyle = k.color;
      ctx.font = 'bold 20px Nunito, Arial, sans-serif';
      ctx.fillText(k.val, x + 12, y + 56);
    });

    // Дві колонки таблиць
    const colW = (width - 104) / 2;
    const tableY = 265;

    function drawTableCol(title, items, x, accentColor) {
      ctx.fillStyle = accentColor;
      ctx.fillRect(x, tableY, colW, 38);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 18px Nunito, Arial, sans-serif';
      ctx.fillText(title, x + 14, tableY + 25);

      ctx.strokeStyle = '#DCE5D8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, tableY, colW, listHeight);

      if (items.length === 0) {
        ctx.fillStyle = '#5A6270';
        ctx.font = 'italic 16px Nunito, Arial, sans-serif';
        ctx.fillText('Дані не введені', x + 14, tableY + 70);
        return;
      }

      items.forEach((item, idx) => {
        const ry = tableY + 66 + idx * 30;
        ctx.fillStyle = '#1E2028';
        ctx.font = '16px Nunito, Arial, sans-serif';
        const label = item.label.length > 38 ? item.label.slice(0, 35) + '...' : item.label;
        ctx.fillText(label, x + 14, ry);

        ctx.font = 'bold 16px Nunito, Arial, sans-serif';
        const amt = formatMoney(item.amount);
        const tw = ctx.measureText(amt).width;
        ctx.fillText(amt, x + colW - tw - 14, ry);

        ctx.strokeStyle = '#EEF2EC';
        ctx.beginPath();
        ctx.moveTo(x + 10, ry + 8);
        ctx.lineTo(x + colW - 10, ry + 8);
        ctx.stroke();
      });
    }

    drawTableCol('Доходи', filledIncomes, 42, '#58AD3A');
    drawTableCol('Витрати', filledExpenses, 42 + colW + 20, '#3574B9');

    // Текстові блоки (Оптимізація та Висновок)
    let textY = tableY + listHeight + 28;
    ctx.fillStyle = '#FAFBF9';
    ctx.fillRect(42, textY, width - 84, 155);
    ctx.strokeStyle = '#DCE5D8';
    ctx.strokeRect(42, textY, width - 84, 155);

    ctx.fillStyle = '#3E7E3E';
    ctx.font = 'bold 16px Nunito, Arial, sans-serif';
    ctx.fillText('Шляхи зменшення витрат:', 58, textY + 28);
    ctx.fillStyle = '#1E2028';
    ctx.font = '16px Georgia, serif';
    wrapText(ctx, state.analysis.optimization.trim() || '—', 58, textY + 52, width - 116, 22, 2);

    ctx.fillStyle = '#3E7E3E';
    ctx.font = 'bold 16px Nunito, Arial, sans-serif';
    ctx.fillText('Висновок:', 58, textY + 104);
    ctx.fillStyle = '#1E2028';
    ctx.font = '16px Georgia, serif';
    wrapText(ctx, state.analysis.conclusion.trim() || '—', 58, textY + 128, width - 116, 22, 2);

    // Підпис
    ctx.fillStyle = '#5A6270';
    ctx.font = '14px Nunito, Arial, sans-serif';
    ctx.fillText(
      `Сформовано: ${new Date().toLocaleString('uk-UA')} · Інтерактивна практична робота № 3 (за підручником О. Пластун)`,
      42,
      height - 32
    );

    const safeName = (state.studentName.trim() || 'Uchen').replace(/[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9_-]+/g, '_');
    const link = document.createElement('a');
    link.download = `PR3_Budget_${safeName}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = text.split(/\s+/);
    let line = '';
    let lineCount = 0;
    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + ' ';
      if (ctx.measureText(testLine).width > maxWidth && i > 0) {
        ctx.fillText(line.trim(), x, y);
        line = words[i] + ' ';
        y += lineHeight;
        lineCount++;
        if (lineCount >= maxLines - 1) {
          const rest = [line.trim(), ...words.slice(i + 1)].join(' ');
          ctx.fillText(rest.length > 105 ? rest.slice(0, 102) + '...' : rest, x, y);
          return;
        }
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), x, y);
  }

  function fillDemoData() {
    state.mode = 'family';
    if (!state.studentName.trim()) state.studentName = 'Шевченко Софія';
    if (!state.studentClass.trim()) state.studentClass = '8-А';
    state.budgetMonth = 'Листопад 2026';

    state.tables.family = cloneDefaults('family');
    const incMap = {
      'Заробітна плата': 34000,
      'Пенсія': 4500,
      'Депозити': 1200,
      'Інші доходи': 1300
    };
    const expMap = {
      'Комунальні послуги': 4800,
      'Харчування': 12500,
      'Одяг, взуття': 3500,
      'Заправка, ремонт автомобіля': 3200,
      'Мобільний зв’язок': 750,
      'Ліки та лікування': 1200,
      'Проїзд у громадському транспорті': 900,
      'Засоби особистої гігієни': 1150,
      'Інші витрати': 2000
    };

    state.tables.family.incomes.forEach((r) => {
      if (incMap[r.label] !== undefined) r.amount = String(incMap[r.label]);
    });
    state.tables.family.expenses.forEach((r) => {
      if (expMap[r.label] !== undefined) r.amount = String(expMap[r.label]);
    });

    state.analysis.selectedType = 'surplus';
    state.analysis.optimization =
      'Можна зменшити витрати на комунальні послуги завдяки енергозаощадженню (LED-лампи, вимкнення приладів з розеток) та планувати покупки продуктів заздалегідь за списком.';
    state.analysis.savingsAmount = '11000';
    state.analysis.conclusion =
      'Сімейний бюджет є профіцитним: доходи (41 000 грн) перевищують витрати (30 000 грн) на 11 000 грн. Це становить близько 27 % доходу, що відповідає правилу 50/30/20 і дозволяє формувати фінансову подушку безпеки.';

    saveState();
    syncInputsFromState();
    renderTables();
    updateAllMetrics();
  }

  function syncInputsFromState() {
    els.studentName.value = state.studentName;
    els.studentClass.value = state.studentClass;
    els.budgetMonth.value = state.budgetMonth;

    els.modeBtns.forEach((btn) => {
      const active = btn.dataset.mode === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    els.typeRadios.forEach((r) => {
      r.checked = r.value === state.analysis.selectedType;
    });

    els.optimizationInput.value = state.analysis.optimization;
    els.savingsAmountInput.value = state.analysis.savingsAmount;
    els.savingsYearlyValue.textContent = formatMoney(parseAmount(state.analysis.savingsAmount) * 12);
    els.conclusionInput.value = state.analysis.conclusion;
  }

  function bindEvents() {
    els.studentName.addEventListener('input', (e) => {
      state.studentName = e.target.value;
      saveState();
      updateAllMetrics();
    });

    els.studentClass.addEventListener('input', (e) => {
      state.studentClass = e.target.value;
      saveState();
      updateAllMetrics();
    });

    els.budgetMonth.addEventListener('input', (e) => {
      state.budgetMonth = e.target.value;
      saveState();
      updateReportPreview();
    });

    els.modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.mode;
        saveState();
        syncInputsFromState();
        renderTables();
        updateAllMetrics();
      });
    });

    document.getElementById('add-income-row').addEventListener('click', () => {
      state.tables[state.mode].incomes.push({ label: '', amount: '', custom: true });
      saveState();
      renderTables();
    });

    document.getElementById('add-expense-row').addEventListener('click', () => {
      state.tables[state.mode].expenses.push({ label: '', amount: '', custom: true });
      saveState();
      renderTables();
    });

    els.typeRadios.forEach((radio) => {
      radio.addEventListener('change', (e) => {
        state.analysis.selectedType = e.target.value;
        saveState();
        updateAllMetrics();
      });
    });

    document.querySelectorAll('#optimization-chips .chip-btn').forEach((chip) => {
      chip.addEventListener('click', () => {
        const text = chip.dataset.text;
        const current = els.optimizationInput.value.trim();
        els.optimizationInput.value = current ? `${current}; ${text}` : text;
        state.analysis.optimization = els.optimizationInput.value;
        saveState();
        updateAllMetrics();
      });
    });

    els.optimizationInput.addEventListener('input', (e) => {
      state.analysis.optimization = e.target.value;
      saveState();
      updateAllMetrics();
    });

    els.savingsAmountInput.addEventListener('input', (e) => {
      state.analysis.savingsAmount = e.target.value;
      els.savingsYearlyValue.textContent = formatMoney(parseAmount(e.target.value) * 12);
      saveState();
      updateAllMetrics();
    });

    document.getElementById('btn-auto-savings').addEventListener('click', () => {
      const m = computeMetrics();
      const val = Math.max(0, Math.round(m.balance));
      state.analysis.savingsAmount = String(val);
      els.savingsAmountInput.value = String(val);
      els.savingsYearlyValue.textContent = formatMoney(val * 12);
      saveState();
      updateAllMetrics();
    });

    els.conclusionInput.addEventListener('input', (e) => {
      state.analysis.conclusion = e.target.value;
      saveState();
      updateAllMetrics();
    });

    document.getElementById('btn-fill-demo').addEventListener('click', fillDemoData);

    document.getElementById('btn-reset-all').addEventListener('click', () => {
      if (confirm('Очистити всі введені дані?')) {
        state = createInitialState();
        saveState();
        syncInputsFromState();
        renderTables();
        updateAllMetrics();
      }
    });

    document.getElementById('btn-generate-report').addEventListener('click', () => {
      updateReportPreview();
      document.getElementById('report-preview').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    document.getElementById('btn-download-png').addEventListener('click', exportReportToPng);

    document.getElementById('btn-print-pdf').addEventListener('click', () => {
      updateReportPreview();
      window.print();
    });
  }

  // Init
  syncInputsFromState();
  renderTables();
  bindEvents();
  updateAllMetrics();
})();
