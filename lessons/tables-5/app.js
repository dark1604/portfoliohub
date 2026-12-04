/* ==================== GLOBAL STATE & SOUND ==================== */
const state = {
  xp: 0,
  soundOn: true,
  timerSec: 45 * 60,
  timerRunning: false,
  timerId: null,
  safetyAnswered: {},
  safetyXpDone: false,
  theoryOpened: new Set(['t-anatomy']),
  theoryXpDone: false,
  lab: {
    rows: 3,
    cols: 3,
    selected: { r: 0, c: 0 },
    borderWidth: '2px',
    borderColor: '#94a3b8',
    cells: [],
    chCreate: false,
    chStyle: false,
    chEdit: false,
    hasFill: false,
    hasBorderChange: false,
    xpDone: false
  },
  practiceXpDone: false,
  quizXpDone: false
};

const SECTIONS = ['sec-start', 'sec-theory', 'sec-lab', 'sec-practice', 'sec-quiz'];

function playBeep(freq = 560, duration = 0.09, type = 'sine') {
  if (!state.soundOn) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = 0.07;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.stop(ctx.currentTime + duration);
  } catch (_) {}
}

function addXP(amount) {
  state.xp = Math.min(250, state.xp + amount);
  document.getElementById('xp-value').textContent = state.xp;
  playBeep(740, 0.12, 'triangle');
}

/* ==================== NAVIGATION & TIMER ==================== */
function goToSection(sectionId) {
  document.querySelectorAll('.module-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-pill').forEach(p => p.classList.remove('active'));

  const target = document.getElementById(sectionId);
  if (target) target.classList.add('active');

  const pill = document.querySelector(`.nav-pill[data-target="${sectionId}"]`);
  if (pill) pill.classList.add('active');

  const idx = SECTIONS.indexOf(sectionId);
  const pct = ((idx + 1) / SECTIONS.length) * 100;
  document.getElementById('lesson-progress-bar').style.width = `${pct}%`;

  window.scrollTo({ top: 0, behavior: 'smooth' });
  playBeep(480, 0.06);
}

function scrollToSafety() {
  document.getElementById('safety-block').scrollIntoView({ behavior: 'smooth' });
}

function updateTimerDisplay() {
  const m = String(Math.floor(state.timerSec / 60)).padStart(2, '0');
  const s = String(state.timerSec % 60).padStart(2, '0');
  document.getElementById('timer-display').textContent = `${m}:${s}`;
}

function toggleTimer() {
  const dot = document.getElementById('timer-dot');
  if (state.timerRunning) {
    clearInterval(state.timerId);
    state.timerRunning = false;
    dot.classList.remove('running');
  } else {
    state.timerRunning = true;
    dot.classList.add('running');
    state.timerId = setInterval(() => {
      if (state.timerSec > 0) {
        state.timerSec--;
        updateTimerDisplay();
      } else {
        clearInterval(state.timerId);
        state.timerRunning = false;
        dot.classList.remove('running');
      }
    }, 1000);
  }
}

/* ==================== HERO BEFORE / AFTER ==================== */
function initBeforeAfter() {
  document.querySelectorAll('.ba-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.ba-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const mode = tab.dataset.ba;
      document.getElementById('ba-view-after').classList.toggle('hidden', mode !== 'after');
      document.getElementById('ba-view-before').classList.toggle('hidden', mode !== 'before');
      playBeep(520, 0.06);
    });
  });
}

/* ==================== SAFETY BRIEFING (БЖД) ==================== */
const SAFETY_ITEMS = [
  {
    q: 'Відстань від очей до монітора під час роботи має бути 50–60 см (приблизно витягнута рука).',
    isTrue: true,
    exp: 'Вірно! Так очі менше втомлюються і спина залишається рівною.'
  },
  {
    q: 'Можна ставити чашку з чаєм чи пляшку води просто на системний блок або біля клавіатури.',
    isTrue: false,
    exp: 'Фейк! Рідина може пошкодити техніку та спричинити коротке замикання.'
  },
  {
    q: 'Кожні 20–25 хвилин роботи за екраном корисно робити коротку гімнастику для очей.',
    isTrue: true,
    exp: 'Вірно! Правило 20-20-20 допомагає зберегти гострий зір.'
  },
  {
    q: 'Якщо кабель зарядки пошкоджений або іскрить, можна замотати його скотчем і працювати далі.',
    isTrue: false,
    exp: 'Фейк! Негайно повідом дорослих і не торкайся пошкодженого дроту.'
  }
];

