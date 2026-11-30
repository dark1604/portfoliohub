import { PRESETS, analyzeQuadratic, fmtNum, fmtSigned, generateQuiz } from './math-engine.js';
import { QuadraticCanvas } from './graph-canvas.js';
import { renderPdfPreview, downloadPdfFromPreview } from './pdf-export.js';

// Application State
const state = {
  a: 1,
  b: -4,
  c: 3,
  mode: 'build', // 'build' | 'analyze' | 'explore'
  step: 1,
  isPlaying: false,
  playTimer: null,
  speed: 1,
  guideTab: 'steps', // 'steps' | 'quiz'
  pdfMode: 'theory', // 'theory' | 'with-example'
  data: null
};

// DOM Elements
const els = {
  liveFormula: document.getElementById('liveFormula'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  themeIcon: document.getElementById('themeIcon'),
  sliderA: document.getElementById('sliderA'),
  sliderB: document.getElementById('sliderB'),
  sliderC: document.getElementById('sliderC'),
  inputA: document.getElementById('inputA'),
  inputB: document.getElementById('inputB'),
  inputC: document.getElementById('inputC'),
  presetsContainer: document.getElementById('presetsContainer'),
  modeTabs: document.querySelectorAll('.mode-tab'),
  guideTabs: document.querySelectorAll('.guide-tab'),
  hoverCoords: document.getElementById('hoverCoords'),
  stepBanner: document.getElementById('stepBanner'),
  stepBannerBadge: document.getElementById('stepBannerBadge'),
  stepBannerTitle: document.getElementById('stepBannerTitle'),
  playbackBar: document.getElementById('playbackBar'),
  layersBar: document.getElementById('layersBar'),
  prevStepBtn: document.getElementById('prevStepBtn'),
  playPauseBtn: document.getElementById('playPauseBtn'),
  nextStepBtn: document.getElementById('nextStepBtn'),
  replayStepBtn: document.getElementById('replayStepBtn'),
  stepDots: document.getElementById('stepDots'),
  speedBtns: document.querySelectorAll('.speed-btn'),
  stepsContent: document.getElementById('stepsContent'),
  quizContent: document.getElementById('quizContent'),
  zoomInBtn: document.getElementById('zoomInBtn'),
  zoomOutBtn: document.getElementById('zoomOutBtn'),
  recenterBtn: document.getElementById('recenterBtn'),
  // PDF Modal
  openPdfBtn: document.getElementById('openPdfBtn'),
  closePdfBtn: document.getElementById('closePdfBtn'),
  pdfModal: document.getElementById('pdfModal'),
  pdfOptionBtns: document.querySelectorAll('.pdf-option-btn'),
  pdfPreviewRoot: document.getElementById('pdfPreviewRoot'),
  printPdfBtn: document.getElementById('printPdfBtn'),
  downloadPdfBtn: document.getElementById('downloadPdfBtn')
};

// ---- Theme Toggle (synced with main site localStorage.edu_theme) ----
function syncThemeIcon() {
  if (!els.themeIcon) return;
  const isDark = document.documentElement.classList.contains('dark');
  els.themeIcon.textContent = isDark ? '☀️' : '🌙';
}

if (els.themeToggleBtn) {
  syncThemeIcon();
  els.themeToggleBtn.addEventListener('click', () => {
    const isDark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem('edu_theme', isDark ? 'dark' : 'light');
    } catch (e) {}
    syncThemeIcon();
  });
}

// Initialize Canvas Renderer
const graph = new QuadraticCanvas(document.getElementById('graphCanvas'), (hover) => {
  if (!hover) {
    els.hoverCoords.textContent = 'Наведіть на графік';
  } else {
    els.hoverCoords.textContent = `x = ${fmtNum(hover.x, 1)} | y(x) = ${fmtNum(hover.onCurveY, 2)}`;
  }
});

function getTotalSteps() {
  return state.mode === 'build' ? 5 : state.mode === 'analyze' ? 6 : 0;
}

const BUILD_TITLES = [
  'Визначаємо напрям віток параболи',
  'Знаходимо вершину та вісь симетрії',
  'Знаходимо точку перетину з віссю Oy',
  'Знаходимо нулі функції (перетин з Ox)',
  'Будуємо симетричні точки та плавну параболу'
];

