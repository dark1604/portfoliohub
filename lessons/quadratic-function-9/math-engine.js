/**
 * Math Engine for Quadratic Function y = ax² + bx + c (9th Grade Algebra)
 * Provides exact analysis, clean Ukrainian formatting, intervals, and mini-quiz generation.
 */

export const PRESETS = [
  { name: 'Класична (D > 0)', a: 1, b: -4, c: 3, desc: 'Вітки вгору, 2 нулі' },
  { name: 'Вітки вниз (D > 0)', a: -1, b: 2, c: 3, desc: 'Вітки вниз, 2 нулі' },
  { name: 'Дотик до Ox (D = 0)', a: 1, b: -4, c: 4, desc: 'Вершина на осі Ox' },
  { name: 'Без нулів (a > 0)', a: 1, b: -2, c: 3, desc: 'Увесь графік над Ox' },
  { name: 'Без нулів (a < 0)', a: -0.5, b: 2, c: -3, desc: 'Увесь графік під Ox' },
  { name: 'Базова y = x²', a: 1, b: 0, c: 0, desc: 'Вершина у (0; 0)' }
];

export function roundNum(n, digits = 2) {
  if (Math.abs(n) < 1e-9) return 0;
  return Math.round(n * Math.pow(10, digits)) / Math.pow(10, digits);
}

export function fmtNum(n, digits = 2) {
  const r = roundNum(n, digits);
  if (Object.is(r, -0) || r === 0) return '0';
  // Use Ukrainian decimal comma or dot? Standard math in school often uses dot or comma; dot is unambiguous with semicolon (x; y)
  return String(r);
}

export function fmtSigned(n) {
  const r = roundNum(n, 2);
  if (r < 0) return `(${r})`;
  return String(r);
}

/**
 * Formats y = ax² + bx + c cleanly as HTML and plain text
 */
export function formatFormula(a, b, c) {
  const parts = [];

  // ax² term
  if (a === 1) parts.push('x<sup>2</sup>');
  else if (a === -1) parts.push('−x<sup>2</sup>');
  else if (a < 0) parts.push(`−${fmtNum(Math.abs(a))}x<sup>2</sup>`);
  else parts.push(`${fmtNum(a)}x<sup>2</sup>`);

  // bx term
  if (b !== 0) {
    const absB = Math.abs(b);
    const sign = b > 0 ? ' + ' : ' − ';
    const coeff = absB === 1 ? '' : fmtNum(absB);
    parts.push(`${sign}${coeff}x`);
  }

  // c term
  if (c !== 0) {
    const sign = c > 0 ? ' + ' : ' − ';
    parts.push(`${sign}${fmtNum(Math.abs(c))}`);
  }

  const html = `y = ${parts.join('')}`;
  const text = html.replace(/<sup>2<\/sup>/g, '²');
  return { html, text };
}

/**
 * Complete mathematical analysis of y = ax² + bx + c
 */