function initSafety() {
  const grid = document.getElementById('safety-grid');
  grid.innerHTML = SAFETY_ITEMS.map((item, idx) => `
    <div class="safety-item" id="sf-${idx}">
      <p class="safety-q">${idx + 1}. ${item.q}</p>
      <div class="tf-btns">
        <button class="tf-btn" onclick="answerSafety(${idx}, true)">✅ Правда</button>
        <button class="tf-btn" onclick="answerSafety(${idx}, false)">❌ Фейк</button>
      </div>
      <div class="safety-exp hidden" id="sf-exp-${idx}"></div>
    </div>
  `).join('');
}

window.answerSafety = function(idx, choice) {
  if (state.safetyAnswered[idx] !== undefined) return;
  const item = SAFETY_ITEMS[idx];
  const ok = choice === item.isTrue;
  state.safetyAnswered[idx] = ok;

  const box = document.getElementById(`sf-${idx}`);
  const exp = document.getElementById(`sf-exp-${idx}`);
  box.classList.add(ok ? 'correct' : 'wrong');
  exp.textContent = (ok ? '🎉 ' : '💡 ') + item.exp;
  exp.classList.remove('hidden');
  playBeep(ok ? 660 : 280, 0.1);

  if (Object.keys(state.safetyAnswered).length === SAFETY_ITEMS.length) {
    const score = Object.values(state.safetyAnswered).filter(Boolean).length;
    const summary = document.getElementById('safety-summary');
    summary.textContent = `🛡️ Інструктаж з БЖД пройдено! Правильних відповідей: ${score} з ${SAFETY_ITEMS.length}. Допуск до комп’ютера отримано!`;
    summary.classList.remove('hidden');
    if (!state.safetyXpDone) {
      state.safetyXpDone = true;
      addXP(40);
      document.getElementById('safety-xp-badge').classList.add('earned');
      document.getElementById('safety-xp-badge').textContent = '✓ +40 XP';
    }
  }
};

/* ==================== THEORY TABS & ANATOMY ==================== */
function initTheory() {
  document.querySelectorAll('.theory-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.tab;
      document.querySelectorAll('.theory-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.theory-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(id).classList.add('active');

      state.theoryOpened.add(id);
      document.getElementById('theory-count').textContent = state.theoryOpened.size;
      if (state.theoryOpened.size === 4 && !state.theoryXpDone) {
        state.theoryXpDone = true;
        addXP(40);
      }
      playBeep(500, 0.06);
    });
  });

  // Anatomy highlighter
  const highlightMode = (mode) => {
    const cells = document.querySelectorAll('#anatomy-table td');
    cells.forEach(td => td.classList.remove('hl'));
    const cap = document.getElementById('anatomy-caption');
    if (mode === 'row') {
      cells.forEach(td => { if (td.dataset.r === '1') td.classList.add('hl'); });
      cap.innerHTML = 'Зараз підсвічено <strong>2-й рядок</strong> (горизонтальна лінія клітинок).';
    } else if (mode === 'col') {
      cells.forEach(td => { if (td.dataset.c === '2') td.classList.add('hl'); });
      cap.innerHTML = 'Зараз підсвічено <strong>3-й стовпець</strong> (вертикальна колонка «Хобі»).';
    } else {
      cells.forEach(td => { if (td.dataset.r === '1' && td.dataset.c === '2') td.classList.add('hl'); });
      cap.innerHTML = 'Зараз підсвічено <strong>1 клітинку</strong> на перетині 2-го рядка та 3-го стовпця («Малювання»).';
    }
  };

  document.querySelectorAll('.btn-chip[data-highlight]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.btn-chip[data-highlight]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      highlightMode(btn.dataset.highlight);
      playBeep(580, 0.06);
    });
  });
  highlightMode('row');
}

/* ==================== INTERACTIVE TABLE LAB ==================== */
function makeEmptyCells(rows, cols) {
  const arr = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      row.push({
        text: r === 0 ? `Заголовок ${c + 1}` : '',
        bg: '#ffffff',
        color: '#1e293b'
      });
    }
    arr.push(row);
  }
  return arr;
}