const ANALYZE_TITLES = [
  'Область визначення D(y)',
  'Область значень E(y)',
  'Нулі функції (y = 0)',
  'Проміжки знакосталості (y > 0 та y < 0)',
  'Проміжки зростання і спадання',
  'Найбільше або найменше значення функції'
];

function initPresets() {
  els.presetsContainer.innerHTML = '';
  PRESETS.forEach((p, idx) => {
    const btn = document.createElement('button');
    btn.className = 'preset-btn';
    btn.type = 'button';
    btn.textContent = p.name;
    btn.title = p.desc;
    btn.dataset.idx = idx;
    btn.addEventListener('click', () => {
      stopPlayback();
      state.a = p.a;
      state.b = p.b;
      state.c = p.c;
      syncInputsFromState();
      recompute(true);
    });
    els.presetsContainer.appendChild(btn);
  });
}

function highlightMatchingPreset() {
  const btns = els.presetsContainer.querySelectorAll('.preset-btn');
  btns.forEach((btn, idx) => {
    const p = PRESETS[idx];
    const match = Math.abs(p.a - state.a) < 1e-6 && Math.abs(p.b - state.b) < 1e-6 && Math.abs(p.c - state.c) < 1e-6;
    btn.classList.toggle('active', match);
  });
}

function syncInputsFromState() {
  els.sliderA.value = state.a;
  els.inputA.value = state.a;
  els.sliderB.value = state.b;
  els.inputB.value = state.b;
  els.sliderC.value = state.c;
  els.inputC.value = state.c;
}

function recompute(autoCenter = false) {
  state.data = analyzeQuadratic(state.a, state.b, state.c);
  els.liveFormula.innerHTML = state.data.formula.html;
  highlightMatchingPreset();
  graph.setData(state.data, autoCenter);
  graph.setModeAndStep(state.mode, state.step, true);
  renderStepUI();
  renderQuiz();
}

