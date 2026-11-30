import { fmtNum } from './math-engine.js';

/**
 * High-DPI Interactive Animated Coordinate Plane for Quadratic Functions
 */
export class QuadraticCanvas {
  constructor(canvas, onHoverCallback) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onHover = onHoverCallback || (() => {});

    // Viewport in math coordinates
    this.centerX = 1.5;
    this.centerY = 0.5;
    this.scale = 46; // pixels per math unit
    this.minScale = 18;
    this.maxScale = 110;

    // Interaction state
    this.isDragging = false;
    this.dragStart = { x: 0, y: 0 };
    this.mousePos = null; // screen coords

    // Current render state
    this.data = null;
    this.mode = 'build'; // 'build' | 'analyze' | 'explore'
    this.step = 1; // 1..5 for build, 1..6 for analyze
    this.layers = {
      vertex: true,
      axis: true,
      yIntercept: true,
      roots: true,
      signs: false,
      monotonicity: false,
      grid: true
    };

    // Animation state
    this.stepStartTime = performance.now();
    this.animSpeed = 1;
    this.rafId = null;
    this.forceLightTheme = false;

    this._bindEvents();
    this._startLoop();
  }

  _getTheme() {
    const dark = !this.forceLightTheme && document.documentElement.classList.contains('dark');
    if (dark) {
      return {
        dark: true,
        bg: '#121216',
        gridMinor: '#1e1e24',
        gridMajor: '#2a2a33',
        axis: '#71717a',
        axisText: '#a1a1aa',
        curve: '#a78bfa',
        curveGhost: 'rgba(167, 139, 250, 0.22)',
        pointStroke: '#121216',
        labelBg: 'rgba(24, 24, 27, 0.92)',
        labelBorder: '#3f3f46',
        labelText: '#f4f4f5',
        axisLabel: '#fbbf24',
        badgeIndigo: ['#2e1065', '#ddd6fe', '#7c3aed'],
        badgeTeal: ['#042f2e', '#5eead4', '#0d9488'],
        badgeRose: ['#4c0519', '#fda4af', '#e11d48'],
        badgeEmerald: ['#064e3b', '#6ee7b7', '#10b981']
      };
    }
    return {
      dark: false,
      bg: '#ffffff',
      gridMinor: '#f4f4f5',
      gridMajor: '#e4e4e7',
      axis: '#71717a',
      axisText: '#52525b',
      curve: '#7c3aed',
      curveGhost: 'rgba(124, 58, 237, 0.16)',
      pointStroke: '#ffffff',
      labelBg: 'rgba(255, 255, 255, 0.94)',
      labelBorder: '#e4e4e7',
      labelText: '#09090b',
      axisLabel: '#b45309',
      badgeIndigo: ['#f5f3ff', '#5b21b6', '#c4b5fd'],
      badgeTeal: ['#f0fdfa', '#115e59', '#5eead4'],
      badgeRose: ['#fff1f2', '#be123c', '#fda4af'],
      badgeEmerald: ['#ecfdf5', '#065f46', '#6ee7b7']
    };
  }

  setData(data, autoCenter = false) {
    this.data = data;
    if (autoCenter && data) {
      this.autoFrame(data);
    }
  }

  setModeAndStep(mode, step, resetAnim = true) {
    this.mode = mode;
    this.step = step;
    if (resetAnim) {
      this.stepStartTime = performance.now();
    }
  }

  setSpeed(speed) {
    this.animSpeed = speed;
  }

  setLayers(layers) {
    this.layers = { ...this.layers, ...layers };
  }

  autoFrame(data) {
    if (!data) return;
    // Frame nicely around vertex, y-intercept, and roots
    const xs = [0, data.vertex.x];
    const ys = [0, data.vertex.y, data.yIntercept.y];
    if (data.roots.length) {
      xs.push(...data.roots);
    }
    if (data.symYIntercept) {
      xs.push(data.symYIntercept.x);
    }

    const minX = Math.min(...xs) - 2.5;
    const maxX = Math.max(...xs) + 2.5;
    const minY = Math.min(...ys) - 2.5;
    const maxY = Math.max(...ys) + 2.5;

    this.centerX = (minX + maxX) / 2;
    this.centerY = (minY + maxY) / 2;

    const rect = this.canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const spanX = Math.max(maxX - minX, 8);
      const spanY = Math.max(maxY - minY, 8);
      const targetScale = Math.min(rect.width / spanX, rect.height / spanY) * 0.88;
      this.scale = Math.max(this.minScale, Math.min(68, targetScale));
    }
  }

  zoom(factor) {
    this.scale = Math.max(this.minScale, Math.min(this.maxScale, this.scale * factor));
  }

  // Coordinate transforms
  toScreenX(mx, width) {
    return width / 2 + (mx - this.centerX) * this.scale;
  }

  toScreenY(my, height) {
    return height / 2 - (my - this.centerY) * this.scale;
  }

  toMathX(sx, width) {
    return this.centerX + (sx - width / 2) / this.scale;
  }

  toMathY(sy, height) {
    return this.centerY - (sy - height / 2) / this.scale;
  }

  _bindEvents() {
    this.canvas.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.dragStart = { x: e.clientX, y: e.clientY };
      this.canvas.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (this.isDragging) {
        const dx = e.clientX - this.dragStart.x;
        const dy = e.clientY - this.dragStart.y;
        this.centerX -= dx / this.scale;
        this.centerY += dy / this.scale;
        this.dragStart = { x: e.clientX, y: e.clientY };
      }

      if (
        e.clientX >= rect.left && e.clientX <= rect.right &&
        e.clientY >= rect.top && e.clientY <= rect.bottom
      ) {
        this.mousePos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        const mx = this.toMathX(this.mousePos.x, rect.width);
        const my = this.toMathY(this.mousePos.y, rect.height);
        this.onHover({ x: mx, y: my, onCurveY: this.data ? this.data.evalY(mx) : null });
      } else {
        this.mousePos = null;
        this.onHover(null);
      }
    });

    window.addEventListener('mouseup', () => {
      if (this.isDragging) {
        this.isDragging = false;
        this.canvas.style.cursor = 'grab';
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.91;
      this.zoom(factor);
    }, { passive: false });

    // Touch drag support
    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        this.isDragging = true;
        this.dragStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    }, { passive: true });

    this.canvas.addEventListener('touchmove', (e) => {
      if (this.isDragging && e.touches.length === 1) {
        const dx = e.touches[0].clientX - this.dragStart.x;
        const dy = e.touches[0].clientY - this.dragStart.y;
        this.centerX -= dx / this.scale;
        this.centerY += dy / this.scale;
        this.dragStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    }, { passive: true });

    this.canvas.addEventListener('touchend', () => {
      this.isDragging = false;
    });
  }

  _startLoop() {
    const render = (now) => {
      this._drawFrame(now);
      this.rafId = requestAnimationFrame(render);
    };
    this.rafId = requestAnimationFrame(render);
  }

  _resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    return { width: rect.width, height: rect.height, dpr };
  }

  _drawFrame(now) {
    const { width, height, dpr } = this._resizeCanvas();
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    const theme = this._getTheme();
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);

    if (!this.data) {
      ctx.restore();
      return;
    }

    const elapsed = ((now - this.stepStartTime) / 1000) * this.animSpeed;

    // 1. Grid and Axes
    this._drawGridAndAxes(ctx, width, height, this.layers.grid);

    // 2. Mode-specific overlays and animations
    if (this.mode === 'build') {
      this._drawBuildMode(ctx, width, height, elapsed);
    } else if (this.mode === 'analyze') {
      this._drawAnalyzeMode(ctx, width, height, elapsed);
    } else {
      this._drawExploreMode(ctx, width, height, elapsed);
    }

    // 3. Hover crosshair / point
    if (this.mousePos && !this.isDragging) {
      this._drawHoverInspector(ctx, width, height);
    }

    ctx.restore();
  }

  _drawGridAndAxes(ctx, width, height, showGrid) {
    const theme = this._getTheme();
    const minX = Math.floor(this.toMathX(0, width)) - 1;
    const maxX = Math.ceil(this.toMathX(width, width)) + 1;
    const minY = Math.floor(this.toMathY(height, height)) - 1;
    const maxY = Math.ceil(this.toMathY(0, height)) + 1;

    // Choose grid step based on zoom
    let step = 1;
    if (this.scale < 28) step = 2;

    if (showGrid) {
      ctx.lineWidth = 1;
      for (let x = Math.floor(minX / step) * step; x <= maxX; x += step) {
        const sx = this.toScreenX(x, width);
        ctx.strokeStyle = x % 5 === 0 ? theme.gridMajor : theme.gridMinor;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, height);
        ctx.stroke();
      }
      for (let y = Math.floor(minY / step) * step; y <= maxY; y += step) {
        const sy = this.toScreenY(y, height);
        ctx.strokeStyle = y % 5 === 0 ? theme.gridMajor : theme.gridMinor;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(width, sy);
        ctx.stroke();
      }
    }

    // Main Axes
    const originX = this.toScreenX(0, width);
    const originY = this.toScreenY(0, height);

    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1.75;

    // X-axis
    if (originY >= -20 && originY <= height + 20) {
      ctx.beginPath();
      ctx.moveTo(0, originY);
      ctx.lineTo(width, originY);
      ctx.stroke();
      // Arrowhead
      ctx.fillStyle = theme.axis;
      ctx.beginPath();
      ctx.moveTo(width - 2, originY);
      ctx.lineTo(width - 11, originY - 5);
      ctx.lineTo(width - 11, originY + 5);
      ctx.closePath();
      ctx.fill();
      ctx.font = '700 13px "Inter", system-ui, sans-serif';
      ctx.fillText('x', width - 16, originY - 10);
    }

    // Y-axis
    if (originX >= -20 && originX <= width + 20) {
      ctx.beginPath();
      ctx.moveTo(originX, 0);
      ctx.lineTo(originX, height);
      ctx.stroke();
      // Arrowhead
      ctx.fillStyle = theme.axis;
      ctx.beginPath();
      ctx.moveTo(originX, 2);
      ctx.lineTo(originX - 5, 11);
      ctx.lineTo(originX + 5, 11);
      ctx.closePath();
      ctx.fill();
      ctx.font = '700 13px "Inter", system-ui, sans-serif';
      ctx.fillText('y', originX + 10, 16);
    }

    // Tick numbers
    ctx.fillStyle = theme.axisText;
    ctx.font = '500 11px Consolas, "Fira Code", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let x = Math.floor(minX / step) * step; x <= maxX; x += step) {
      if (x === 0) continue;
      const sx = this.toScreenX(x, width);
      if (sx > 18 && sx < width - 22) {
        const yPos = Math.max(6, Math.min(height - 18, originY + 5));
        ctx.fillText(String(x), sx, yPos);
      }
    }

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let y = Math.floor(minY / step) * step; y <= maxY; y += step) {
      if (y === 0) continue;
      const sy = this.toScreenY(y, height);
      if (sy > 18 && sy < height - 18) {
        const xPos = Math.max(24, Math.min(width - 8, originX - 6));
        ctx.fillText(String(y), xPos, sy);
      }
    }

    // Origin 0
    if (originX > 12 && originX < width - 12 && originY > 12 && originY < height - 12) {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('0', originX - 5, originY + 4);
    }
  }

  /**
   * BUILD MODE: 5 animated steps from code_artifact.md
   */
  _drawBuildMode(ctx, width, height, t) {
    const d = this.data;
    const step = this.step;

    // Step 1: Direction of branches (a > 0 up, a < 0 down)
    if (step === 1) {
      this._drawBranchDirectionHint(ctx, width, height, t, d.opensUp, d.a);
      return;
    }

    // Ghost curve preview lightly in steps 2-4 so student builds intuition
    const theme = this._getTheme();
    if (step >= 2 && step < 5) {
      this._drawParabolaCurve(ctx, width, height, {
        color: theme.curveGhost,
        lineWidth: 2,
        dashed: [6, 6]
      });
    }

    // Step 2+: Axis of symmetry & Vertex
    if (step >= 2) {
      const animP = step === 2 ? Math.min(1, t / 1.1) : 1;
      this._drawAxisOfSymmetry(ctx, width, height, d.vertex.x, animP);
      const vertexScale = step === 2 ? this._easeOutBack(Math.min(1, t / 0.55)) : 1;
      this._drawPoint(ctx, width, height, d.vertex.x, d.vertex.y, {
        color: '#f59e0b',
        radius: 6.5 * vertexScale,
        label: `Вершина (${fmtNum(d.vertex.x)}; ${fmtNum(d.vertex.y)})`,
        pulse: step === 2,
        t,
        labelOffset: { x: 10, y: d.opensUp ? 18 : -22 }
      });
    }

    // Step 3+: Y-intercept (0; c)
    if (step >= 3) {
      const p = step === 3 ? this._easeOutBack(Math.min(1, t / 0.55)) : 1;
      this._drawPoint(ctx, width, height, 0, d.yIntercept.y, {
        color: '#0d9488',
        radius: 6 * p,
        label: `(0; ${fmtNum(d.yIntercept.y)})`,
        pulse: step === 3,
        t,
        labelOffset: { x: -12, y: -14 },
        alignRight: true
      });
    }

    // Step 4+: Roots / Zeros (Ox intercepts)
    if (step >= 4) {
      const p = step === 4 ? this._easeOutBack(Math.min(1, t / 0.6)) : 1;
      if (d.rootType === 'two') {
        d.roots.forEach((rx, idx) => {
          this._drawPoint(ctx, width, height, rx, 0, {
            color: '#e11d48',
            radius: 6 * p,
            label: `(${fmtNum(rx)}; 0)`,
            pulse: step === 4,
            t,
            labelOffset: { x: idx === 0 ? -12 : 12, y: -16 },
            alignRight: idx === 0
          });
        });
      } else if (d.rootType === 'one') {
        this._drawPoint(ctx, width, height, d.roots[0], 0, {
          color: '#e11d48',
          radius: 7 * p,
          label: `Дотик (${fmtNum(d.roots[0])}; 0)`,
          pulse: step === 4,
          t,
          labelOffset: { x: 10, y: -18 }
        });
      } else if (step === 4) {
        // Highlight Ox axis softly to show no intersections
        const oy = this.toScreenY(0, height);
        ctx.save();
        ctx.strokeStyle = `rgba(225, 29, 72, ${0.3 + 0.25 * Math.sin(t * 4)})`;
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(0, oy);
        ctx.lineTo(width, oy);
        ctx.stroke();
        ctx.restore();
        this._drawFloatingBadge(ctx, width / 2, Math.max(46, Math.min(height - 46, oy - 28)),
          'D < 0 — перетину з віссю Ox немає', ...theme.badgeRose);
      }
    }

    // Step 5: Symmetric points + Animated parabola drawing
    if (step === 5) {
      // Phase 1 (0..0.9s): Reflect (0; c) across x = x0
      const reflP = Math.min(1, t / 0.85);
      if (d.symYIntercept) {
        this._drawSymmetryReflection(ctx, width, height, d.yIntercept, d.symYIntercept, d.vertex.x, reflP);
        if (reflP > 0.75) {
          this._drawPoint(ctx, width, height, d.symYIntercept.x, d.symYIntercept.y, {
            color: '#0d9488',
            radius: 5.5,
            label: `Симетрична (${fmtNum(d.symYIntercept.x)}; ${fmtNum(d.symYIntercept.y)})`,
            labelOffset: { x: 10, y: -12 }
          });
        }
      }

      // Helper points
      const helperP = Math.max(0, Math.min(1, (t - 0.5) / 0.6));
      if (helperP > 0) {
        d.helperPoints.slice(0, 1).forEach(pair => {
          [pair.left, pair.right].forEach(pt => {
            this._drawPoint(ctx, width, height, pt.x, pt.y, {
              color: '#6366f1',
              radius: 4.5 * helperP,
              label: `(${fmtNum(pt.x)}; ${fmtNum(pt.y)})`,
              labelOffset: { x: 8, y: 14 }
            });
          });
        });
      }

      // Phase 2 (0.8..2.2s): Smoothly draw parabola outward from vertex
      const drawProgress = Math.max(0, Math.min(1, (t - 0.75) / 1.35));
      this._drawParabolaCurve(ctx, width, height, {
        color: theme.curve,
        lineWidth: 3.2,
        progressFromVertex: drawProgress
      });
    }
  }

  /**
   * ANALYZE MODE: 6 animated properties from code_artifact.md
   */
  _drawAnalyzeMode(ctx, width, height, t) {
    const d = this.data;
    const step = this.step;
    const theme = this._getTheme();

    // Step 1: Domain D(y) = (-∞; +∞)
    if (step === 1) {
      const oy = this.toScreenY(0, height);
      const sweep = Math.min(1, t / 1.2);
      const halfW = (width / 2) * sweep;
      ctx.save();
      ctx.strokeStyle = theme.dark ? 'rgba(167, 139, 250, 0.35)' : 'rgba(124, 58, 237, 0.32)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(width / 2 - halfW, oy);
      ctx.lineTo(width / 2 + halfW, oy);
      ctx.stroke();
      ctx.restore();

      this._drawParabolaCurve(ctx, width, height, { color: theme.curve, lineWidth: 3 });
      this._drawFloatingBadge(ctx, width / 2, Math.max(44, Math.min(height - 44, oy - 32)),
        'D(y) = (−∞; +∞) — будь-яке значення x', ...theme.badgeIndigo);
    }

    // Step 2: Range E(y)
    if (step === 2) {
      const y0Screen = this.toScreenY(d.vertex.y, height);
      const oxScreen = this.toScreenX(0, width);
      const p = Math.min(1, t / 1.1);

      // Shaded half-plane for E(y)
      ctx.save();
      ctx.fillStyle = 'rgba(13, 148, 136, 0.1)';
      if (d.opensUp) {
        const topY = y0Screen - y0Screen * p;
        ctx.fillRect(0, topY, width, y0Screen - topY);
      } else {
        const botY = y0Screen + (height - y0Screen) * p;
        ctx.fillRect(0, y0Screen, width, botY - y0Screen);
      }

      // Highlighted bar along Oy axis
      ctx.strokeStyle = '#0d9488';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(oxScreen, y0Screen);
      ctx.lineTo(oxScreen, d.opensUp ? y0Screen * (1 - p) : y0Screen + (height - y0Screen) * p);
      ctx.stroke();

      // Horizontal dashed boundary at y = y0
      ctx.strokeStyle = '#0d9488';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(0, y0Screen);
      ctx.lineTo(width, y0Screen);
      ctx.stroke();
      ctx.restore();

      this._drawParabolaCurve(ctx, width, height, { color: theme.curve, lineWidth: 3 });
      this._drawPoint(ctx, width, height, d.vertex.x, d.vertex.y, {
        color: '#0d9488',
        radius: 6.5,
        label: `y₀ = ${fmtNum(d.vertex.y)}`,
        pulse: true,
        t
      });
      this._drawFloatingBadge(ctx, Math.min(width - 130, Math.max(130, oxScreen + 100)),
        Math.max(40, Math.min(height - 40, d.opensUp ? y0Screen - 36 : y0Screen + 36)),
        `E(y) = ${d.rangeText}`, ...theme.badgeTeal);
    }

    // Step 3: Zeros of function
    if (step === 3) {
      this._drawParabolaCurve(ctx, width, height, { color: theme.curve, lineWidth: 3 });
      if (d.roots.length > 0) {
        d.roots.forEach((rx, idx) => {
          this._drawPoint(ctx, width, height, rx, 0, {
            color: '#e11d48',
            radius: 7,
            label: d.rootType === 'one' ? `x = ${fmtNum(rx)}` : `x${idx + 1} = ${fmtNum(rx)}`,
            pulse: true,
            t,
            labelOffset: { x: idx === 0 ? -12 : 12, y: -18 },
            alignRight: idx === 0
          });
        });
      } else {
        this._drawFloatingBadge(ctx, width / 2, 46,
          'Нулів немає (графік не перетинає вісь Ox)', ...theme.badgeRose);
      }
    }

    // Step 4: Sign intervals (y > 0 and y < 0)
    if (step === 4) {
      const p = Math.min(1, t / 0.9);
      this._drawSignRegions(ctx, width, height, p);
      this._drawParabolaCurve(ctx, width, height, { color: theme.curve, lineWidth: 3 });
      d.roots.forEach(rx => {
        this._drawPoint(ctx, width, height, rx, 0, {
          color: theme.bg,
          strokeColor: theme.labelText,
          radius: 5.5,
          label: fmtNum(rx),
          labelOffset: { x: 0, y: 16 }
        });
      });
    }

    // Step 5: Monotonicity (зростання / спадання) with animated moving point
    if (step === 5) {
      this._drawMonotonicityOverlay(ctx, width, height, t);
    }

    // Step 6: Extrema (y_min or y_max)
    if (step === 6) {
      const y0Screen = this.toScreenY(d.vertex.y, height);
      this._drawAxisOfSymmetry(ctx, width, height, d.vertex.x, 1);

      // Horizontal tangent line at y = y0
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(0, y0Screen);
      ctx.lineTo(width, y0Screen);
      ctx.stroke();
      ctx.restore();

      this._drawParabolaCurve(ctx, width, height, { color: theme.curve, lineWidth: 3.2 });
      this._drawPoint(ctx, width, height, d.vertex.x, d.vertex.y, {
        color: '#f59e0b',
        radius: 7.5,
        label: `${d.extremaSymbol} = ${fmtNum(d.vertex.y)} при x = ${fmtNum(d.vertex.x)}`,
        pulse: true,
        t,
        labelOffset: { x: 12, y: d.opensUp ? 22 : -24 }
      });
    }
  }

  /**
   * EXPLORE MODE: All user-toggled layers live
   */
  _drawExploreMode(ctx, width, height, t) {
    const d = this.data;

    if (this.layers.signs) {
      this._drawSignRegions(ctx, width, height, 1);
    }

    if (this.layers.axis) {
      this._drawAxisOfSymmetry(ctx, width, height, d.vertex.x, 1);
    }

    if (this.layers.monotonicity) {
      this._drawMonotonicityOverlay(ctx, width, height, t);
    } else {
      this._drawParabolaCurve(ctx, width, height, { color: this._getTheme().curve, lineWidth: 3.2 });
    }

    if (this.layers.yIntercept) {
      this._drawPoint(ctx, width, height, 0, d.yIntercept.y, {
        color: '#0d9488',
        radius: 5.5,
        label: `(0; ${fmtNum(d.yIntercept.y)})`,
        labelOffset: { x: -10, y: -12 },
        alignRight: true
      });
    }

    if (this.layers.roots) {
      d.roots.forEach((rx, idx) => {
        this._drawPoint(ctx, width, height, rx, 0, {
          color: '#e11d48',
          radius: 5.5,
          label: `(${fmtNum(rx)}; 0)`,
          labelOffset: { x: idx === 0 ? -10 : 10, y: -15 },
          alignRight: idx === 0
        });
      });
    }

    if (this.layers.vertex) {
      this._drawPoint(ctx, width, height, d.vertex.x, d.vertex.y, {
        color: '#f59e0b',
        radius: 6.5,
        label: `V(${fmtNum(d.vertex.x)}; ${fmtNum(d.vertex.y)})`,
        labelOffset: { x: 10, y: d.opensUp ? 18 : -20 }
      });
    }
  }

  // ---- Drawing Primitives ----

  _drawBranchDirectionHint(ctx, width, height, t, opensUp, a) {
    const cx = width / 2;
    const cy = height / 2;
    const p = Math.min(1, t / 0.9);
    const bounce = Math.sin(t * 3.5) * 6;

    // Draw an illustrative animated parabola in the middle
    const theme = this._getTheme();
    ctx.save();
    ctx.strokeStyle = theme.curve;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';

    const span = 90 * p;
    ctx.beginPath();
    for (let dx = -span; dx <= span; dx += 2) {
      const nx = dx / 45;
      const dy = (opensUp ? -1 : 1) * (nx * nx) * 28;
      const px = cx + dx;
      const py = cy + (opensUp ? 40 : -40) + dy;
      if (dx === -span) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Animated arrows at branch tips
    if (p > 0.7) {
      const tipX = span;
      const nx = tipX / 45;
      const tipY = (opensUp ? -1 : 1) * (nx * nx) * 28;
      const dir = opensUp ? -1 : 1;

      [-1, 1].forEach(side => {
        const ax = cx + side * tipX;
        const ay = cy + (opensUp ? 40 : -40) + tipY + dir * (12 + bounce * 0.6);
        ctx.fillStyle = opensUp ? '#10b981' : '#f43f5e';
        ctx.beginPath();
        ctx.moveTo(ax, ay + dir * 12);
        ctx.lineTo(ax - 7, ay);
        ctx.lineTo(ax + 7, ay);
        ctx.closePath();
        ctx.fill();
      });
    }
    ctx.restore();

    const text = opensUp
      ? `a = ${fmtNum(a)} > 0  →  Вітки напрямлені ВГОРУ 😊`
      : `a = ${fmtNum(a)} < 0  →  Вітки напрямлені ВНИЗ ☹️`;
    this._drawFloatingBadge(
      ctx, cx, opensUp ? cy + 88 : cy - 88, text,
      ...(opensUp ? theme.badgeEmerald : theme.badgeRose)
    );
  }

  _drawAxisOfSymmetry(ctx, width, height, x0, progress = 1) {
    const sx = this.toScreenX(x0, width);
    if (sx < -20 || sx > width + 20) return;

    const midY = height / 2;
    const halfH = (height / 2) * progress;

    ctx.save();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(sx, midY - halfH);
    ctx.lineTo(sx, midY + halfH);
    ctx.stroke();

    if (progress > 0.6) {
      const theme = this._getTheme();
      ctx.fillStyle = theme.axisLabel;
      ctx.font = '600 12px Consolas, "Fira Code", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`x = ${fmtNum(x0)}`, sx + 7, 22);
    }
    ctx.restore();
  }

  _drawSymmetryReflection(ctx, width, height, p1, p2, x0, progress) {
    const x1 = this.toScreenX(p1.x, width);
    const x2 = this.toScreenX(p2.x, width);
    const y = this.toScreenY(p1.y, height);
    const currX = x1 + (x2 - x1) * progress;

    ctx.save();
    ctx.strokeStyle = 'rgba(13, 148, 136, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(currX, y);
    ctx.stroke();

    // Moving dot during reflection
    if (progress < 1) {
      ctx.fillStyle = '#0d9488';
      ctx.beginPath();
      ctx.arc(currX, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawParabolaCurve(ctx, width, height, opts = {}) {
    const {
      color = '#4f46e5',
      lineWidth = 3,
      dashed = null,
      progressFromVertex = 1,
      xRange = null
    } = opts;

    const minX = xRange ? xRange[0] : this.toMathX(0, width) - 0.5;
    const maxX = xRange ? xRange[1] : this.toMathX(width, width) + 0.5;
    const x0 = this.data.vertex.x;

    let drawMin = minX;
    let drawMax = maxX;
    if (progressFromVertex < 1) {
      const maxSpan = Math.max(Math.abs(maxX - x0), Math.abs(x0 - minX));
      const span = maxSpan * progressFromVertex;
      drawMin = Math.max(minX, x0 - span);
      drawMax = Math.min(maxX, x0 + span);
    }

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dashed) ctx.setLineDash(dashed);

    const stepPx = 2.5;
    const startPx = Math.max(0, this.toScreenX(drawMin, width));
    const endPx = Math.min(width, this.toScreenX(drawMax, width));

    ctx.beginPath();
    let started = false;
    for (let sx = startPx; sx <= endPx; sx += stepPx) {
      const mx = this.toMathX(sx, width);
      const my = this.data.evalY(mx);
      const sy = this.toScreenY(my, height);
      if (sy < -height * 2 || sy > height * 3) {
        started = false;
        continue;
      }
      if (!started) {
        ctx.moveTo(sx, sy);
        started = true;
      } else {
        ctx.lineTo(sx, sy);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawSignRegions(ctx, width, height, alphaScale = 1) {
    const oy = this.toScreenY(0, height);
    const stepPx = 3;

    // Fill area between curve and Ox axis
    ctx.save();
    for (let sx = 0; sx < width; sx += stepPx) {
      const mx = this.toMathX(sx, width);
      const my = this.data.evalY(mx);
      const sy = this.toScreenY(my, height);
      if (Math.abs(my) < 1e-4) continue;

      const clampedSy = Math.max(-20, Math.min(height + 20, sy));
      if (my > 0) {
        ctx.fillStyle = `rgba(16, 185, 129, ${0.18 * alphaScale})`;
        ctx.fillRect(sx, clampedSy, stepPx + 0.5, oy - clampedSy);
      } else {
        ctx.fillStyle = `rgba(244, 63, 94, ${0.18 * alphaScale})`;
        ctx.fillRect(sx, oy, stepPx + 0.5, clampedSy - oy);
      }
    }

    // Thick colored segments along Ox axis
    const drawOxIntervals = (intervals, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 5;
      intervals.forEach(([a, b]) => {
        const sx1 = a === null ? 0 : this.toScreenX(a, width);
        const sx2 = b === null ? width : this.toScreenX(b, width);
        ctx.beginPath();
        ctx.moveTo(sx1, oy);
        ctx.lineTo(sx2, oy);
        ctx.stroke();
      });
    };

    drawOxIntervals(this.data.positiveIntervals, `rgba(16, 185, 129, ${0.85 * alphaScale})`);
    drawOxIntervals(this.data.negativeIntervals, `rgba(244, 63, 94, ${0.85 * alphaScale})`);
    ctx.restore();
  }

  _drawMonotonicityOverlay(ctx, width, height, t) {
    const d = this.data;
    const x0 = d.vertex.x;
    const sx0 = this.toScreenX(x0, width);

    // Subtle left/right background tint
    ctx.save();
    const leftColor = d.opensUp ? 'rgba(244, 63, 94, 0.06)' : 'rgba(16, 185, 129, 0.06)';
    const rightColor = d.opensUp ? 'rgba(16, 185, 129, 0.06)' : 'rgba(244, 63, 94, 0.06)';
    ctx.fillStyle = leftColor;
    ctx.fillRect(0, 0, Math.max(0, sx0), height);
    ctx.fillStyle = rightColor;
    ctx.fillRect(Math.max(0, sx0), 0, Math.max(0, width - sx0), height);
    ctx.restore();

    this._drawAxisOfSymmetry(ctx, width, height, x0, 1);

    const minX = this.toMathX(0, width) - 0.5;
    const maxX = this.toMathX(width, width) + 0.5;

    // Color left and right branches differently
    this._drawParabolaCurve(ctx, width, height, {
      color: d.opensUp ? '#f43f5e' : '#10b981',
      lineWidth: 3.5,
      xRange: [minX, x0]
    });
    this._drawParabolaCurve(ctx, width, height, {
      color: d.opensUp ? '#10b981' : '#f43f5e',
      lineWidth: 3.5,
      xRange: [x0, maxX]
    });

    // Animated gliding particle along visible curve
    const span = Math.min(4.5, (maxX - minX) * 0.35);
    const cycle = (t * 0.32) % 1;
    const px = (x0 - span) + cycle * (2 * span);
    const py = d.evalY(px);
    const screenPx = this.toScreenX(px, width);
    const screenPy = this.toScreenY(py, height);

    if (screenPy > 10 && screenPy < height - 10) {
      const isIncreasing = d.opensUp ? px >= x0 : px <= x0;
      const color = isIncreasing ? '#10b981' : '#f43f5e';
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(screenPx, screenPy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      const badgeText = isIncreasing ? 'Зростає ↗' : 'Спадає ↘';
      const monoTheme = this._getTheme();
      this._drawFloatingBadge(
        ctx,
        Math.max(70, Math.min(width - 70, screenPx)),
        Math.max(30, screenPy - 24),
        badgeText,
        ...(isIncreasing ? monoTheme.badgeEmerald : monoTheme.badgeRose)
      );
    }

    // Vertex divider point
    this._drawPoint(ctx, width, height, x0, d.vertex.y, {
      color: '#f59e0b',
      radius: 6,
      label: `x₀ = ${fmtNum(x0)}`,
      labelOffset: { x: 10, y: d.opensUp ? 18 : -18 }
    });
  }

  _drawPoint(ctx, width, height, mx, my, opts = {}) {
    const theme = this._getTheme();
    const {
      color = theme.curve,
      strokeColor = theme.pointStroke,
      radius = 6,
      label = '',
      pulse = false,
      t = 0,
      labelOffset = { x: 10, y: -12 },
      alignRight = false
    } = opts;

    const sx = this.toScreenX(mx, width);
    const sy = this.toScreenY(my, height);
    if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) return;

    ctx.save();
    if (pulse) {
      const pulseR = radius + 4 + Math.sin(t * 5) * 4;
      ctx.fillStyle = color + '33';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2, pulseR), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(0.5, radius), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    if (label) {
      ctx.font = '600 12px "Inter", system-ui, sans-serif';
      const metrics = ctx.measureText(label);
      const padX = 7;
      const boxW = metrics.width + padX * 2;
      const boxH = 22;
      const bx = alignRight ? sx + labelOffset.x - boxW : sx + labelOffset.x;
      const by = sy + labelOffset.y - boxH / 2;

      ctx.fillStyle = theme.labelBg;
      ctx.strokeStyle = theme.labelBorder;
      ctx.lineWidth = 1;
      this._roundRect(ctx, bx, by, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = theme.labelText;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + padX, by + boxH / 2);
    }
    ctx.restore();
  }

  _drawFloatingBadge(ctx, cx, cy, text, bg, fg, border) {
    ctx.save();
    ctx.font = '700 13px "Inter", system-ui, sans-serif';
    const w = ctx.measureText(text).width + 24;
    const h = 30;
    const x = Math.max(12, Math.min(this.canvas.getBoundingClientRect().width - w - 12, cx - w / 2));
    const y = Math.max(12, cy - h / 2);

    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, x, y, w, h, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2);
    ctx.restore();
  }

  _drawHoverInspector(ctx, width, height) {
    const mx = this.toMathX(this.mousePos.x, width);
    const my = this.data.evalY(mx);
    const sy = this.toScreenY(my, height);

    if (sy >= 0 && sy <= height && Math.abs(sy - this.mousePos.y) < 36) {
      const theme = this._getTheme();
      ctx.save();
      ctx.strokeStyle = theme.dark ? 'rgba(167, 139, 250, 0.4)' : 'rgba(124, 58, 237, 0.35)';
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(this.mousePos.x, this.toScreenY(0, height));
      ctx.lineTo(this.mousePos.x, sy);
      ctx.lineTo(this.toScreenX(0, width), sy);
      ctx.stroke();

      ctx.fillStyle = theme.curve;
      ctx.beginPath();
      ctx.arc(this.mousePos.x, sy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = theme.pointStroke;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    const cr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + cr, y);
    ctx.arcTo(x + w, y, x + w, y + h, cr);
    ctx.arcTo(x + w, y + h, x, y + h, cr);
    ctx.arcTo(x, y + h, x, y, cr);
    ctx.arcTo(x, y, x + w, y, cr);
    ctx.closePath();
  }

  _easeOutBack(x) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  /**
   * Renders a clean, high-resolution static snapshot of the current function for PDF export
   */
  exportSnapshotDataUrl(data, imgW = 640, imgH = 420) {
    const off = document.createElement('canvas');
    off.width = imgW * 2;
    off.height = imgH * 2;
    const octx = off.getContext('2d');
    octx.scale(2, 2);

    // Save current state
    const prevCtx = this.ctx;
    const prevCenter = { x: this.centerX, y: this.centerY, scale: this.scale };
    const prevData = this.data;
    const prevForceLight = this.forceLightTheme;

    this.ctx = octx;
    this.data = data;
    this.forceLightTheme = true;

    // Auto-frame for snapshot dimensions
    const xs = [0, data.vertex.x, ...data.roots];
    if (data.symYIntercept) xs.push(data.symYIntercept.x);
    const ys = [0, data.vertex.y, data.yIntercept.y];
    const minX = Math.min(...xs) - 2.2;
    const maxX = Math.max(...xs) + 2.2;
    const minY = Math.min(...ys) - 2.2;
    const maxY = Math.max(...ys) + 2.2;
    this.centerX = (minX + maxX) / 2;
    this.centerY = (minY + maxY) / 2;
    this.scale = Math.min(imgW / Math.max(maxX - minX, 7), imgH / Math.max(maxY - minY, 7)) * 0.85;

    octx.fillStyle = '#ffffff';
    octx.fillRect(0, 0, imgW, imgH);
    this._drawGridAndAxes(octx, imgW, imgH, true);
    this._drawAxisOfSymmetry(octx, imgW, imgH, data.vertex.x, 1);
    this._drawParabolaCurve(octx, imgW, imgH, { color: '#7c3aed', lineWidth: 3 });

    // Key points
    this._drawPoint(octx, imgW, imgH, 0, data.yIntercept.y, {
      color: '#0d9488',
      radius: 5,
      label: `(0; ${fmtNum(data.yIntercept.y)})`,
      labelOffset: { x: -8, y: -12 },
      alignRight: true
    });
    data.roots.forEach((rx, idx) => {
      this._drawPoint(octx, imgW, imgH, rx, 0, {
        color: '#e11d48',
        radius: 5,
        label: `(${fmtNum(rx)}; 0)`,
        labelOffset: { x: idx === 0 ? -8 : 8, y: -14 },
        alignRight: idx === 0
      });
    });
    this._drawPoint(octx, imgW, imgH, data.vertex.x, data.vertex.y, {
      color: '#f59e0b',
      radius: 6,
      label: `V(${fmtNum(data.vertex.x)}; ${fmtNum(data.vertex.y)})`,
      labelOffset: { x: 8, y: data.opensUp ? 16 : -18 }
    });

    // Restore state
    this.ctx = prevCtx;
    this.centerX = prevCenter.x;
    this.centerY = prevCenter.y;
    this.scale = prevCenter.scale;
    this.data = prevData;
    this.forceLightTheme = prevForceLight;

    return off.toDataURL('image/png');
  }
}
