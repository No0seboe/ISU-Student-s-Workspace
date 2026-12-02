const WAVE_LAYERS = [
  {
    yRatio: 0.3,
    amplitude: 16,
    secondaryAmplitude: 6,
    thickness: 24,
    wavelength: 0.0018,
    secondaryWavelength: 0.0038,
    speed: 0.2,
    floatAmplitude: 10,
    floatSpeed: 0.16,
    phase: 0.5,
    crestColor: 'rgba(165, 243, 252, 0.2)',
    fillTop: 'rgba(0, 240, 255, 0.065)',
    fillBottom: 'rgba(0, 240, 255, 0.0)',
  },
  {
    yRatio: 0.55,
    amplitude: 20,
    secondaryAmplitude: 7,
    thickness: 30,
    wavelength: 0.0015,
    secondaryWavelength: 0.0032,
    speed: 0.15,
    floatAmplitude: 12,
    floatSpeed: 0.14,
    phase: 2.3,
    crestColor: 'rgba(186, 230, 253, 0.18)',
    fillTop: 'rgba(56, 189, 248, 0.055)',
    fillBottom: 'rgba(56, 189, 248, 0.0)',
  },
  {
    yRatio: 0.78,
    amplitude: 15,
    secondaryAmplitude: 5,
    thickness: 22,
    wavelength: 0.002,
    secondaryWavelength: 0.0041,
    speed: 0.18,
    floatAmplitude: 9,
    floatSpeed: 0.18,
    phase: 4.2,
    crestColor: 'rgba(167, 243, 208, 0.16)',
    fillTop: 'rgba(0, 255, 163, 0.048)',
    fillBottom: 'rgba(0, 255, 163, 0.0)',
  },
];

export function createWaveConfigs(height) {
  const safeH = Math.max(320, height || 900);
  return WAVE_LAYERS.map((layer) => ({
    ...layer,
    baseY: safeH * layer.yRatio,
  }));
}

export function sampleWaveY(wave, x, elapsedSeconds) {
  const t = Math.max(0, Number(elapsedSeconds) || 0);
  const verticalFloat =
    Math.sin(t * wave.floatSpeed + wave.phase) * wave.floatAmplitude;
  const primary =
    Math.sin(x * wave.wavelength + t * wave.speed + wave.phase) *
    wave.amplitude;
  const secondary =
    Math.cos(
      x * wave.secondaryWavelength - t * wave.speed * 0.6 + wave.phase * 1.3
    ) * wave.secondaryAmplitude;

  return wave.baseY + verticalFloat + primary + secondary;
}

function drawFloatingWaveRibbon(ctx, wave, width, elapsedSeconds) {
  const step = Math.max(20, Math.round(width / 64));
  const points = [];

  for (let x = -step; x <= width + step; x += step) {
    const topY = sampleWaveY(wave, x, elapsedSeconds);
    const thicknessMod =
      1 + 0.12 * Math.sin(x * wave.wavelength * 0.8 - elapsedSeconds * 0.16 + wave.phase);
    const bottomY = topY + wave.thickness * thicknessMod;
    points.push({ x, topY, bottomY });
  }

  if (points.length < 2) return;

  const minTopY = points.reduce((min, p) => Math.min(min, p.topY), Infinity);
  const maxBottomY = points.reduce(
    (max, p) => Math.max(max, p.bottomY),
    -Infinity
  );

  const ribbonGrad = ctx.createLinearGradient(0, minTopY, 0, maxBottomY);
  ribbonGrad.addColorStop(0, wave.fillTop);
  ribbonGrad.addColorStop(0.55, wave.fillTop.replace(/0\.\d+\)$/, '0.02)'));
  ribbonGrad.addColorStop(1, wave.fillBottom);

  ctx.save();

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].topY);
  for (let i = 1; i < points.length - 1; i += 1) {
    const midX = (points[i].x + points[i + 1].x) * 0.5;
    const midY = (points[i].topY + points[i + 1].topY) * 0.5;
    ctx.quadraticCurveTo(points[i].x, points[i].topY, midX, midY);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.topY);
  ctx.lineTo(last.x, last.bottomY);
  for (let i = points.length - 2; i >= 1; i -= 1) {
    const midX = (points[i].x + points[i - 1].x) * 0.5;
    const midY = (points[i].bottomY + points[i - 1].bottomY) * 0.5;
    ctx.quadraticCurveTo(points[i].x, points[i].bottomY, midX, midY);
  }
  ctx.lineTo(points[0].x, points[0].bottomY);
  ctx.closePath();
  ctx.fillStyle = ribbonGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].topY);
  for (let i = 1; i < points.length - 1; i += 1) {
    const midX = (points[i].x + points[i + 1].x) * 0.5;
    const midY = (points[i].topY + points[i + 1].topY) * 0.5;
    ctx.quadraticCurveTo(points[i].x, points[i].topY, midX, midY);
  }
  ctx.lineTo(last.x, last.topY);
  ctx.strokeStyle = wave.crestColor;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

export function initLiveWavesCanvas(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof canvas.getContext !== 'function') return null;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let width = window.innerWidth || 1440;
  let height = window.innerHeight || 900;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let waves = createWaveConfigs(height);

  function resize() {
    width = window.innerWidth || 1440;
    height = window.innerHeight || 900;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    waves = createWaveConfigs(height);
  }

  function renderFrame(elapsedSeconds) {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < waves.length; i += 1) {
      drawFloatingWaveRibbon(ctx, waves[i], width, elapsedSeconds);
    }
  }

  resize();
  renderFrame(0);

  const handleResize = () => {
    resize();
    renderFrame(0);
  };
  window.addEventListener('resize', handleResize);

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion) {
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }

  let rafId = 0;
  const startTime = performance.now();

  function tick(now) {
    rafId = window.requestAnimationFrame(tick);
    if (document.hidden) return;
    const elapsedSeconds = (now - startTime) / 1000;
    renderFrame(elapsedSeconds);
  }

  rafId = window.requestAnimationFrame(tick);

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', handleResize);
  };
}
