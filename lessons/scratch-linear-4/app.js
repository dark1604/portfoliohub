/* ==================== STATE & AUDIO ==================== */
const state = {
  xp: 0,
  soundOn: true,
  timerSec: 40 * 60,
  timerRunning: false,
  timerId: null,
  eyeTimerId: null,
  safetyAnswered: {},
  safetyXpDone: false,
  theoryOpened: new Set(['t-algo']),
  theoryXpDone: false,
  script: [],
  running: false,
  sprite: {
    x: 0,
    y: 0,
    dir: 90, // 90 = right, 180 = down, 270/-90 = left, 0 = up
    costumeIdx: 0,
    hue: 0,
    scale: 1
  },
  labCh: { move: false, look: false, run: false, xpDone: false },
  practiceXpDone: false,
  quizXpDone: false
};

const SECTIONS = ['sec-start', 'sec-theory', 'sec-lab', 'sec-practice', 'sec-quiz'];
const COSTUMES = ['🐱', '😺', '😸', '😻'];

const BLOCK_DEFS = {
  move60: { label: 'перемістити на 60 кроків', cls: 'sb-motion', cat: 'move' },
  turn90: { label: 'повернути праворуч на 90°', cls: 'sb-motion', cat: 'move' },
  turnLeft90: { label: 'повернути ліворуч на 90°', cls: 'sb-motion', cat: 'move' },
  sayHi: { label: 'говорити «Привіт!» 1 сек', cls: 'sb-looks', cat: 'say' },
  nextCostume: { label: 'наступний образ', cls: 'sb-looks', cat: 'look' },
  changeColor: { label: 'змінити ефект колір на 60', cls: 'sb-looks', cat: 'look' },
  grow: { label: 'змінити розмір на +15', cls: 'sb-looks', cat: 'look' }
};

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
  playBeep(760, 0.12, 'triangle');
}

/* ==================== NAVIGATION, TIMER & EYE PAUSE ==================== */
function goToSection(sectionId) {
  document.querySelectorAll('.module-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-pill').forEach(p => p.classList.remove('active'));

  const target = document.getElementById(sectionId);
  if (target) target.classList.add('active');
  const pill = document.querySelector(`.nav-pill[data-target="${sectionId}"]`);
  if (pill) pill.classList.add('active');

  const idx = SECTIONS.indexOf(sectionId);
  document.getElementById('lesson-progress-bar').style.width = `${((idx + 1) / SECTIONS.length) * 100}%`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  playBeep(500, 0.06);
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

function openEyePause() {
  const modal = document.getElementById('eye-modal');
  const numEl = document.getElementById('eye-countdown');
  modal.classList.remove('hidden');
  let sec = 20;
  numEl.textContent = sec;
  clearInterval(state.eyeTimerId);
  state.eyeTimerId = setInterval(() => {
    sec--;
    numEl.textContent = sec > 0 ? sec : '✨';
    if (sec <= 0) {
      clearInterval(state.eyeTimerId);
      playBeep(700, 0.14);
    }
  }, 1000);
}

function closeEyePause() {
  clearInterval(state.eyeTimerId);
  document.getElementById('eye-modal').classList.add('hidden');
}

/* ==================== SAFETY BRIEFING ==================== */
const SAFETY_ITEMS = [
  {
    q: 'Сидіти за комп’ютером потрібно з рівною спиною, а відстань до екрана — 50–60 см.',
    isTrue: true,
    exp: 'Правильно! Це береже твій зір і поставу.'
  },
  {
    q: 'Можна їсти печиво та пити сік прямо над клавіатурою, щоб не відволікатися від Scratch.',
    isTrue: false,
    exp: 'Фейк! Крихти й рідина псують клавіатуру та можуть пошкодити комп’ютер.'
  },
  {
    q: 'Через 15–20 хвилин роботи за екраном корисно зробити коротку паузу для очей.',
    isTrue: true,
    exp: 'Правильно! Натискай кнопку 👀 у верхньому меню для паузи 20-20-20.'
  },
  {
    q: 'Торкатися проводів живлення і розеток мокрими руками безпечно.',
    isTrue: false,
    exp: 'Фейк! Вода проводить електричний струм — це дуже небезпечно!'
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
    summary.textContent = `🛡️ БЖД-допуск пройдено! Правильних відповідей: ${score} з ${SAFETY_ITEMS.length}. Можна кодити!`;
    summary.classList.remove('hidden');
    if (!state.safetyXpDone) {
      state.safetyXpDone = true;
      addXP(40);
      document.getElementById('safety-xp-badge').classList.add('earned');
      document.getElementById('safety-xp-badge').textContent = '✓ +40 XP';
    }
  }
};

/* ==================== THEORY & MINI WAYS QUIZ ==================== */
const WAY_ITEMS = [
  { text: '🍰 Рецепт приготування млинців у кулінарній книзі', correct: 'Словесний' },
  { text: '🧱 Інструкція з малюнками, як зібрати набір LEGO', correct: 'Графічний' },
  { text: '🐱 Скрипт із різнокольорових блоків у Scratch', correct: 'Програмний' }
];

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
      playBeep(520, 0.06);
    });
  });

  const grid = document.getElementById('way-quiz-grid');
  grid.innerHTML = WAY_ITEMS.map((item, idx) => `
    <div class="way-card" id="way-${idx}">
      <strong>${item.text}</strong>
      <div class="way-btns">
        ${['Словесний', 'Графічний', 'Програмний'].map(opt => `
          <button class="way-opt-btn" onclick="checkWay(${idx}, '${opt}')">${opt}</button>
        `).join('')}
      </div>
    </div>
  `).join('');
}

