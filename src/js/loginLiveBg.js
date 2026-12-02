export const LOGIN_LIVE_PALETTES = {
  'midnight-glass': {
    backdropTop: '#020714',
    backdropMid: '#071732',
    backdropBottom: '#0b2245',
    orbs: [
      { xRatio: 0.2, yRatio: 0.22, radiusRatio: 0.42, speedX: 0.16, speedY: 0.12, phase: 0.4, color: 'rgba(0, 240, 255, 0.22)' },
      { xRatio: 0.82, yRatio: 0.28, radiusRatio: 0.38, speedX: 0.13, speedY: 0.17, phase: 2.1, color: 'rgba(0, 255, 163, 0.14)' },
      { xRatio: 0.52, yRatio: 0.82, radiusRatio: 0.44, speedX: 0.11, speedY: 0.14, phase: 4.0, color: 'rgba(56, 189, 248, 0.19)' },
    ],
    ribbons: [
      { yRatio: 0.26, amplitude: 22, wavelength: 0.0019, speed: 0.36, phase: 0.6, stroke: 'rgba(165, 243, 252, 0.34)', fillTop: 'rgba(0, 240, 255, 0.11)', thickness: 46 },
      { yRatio: 0.74, amplitude: 26, wavelength: 0.0016, speed: 0.28, phase: 2.8, stroke: 'rgba(167, 243, 208, 0.28)', fillTop: 'rgba(0, 255, 163, 0.085)', thickness: 52 },
    ],
    particleColor: '224, 247, 255',
    ringColor: 'rgba(103, 232, 249, 0.12)',
  },
  'retro-monochrome': {
    backdropTop: '#06070a',
    backdropMid: '#101218',
    backdropBottom: '#181c24',
    orbs: [
      { xRatio: 0.22, yRatio: 0.24, radiusRatio: 0.4, speedX: 0.15, speedY: 0.11, phase: 0.5, color: 'rgba(241, 245, 249, 0.13)' },
      { xRatio: 0.8, yRatio: 0.3, radiusRatio: 0.36, speedX: 0.12, speedY: 0.16, phase: 2.3, color: 'rgba(148, 163, 184, 0.12)' },
      { xRatio: 0.5, yRatio: 0.8, radiusRatio: 0.42, speedX: 0.1, speedY: 0.13, phase: 4.1, color: 'rgba(203, 213, 225, 0.1)' },
    ],
    ribbons: [
      { yRatio: 0.28, amplitude: 20, wavelength: 0.0019, speed: 0.32, phase: 0.8, stroke: 'rgba(241, 245, 249, 0.26)', fillTop: 'rgba(226, 232, 240, 0.08)', thickness: 42 },
      { yRatio: 0.72, amplitude: 24, wavelength: 0.0016, speed: 0.25, phase: 3.1, stroke: 'rgba(203, 213, 225, 0.2)', fillTop: 'rgba(148, 163, 184, 0.07)', thickness: 48 },
    ],
    particleColor: '226, 232, 240',
    ringColor: 'rgba(226, 232, 240, 0.1)',
  },
  'minimalist-paper': {
    backdropTop: '#f5f2eb',
    backdropMid: '#ede8dd',
    backdropBottom: '#e5dfd1',
    orbs: [
      { xRatio: 0.18, yRatio: 0.24, radiusRatio: 0.42, speedX: 0.14, speedY: 0.11, phase: 0.4, color: 'rgba(14, 116, 144, 0.13)' },
      { xRatio: 0.82, yRatio: 0.26, radiusRatio: 0.38, speedX: 0.12, speedY: 0.15, phase: 2.2, color: 'rgba(217, 119, 6, 0.11)' },
      { xRatio: 0.5, yRatio: 0.82, radiusRatio: 0.44, speedX: 0.1, speedY: 0.13, phase: 3.9, color: 'rgba(56, 189, 248, 0.12)' },
    ],
    ribbons: [
      { yRatio: 0.26, amplitude: 18, wavelength: 0.0018, speed: 0.3, phase: 0.5, stroke: 'rgba(14, 116, 144, 0.24)', fillTop: 'rgba(14, 116, 144, 0.075)', thickness: 40 },
      { yRatio: 0.74, amplitude: 22, wavelength: 0.0015, speed: 0.24, phase: 2.7, stroke: 'rgba(180, 83, 9, 0.18)', fillTop: 'rgba(217, 119, 6, 0.055)', thickness: 46 },
    ],
    particleColor: '14, 116, 144',
    ringColor: 'rgba(14, 116, 144, 0.1)',
  },
};

