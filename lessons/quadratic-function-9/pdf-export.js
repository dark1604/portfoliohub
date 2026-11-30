import { fmtNum, fmtSigned } from './math-engine.js';

/**
 * Builds the HTML for Page 1 (Theory cheatsheet)
 * and optional Page 2 (Worked example for the currently selected function).
 */
export function renderPdfPreview(container, data, mode, graphSnapshotUrl) {
  const theoryPage = buildTheoryPageHtml();
  const examplePage = mode === 'with-example' ? buildExamplePageHtml(data, graphSnapshotUrl) : '';
  container.innerHTML = theoryPage + examplePage;
}

function buildTheoryPageHtml() {
  return `
    <article class="a4-page" data-page="1">
      <div class="sheet-header">
        <div>
          <h1>Пам’ятка: Квадратична функція</h1>
          <div style="font-size:12px; color:#52525b; margin-top:2px;">Алгебра • 9 клас • Алгоритм побудови та дослідження</div>
        </div>
        <span class="sheet-badge">y = ax² + bx + c (a ≠ 0)</span>
      </div>

      <div class="sheet-formula-strip">
        <div><strong>Формула:</strong> <span style="font-family:Consolas,'Fira Code',monospace; font-weight:700; color:#5b21b6;">y = ax² + bx + c</span> (де a ≠ 0)</div>
        <div><strong>Графік:</strong> парабола</div>
        <div><strong>Вісь симетрії:</strong> <span style="font-family:Consolas,'Fira Code',monospace; font-weight:700;">x = x₀</span></div>
      </div>

      <div class="sheet-visuals-row">
        <div class="mini-diagram-box">
          <div style="text-align:center;">
            <svg width="86" height="58" viewBox="0 0 86 58">
              <line x1="6" y1="48" x2="80" y2="48" stroke="#a1a1aa" stroke-width="1"/>
              <path d="M16 10 Q43 68 70 10" fill="none" stroke="#10b981" stroke-width="2.6" stroke-linecap="round"/>
              <circle cx="43" cy="39" r="3" fill="#f59e0b"/>
            </svg>
            <div style="font-size:11px; font-weight:700; color:#065f46;">a &gt; 0 — вітки вгору 😊</div>
          </div>
          <div style="text-align:center;">
            <svg width="86" height="58" viewBox="0 0 86 58">
              <line x1="6" y1="14" x2="80" y2="14" stroke="#a1a1aa" stroke-width="1"/>
              <path d="M16 50 Q43 -8 70 50" fill="none" stroke="#e11d48" stroke-width="2.6" stroke-linecap="round"/>
              <circle cx="43" cy="21" r="3" fill="#f59e0b"/>
            </svg>
            <div style="font-size:11px; font-weight:700; color:#9f1239;">a &lt; 0 — вітки вниз ☹️</div>
          </div>
        </div>

        <div class="mini-diagram-box">
          <div style="text-align:center;">
            <svg width="68" height="54" viewBox="0 0 68 54">
              <line x1="4" y1="32" x2="64" y2="32" stroke="#71717a" stroke-width="1.2"/>
              <path d="M12 8 Q34 62 56 8" fill="none" stroke="#7c3aed" stroke-width="2.2"/>
              <circle cx="22" cy="32" r="2.6" fill="#e11d48"/>
              <circle cx="46" cy="32" r="2.6" fill="#e11d48"/>
            </svg>
            <div style="font-size:10.5px; font-weight:700;">D &gt; 0 (2 нулі)</div>
          </div>
          <div style="text-align:center;">
            <svg width="68" height="54" viewBox="0 0 68 54">
              <line x1="4" y1="38" x2="64" y2="38" stroke="#71717a" stroke-width="1.2"/>
              <path d="M12 8 Q34 68 56 8" fill="none" stroke="#7c3aed" stroke-width="2.2"/>
              <circle cx="34" cy="38" r="2.8" fill="#e11d48"/>
            </svg>
            <div style="font-size:10.5px; font-weight:700;">D = 0 (1 нуль)</div>
          </div>
          <div style="text-align:center;">
            <svg width="68" height="54" viewBox="0 0 68 54">
              <line x1="4" y1="44" x2="64" y2="44" stroke="#71717a" stroke-width="1.2"/>
              <path d="M12 6 Q34 52 56 6" fill="none" stroke="#7c3aed" stroke-width="2.2"/>
            </svg>
            <div style="font-size:10.5px; font-weight:700;">D &lt; 0 (немає)</div>
          </div>
        </div>
      </div>

      <div>
        <h2 class="sheet-section-title">Частина 1. Як побудувати графік (5 кроків)</h2>
        <div class="sheet-steps-grid">
          <div class="sheet-step-row">
            <div class="sheet-step-num">1</div>
            <div>
              <strong>Визнач напрям віток параболи</strong> (дивимося на число <strong>a</strong>):
              якщо <strong>a &gt; 0</strong> — вітки напрямлені <strong>вгору</strong> (як посмішка 😊);
              якщо <strong>a &lt; 0</strong> — вітки напрямлені <strong>вниз</strong> (як сумна дуга ☹️).
            </div>
          </div>
          <div class="sheet-step-row">
            <div class="sheet-step-num">2</div>
            <div>
              <strong>Знайди вершину параболи (x₀; y₀):</strong>
              обчисли <strong>x₀ = −b / (2a)</strong>, потім підстав x₀ у формулу замість x, щоб знайти <strong>y₀</strong>.
              Познач вершину на площині та проведи пунктиром <strong>вісь симетрії x = x₀</strong>.
            </div>
          </div>
          <div class="sheet-step-row">
            <div class="sheet-step-num">3</div>
            <div>
              <strong>Знайди точку перетину з віссю Oy:</strong>
              це завжди точка <strong>(0; c)</strong>. Вона одразу показує, де графік перетинає вертикальну вісь.
            </div>
          </div>
          <div class="sheet-step-row">
            <div class="sheet-step-num">4</div>
            <div>
              <strong>Знайди нулі функції (перетин з віссю Ox):</strong>
              розв’яжи рівняння <strong>ax² + bx + c = 0</strong> (через D = b² − 4ac або теорему Вієта).
              Два корені → точки (x₁; 0) і (x₂; 0); один корінь → вершина торкається Ox; D &lt; 0 → перетину з Ox немає.
            </div>
          </div>
          <div class="sheet-step-row">
            <div class="sheet-step-num">5</div>
            <div>
              <strong>Додай симетричні точки та проведи лінію:</strong>
              відклади точку, симетричну до (0; c) відносно осі симетрії (за потреби знайди ще 1–2 симетричні пари).
              Плавно з’єднай усі точки (не під лінійку!).
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 class="sheet-section-title">Частина 2. Як дослідити функцію (6 властивостей)</h2>
        <div class="sheet-props-grid">
          <div class="sheet-prop-card">
            <strong>1. Область визначення D(y)</strong>
            Завжди всі дійсні числа: <strong>x ∈ (−∞; +∞)</strong>.
          </div>
          <div class="sheet-prop-card">
            <strong>2. Область значень E(y)</strong>
            • якщо a &gt; 0: <strong>y ∈ [y₀; +∞)</strong>;<br/>
            • якщо a &lt; 0: <strong>y ∈ (−∞; y₀]</strong>.
          </div>
          <div class="sheet-prop-card">
            <strong>3. Нулі функції</strong>
            Значення <strong>x</strong>, при яких <strong>y = 0</strong> (точки перетину графіка з віссю Ox).
          </div>
          <div class="sheet-prop-card">
            <strong>4. Проміжки знакосталості</strong>
            • <strong>y &gt; 0</strong> — проміжки x, де графік <strong>над</strong> віссю Ox;<br/>
            • <strong>y &lt; 0</strong> — проміжки x, де графік <strong>під</strong> віссю Ox.
          </div>
          <div class="sheet-prop-card">
            <strong>5. Проміжки зростання і спадання</strong>
            • a &gt; 0: спадає на (−∞; x₀], зростає на [x₀; +∞);<br/>
            • a &lt; 0: зростає на (−∞; x₀], спадає на [x₀; +∞).
          </div>
          <div class="sheet-prop-card">
            <strong>6. Найбільше / найменше значення</strong>
            • a &gt; 0 → найменше <strong>yₘᵢₙ = y₀</strong> (при x = x₀);<br/>
            • a &lt; 0 → найбільше <strong>yₘₐₓ = y₀</strong> (при x = x₀).
          </div>
        </div>
      </div>

      <div class="sheet-footer">
        <span>Освітній простір • Алгебра 9 клас</span>
        <span>Сторінка 1 — Теоретична пам’ятка</span>
      </div>
    </article>
  `;
}