window.checkWay = function(idx, choice) {
  const card = document.getElementById(`way-${idx}`);
  const ok = choice === WAY_ITEMS[idx].correct;
  card.classList.remove('correct', 'wrong');
  card.classList.add(ok ? 'correct' : 'wrong');
  playBeep(ok ? 680 : 290, 0.09);
};

/* ==================== MINI-SCRATCH IDE ==================== */
function renderSprite() {
  const wrap = document.getElementById('sprite-wrap');
  const cat = document.getElementById('cat-sprite');
  const coords = document.getElementById('stage-coords');

  // Map logical (-140..140, -90..90) to stage percentage
  const leftPct = 50 + (state.sprite.x / 320) * 100;
  const topPct = 50 - (state.sprite.y / 240) * 100;

  wrap.style.left = `${Math.max(12, Math.min(88, leftPct))}%`;
  wrap.style.top = `${Math.max(16, Math.min(84, topPct))}%`;

  const visualRot = state.sprite.dir - 90;
  cat.textContent = COSTUMES[state.sprite.costumeIdx];
  cat.style.transform = `rotate(${visualRot}deg) scale(${state.sprite.scale})`;
  cat.style.filter = `hue-rotate(${state.sprite.hue}deg)`;
  coords.innerHTML = `x: ${Math.round(state.sprite.x)} &nbsp; y: ${Math.round(state.sprite.y)} &nbsp; напрямок: ${state.sprite.dir}°`;
}

function resetStage() {
  state.sprite = { x: 0, y: 0, dir: 90, costumeIdx: 0, hue: 0, scale: 1 };
  document.getElementById('speech-bubble').classList.add('hidden');
  renderSprite();
}

function renderScriptStack() {
  const stack = document.getElementById('script-stack');
  stack.innerHTML = `<div class="sb sb-event">⚑ коли натиснуто зелений прапорець</div>`;
  if (state.script.length === 0) {
    stack.innerHTML += `<div class="script-placeholder">Клікай блоки ліворуч, щоб скласти лінійний алгоритм...</div>`;
    return;
  }
  state.script.forEach((cmd, idx) => {
    const def = BLOCK_DEFS[cmd];
    const div = document.createElement('div');
    div.className = `sb ${def.cls} script-item`;
    div.id = `scr-item-${idx}`;
    div.textContent = `${idx + 1}. ${def.label}`;
    stack.appendChild(div);
  });
}