export function analyzeQuadratic(a, b, c) {
  // Ensure a != 0
  if (Math.abs(a) < 1e-9) a = 1;

  const evalY = (x) => a * x * x + b * x + c;

  // 1. Direction of branches
  const opensUp = a > 0;

  // 2. Vertex (x0, y0)
  const x0 = roundNum(-b / (2 * a), 4);
  const y0 = roundNum(evalY(x0), 4);

  // 3. Y-intercept
  const yIntercept = { x: 0, y: roundNum(c, 4) };

  // 4. Discriminant & Zeros
  const D = roundNum(b * b - 4 * a * c, 4);
  let roots = [];
  let rootType = 'none'; // 'two' | 'one' | 'none'

  if (D > 1e-7) {
    const sqrtD = Math.sqrt(D);
    const r1 = roundNum((-b - sqrtD) / (2 * a), 4);
    const r2 = roundNum((-b + sqrtD) / (2 * a), 4);
    roots = [Math.min(r1, r2), Math.max(r1, r2)];
    rootType = 'two';
  } else if (Math.abs(D) <= 1e-7) {
    roots = [x0];
    rootType = 'one';
  }

  // 5. Symmetric point to (0; c) and extra helper points
  const symYIntercept = Math.abs(x0) > 1e-4
    ? { x: roundNum(2 * x0, 4), y: roundNum(c, 4) }
    : null;

  // Pick nice symmetric helper pairs if needed
  const helperPoints = [];
  const candidateOffsets = [1, 2, 3];
  for (const dx of candidateOffsets) {
    const px1 = roundNum(x0 - dx, 2);
    const px2 = roundNum(x0 + dx, 2);
    const py = roundNum(evalY(px1), 2);
    // Avoid duplicating (0; c) or roots
    const isYInt = Math.abs(px1) < 1e-3 || Math.abs(px2) < 1e-3;
    const isRoot = roots.some(r => Math.abs(px1 - r) < 1e-3 || Math.abs(px2 - r) < 1e-3);
    if (!isYInt && !isRoot) {
      helperPoints.push({ left: { x: px1, y: py }, right: { x: px2, y: py } });
      if (helperPoints.length >= 2) break;
    }
  }
  // If we still don't have any helper points, force dx = 1 and dx = 2
  if (helperPoints.length === 0) {
    for (const dx of [1, 2]) {
      const px1 = roundNum(x0 - dx, 2);
      const px2 = roundNum(x0 + dx, 2);
      const py = roundNum(evalY(px1), 2);
      helperPoints.push({ left: { x: px1, y: py }, right: { x: px2, y: py } });
    }
  }

  // 6. Range E(y)
  const rangeText = opensUp
    ? `[${fmtNum(y0)}; +∞)`
    : `(−∞; ${fmtNum(y0)}]`;

  // 7. Sign intervals (проміжки знакосталості)
  let positiveText = '';
  let negativeText = '';
  // Structured intervals for canvas shading: array of [start, end] where null means ±∞
  let positiveIntervals = [];
  let negativeIntervals = [];

  if (opensUp) {
    if (rootType === 'two') {
      const [x1, x2] = roots;
      positiveText = `(−∞; ${fmtNum(x1)}) ∪ (${fmtNum(x2)}; +∞)`;
      negativeText = `(${fmtNum(x1)}; ${fmtNum(x2)})`;
      positiveIntervals = [[null, x1], [x2, null]];
      negativeIntervals = [[x1, x2]];
    } else if (rootType === 'one') {
      positiveText = `(−∞; ${fmtNum(x0)}) ∪ (${fmtNum(x0)}; +∞)`;
      negativeText = 'немає (∅)';
      positiveIntervals = [[null, x0], [x0, null]];
      negativeIntervals = [];
    } else {
      positiveText = '(−∞; +∞) — при всіх x';
      negativeText = 'немає (∅)';
      positiveIntervals = [[null, null]];
      negativeIntervals = [];
    }
  } else {
    if (rootType === 'two') {
      const [x1, x2] = roots;
      positiveText = `(${fmtNum(x1)}; ${fmtNum(x2)})`;
      negativeText = `(−∞; ${fmtNum(x1)}) ∪ (${fmtNum(x2)}; +∞)`;
      positiveIntervals = [[x1, x2]];
      negativeIntervals = [[null, x1], [x2, null]];
    } else if (rootType === 'one') {
      positiveText = 'немає (∅)';
      negativeText = `(−∞; ${fmtNum(x0)}) ∪ (${fmtNum(x0)}; +∞)`;
      positiveIntervals = [];
      negativeIntervals = [[null, x0], [x0, null]];
    } else {
      positiveText = 'немає (∅)';
      negativeText = '(−∞; +∞) — при всіх x';
      positiveIntervals = [];
      negativeIntervals = [[null, null]];
    }
  }

  // 8. Monotonicity (проміжки зростання і спадання)
  const increasingText = opensUp
    ? `[${fmtNum(x0)}; +∞)`
    : `(−∞; ${fmtNum(x0)}]`;
  const decreasingText = opensUp
    ? `(−∞; ${fmtNum(x0)}]`
    : `[${fmtNum(x0)}; +∞)`;

  // 9. Extrema (найбільше або найменше значення)
  const extremaType = opensUp ? 'min' : 'max';
  const extremaLabel = opensUp ? 'Найменше значення' : 'Найбільше значення';
  const extremaSymbol = opensUp ? 'yₘᵢₙ' : 'yₘₐₓ';
  const extremaText = `${extremaSymbol} = ${fmtNum(y0)} (при x = ${fmtNum(x0)})`;

  // Zeros text
  let zerosText = '';
  if (rootType === 'two') {
    zerosText = `x₁ = ${fmtNum(roots[0])},  x₂ = ${fmtNum(roots[1])}`;
  } else if (rootType === 'one') {
    zerosText = `x = ${fmtNum(roots[0])} (один нуль — вершина)`;
  } else {
    zerosText = 'немає (D < 0, графік не перетинає Ox)';
  }

  return {
    a, b, c,
    formula: formatFormula(a, b, c),
    evalY,
    opensUp,
    vertex: { x: x0, y: y0 },
    yIntercept,
    symYIntercept,
    D,
    roots,
    rootType,
    helperPoints,
    domainText: '(−∞; +∞)',
    rangeText,
    zerosText,
    positiveText,
    negativeText,
    positiveIntervals,
    negativeIntervals,
    increasingText,
    decreasingText,
    extremaType,
    extremaLabel,
    extremaSymbol,
    extremaText
  };
}