function setMode(newMode) {
  stopPlayback();
  state.mode = newMode;
  state.step = 1;

  els.modeTabs.forEach(tab => {
    const active = tab.dataset.mode === newMode;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  const isExplore = newMode === 'explore';
  els.playbackBar.classList.toggle('hidden', isExplore);
  els.layersBar.classList.toggle('hidden', !isExplore);
  els.stepBanner.classList.toggle('hidden', isExplore);

  graph.setModeAndStep(state.mode, state.step, true);
  renderStepUI();
}

function setStep(stepNum, resetAnim = true) {
  const total = getTotalSteps();
  if (total === 0) return;
  state.step = Math.max(1, Math.min(total, stepNum));
  graph.setModeAndStep(state.mode, state.step, resetAnim);
  renderStepUI();
}

function startPlayback() {
  const total = getTotalSteps();
  if (total === 0) return;
  state.isPlaying = true;
  els.playPauseBtn.textContent = '⏸ Пауза';

  if (state.step >= total) {
    setStep(1, true);
  } else {
    graph.setModeAndStep(state.mode, state.step, true);
  }

  scheduleNextPlayTick();
}

function scheduleNextPlayTick() {
  clearTimeout(state.playTimer);
  if (!state.isPlaying) return;
  const durationMs = Math.round(3100 / state.speed);
  state.playTimer = setTimeout(() => {
    if (!state.isPlaying) return;
    const total = getTotalSteps();
    if (state.step < total) {
      setStep(state.step + 1, true);
      scheduleNextPlayTick();
    } else {
      stopPlayback();
    }
  }, durationMs);
}

function stopPlayback() {
  state.isPlaying = false;
  clearTimeout(state.playTimer);
  els.playPauseBtn.textContent = '▶ Авто-анімація';
}

function renderStepUI() {
  const total = getTotalSteps();
  const d = state.data;
  if (!d) return;

  // Step banner & dots
  if (total > 0) {
    const titles = state.mode === 'build' ? BUILD_TITLES : ANALYZE_TITLES;
    els.stepBannerBadge.textContent = `Крок ${state.step} з ${total}`;
    els.stepBannerTitle.textContent = titles[state.step - 1];

    els.prevStepBtn.disabled = state.step <= 1;
    els.nextStepBtn.disabled = state.step >= total;

    els.stepDots.innerHTML = '';
    for (let i = 1; i <= total; i++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'step-dot' + (i === state.step ? ' active' : i < state.step ? ' done' : '');
      dot.title = `${i}. ${titles[i - 1]}`;
      dot.addEventListener('click', () => {
        stopPlayback();
        setStep(i, true);
      });
      els.stepDots.appendChild(dot);
    }
  }

  // Right panel cards
  if (state.mode === 'build') {
    els.stepsContent.innerHTML = buildConstructionCardsHtml(d);
  } else if (state.mode === 'analyze') {
    els.stepsContent.innerHTML = buildAnalysisCardsHtml(d);
  } else {
    els.stepsContent.innerHTML = buildExploreSummaryHtml(d);
  }

  // Click card to jump to step
  els.stepsContent.querySelectorAll('.step-card[data-step]').forEach(card => {
    card.addEventListener('click', () => {
      stopPlayback();
      setStep(Number(card.dataset.step), true);
    });
  });

  // Scroll active card into view smoothly
  const activeCard = els.stepsContent.querySelector('.step-card.active');
  if (activeCard) {
    activeCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function buildConstructionCardsHtml(d) {
  const rootsBlock = d.rootType === 'two'
    ? `D = ${fmtSigned(d.b)}² − 4·${fmtSigned(d.a)}·${fmtSigned(d.c)} = <strong>${fmtNum(d.D)} &gt; 0</strong><br/>x₁ = ${fmtNum(d.roots[0])},  x₂ = ${fmtNum(d.roots[1])}`
    : d.rootType === 'one'
      ? `D = ${fmtSigned(d.b)}² − 4·${fmtSigned(d.a)}·${fmtSigned(d.c)} = <strong>0</strong><br/>Один корінь: x = ${fmtNum(d.roots[0])} (вершина торкається Ox)`
      : `D = ${fmtSigned(d.b)}² − 4·${fmtSigned(d.a)}·${fmtSigned(d.c)} = <strong>${fmtNum(d.D)} &lt; 0</strong><br/>Коренів немає — графік не перетинає вісь Ox`;

  const symInfo = d.symYIntercept
    ? `Точка, симетрична до (0; ${fmtNum(d.yIntercept.y)}) відносно x = ${fmtNum(d.vertex.x)}: <strong>(${fmtNum(d.symYIntercept.x)}; ${fmtNum(d.symYIntercept.y)})</strong>.`
    : `Оскільки вершина лежить на осі Oy, додаткові симетричні точки: <strong>(−1; ${fmtNum(d.evalY(-1))})</strong> та <strong>(1; ${fmtNum(d.evalY(1))})</strong>.`;

  const cards = [
    {
      num: 1,
      title: 'Напрям віток параболи',
      body: `
        <div>Дивимося на старший коефіцієнт <strong>a</strong>:</div>
        <div class="calc-box">a = ${fmtNum(d.a)} ${d.opensUp ? '&gt; 0' : '&lt; 0'}</div>
        <div><span class="result-pill ${d.opensUp ? 'pill-emerald' : 'pill-rose'}">${d.opensUp ? 'Вітки напрямлені вгору 😊' : 'Вітки напрямлені вниз ☹️'}</span></div>
      `
    },
    {
      num: 2,
      title: 'Вершина (x₀; y₀) та вісь симетрії',
      body: `
        <div>Обчислюємо координати вершини за формулою:</div>
        <div class="calc-box">
          x₀ = −b / (2a) = −${fmtSigned(d.b)} / (2·${fmtSigned(d.a)}) = <strong>${fmtNum(d.vertex.x)}</strong><br/>
          y₀ = y(${fmtNum(d.vertex.x)}) = <strong>${fmtNum(d.vertex.y)}</strong>
        </div>
        <div><span class="result-pill pill-amber">Вершина (${fmtNum(d.vertex.x)}; ${fmtNum(d.vertex.y)}), вісь x = ${fmtNum(d.vertex.x)}</span></div>
      `
    },
    {
      num: 3,
      title: 'Точка перетину з віссю Oy',
      body: `
        <div>Підставляємо x = 0 у формулу — завжди отримуємо точку (0; c):</div>
        <div class="calc-box">c = ${fmtNum(d.c)}  ⇒  точка (0; ${fmtNum(d.yIntercept.y)})</div>
        <div><span class="result-pill pill-teal">Перетин з Oy: (0; ${fmtNum(d.yIntercept.y)})</span></div>
      `
    },
    {
      num: 4,
      title: 'Нулі функції (перетин з віссю Ox)',
      body: `
        <div>Розв’язуємо квадратне рівняння ${d.formula.html.replace('y = ', '')} = 0:</div>
        <div class="calc-box">${rootsBlock}</div>
        <div><span class="result-pill pill-rose">${d.zerosText}</span></div>
      `
    },
    {
      num: 5,
      title: 'Симетричні точки та плавна крива',
      body: `
        <div>${symInfo}</div>
        <div>Плавно з’єднуємо всі позначені точки (не під лінійку!).</div>
        <div><span class="result-pill pill-indigo">Графік параболи побудовано ✓</span></div>
      `
    }
  ];

  return cards.map(c => `
    <div class="step-card ${state.step === c.num ? 'active' : ''}" data-step="${c.num}">
      <div class="step-card-header">
        <div class="step-index">${c.num}</div>
        <div class="step-card-title">${c.title}</div>
      </div>
      <div class="step-card-body">${c.body}</div>
    </div>
  `).join('');
}

function buildAnalysisCardsHtml(d) {
  const cards = [
    {
      num: 1,
      title: 'Область визначення D(y)',
      body: `
        <div>Квадратична функція визначена для будь-якого дійсного x:</div>
        <div><span class="result-pill pill-indigo">D(y) = ${d.domainText}</span></div>
      `
    },
    {
      num: 2,
      title: 'Область значень E(y)',
      body: `
        <div>Оскільки вітки напрямлені <strong>${d.opensUp ? 'вгору' : 'вниз'}</strong>, усі значення y лежать ${d.opensUp ? 'не нижче' : 'не вище'} вершини y₀ = ${fmtNum(d.vertex.y)}:</div>
        <div><span class="result-pill pill-teal">E(y) = ${d.rangeText}</span></div>
      `
    },
    {
      num: 3,
      title: 'Нулі функції (y = 0)',
      body: `
        <div>Точки перетину графіка з віссю Ox (корені рівняння ax² + bx + c = 0):</div>
        <div><span class="result-pill pill-rose">${d.zerosText}</span></div>
      `
    },
    {
      num: 4,
      title: 'Проміжки знакосталості',
      body: `
        <div>Зелений — графік <strong>над</strong> віссю Ox (y &gt; 0); червоний — <strong>під</strong> віссю Ox (y &lt; 0):</div>
        <div class="calc-box">
          y &gt; 0:  x ∈ ${d.positiveText}<br/>
          y &lt; 0:  x ∈ ${d.negativeText}
        </div>
      `
    },
    {
      num: 5,
      title: 'Проміжки зростання і спадання',
      body: `
        <div>Монотонність змінюється у вершині x₀ = ${fmtNum(d.vertex.x)} (спостерігайте за рухомою точкою на графіку):</div>
        <div class="calc-box">
          Зростає ↗:  ${d.increasingText}<br/>
          Спадає ↘:   ${d.decreasingText}
        </div>
      `
    },
    {
      num: 6,
      title: d.extremaLabel,
      body: `
        <div>У вершині (${fmtNum(d.vertex.x)}; ${fmtNum(d.vertex.y)}) функція досягає свого ${d.opensUp ? 'мінімуму' : 'максимуму'}:</div>
        <div><span class="result-pill pill-amber">${d.extremaText}</span></div>
      `
    }
  ];

  return cards.map(c => `
    <div class="step-card ${state.step === c.num ? 'active' : ''}" data-step="${c.num}">
      <div class="step-card-header">
        <div class="step-index">${c.num}</div>
        <div class="step-card-title">${c.title}</div>
      </div>
      <div class="step-card-body">${c.body}</div>
    </div>
  `).join('');
}

function buildExploreSummaryHtml(d) {
  return `
    <div class="step-card active">
      <div class="step-card-header">
        <div class="step-index">★</div>
        <div class="step-card-title">Живе зведення властивостей</div>
      </div>
      <div class="step-card-body">
        <div>Змінюйте повзунки <strong>a, b, c</strong> зверху та вмикайте шари під графіком, щоб побачити, як рухається парабола.</div>
        <div class="calc-box">
          <strong>Вітки:</strong> ${d.opensUp ? 'вгору (a > 0)' : 'вниз (a < 0)'}<br/>
          <strong>Вершина:</strong> (${fmtNum(d.vertex.x)}; ${fmtNum(d.vertex.y)})<br/>
          <strong>Вісь симетрії:</strong> x = ${fmtNum(d.vertex.x)}<br/>
          <strong>Перетин з Oy:</strong> (0; ${fmtNum(d.yIntercept.y)})<br/>
          <strong>Дискримінант:</strong> D = ${fmtNum(d.D)}<br/>
          <strong>Нулі:</strong> ${d.zerosText}<br/>
          <strong>E(y):</strong> ${d.rangeText}<br/>
          <strong>y &gt; 0:</strong> ${d.positiveText}<br/>
          <strong>y &lt; 0:</strong> ${d.negativeText}<br/>
          <strong>Зростає:</strong> ${d.increasingText}<br/>
          <strong>Спадає:</strong> ${d.decreasingText}<br/>
          <strong>Екстремум:</strong> ${d.extremaText}
        </div>
      </div>
    </div>
  `;
}

function renderQuiz() {
  const questions = generateQuiz(state.data);
  els.quizContent.innerHTML = '';

  const intro = document.createElement('div');
  intro.className = 'quiz-intro';
  intro.innerHTML = `Перевір себе для функції <strong>${state.data.formula.html}</strong>:`;
  els.quizContent.appendChild(intro);

  questions.forEach((q, idx) => {
    const card = document.createElement('div');
    card.className = 'quiz-card';
    card.innerHTML = `
      <div class="quiz-q">${idx + 1}. ${q.question}</div>
      <div class="quiz-options"></div>
      <div class="quiz-feedback hidden"></div>
    `;
    const optsWrap = card.querySelector('.quiz-options');
    const feedback = card.querySelector('.quiz-feedback');

    q.options.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        const allBtns = optsWrap.querySelectorAll('.quiz-opt');
        allBtns.forEach(b => (b.disabled = true));
        if (opt.correct) {
          btn.classList.add('correct');
          feedback.innerHTML = `<strong>Правильно!</strong> ${q.explanation}`;
        } else {
          btn.classList.add('wrong');
          allBtns.forEach((b, bIdx) => {
            if (q.options[bIdx].correct) b.classList.add('correct');
          });
          feedback.innerHTML = `<strong>Не зовсім.</strong> ${q.explanation}`;
        }
        feedback.classList.remove('hidden');
      });
      optsWrap.appendChild(btn);
    });

    els.quizContent.appendChild(card);
  });
}