export function resolveLoginThemePalette(themeId) {
  if (themeId && Object.prototype.hasOwnProperty.call(LOGIN_LIVE_PALETTES, themeId)) {
    return LOGIN_LIVE_PALETTES[themeId];
  }
  return LOGIN_LIVE_PALETTES['midnight-glass'];
}

export function readStoredWorkstationTheme() {
  try {
    const raw = window.localStorage.getItem('isu_workstation_v1');
    if (!raw) return 'midnight-glass';
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.theme === 'string' &&
      Object.prototype.hasOwnProperty.call(LOGIN_LIVE_PALETTES, parsed.theme)
    ) {
      return parsed.theme;
    }
  } catch {
    // Fallback to default Neon Luminance Midnight Glass theme
  }
  return 'midnight-glass';
}

export function createLoginParticles(count = 20) {
  const safeCount = Math.max(4, Math.min(40, count));
  const particles = [];
  for (let i = 0; i < safeCount; i += 1) {
    const seed = (i + 1) * 1.6180339;
    particles.push({
      xNorm: (seed * 0.73) % 1,
      yNorm: (seed * 0.41 + i / safeCount) % 1,
      radius: 1.1 + (i % 4) * 0.55,
      riseSpeed: 0.006 + (i % 5) * 0.0022,
      driftAmp: 10 + (i % 4) * 5,
      driftSpeed: 0.28 + (i % 3) * 0.12,
      phase: seed * Math.PI,
      alpha: 0.22 + (i % 4) * 0.11,
    });
  }
  return particles;
}