function updateLabChallenges() {
  if (state.labCh.move) {
    const el = document.getElementById('ch-move');
    el.classList.add('done');
    el.textContent = '✅ 1. Додай команду руху (кроки або поворот)';
  }
  if (state.labCh.look) {
    const el = document.getElementById('ch-look');
    el.classList.add('done');
    el.textContent = '✅ 2. Додай зміну вигляду (образ, колір або розмір)';
  }
  if (state.labCh.run) {
    const el = document.getElementById('ch-run');
    el.classList.add('done');
    el.textContent = '✅ 3. Додай привітання та натисни ⚑ Старт!';
  }

  if (state.labCh.move && state.labCh.look && state.labCh.run && !state.labCh.xpDone) {
    state.labCh.xpDone = true;
    addXP(60);
    const badge = document.getElementById('lab-xp-badge');
    badge.classList.add('earned');
    badge.textContent = '✓ +60 XP';
    const fb = document.getElementById('lab-feedback');
    fb.textContent = '🎉 Ура! Твій лінійний алгоритм працює ідеально (+60 XP)! Ти готовий кодити на scratch.mit.edu!';
    fb.classList.remove('hidden');
    launchConfetti();
  }
}

const wait = (ms) => new Promise(res => setTimeout(res, ms));

async function runScript() {
  if (state.running || state.script.length === 0) return;
  state.running = true;
  resetStage();
  await wait(150);

  let hasSay = false;
  for (let i = 0; i < state.script.length; i++) {
    const cmd = state.script[i];
    const el = document.getElementById(`scr-item-${i}`);
    if (el) el.classList.add('running');
    playBeep(520 + i * 35, 0.08);

    if (cmd === 'move60') {
      const rad = ((state.sprite.dir - 90) * Math.PI) / 180;
      state.sprite.x = Math.max(-130, Math.min(130, state.sprite.x + Math.cos(rad) * 60));
      state.sprite.y = Math.max(-80, Math.min(80, state.sprite.y - Math.sin(rad) * 60));
      renderSprite();
      await wait(520);
    } else if (cmd === 'turn90') {
      state.sprite.dir = (state.sprite.dir + 90) % 360;
      renderSprite();
      await wait(420);
    } else if (cmd === 'turnLeft90') {
      state.sprite.dir = (state.sprite.dir + 270) % 360;
      renderSprite();
      await wait(420);
    } else if (cmd === 'sayHi') {
      hasSay = true;
      const bubble = document.getElementById('speech-bubble');
      bubble.classList.remove('hidden');
      await wait(950);
      bubble.classList.add('hidden');
    } else if (cmd === 'nextCostume') {
      state.sprite.costumeIdx = (state.sprite.costumeIdx + 1) % COSTUMES.length;
      renderSprite();
      await wait(420);
    } else if (cmd === 'changeColor') {
      state.sprite.hue = (state.sprite.hue + 60) % 360;
      renderSprite();
      await wait(420);
    } else if (cmd === 'grow') {
      state.sprite.scale = Math.min(1.6, state.sprite.scale + 0.15);
      renderSprite();
      await wait(420);
    }

    if (el) el.classList.remove('running');
  }

  if (hasSay) state.labCh.run = true;
  updateLabChallenges();
  state.running = false;
}

function initLab() {
  renderSprite();
  renderScriptStack();

  document.querySelectorAll('.sb-btn[data-cmd]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (state.running || state.script.length >= 10) return;
      const cmd = btn.dataset.cmd;
      state.script.push(cmd);
      const cat = BLOCK_DEFS[cmd].cat;
      if (cat === 'move') state.labCh.move = true;
      if (cat === 'look') state.labCh.look = true;
      renderScriptStack();
      updateLabChallenges();
      playBeep(600, 0.06);
    });
  });

  document.getElementById('btn-undo-block').addEventListener('click', () => {
    if (state.running) return;
    state.script.pop();
    renderScriptStack();
    playBeep(380, 0.06);
  });

  document.getElementById('btn-clear-blocks').addEventListener('click', () => {
    if (state.running) return;
    state.script = [];
    renderScriptStack();
    resetStage();
  });

  document.getElementById('btn-run-script').addEventListener('click', runScript);
  document.getElementById('btn-reset-stage').addEventListener('click', () => {
    if (!state.running) resetStage();
  });
}