function checkLabChallenges() {
  const lab = state.lab;
  if (lab.chCreate) {
    const el = document.getElementById('ch-create');
    el.classList.add('done');
    el.textContent = '✅ 1. Створи таблицю мін. 3×3 через сітку';
  }
  if (lab.hasFill && lab.hasBorderChange) {
    lab.chStyle = true;
    const el = document.getElementById('ch-style');
    el.classList.add('done');
    el.textContent = '✅ 2. Зафарбуй клітинку та зміни межі';
  }
  if (lab.chEdit) {
    const el = document.getElementById('ch-edit');
    el.classList.add('done');
    el.textContent = '✅ 3. Додай рядок або стовпець кнопкою';
  }

  if (lab.chCreate && lab.chStyle && lab.chEdit && !lab.xpDone) {
    lab.xpDone = true;
    addXP(60);
    const badge = document.getElementById('lab-xp-badge');
    badge.classList.add('earned');
    badge.textContent = '✓ +60 XP';
    const fb = document.getElementById('lab-feedback');
    fb.textContent = '🎉 Браво! Ти виконав усі 3 місії лабораторії таблиць (+60 XP)! Готовий до практикуму!';
    fb.classList.remove('hidden');
    launchConfetti();
  }
}

function renderLabTable() {
  const { rows, cols, cells, selected, borderWidth, borderColor } = state.lab;
  document.getElementById('stage-status').innerHTML =
    `Таблиця: <strong>${cols} стовпц${cols === 1 ? 'ь' : (cols < 5 ? 'і' : 'ів')} × ${rows} рядк${rows === 1 ? '' : (rows < 5 ? 'и' : 'ів')}</strong>`;

  const wrap = document.getElementById('table-canvas-wrap');
  const table = document.createElement('table');
  table.className = 'live-table';

  for (let r = 0; r < rows; r++) {
    const tr = document.createElement('tr');
    for (let c = 0; c < cols; c++) {
      const td = document.createElement('td');
      const cellData = cells[r][c];
      td.contentEditable = 'true';
      td.textContent = cellData.text;
      td.style.background = cellData.bg;
      td.style.color = cellData.color;
      td.style.border = `${borderWidth} solid ${borderColor}`;
      if (selected.r === r && selected.c === c) {
        td.classList.add('selected-cell');
      }
      td.addEventListener('focus', () => {
        state.lab.selected = { r, c };
        document.querySelectorAll('.live-table td').forEach(el => el.classList.remove('selected-cell'));
        td.classList.add('selected-cell');
      });
      td.addEventListener('input', () => {
        state.lab.cells[r][c].text = td.textContent;
      });
      tr.appendChild(td);
    }
    table.appendChild(tr);
  }
  wrap.innerHTML = '';
  wrap.appendChild(table);
}