// ---- Coefficient Listeners ----
function handleAChange(rawVal) {
  let val = parseFloat(rawVal);
  if (Number.isNaN(val)) return;
  if (Math.abs(val) < 0.1) {
    val = state.a > 0 ? -0.5 : 0.5;
  }
  state.a = Math.max(-5, Math.min(5, val));
  syncInputsFromState();
  recompute(false);
}

function handleBChange(rawVal) {
  const val = parseFloat(rawVal);
  if (Number.isNaN(val)) return;
  state.b = Math.max(-10, Math.min(10, val));
  syncInputsFromState();
  recompute(false);
}

function handleCChange(rawVal) {
  const val = parseFloat(rawVal);
  if (Number.isNaN(val)) return;
  state.c = Math.max(-10, Math.min(10, val));
  syncInputsFromState();
  recompute(false);
}

els.sliderA.addEventListener('input', (e) => handleAChange(e.target.value));
els.inputA.addEventListener('change', (e) => handleAChange(e.target.value));
els.sliderB.addEventListener('input', (e) => handleBChange(e.target.value));
els.inputB.addEventListener('change', (e) => handleBChange(e.target.value));
els.sliderC.addEventListener('input', (e) => handleCChange(e.target.value));
els.inputC.addEventListener('change', (e) => handleCChange(e.target.value));