function buildExamplePageHtml(d, graphSnapshotUrl) {
  const rootsCalc = d.rootType === 'two'
    ? `D = ${fmtSigned(d.b)}² − 4·${fmtSigned(d.a)}·${fmtSigned(d.c)} = <strong>${fmtNum(d.D)} &gt; 0</strong> → x₁ = ${fmtNum(d.roots[0])}, x₂ = ${fmtNum(d.roots[1])}`
    : d.rootType === 'one'
      ? `D = <strong>0</strong> → один нуль x = ${fmtNum(d.roots[0])} (вершина на Ox)`
      : `D = ${fmtNum(d.D)} <strong>&lt; 0</strong> → нулів немає (не перетинає Ox)`;

  return `
    <article class="a4-page" data-page="2">
      <div class="sheet-header">
        <div>
          <h1>Зразок розв’язання та дослідження</h1>
          <div style="font-size:12px; color:#52525b; margin-top:2px;">Приклад для функції з інтерактивної лабораторії</div>
        </div>
        <span class="sheet-badge">${d.formula.html}</span>
      </div>

      <div class="sheet-example-layout">
        <div>
          <h2 class="sheet-section-title" style="margin-top:0;">Графік функції</h2>
          <img src="${graphSnapshotUrl}" alt="Графік функції ${d.formula.text}" class="sheet-graph-img" />
          <div style="margin-top:8px; font-size:11.5px; color:#52525b; display:flex; flex-wrap:wrap; gap:10px;">
            <span>🟠 Вершина: (${fmtNum(d.vertex.x)}; ${fmtNum(d.vertex.y)})</span>
            <span>🟢 Oy: (0; ${fmtNum(d.yIntercept.y)})</span>
            <span>🔴 Нулі: ${d.roots.length ? d.roots.map(r => `(${fmtNum(r)}; 0)`).join(', ') : 'немає'}</span>
          </div>
        </div>

        <div>
          <h2 class="sheet-section-title" style="margin-top:0;">Побудова (5 кроків)</h2>
          <div class="sheet-steps-grid">
            <div class="sheet-step-row">
              <div class="sheet-step-num">1</div>
              <div><strong>Вітки:</strong> a = ${fmtNum(d.a)} ${d.opensUp ? '&gt; 0 → вгору 😊' : '&lt; 0 → вниз ☹️'}.</div>
            </div>
            <div class="sheet-step-row">
              <div class="sheet-step-num">2</div>
              <div>
                <strong>Вершина:</strong> x₀ = −${fmtSigned(d.b)} / (2·${fmtSigned(d.a)}) = <strong>${fmtNum(d.vertex.x)}</strong>;<br/>
                y₀ = <strong>${fmtNum(d.vertex.y)}</strong> → V(${fmtNum(d.vertex.x)}; ${fmtNum(d.vertex.y)}), вісь x = ${fmtNum(d.vertex.x)}.
              </div>
            </div>
            <div class="sheet-step-row">
              <div class="sheet-step-num">3</div>
              <div><strong>Перетин з Oy:</strong> точка <strong>(0; ${fmtNum(d.yIntercept.y)})</strong>.</div>
            </div>
            <div class="sheet-step-row">
              <div class="sheet-step-num">4</div>
              <div><strong>Нулі (Ox):</strong> ${rootsCalc}.</div>
            </div>
            <div class="sheet-step-row">
              <div class="sheet-step-num">5</div>
              <div>
                <strong>Симетрія:</strong> ${d.symYIntercept
                  ? `симетрична до (0; ${fmtNum(d.yIntercept.y)}) → (${fmtNum(d.symYIntercept.x)}; ${fmtNum(d.symYIntercept.y)}).`
                  : `вісь симетрії збігається з Oy; беремо (±1; ${fmtNum(d.evalY(1))}).`
                }
              </div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 class="sheet-section-title"><span>Повне дослідження функції ${d.formula.html}</span></h2>
        <div class="sheet-props-grid">
          <div class="sheet-prop-card">
            <strong>1. Область визначення D(y)</strong>
            x ∈ ${d.domainText}
          </div>
          <div class="sheet-prop-card">
            <strong>2. Область значень E(y)</strong>
            y ∈ <strong>${d.rangeText}</strong>
          </div>
          <div class="sheet-prop-card">
            <strong>3. Нулі функції (y = 0)</strong>
            ${d.zerosText}
          </div>
          <div class="sheet-prop-card">
            <strong>4. Проміжки знакосталості</strong>
            • y &gt; 0 при x ∈ <strong>${d.positiveText}</strong><br/>
            • y &lt; 0 при x ∈ <strong>${d.negativeText}</strong>
          </div>
          <div class="sheet-prop-card">
            <strong>5. Зростання і спадання</strong>
            • Зростає на <strong>${d.increasingText}</strong><br/>
            • Спадає на <strong>${d.decreasingText}</strong>
          </div>
          <div class="sheet-prop-card">
            <strong>6. ${d.extremaLabel}</strong>
            <strong>${d.extremaText}</strong>
          </div>
        </div>
      </div>

      <div class="sheet-footer">
        <span>Коефіцієнти: a = ${fmtNum(d.a)}, b = ${fmtNum(d.b)}, c = ${fmtNum(d.c)}</span>
        <span>Сторінка 2 — Зразок дослідження</span>
      </div>
    </article>
  `;
}

/**
 * Generates and downloads a real multi-page A4 .pdf file using html2canvas + jsPDF.
 * Falls back cleanly to window.print() if offline or libraries unavailable.
 */
export async function downloadPdfFromPreview(previewRoot, filename = 'pamyatka_kvadratychna_funktsiya_9_klas.pdf') {
  const pages = previewRoot.querySelectorAll('.a4-page');
  if (!pages.length) return;

  if (typeof window.html2canvas !== 'function' || !window.jspdf || !window.jspdf.jsPDF) {
    window.print();
    return;
  }

  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();

  for (let i = 0; i < pages.length; i++) {
    const pageEl = pages[i];
    const canvas = await window.html2canvas(pageEl, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false
    });
    const imgData = canvas.toDataURL('image/png');
    if (i > 0) pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST');
  }

  pdf.save(filename);
}