function initLab() {
  state.lab.cells = makeEmptyCells(3, 3);
  renderLabTable();

  // Build 6x6 grid picker
  const picker = document.getElementById('grid-picker');
  const label = document.getElementById('grid-picker-label');
  for (let r = 1; r <= 6; r++) {
    for (let c = 1; c <= 6; c++) {
      const cell = document.createElement('div');
      cell.className = 'gp-cell';
      cell.dataset.r = r;
      cell.dataset.c = c;
      cell.addEventListener('mouseenter', () => {
        document.querySelectorAll('.gp-cell').forEach(el => {
          const er = Number(el.dataset.r);
          const ec = Number(el.dataset.c);
          el.classList.toggle('hover', er <= r && ec <= c);
        });
        label.textContent = `Створити таблицю ${c} × ${r}`;
      });
      cell.addEventListener('click', () => {
        state.lab.rows = r;
        state.lab.cols = c;
        state.lab.selected = { r: 0, c: 0 };
        state.lab.cells = makeEmptyCells(r, c);
        if (r >= 3 && c >= 3) state.lab.chCreate = true;
        renderLabTable();
        checkLabChallenges();
        playBeep(600, 0.08);
      });
      picker.appendChild(cell);
    }
  }

  // Swatches
  document.querySelectorAll('#fill-swatches .swatch').forEach(btn => {
    btn.addEventListener('click', () => {
      const color = btn.dataset.fill;
      const { r, c } = state.lab.selected;
      if (state.lab.cells[r] && state.lab.cells[r][c]) {
        state.lab.cells[r][c].bg = color;
        state.lab.cells[r][c].color = color === '#4f46e5' ? '#ffffff' : '#1e293b';
        if (color !== '#ffffff') state.lab.hasFill = true;
        renderLabTable();
        checkLabChallenges();
        playBeep(540, 0.06);
      }
    });
  });

  document.getElementById('btn-fill-header').addEventListener('click', () => {
    for (let c = 0; c < state.lab.cols; c++) {
      state.lab.cells[0][c].bg = '#4f46e5';
      state.lab.cells[0][c].color = '#ffffff';
    }
    state.lab.hasFill = true;
    renderLabTable();
    checkLabChallenges();
    playBeep(620, 0.08);
  });

  document.getElementById('border-width').addEventListener('change', (e) => {
    state.lab.borderWidth = e.target.value;
    state.lab.hasBorderChange = true;
    renderLabTable();
    checkLabChallenges();
  });

  document.getElementById('border-color').addEventListener('change', (e) => {
    state.lab.borderColor = e.target.value;
    state.lab.hasBorderChange = true;
    renderLabTable();
    checkLabChallenges();
  });

  document.getElementById('btn-add-row').addEventListener('click', () => {
    if (state.lab.rows >= 8) return;
    const newRow = [];
    for (let c = 0; c < state.lab.cols; c++) {
      newRow.push({ text: '', bg: '#ffffff', color: '#1e293b' });
    }
    state.lab.cells.push(newRow);
    state.lab.rows++;
    state.lab.chEdit = true;
    renderLabTable();
    checkLabChallenges();
    playBeep(640, 0.07);
  });

  document.getElementById('btn-add-col').addEventListener('click', () => {
    if (state.lab.cols >= 7) return;
    state.lab.cells.forEach((row, rIdx) => {
      row.push({ text: rIdx === 0 ? `Стовпець ${state.lab.cols + 1}` : '', bg: '#ffffff', color: '#1e293b' });
    });
    state.lab.cols++;
    state.lab.chEdit = true;
    renderLabTable();
    checkLabChallenges();
    playBeep(640, 0.07);
  });

  document.getElementById('btn-del-row').addEventListener('click', () => {
    if (state.lab.rows <= 1) return;
    state.lab.cells.pop();
    state.lab.rows--;
    state.lab.selected.r = Math.min(state.lab.selected.r, state.lab.rows - 1);
    renderLabTable();
    playBeep(360, 0.07);
  });

  document.getElementById('btn-del-col').addEventListener('click', () => {
    if (state.lab.cols <= 1) return;
    state.lab.cells.forEach(row => row.pop());
    state.lab.cols--;
    state.lab.selected.c = Math.min(state.lab.selected.c, state.lab.cols - 1);
    renderLabTable();
    playBeep(360, 0.07);
  });

  document.getElementById('btn-fill-demo').addEventListener('click', () => {
    const demo = [
      ['День', 'Справа', 'Час', 'Статус'],
      ['Понеділок', 'Уроки', '15:00', '⭐'],
      ['Вівторок', 'Спорт', '17:00', '⚽'],
      ['Середа', 'Ігри', '18:00', '🎮']
    ];
    for (let r = 0; r < state.lab.rows; r++) {
      for (let c = 0; c < state.lab.cols; c++) {
        state.lab.cells[r][c].text = (demo[r] && demo[r][c]) ? demo[r][c] : `Дані ${r}.${c + 1}`;
      }
    }
    renderLabTable();
    playBeep(560, 0.08);
  });
}

/* ==================== PRACTICE CHECKLIST ==================== */
function initPractice() {
  const boxes = document.querySelectorAll('#practice-checklist input[type="checkbox"]');
  boxes.forEach(cb => {
    cb.addEventListener('change', () => {
      cb.closest('.check-item').classList.toggle('checked', cb.checked);
      const checkedCount = document.querySelectorAll('#practice-checklist input:checked').length;
      if (checkedCount === boxes.length && !state.practiceXpDone) {
        state.practiceXpDone = true;
        addXP(50);
        const badge = document.getElementById('practice-xp-badge');
        badge.classList.add('earned');
        badge.textContent = '✓ +50 XP';
        const fb = document.getElementById('practice-feedback');
        fb.textContent = '🚀 Круто! Усі кроки практикуму виконано! Не забудь натиснути «Здати» у Google Classroom!';
        fb.classList.remove('hidden');
        launchConfetti();
      }
    });
  });
}

/* ==================== QUIZ & REFLECTION ==================== */
const QUIZ_QUESTIONS = [
  {
    q: 'Що утворюється на перетині рядка і стовпця таблиці?',
    options: ['Абзац', 'Клітинка', 'Сторінка', 'Шрифт'],
    correct: 1
  },
  {
    q: 'У якій вкладці / меню створюють таблицю у Word та Google Документах?',
    options: ['Файл → Друк', 'Вставлення (Вставити) → Таблиця', 'Вигляд → Масштаб', 'Довідка → Пошук'],
    correct: 1
  },
  {
    q: 'Що потрібно зробити ПЕРЕД тим, як змінювати колір заливки клітинок?',
    options: ['Закрити документ', 'Виділити потрібні клітинки', 'Видалити таблицю', 'Натиснути Enter 5 разів'],
    correct: 1
  },
  {
    q: 'Як додати новий рядок до вже створеної таблиці?',
    options: ['Видалити таблицю і створити нову', 'ПКМ по клітинці → Вставити рядок вище/нижче', 'Змінити шрифт на жирний', 'Натиснути Esc'],
    correct: 1
  },
  {
    q: 'Обери рядок, набраний БЕЗ помилок за правилами зі с. 111:',
    options: [
      'Привіт ,друзі !',
      'Урок « Інформатика » ( 5 клас )',
      'Інформатика — цікавий предмет!',
      'Інформатика—цікавий  предмет .'
    ],
    correct: 2
  }
];