export function initLoginLiveBackground(canvasId, options = {}) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof canvas.getContext !== 'function') {
    return { setTheme: () => {}, setPaused: () => {}, destroy: () => {} };
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { setTheme: () => {}, setPaused: () => {}, destroy: () => {} };
  }

  let currentTheme = options.theme || readStoredWorkstationTheme();
  let palette = resolveLoginThemePalette(currentTheme);
  let width = window.innerWidth || 1440;
  let height = window.innerHeight || 900;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let paused = Boolean(options.paused);
  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerX = 0;
  let pointerY = 0;

  const particles = createLoginParticles(20);

  function resize() {
    width = window.innerWidth || 1440;
    height = window.innerHeight || 900;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawRibbon(ribbon, t, offsetX, offsetY) {
    const baseY = height * ribbon.yRatio + offsetY * 0.65;
    const step = Math.max(22, Math.round(width / 56));
    const points = [];

    for (let x = -step; x <= width + step; x += step) {
      const y =
        baseY +
        Math.sin((x + offsetX * 1.4) * ribbon.wavelength + t * ribbon.speed + ribbon.phase) *
          ribbon.amplitude +
        Math.cos(x * ribbon.wavelength * 1.8 - t * ribbon.speed * 0.55 + ribbon.phase) *
          (ribbon.amplitude * 0.32);
      points.push({ x, y });
    }
    if (points.length < 2) return;

    const grad = ctx.createLinearGradient(0, baseY - ribbon.amplitude, 0, baseY + ribbon.thickness + ribbon.amplitude);
    grad.addColorStop(0, ribbon.fillTop);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i += 1) {
      const mx = (points[i].x + points[i + 1].x) * 0.5;
      const my = (points[i].y + points[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(points[i].x, points[i].y, mx, my);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.lineTo(last.x, last.y + ribbon.thickness);
    for (let i = points.length - 2; i >= 1; i -= 1) {
      const mx = (points[i].x + points[i - 1].x) * 0.5;
      const my = (points[i].y + points[i - 1].y) * 0.5 + ribbon.thickness;
      ctx.quadraticCurveTo(points[i].x, points[i].y + ribbon.thickness, mx, my);
    }
    ctx.lineTo(points[0].x, points[0].y + ribbon.thickness);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i += 1) {
      const mx = (points[i].x + points[i + 1].x) * 0.5;
      const my = (points[i].y + points[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(points[i].x, points[i].y, mx, my);
    }
    ctx.lineTo(last.x, last.y);
    ctx.strokeStyle = ribbon.stroke;
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.restore();
  }

  function renderFrame(t) {
    pointerX += (pointerTargetX - pointerX) * 0.045;
    pointerY += (pointerTargetY - pointerY) * 0.045;

    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, palette.backdropTop);
    bgGrad.addColorStop(0.5, palette.backdropMid);
    bgGrad.addColorStop(1, palette.backdropBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const minDim = Math.min(width, height);

    // 1. Softly drifting luminous gradient orbs
    for (let i = 0; i < palette.orbs.length; i += 1) {
      const orb = palette.orbs[i];
      const cx =
        width * orb.xRatio +
        Math.sin(t * orb.speedX + orb.phase) * (width * 0.065) +
        pointerX * (12 + i * 4);
      const cy =
        height * orb.yRatio +
        Math.cos(t * orb.speedY + orb.phase * 1.2) * (height * 0.06) +
        pointerY * (10 + i * 3);
      const r = Math.max(180, minDim * orb.radiusRatio);

      const radial = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      radial.addColorStop(0, orb.color);
      radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = radial;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Subtle geometric orbital ring framing the login workspace
    ctx.save();
    ctx.strokeStyle = palette.ringColor;
    ctx.lineWidth = 1;
    const ringRadius = Math.min(width, height) * 0.36;
    ctx.beginPath();
    ctx.arc(
      width * 0.5 + pointerX * 8,
      height * 0.5 + pointerY * 8,
      ringRadius + Math.sin(t * 0.35) * 6,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();

    // 3. Minimalist flowing light ribbons
    for (let i = 0; i < palette.ribbons.length; i += 1) {
      drawRibbon(palette.ribbons[i], t, pointerX * 14, pointerY * 10);
    }

    // 4. Gently rising luminous dust motes
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const yFrac = (p.yNorm - t * p.riseSpeed) % 1;
      const wrappedY = yFrac < 0 ? yFrac + 1 : yFrac;
      const px =
        p.xNorm * width +
        Math.sin(t * p.driftSpeed + p.phase) * p.driftAmp +
        pointerX * 9;
      const py = wrappedY * height + pointerY * 6;
      const twinkle = 0.65 + 0.35 * Math.sin(t * 1.1 + p.phase);
      ctx.fillStyle = `rgba(${palette.particleColor}, ${(p.alpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const handleResize = () => {
    resize();
    renderFrame(0);
  };

  const handlePointerMove = (event) => {
    if (paused) return;
    const nx = (event.clientX / Math.max(1, width) - 0.5) * 2;
    const ny = (event.clientY / Math.max(1, height) - 0.5) * 2;
    pointerTargetX = Math.max(-1, Math.min(1, nx));
    pointerTargetY = Math.max(-1, Math.min(1, ny));
  };

  resize();
  renderFrame(0);

  window.addEventListener('resize', handleResize);
  window.addEventListener('pointermove', handlePointerMove, { passive: true });

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let rafId = 0;
  const startTime = performance.now();

  function tick(now) {
    rafId = window.requestAnimationFrame(tick);
    if (paused || document.hidden) return;
    const elapsedSeconds = (now - startTime) / 1000;
    renderFrame(elapsedSeconds);
  }

  if (!prefersReducedMotion) {
    rafId = window.requestAnimationFrame(tick);
  }

  return {
    setTheme(nextTheme) {
      currentTheme = nextTheme || 'midnight-glass';
      palette = resolveLoginThemePalette(currentTheme);
      renderFrame((performance.now() - startTime) / 1000);
    },
    setPaused(nextPaused) {
      paused = Boolean(nextPaused);
      if (!paused) {
        resize();
        renderFrame((performance.now() - startTime) / 1000);
      }
    },
    destroy() {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
    },
  };
}