// ---- Mode & Playback Listeners ----
els.modeTabs.forEach(tab => {
  tab.addEventListener('click', () => setMode(tab.dataset.mode));
});

els.guideTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    state.guideTab = tab.dataset.panel;
    els.guideTabs.forEach(t => t.classList.toggle('active', t === tab));
    els.stepsContent.classList.toggle('hidden', state.guideTab !== 'steps');
    els.quizContent.classList.toggle('hidden', state.guideTab !== 'quiz');
  });
});

els.prevStepBtn.addEventListener('click', () => {
  stopPlayback();
  setStep(state.step - 1, true);
});

els.nextStepBtn.addEventListener('click', () => {
  stopPlayback();
  setStep(state.step + 1, true);
});

els.replayStepBtn.addEventListener('click', () => {
  graph.setModeAndStep(state.mode, state.step, true);
});

els.playPauseBtn.addEventListener('click', () => {
  if (state.isPlaying) stopPlayback();
  else startPlayback();
});

els.speedBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    state.speed = parseFloat(btn.dataset.speed);
    graph.setSpeed(state.speed);
    els.speedBtns.forEach(b => b.classList.toggle('active', b === btn));
  });
});

// Layers checkboxes
els.layersBar.querySelectorAll('input[data-layer]').forEach(cb => {
  cb.addEventListener('change', () => {
    graph.setLayers({ [cb.dataset.layer]: cb.checked });
  });
});