function initQuiz() {
  const container = document.getElementById('quiz-container');
  container.innerHTML = QUIZ_QUESTIONS.map((item, qIdx) => `
    <div class="quiz-q-card" data-q="${qIdx}">
      <p class="quiz-q-title">${qIdx + 1}. ${item.q}</p>
      <div class="quiz-options">
        ${item.options.map((opt, oIdx) => `
          <label class="quiz-opt" data-q="${qIdx}" data-o="${oIdx}">
            <input type="radio" name="q-${qIdx}" value="${oIdx}" />
            <span>${opt}</span>
          </label>
        `).join('')}
      </div>
    </div>
  `).join('');

  document.getElementById('btn-check-quiz').addEventListener('click', () => {
    let score = 0;
    QUIZ_QUESTIONS.forEach((item, qIdx) => {
      const checked = document.querySelector(`input[name="q-${qIdx}"]:checked`);
      const labels = document.querySelectorAll(`.quiz-opt[data-q="${qIdx}"]`);
      labels.forEach(l => l.classList.remove('correct', 'wrong'));
      if (checked) {
        const val = Number(checked.value);
        if (val === item.correct) {
          score++;
          labels[val].classList.add('correct');
        } else {
          labels[val].classList.add('wrong');
          labels[item.correct].classList.add('correct');
        }
      } else {
        labels[item.correct].classList.add('correct');
      }
    });

    const res = document.getElementById('quiz-result');
    res.classList.remove('hidden', 'warn');
    if (score >= 4) {
      res.textContent = `🏆 Суперрезультат: ${score} з ${QUIZ_QUESTIONS.length}! Ти справжній майстер таблиць!`;
      launchConfetti();
    } else {
      res.classList.add('warn');
      res.textContent = `💪 Результат: ${score} з ${QUIZ_QUESTIONS.length}. Переглянь підсвічені зеленим правильні відповіді — наступного разу буде 5/5!`;
    }

    if (!state.quizXpDone) {
      state.quizXpDone = true;
      addXP(60);
      const badge = document.getElementById('quiz-xp-badge');
      badge.classList.add('earned');
      badge.textContent = '✓ +60 XP';
    }
  });

  // Reflection traffic light
  document.querySelectorAll('.traffic-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.traffic-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      const mood = btn.dataset.mood;
      const fb = document.getElementById('traffic-feedback');
      fb.classList.remove('hidden', 'warn');
      if (mood === 'green') {
        fb.textContent = '🟢 Чудово! Напиши 🟢 у чат Google Meet — ти молодець!';
      } else if (mood === 'yellow') {
        fb.classList.add('warn');
        fb.textContent = '🟡 Гарний прогрес! Напиши 🟡 у чат і зазирни ще раз у Лабораторію.';
      } else {
        fb.classList.add('warn');
        fb.textContent = '🔴 Дякую за чесність! Напиши 🔴 у чат — вчитель усе підкаже!';
      }
      playBeep(620, 0.08);
    });
  });
}

/* ==================== CONFETTI ==================== */
function launchConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ['#4f46e5', '#10b981', '#f59e0b', '#06b6d4', '#ec4899'];
  const pieces = Array.from({ length: 90 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 140,
    w: 7 + Math.random() * 6,
    h: 5 + Math.random() * 5,
    vy: 2.5 + Math.random() * 3.5,
    vx: (Math.random() - 0.5) * 3,
    rot: Math.random() * Math.PI,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));
  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += 0.08;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (++frame < 120) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  tick();
}

/* ==================== INIT ==================== */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-pill').forEach(pill => {
    pill.addEventListener('click', () => goToSection(pill.dataset.target));
  });
  document.getElementById('timer-btn').addEventListener('click', toggleTimer);
  document.getElementById('sound-toggle').addEventListener('click', (e) => {
    state.soundOn = !state.soundOn;
    e.currentTarget.textContent = state.soundOn ? '🔊' : '🔇';
    e.currentTarget.setAttribute('aria-pressed', String(state.soundOn));
  });

  initBeforeAfter();
  initSafety();
  initTheory();
  initLab();
  initPractice();
  initQuiz();
});