/**
 * Generates 4 interactive self-check questions for the current function
 */
export function generateQuiz(data) {
  const { a, vertex, rootType, roots, opensUp } = data;

  // Q1: Direction
  const q1 = {
    id: 'q1',
    question: `Куди напрямлені вітки параболи ${data.formula.text}?`,
    options: [
      { label: 'Вгору (a > 0)', correct: opensUp },
      { label: 'Вниз (a < 0)', correct: !opensUp }
    ],
    explanation: `Коефіцієнт a = ${fmtNum(a)} ${opensUp ? '> 0, тому вітки напрямлені вгору 😊' : '< 0, тому вітки напрямлені вниз ☹️'}.`
  };

  // Q2: Vertex x0
  const x0 = roundNum(vertex.x, 2);
  const wrongX1 = roundNum(-x0 === x0 ? x0 + 2 : -x0, 2);
  const wrongX2 = roundNum(x0 + 1, 2);
  const wrongX3 = roundNum(x0 - 2, 2);
  const xOpts = shuffleUnique([x0, wrongX1, wrongX2, wrongX3]);
  const q2 = {
    id: 'q2',
    question: 'Чому дорівнює абсциса вершини параболи x₀?',
    options: xOpts.map(v => ({ label: `x₀ = ${fmtNum(v)}`, correct: Math.abs(v - x0) < 1e-6 })),
    explanation: `За формулою x₀ = −b / (2a) = −${fmtSigned(data.b)} / (2 · ${fmtSigned(a)}) = ${fmtNum(x0)}.`
  };

  // Q3: Number of zeros
  const count = rootType === 'two' ? 2 : rootType === 'one' ? 1 : 0;
  const q3 = {
    id: 'q3',
    question: 'Скільки точок перетину з віссю Ox (нулів) має ця функція?',
    options: [
      { label: 'Дві точки (D > 0)', correct: count === 2 },
      { label: 'Одну точку (D = 0)', correct: count === 1 },
      { label: 'Жодної (D < 0)', correct: count === 0 }
    ],
    explanation: `Дискримінант D = ${fmtNum(data.D)}, отже ${
      count === 2 ? `є два нулі: x₁ = ${fmtNum(roots[0])}, x₂ = ${fmtNum(roots[1])}.`
      : count === 1 ? `є один нуль у вершині x = ${fmtNum(roots[0])}.`
      : 'коренів немає, парабола не перетинає вісь Ox.'
    }`
  };

  // Q4: Extrema
  const y0 = roundNum(vertex.y, 2);
  const q4 = {
    id: 'q4',
    question: 'Яке екстремальне значення має ця функція?',
    options: [
      { label: `Найменше значення yₘᵢₙ = ${fmtNum(y0)}`, correct: opensUp },
      { label: `Найбільше значення yₘₐₓ = ${fmtNum(y0)}`, correct: !opensUp },
      { label: `Найменше значення yₘᵢₙ = ${fmtNum(x0)}`, correct: false }
    ],
    explanation: `Оскільки вітки напрямлені ${opensUp ? 'вгору' : 'вниз'}, у вершині (${fmtNum(x0)}; ${fmtNum(y0)}) функція набуває ${opensUp ? 'найменшого' : 'найбільшого'} значення y = ${fmtNum(y0)}.`
  };

  return [q1, q2, q3, q4];
}

function shuffleUnique(arr) {
  const unique = [];
  for (const item of arr) {
    if (!unique.some(u => Math.abs(u - item) < 1e-6)) unique.push(item);
  }
  while (unique.length < 3) unique.push(unique[unique.length - 1] + 1);
  // Deterministic-ish shuffle
  return unique.sort((a, b) => a - b);
}