// Canvas tools
els.zoomInBtn.addEventListener('click', () => graph.zoom(1.2));
els.zoomOutBtn.addEventListener('click', () => graph.zoom(0.83));
els.recenterBtn.addEventListener('click', () => graph.autoFrame(state.data));

// ---- PDF Studio Modal ----
function updatePdfPreview() {
  const snapshotUrl = state.pdfMode === 'with-example'
    ? graph.exportSnapshotDataUrl(state.data)
    : '';
  renderPdfPreview(els.pdfPreviewRoot, state.data, state.pdfMode, snapshotUrl);
}

els.openPdfBtn.addEventListener('click', () => {
  stopPlayback();
  updatePdfPreview();
  els.pdfModal.classList.remove('hidden');
});

els.closePdfBtn.addEventListener('click', () => {
  els.pdfModal.classList.add('hidden');
});

els.pdfModal.addEventListener('click', (e) => {
  if (e.target === els.pdfModal) {
    els.pdfModal.classList.add('hidden');
  }
});

els.pdfOptionBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    state.pdfMode = btn.dataset.pdfMode;
    els.pdfOptionBtns.forEach(b => b.classList.toggle('active', b === btn));
    updatePdfPreview();
  });
});

els.printPdfBtn.addEventListener('click', () => {
  window.print();
});

els.downloadPdfBtn.addEventListener('click', async () => {
  const originalText = els.downloadPdfBtn.textContent;
  els.downloadPdfBtn.disabled = true;
  els.downloadPdfBtn.textContent = '⏳ Генеруємо PDF...';
  try {
    const suffix = state.pdfMode === 'with-example' ? '_z_prykladom' : '';
    await downloadPdfFromPreview(els.pdfPreviewRoot, `pamyatka_kvadratychna_funktsiya_9_klas${suffix}.pdf`);
  } finally {
    els.downloadPdfBtn.disabled = false;
    els.downloadPdfBtn.textContent = originalText;
  }
});

// Keyboard shortcuts (Left/Right arrows for steps, Escape for modal)
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !els.pdfModal.classList.contains('hidden')) {
    els.pdfModal.classList.add('hidden');
    return;
  }
  if (document.activeElement.tagName === 'INPUT') return;
  if (state.mode !== 'explore') {
    if (e.key === 'ArrowRight') {
      stopPlayback();
      setStep(state.step + 1, true);
    } else if (e.key === 'ArrowLeft') {
      stopPlayback();
      setStep(state.step - 1, true);
    }
  }
});

// Initial boot
initPresets();
syncInputsFromState();
recompute(true);
