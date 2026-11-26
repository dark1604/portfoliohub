(() => {
  'use strict';

  const STORAGE_KEY = 'pr1_banknote_state_v1';

  const FEATURES = [
    { key: 'watermark', label: '3. Водяні знаки (портрет + 500)' },
    { key: 'relief', label: '4. Рельєфні елементи (на дотик)' },
    { key: 'strip', label: '5. Захисна смужка (стрічка)' },
    { key: 'spark', label: '6. Оптично-змінний елемент SPARK' },
    { key: 'through', label: '7. Наскрізний елемент (500 на просвіт)' },
    { key: 'latent', label: '8. Латентне зображення (під кутом)' },
    { key: 'micro', label: '9. Мікротексти (через лупу)' }
  ];

  // 3 віртуальні купюри: №1 — справжня, №2 — фальшива, №3 — фальшива (дефектна)
  const NOTES = [
    {
      id: 0,
      name: 'Купюра № 1',
      serial: 'АБ 4829104',
      truth: 'genuine',
      findings: {
        normal: 'Папір щільний, хрусткий (бавовняний), чіткі кольори, рівний друк портрета Г. Сковороди.',
        watermark: '✅ На просвіт чітко видно багатотоновий водяний знак (портрет Г. Сковороди) та світлий номінал «500».',
        relief: '✅ На дотик відчувається виразний рельєф на портреті, написі «УКРАЇНА», номіналі «500» та елементі для людей із порушенням зору.',
        strip: '✅ У товщі паперу видно суцільну темно-полімерну захисну стрічку з прозорим написом «500 ГРН».',
        spark: '✅ При нахилі елемент SPARK плавно змінює колір із темно-зеленого на темно-синій із кінетичним ефектом.',
        through: '✅ На просвіт фрагменти з лицьового та зворотного боків бездоганно суміщаються у чітку цифру «500».',
        latent: '✅ Під гострим кутом до світла в орнаменті чітко проявляється прихована цифра «500».',
        micro: '✅ Через лупу чітко читаються повторювані мікротексти «500 ГРН» та «УКРАЇНА» без розмиття.'
      },
      visual: { wm: 'Портрет + 500 ✓', strip: 'is-solid', spark: 'shifted', through: '500 ✓', latent: '500 (видно)', micro: '500 ГРН · УКРАЇНА · 500 ГРН' }
    },
    {
      id: 1,
      name: 'Купюра № 2',
      serial: 'ВГ 7153029',
      truth: 'fake',
      findings: {
        normal: 'Папір здається занадто гладким, схожим на звичайний офісний, кольори трохи тьмяні.',
        watermark: '❌ На просвіт водяний знак відсутній — на його місці лише блідий сірий малюнок, надрукований фарбою зверху.',
        relief: '❌ Поверхня абсолютно гладка — рельєфного друку немає на жодному елементі.',
        strip: '❌ Замість суцільної стрічки в товщі паперу видно лише наклеєну пунктирну смужку зверху.',
        spark: '❌ При нахилі колір елемента НЕ змінюється — залишається однотонно сіро-зеленим.',
        through: '❌ На просвіт лінії цифри «500» зміщені й не збігаються між собою.',
        latent: '❌ Під гострим кутом жодного прихованого зображення не з’являється.',
        micro: '❌ Через лупу замість літер видно суцільну розмиту лінію (струменевий принтер).'
      },
      visual: { wm: 'Немає водяного знаку ✕', strip: 'is-broken', spark: 'flat', through: 'Зміщено ✕', latent: 'Немає ✕', micro: '■■■■■ розмито ■■■■■' }
    },
    {
      id: 2,
      name: 'Купюра № 3',
      serial: 'ЕЖ 9031482',
      truth: 'fake',
      findings: {
        normal: 'Якісна імітація на перший погляд, але потрібно ретельно перевірити всі захисні елементи.',
        watermark: '❌ Водяний знак розмитий, однотоновий, без плавних переходів світла й тіні.',
        relief: '❌ Рельєфність імітована тисненням, але на написі «УКРАЇНА» зовсім не відчувається.',
        strip: '⚠️ Стрічка є, але текст на ній не читається і край відшаровується.',
        spark: '❌ Елемент SPARK має блиск, але НЕ змінює колір при нахилі купюри.',
        through: '✅ Наскрізний елемент майже суміщається, але є невеликий зсув.',
        latent: '❌ Латентне зображення «500» відсутнє під будь-яким кутом.',
        micro: '❌ Через лупу мікротекст нечитабельний, літери зливаються у крапки.'
      },
      visual: { wm: 'Розмита пляма ✕', strip: 'is-broken', spark: 'flat', through: '500 (зсув)', latent: 'Немає ✕', micro: '··· нечитабельно ···' }
    }
  ];

  function createInitialState() {
    return {
      studentName: '',
      studentClass: '',
      activeNote: 0,
      activeTool: 'normal',
      inspectedNotes: [false, false, false],
      checks: [
        { watermark: '', relief: '', strip: '', spark: '', through: '', latent: '', micro: '' },
        { watermark: '', relief: '', strip: '', spark: '', through: '', latent: '', micro: '' },
        { watermark: '', relief: '', strip: '', spark: '', through: '', latent: '', micro: '' }
      ],
      verdicts: ['', '', ''],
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
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  const els = {
    studentName: document.getElementById('student-name'),
    studentClass: document.getElementById('student-class'),
    noteBtns: document.querySelectorAll('.mode-btn'),
    toolBtns: document.querySelectorAll('.tool-btn'),
    bnVisual: document.getElementById('banknote-visual'),
    bnSerial: document.getElementById('bn-serial'),
    bnWmLabel: document.getElementById('bn-wm-label'),
    bnStrip: document.getElementById('bn-strip'),
    bnSparkIcon: document.getElementById('bn-spark-icon'),
    bnThrough: document.getElementById('bn-through'),
    bnLatent: document.getElementById('bn-latent'),
    bnMicro: document.getElementById('bn-micro'),
    finding: document.getElementById('inspection-finding'),
    noteHeading: document.getElementById('current-note-heading'),
    featureChecks: document.getElementById('feature-checks'),
    verdictRadios: document.querySelectorAll('input[name="note-verdict"]'),
    summaryTbody: document.getElementById('summary-tbody'),
    verdictFeedback: document.getElementById('verdict-feedback'),
    conclusionInput: document.getElementById('conclusion-input'),
    stepsProgressText: document.getElementById('steps-progress-text'),
    stepsProgressFill: document.getElementById('steps-progress-fill'),
    stepPills: document.querySelectorAll('.step-pill'),
    repName: document.getElementById('rep-student-name'),
    repClass: document.getElementById('rep-student-class'),
    repScore: document.getElementById('rep-score'),
    repConclusion: document.getElementById('rep-conclusion'),
    repTimestamp: document.getElementById('rep-timestamp')
  };

  function renderLab() {
    const nIdx = state.activeNote;
    const note = NOTES[nIdx];
    const tool = state.activeTool;

    els.noteBtns.forEach((b) => b.classList.toggle('is-active', Number(b.dataset.note) === nIdx));
    els.toolBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.tool === tool));

    els.bnSerial.textContent = note.serial;
    els.bnVisual.classList.remove('mode-backlight', 'mode-tilt', 'mode-loupe');
    els.bnStrip.className = 'bn-strip';
    els.bnSparkIcon.className = 'bn-spark-icon';
    els.bnWmLabel.textContent = 'Світле купонне поле';
    els.bnThrough.textContent = 'Наскрізний: 500';
    els.bnLatent.textContent = 'Латентне поле';
    els.bnMicro.textContent = '500 ГРН · УКРАЇНА';

    if (tool === 'watermark' || tool === 'through') {
      els.bnVisual.classList.add('mode-backlight');
      els.bnWmLabel.textContent = note.visual.wm;
      els.bnThrough.textContent = note.visual.through;
    } else if (tool === 'strip') {
      els.bnVisual.classList.add('mode-backlight');
      els.bnStrip.classList.add(note.visual.strip);
    } else if (tool === 'spark' || tool === 'latent') {
      els.bnVisual.classList.add('mode-tilt');
      els.bnSparkIcon.classList.add(note.visual.spark);
      els.bnLatent.textContent = note.visual.latent;
    } else if (tool === 'micro') {
      els.bnVisual.classList.add('mode-loupe');
      els.bnMicro.textContent = note.visual.micro;
    }

    els.finding.innerHTML = `<strong>Результат огляду (${note.name}):</strong> ${note.findings[tool]}`;
    els.noteHeading.textContent = `Експертиза: ${note.name} (${note.serial})`;

    // Чекліст елементів для поточної купюри
    els.featureChecks.innerHTML = '';
    FEATURES.forEach((f) => {
      const row = document.createElement('div');
      row.className = 'feat-row';
      const val = state.checks[nIdx][f.key] || '';
      row.innerHTML = `<span>${f.label}</span>`;
      const sel = document.createElement('select');
      sel.innerHTML = `
        <option value="">— Оберіть —</option>
        <option value="ok">✅ Є (норма)</option>
        <option value="no">❌ Немає / дефект</option>
      `;
      sel.value = val;
      sel.addEventListener('change', (e) => {
        state.checks[nIdx][f.key] = e.target.value;
        saveState();
        renderSummary();
        updateAll();
      });
      row.appendChild(sel);
      els.featureChecks.appendChild(row);
    });

    els.verdictRadios.forEach((r) => {
      r.checked = r.value === state.verdicts[nIdx];
    });
  }

  function verdictText(v) {
    if (v === 'genuine') return '✅ Справжня';
    if (v === 'fake') return '❌ Фальшива';
    return '—';
  }

  function renderSummary() {
    els.summaryTbody.innerHTML = '';
    FEATURES.forEach((f) => {
      const tr = document.createElement('tr');
      const cells = [0, 1, 2].map((i) => {
        const v = state.checks[i][f.key];
        return v === 'ok' ? '✅ Є' : v === 'no' ? '❌ Немає' : '—';
      });
      tr.innerHTML = `<td>${f.label}</td><td>${cells[0]}</td><td>${cells[1]}</td><td>${cells[2]}</td>`;
      els.summaryTbody.appendChild(tr);
    });
    [0, 1, 2].forEach((i) => {
      document.getElementById(`sum-v-${i}`).textContent = verdictText(state.verdicts[i]);
    });
  }

  function calcCorrectCount() {
    return NOTES.reduce((acc, n, i) => acc + (state.verdicts[i] === n.truth ? 1 : 0), 0);
  }

  function updateAll() {
    const filledChecks = state.checks.reduce(
      (acc, c) => acc + Object.values(c).filter(Boolean).length,
      0
    );
    const allVerdicts = state.verdicts.every(Boolean);
    const checks = {
      student: Boolean(state.studentName.trim() && state.studentClass.trim()),
      inspect: state.inspectedNotes.filter(Boolean).length >= 2 || filledChecks >= 7,
      table: filledChecks >= 14,
      verdict: allVerdicts && Boolean(state.conclusion.trim()),
      report: false
    };
    checks.report = checks.student && checks.table && checks.verdict;

    const done = Object.values(checks).filter(Boolean).length;
    els.stepsProgressText.textContent = `${done} з 5 кроків виконано`;
    els.stepsProgressFill.style.width = `${Math.round((done / 5) * 100)}%`;
    els.stepPills.forEach((p) => p.classList.toggle('is-done', Boolean(checks[p.dataset.step])));

    // Report
    els.repName.textContent = state.studentName.trim() || 'Не вказано';
    els.repClass.textContent = state.studentClass.trim() || '—';
    [0, 1, 2].forEach((i) => {
      document.getElementById(`rep-n${i}`).textContent = verdictText(state.verdicts[i]);
    });
    els.repScore.textContent = `${calcCorrectCount()} / 3`;
    els.repConclusion.textContent = state.conclusion.trim() || '—';
    els.repTimestamp.textContent = `Дата формування: ${new Date().toLocaleString('uk-UA')}`;
  }

  function exportPng() {
    const w = 1100, h = 680;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#58AD3A'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#58AD3A'; ctx.fillRect(15, 15, w - 30, 86);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 17px Nunito, Arial, sans-serif';
    ctx.fillText('ПРАКТИЧНА РОБОТА № 1 · 8 КЛАС · ФІНАНСОВА ГРАМОТНІСТЬ', 40, 44);
    ctx.font = 'bold 26px Nunito, Arial, sans-serif';
    ctx.fillText('Визначення справжності гривневої купюри (500 грн)', 40, 80);

    ctx.fillStyle = '#1E2028';
    ctx.font = 'bold 19px Nunito, Arial, sans-serif';
    ctx.fillText(`Учень/учениця: ${state.studentName.trim() || 'Не вказано'}   |   Клас: ${state.studentClass.trim() || '—'}   |   Результат: ${calcCorrectCount()} / 3`, 40, 138);

    // Таблиця вердиктів
    const y0 = 165;
    NOTES.forEach((n, i) => {
      const x = 40 + i * 345;
      ctx.fillStyle = state.verdicts[i] === 'genuine' ? '#E9F4E3' : state.verdicts[i] === 'fake' ? '#FDECEC' : '#F4F7F2';
      ctx.fillRect(x, y0, 325, 86);
      ctx.strokeStyle = '#DCE5D8'; ctx.strokeRect(x, y0, 325, 86);
      ctx.fillStyle = '#5A6270'; ctx.font = 'bold 15px Nunito, Arial, sans-serif';
      ctx.fillText(`${n.name} (${n.serial})`, x + 14, y0 + 28);
      ctx.fillStyle = '#1E2028'; ctx.font = 'bold 22px Nunito, Arial, sans-serif';
      ctx.fillText(verdictText(state.verdicts[i]), x + 14, y0 + 64);
    });

    // Зведена таблиця ознак
    let ty = 285;
    ctx.fillStyle = '#3E7E3E'; ctx.font = 'bold 16px Nunito, Arial, sans-serif';
    ctx.fillText('Елемент захисту', 40, ty);
    ctx.fillText('Купюра № 1', 460, ty);
    ctx.fillText('Купюра № 2', 660, ty);
    ctx.fillText('Купюра № 3', 860, ty);
    ty += 10;
    ctx.strokeStyle = '#DCE5D8'; ctx.beginPath(); ctx.moveTo(40, ty); ctx.lineTo(w - 40, ty); ctx.stroke();

    FEATURES.forEach((f) => {
      ty += 26;
      ctx.fillStyle = '#1E2028'; ctx.font = '15px Nunito, Arial, sans-serif';
      ctx.fillText(f.label, 40, ty);
      [0, 1, 2].forEach((i) => {
        const v = state.checks[i][f.key];
        ctx.fillText(v === 'ok' ? 'Є (норма)' : v === 'no' ? 'Немає / дефект' : '—', 460 + i * 200, ty);
      });
    });

    // Висновок
    ty += 34;
    ctx.fillStyle = '#FAFBF9'; ctx.fillRect(40, ty, w - 80, 110);
    ctx.strokeStyle = '#DCE5D8'; ctx.strokeRect(40, ty, w - 80, 110);
    ctx.fillStyle = '#3E7E3E'; ctx.font = 'bold 16px Nunito, Arial, sans-serif';
    ctx.fillText('Висновок:', 56, ty + 26);
    ctx.fillStyle = '#1E2028'; ctx.font = '15px Georgia, serif';
    const text = state.conclusion.trim() || '—';
    const words = text.split(/\s+/);
    let line = '', ly = ty + 52;
    words.forEach((word) => {
      if (ctx.measureText(line + word + ' ').width > w - 120) {
        ctx.fillText(line.trim(), 56, ly); line = word + ' '; ly += 22;
      } else line += word + ' ';
    });
    if (line.trim()) ctx.fillText(line.trim(), 56, ly);

    ctx.fillStyle = '#5A6270'; ctx.font = '13px Nunito, Arial, sans-serif';
    ctx.fillText(`Сформовано: ${new Date().toLocaleString('uk-UA')} · Практична робота № 1 (О. Пластун, с. 37)`, 40, h - 28);

    const safe = (state.studentName.trim() || 'Uchen').replace(/[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9_-]+/g, '_');
    const a = document.createElement('a');
    a.download = `PR1_Banknote_${safe}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  }

  function fillDemo() {
    if (!state.studentName.trim()) state.studentName = 'Мельник Артем';
    if (!state.studentClass.trim()) state.studentClass = '8-А';
    state.inspectedNotes = [true, true, true];
    state.checks = [
      { watermark: 'ok', relief: 'ok', strip: 'ok', spark: 'ok', through: 'ok', latent: 'ok', micro: 'ok' },
      { watermark: 'no', relief: 'no', strip: 'no', spark: 'no', through: 'no', latent: 'no', micro: 'no' },
      { watermark: 'no', relief: 'no', strip: 'no', spark: 'no', through: 'ok', latent: 'no', micro: 'no' }
    ];
    state.verdicts = ['genuine', 'fake', 'fake'];
    state.conclusion = 'Справжньою є лише Купюра № 1, оскільки вона має всі 7 елементів захисту НБУ (водяний знак, рельєфний друк, суцільну стрічку, SPARK, наскрізний і латентний елементи, мікротекст). Купюри № 2 та № 3 є фальшивими. У разі виявлення сумнівної банкноти її потрібно передати на експертизу до банку або НБУ.';
    saveState();
    syncInputs();
    renderLab();
    renderSummary();
    updateAll();
  }

  function syncInputs() {
    els.studentName.value = state.studentName;
    els.studentClass.value = state.studentClass;
    els.conclusionInput.value = state.conclusion;
  }

  els.studentName.addEventListener('input', (e) => { state.studentName = e.target.value; saveState(); updateAll(); });
  els.studentClass.addEventListener('input', (e) => { state.studentClass = e.target.value; saveState(); updateAll(); });
  els.conclusionInput.addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); updateAll(); });

  els.noteBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeNote = Number(btn.dataset.note);
      state.inspectedNotes[state.activeNote] = true;
      saveState();
      renderLab();
      updateAll();
    });
  });

  els.toolBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTool = btn.dataset.tool;
      state.inspectedNotes[state.activeNote] = true;
      saveState();
      renderLab();
      updateAll();
    });
  });

  els.verdictRadios.forEach((r) => {
    r.addEventListener('change', (e) => {
      state.verdicts[state.activeNote] = e.target.value;
      saveState();
      renderSummary();
      updateAll();
    });
  });

  document.getElementById('btn-check-verdicts').addEventListener('click', () => {
    const score = calcCorrectCount();
    els.verdictFeedback.hidden = false;
    els.verdictFeedback.className = 'type-feedback ' + (score === 3 ? 'is-ok' : 'is-warn');
    els.verdictFeedback.textContent =
      score === 3
        ? '✓ Відмінно! Усі 3 купюри визначено правильно (№ 1 — справжня, № 2 та № 3 — фальшиві).'
        : `Правильно визначено ${score} з 3 купюр. Уважно перевірте елементи захисту на кожній купюрі!`;
  });

  document.getElementById('btn-fill-demo').addEventListener('click', fillDemo);
  document.getElementById('btn-reset-all').addEventListener('click', () => {
    if (confirm('Очистити всі дані?')) {
      state = createInitialState();
      saveState(); syncInputs(); renderLab(); renderSummary(); updateAll();
    }
  });
  document.getElementById('btn-generate-report').addEventListener('click', () => {
    updateAll();
    document.getElementById('report-preview').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.getElementById('btn-download-png').addEventListener('click', exportPng);
  document.getElementById('btn-print-pdf').addEventListener('click', () => { updateAll(); window.print(); });

  syncInputs();
  renderLab();
  renderSummary();
  updateAll();
})();