/* ==================== PRACTICE CHECKLIST ==================== */
function initPractice() {
  const boxes = document.querySelectorAll('#practice-checklist input[type="checkbox"]');
  boxes.forEach(cb => {
    cb.addEventListener('change', () => {
      cb.closest('.check-item').classList.toggle('checked', cb.checked);
      const count = document.querySelectorAll('#practice-checklist input:checked').length;
      if (count === boxes.length && !state.practiceXpDone) {
        state.practiceXpDone = true;
        addXP(50);
        const badge = document.getElementById('practice-xp-badge');
        badge.classList.add('earned');
        badge.textContent = '✓ +50 XP';
        const fb = document.getElementById('practice-feedback');
        fb.textContent = '🐱 Супер! Твій перший лінійний скрипт у Scratch готовий! (+50 XP)';
        fb.classList.remove('hidden');
        launchConfetti();
      }
    });
  });
}

/* ==================== QUIZ & REFLECTION ==================== */
const QUIZ_QUESTIONS = [
  {
    q: 'Як у середовищі Scratch називають виконавця команд?',
    options: ['Блок-схема', 'Спрайт', 'Тло', 'Клітинка'],
    correct: 1
  },
  {
    q: 'До якого способу подання алгоритму належить інструкція до LEGO з малюнками або блок-схема?',
    options: ['Словесного', 'Графічного', 'Звукового', 'Програмного'],
    correct: 1
  },
  {
    q: 'Який алгоритм називають лінійним?',
    options: [
      'Де команди виконуються строго одна за одною',
      'Де команди повторюються без кінця',
      'Де немає жодної команди',
      'Де команди виконуються навмання'
    ],
    correct: 0
  },
  {
    q: 'Яка кнопка запускає виконання скрипту в Scratch?',
    options: ['Червоний восьмикутник', 'Зелений прапорець ⚑', 'Кнопка Кошик', 'Значок глобуса'],
    correct: 1
  }
];

function initQuiz() {
  const container = document.getElementById('quiz-container');
  container.innerHTML = QUIZ_QUESTIONS.map((item, qIdx) => `
    <div class="quiz-q-card">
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
    if (score >= 3) {
      res.textContent = `🏆 Браво! Твій результат: ${score} з ${QUIZ_QUESTIONS.length}! Ти справжній юний програміст Scratch!`;
      launchConfetti();
    } else {
      res.classList.add('warn');
      res.textContent = `💪 Результат: ${score} з ${QUIZ_QUESTIONS.length}. Поглянь на підсвічені зеленим відповіді — ти швидко все запам’ятаєш!`;
    }

    if (!state.quizXpDone) {
      state.quizXpDone = true;
      addXP(60);
      const badge = document.getElementById('quiz-xp-badge');
      badge.classList.add('earned');
      badge.textContent = '✓ +60 XP';
    }
  });

  document.querySelectorAll('.traffic-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.traffic-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      const mood = btn.dataset.mood;
      const fb = document.getElementById('traffic-feedback');
      fb.classList.remove('hidden', 'warn');
      if (mood === 'green') fb.textContent = '🟢 Супер! Напиши 🟢 у чат Google Meet!';
      else if (mood === 'yellow') { fb.classList.add('warn'); fb.textContent = '🟡 Молодець! Напиши 🟡 у чат і потренуйся в Міні-Скретчі.'; }
      else { fb.classList.add('warn'); fb.textContent = '🔴 Дякую, що сказав! Напиши 🔴 у чат — вчитель обов’язково допоможе!'; }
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
  const colors = ['#ff8c1a', '#4c97ff', '#9966ff', '#10b981', '#ffbf00'];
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
  document.getElementById('eye-pause-btn').addEventListener('click', openEyePause);
  document.getElementById('btn-close-eye').addEventListener('click', closeEyePause);
  document.getElementById('sound-toggle').addEventListener('click', (e) => {
    state.soundOn = !state.soundOn;
    e.currentTarget.textContent = state.soundOn ? '🔊' : '🔇';
    e.currentTarget.setAttribute('aria-pressed', String(state.soundOn));
  });
  document.getElementById('projector-toggle').addEventListener('click', (e) => {
    const active = document.body.classList.toggle('board-mode');
    e.currentTarget.classList.toggle('active', active);
    e.currentTarget.setAttribute('aria-pressed', String(active));
  });

  initSafety();
  initTheory();
  initLab();
  initPractice();
  initQuiz();
});
