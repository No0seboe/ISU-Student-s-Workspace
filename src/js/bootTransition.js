export const BOOT_SESSION_KEY = 'isu_roxas_boot_played';
export const BOOT_AUDIO_PREF_KEY = 'isu_roxas_boot_sound_enabled';

export const BOOT_TIMING = {
  entranceEndMs: 1050,
  titleRevealStartMs: 520,
  exitStartMs: 1950,
  totalDurationMs: 2500,
  reducedMotionDurationMs: 400,
  skipFadeDurationMs: 200,
};

function getSafeStorage(kind) {
  try {
    if (typeof window === 'undefined') return null;
    return window[kind] || null;
  } catch {
    return null;
  }
}

export function hasBootPlayedThisSession(storage = getSafeStorage('sessionStorage')) {
  if (!storage) return false;
  try {
    return storage.getItem(BOOT_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function markBootPlayedThisSession(storage = getSafeStorage('sessionStorage')) {
  if (!storage) return;
  try {
    storage.setItem(BOOT_SESSION_KEY, '1');
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function resetBootSessionFlag(storage = getSafeStorage('sessionStorage')) {
  if (!storage) return;
  try {
    storage.removeItem(BOOT_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function isBootAudioEnabled(storage = getSafeStorage('localStorage')) {
  if (!storage) return false;
  try {
    return storage.getItem(BOOT_AUDIO_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setBootAudioEnabled(enabled, storage = getSafeStorage('localStorage')) {
  if (!storage) return;
  try {
    storage.setItem(BOOT_AUDIO_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function shouldTriggerBootTransition({
  sessionStorageRef = getSafeStorage('sessionStorage'),
  userInitiated = true,
} = {}) {
  if (!userInitiated) return false;
  return !hasBootPlayedThisSession(sessionStorageRef);
}

export function computeBootDurationMs(prefersReducedMotion) {
  return prefersReducedMotion
    ? BOOT_TIMING.reducedMotionDurationMs
    : BOOT_TIMING.totalDurationMs;
}

function playStartupChime() {
  const AudioCtx =
    typeof window !== 'undefined' &&
    (window.AudioContext || window.webkitAudioContext);
  if (!AudioCtx) return null;

  let ctx;
  try {
    ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  } catch {
    return null;
  }

  const now = ctx.currentTime;
  const master = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1600, now);
  filter.frequency.exponentialRampToValueAtTime(4200, now + 0.85);
  filter.frequency.exponentialRampToValueAtTime(1200, now + 2.3);

  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.11, now + 0.35);
  master.gain.exponentialRampToValueAtTime(0.045, now + 1.45);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 2.35);

  filter.connect(master);
  master.connect(ctx.destination);

  // Ethereal glassy handheld console chord (D5, A5, E6, F#6)
  const voices = [
    { freq: 587.33, detune: -3, type: 'sine', delay: 0.0, gain: 0.36 },
    { freq: 880.0, detune: 2, type: 'sine', delay: 0.08, gain: 0.28 },
    { freq: 1318.51, detune: -4, type: 'triangle', delay: 0.16, gain: 0.14 },
    { freq: 1479.98, detune: 5, type: 'sine', delay: 0.24, gain: 0.16 },
    { freq: 293.66, detune: 0, type: 'sine', delay: 0.04, gain: 0.22 },
  ];

  const oscillators = [];
  for (const v of voices) {
    const osc = ctx.createOscillator();
    const voiceGain = ctx.createGain();
    osc.type = v.type;
    osc.frequency.setValueAtTime(v.freq * 0.992, now + v.delay);
    osc.frequency.exponentialRampToValueAtTime(v.freq, now + v.delay + 0.45);
    osc.detune.setValueAtTime(v.detune, now + v.delay);

    voiceGain.gain.setValueAtTime(0.0001, now + v.delay);
    voiceGain.gain.exponentialRampToValueAtTime(v.gain, now + v.delay + 0.28);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);

    osc.connect(voiceGain);
    voiceGain.connect(filter);
    osc.start(now + v.delay);
    osc.stop(now + 2.4);
    oscillators.push(osc);
  }

  return {
    stop() {
      try {
        const stopAt = ctx.currentTime;
        master.gain.cancelScheduledValues(stopAt);
        master.gain.setTargetAtTime(0.0001, stopAt, 0.04);
        window.setTimeout(() => {
          oscillators.forEach((o) => {
            try {
              o.stop();
            } catch {
              // Already stopped
            }
          });
          ctx.close().catch(() => {});
        }, 160);
      } catch {
        // Ignore teardown errors
      }
    },
  };
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutSine(t) {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function drawBootEnergyWaves(ctx, width, height, elapsedMs) {
  ctx.clearRect(0, 0, width, height);

  const t = elapsedMs / 1000;
  const centerY = height * 0.5;

  // Entrance sweep (0.0s - 1.2s)
  const entranceProgress = easeOutCubic(clamp01(elapsedMs / 1200));
  // Convergence toward center line (0.55s - 1.6s)
  const convergeProgress = easeInOutSine(clamp01((elapsedMs - 550) / 1050));
  // Exit fade (2.15s - 2.65s)
  const exitFade = 1 - easeInOutSine(clamp01((elapsedMs - 2150) / 500));

  if (exitFade <= 0.001) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Sweeping flowing white/silver ribbons across viewport center
  const ribbons = [
    { spread: 56, freq: 0.0046, speed: 3.1, phase: 0.0, width: 2.2, alpha: 0.55, blur: 18 },
    { spread: 36, freq: 0.0061, speed: 3.7, phase: 1.4, width: 1.6, alpha: 0.7, blur: 12 },
    { spread: 22, freq: 0.0074, speed: 4.2, phase: 2.8, width: 1.2, alpha: 0.85, blur: 8 },
    { spread: 74, freq: 0.0038, speed: 2.5, phase: 4.1, width: 3.0, alpha: 0.28, blur: 24 },
    { spread: 14, freq: 0.0085, speed: 4.8, phase: 5.2, width: 1.0, alpha: 0.65, blur: 6 },
  ];

  const sweepRightX = -width * 0.15 + entranceProgress * width * 1.3;
  const sweepTailWidth = width * 0.85;
  const startX = Math.max(0, sweepRightX - sweepTailWidth);
  const endX = Math.min(width, sweepRightX);

  if (endX > startX) {
    const step = Math.max(10, Math.round(width / 96));

    for (let r = 0; r < ribbons.length; r += 1) {
      const ribbon = ribbons[r];
      // Amplitude tapers gently as waves converge toward the title
      const dynamicAmp = ribbon.spread * (1 - 0.68 * convergeProgress);

      const grad = ctx.createLinearGradient(startX, centerY, endX, centerY);
      const peakAlpha = ribbon.alpha * exitFade;
      grad.addColorStop(0, 'rgba(226, 232, 240, 0)');
      grad.addColorStop(0.28, `rgba(226, 232, 240, ${(peakAlpha * 0.55).toFixed(3)})`);
      grad.addColorStop(0.65, `rgba(255, 255, 255, ${peakAlpha.toFixed(3)})`);
      grad.addColorStop(0.92, `rgba(241, 245, 249, ${(peakAlpha * 0.75).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.beginPath();
      let started = false;
      for (let x = startX; x <= endX + step; x += step) {
        const clampedX = Math.min(endX, x);
        const normX = clampedX / width;
        // Pinch gently near horizontal center as title converges
        const centerEnvelope =
          0.35 + 0.65 * Math.sin(clamp01(normX) * Math.PI);
        const waveY =
          centerY +
          Math.sin(clampedX * ribbon.freq - t * ribbon.speed + ribbon.phase) *
            dynamicAmp *
            centerEnvelope +
          Math.cos(
            clampedX * ribbon.freq * 1.6 + t * (ribbon.speed * 0.7) + ribbon.phase
          ) *
            (dynamicAmp * 0.28);

        if (!started) {
          ctx.moveTo(clampedX, waveY);
          started = true;
        } else {
          ctx.lineTo(clampedX, waveY);
        }
      }

      ctx.strokeStyle = grad;
      ctx.lineWidth = ribbon.width;
      ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
      ctx.shadowBlur = ribbon.blur;
      ctx.stroke();
    }
  }

  // Sleek horizontal light streaks darting left-to-right during 0.0s - 1.35s
  const streakAlpha =
    clamp01(elapsedMs / 250) *
    (1 - clamp01((elapsedMs - 900) / 550)) *
    exitFade;
  if (streakAlpha > 0.01) {
    const streaks = [
      { yOffset: -26, speedMult: 1.05, delay: 0.0, length: 0.34, weight: 1.5 },
      { yOffset: 0, speedMult: 1.22, delay: 0.08, length: 0.48, weight: 2.2 },
      { yOffset: 24, speedMult: 0.96, delay: 0.14, length: 0.3, weight: 1.4 },
      { yOffset: -10, speedMult: 1.35, delay: 0.22, length: 0.26, weight: 1.1 },
    ];

    for (let i = 0; i < streaks.length; i += 1) {
      const s = streaks[i];
      const localProgress = easeOutCubic(
        clamp01((t - s.delay) * s.speedMult * 0.92)
      );
      if (localProgress <= 0 || localProgress >= 1) continue;

      const headX = -width * 0.1 + localProgress * width * 1.35;
      const tailX = headX - width * s.length;
      const y = centerY + s.yOffset * (1 - 0.5 * convergeProgress);

      const sGrad = ctx.createLinearGradient(tailX, y, headX, y);
      sGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sGrad.addColorStop(0.75, `rgba(226, 232, 240, ${(streakAlpha * 0.7).toFixed(3)})`);
      sGrad.addColorStop(0.95, `rgba(255, 255, 255, ${streakAlpha.toFixed(3)})`);
      sGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.beginPath();
      ctx.moveTo(tailX, y);
      ctx.lineTo(headX, y);
      ctx.strokeStyle = sGrad;
      ctx.lineWidth = s.weight;
      ctx.shadowColor = 'rgba(255, 255, 255, 0.95)';
      ctx.shadowBlur = 14;
      ctx.stroke();
    }
  }

  // Subtle ambient white/silver convergence bloom behind the title (0.55s - 2.35s)
  const bloomIn = easeInOutSine(clamp01((elapsedMs - 550) / 550));
  const bloomOut = 1 - easeInOutSine(clamp01((elapsedMs - 2050) / 500));
  const bloomAlpha = bloomIn * bloomOut * 0.22;

  if (bloomAlpha > 0.005) {
    const rx = Math.min(width * 0.42, 420);
    const ry = 70;
    ctx.save();
    ctx.translate(width * 0.5, centerY);
    ctx.scale(1, ry / rx);
    const radial = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
    radial.addColorStop(0, `rgba(255, 255, 255, ${bloomAlpha.toFixed(3)})`);
    radial.addColorStop(0.5, `rgba(226, 232, 240, ${(bloomAlpha * 0.45).toFixed(3)})`);
    radial.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = radial;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function getSoundIconSvg(enabled) {
  if (enabled) {
    return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;
  }
  return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="22" y1="9" x2="16" y2="15"></line><line x1="16" y1="9" x2="22" y2="15"></line></svg>`;
}

/**
 * Mounts and plays the retro handheld console (PSP-inspired) boot-up sequence.
 * Resolves once the overlay finishes fading out and unmounts cleanly.
 */
export function runBootTransition({
  portalTitle = 'ISU STUDENT WORKSTATION',
  subtitle = 'ISABELA STATE UNIVERSITY · ROXAS CAMPUS',
  onRevealDashboard = null,
} = {}) {
  markBootPlayedThisSession();

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const existing = document.getElementById('console-boot-overlay');
  if (existing) {
    existing.remove();
  }

  const overlay = document.createElement('div');
  overlay.id = 'console-boot-overlay';
  overlay.className = prefersReducedMotion
    ? 'boot-overlay is-reduced-motion'
    : 'boot-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', `${portalTitle} startup sequence`);

  let soundEnabled = isBootAudioEnabled();
  let chimeHandle = null;

  overlay.innerHTML = `
    <canvas class="boot-wave-canvas" aria-hidden="true"></canvas>
    <div class="boot-stage">
      <div class="boot-horizon-line" aria-hidden="true"></div>
      <div class="boot-title-wrap">
        <p class="boot-title-text"></p>
        <div class="boot-glint-sweep" aria-hidden="true"></div>
      </div>
      <p class="boot-subtitle-text"></p>
    </div>
    <button
      type="button"
      class="boot-sound-btn"
      aria-label="${soundEnabled ? 'Mute startup chime' : 'Unmute startup chime'}"
      aria-pressed="${soundEnabled}"
    >
      ${getSoundIconSvg(soundEnabled)}
      <span>${soundEnabled ? 'Chime On' : 'Chime Muted'}</span>
    </button>
    <button type="button" class="boot-skip-btn" aria-label="Skip boot transition">
      Skip
    </button>
  `;

  const titleEl = overlay.querySelector('.boot-title-text');
  const subtitleEl = overlay.querySelector('.boot-subtitle-text');
  if (titleEl) titleEl.textContent = portalTitle;
  if (subtitleEl) subtitleEl.textContent = subtitle;

  document.body.appendChild(overlay);

  // Reveal dashboard underneath while the opaque black screen is covering viewport
  if (typeof onRevealDashboard === 'function') {
    onRevealDashboard();
  }

  return new Promise((resolve) => {
    let finished = false;
    let rafId = 0;
    let endTimer = 0;
    let exitClassTimer = 0;

    const canvas = overlay.querySelector('.boot-wave-canvas');
    const skipBtn = overlay.querySelector('.boot-skip-btn');
    const soundBtn = overlay.querySelector('.boot-sound-btn');
    const ctx = canvas && typeof canvas.getContext === 'function'
      ? canvas.getContext('2d')
      : null;

    let width = window.innerWidth || 1440;
    let height = window.innerHeight || 900;

    function resizeCanvas() {
      if (!canvas || !ctx) return;
      width = window.innerWidth || 1440;
      height = window.innerHeight || 900;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function cleanupAndUnmount() {
      if (finished) return;
      finished = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (endTimer) window.clearTimeout(endTimer);
      if (exitClassTimer) window.clearTimeout(exitClassTimer);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('keydown', handleKeydown);
      if (chimeHandle) {
        chimeHandle.stop();
        chimeHandle = null;
      }
      if (overlay.parentNode) {
        overlay.remove();
      }
      resolve();
    }

    function skipImmediately() {
      if (finished) return;
      if (endTimer) window.clearTimeout(endTimer);
      if (exitClassTimer) window.clearTimeout(exitClassTimer);
      overlay.classList.add('is-skipping');
      if (chimeHandle) {
        chimeHandle.stop();
        chimeHandle = null;
      }
      endTimer = window.setTimeout(
        cleanupAndUnmount,
        prefersReducedMotion ? 80 : BOOT_TIMING.skipFadeDurationMs
      );
    }

    function handleKeydown(event) {
      if (
        event.key === 'Escape' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        skipImmediately();
      }
    }

    if (soundBtn) {
      soundBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        soundEnabled = !soundEnabled;
        setBootAudioEnabled(soundEnabled);
        soundBtn.setAttribute('aria-pressed', String(soundEnabled));
        soundBtn.setAttribute(
          'aria-label',
          soundEnabled ? 'Mute startup chime' : 'Unmute startup chime'
        );
        soundBtn.innerHTML = `${getSoundIconSvg(soundEnabled)}<span>${
          soundEnabled ? 'Chime On' : 'Chime Muted'
        }</span>`;

        if (soundEnabled && !chimeHandle && !prefersReducedMotion) {
          chimeHandle = playStartupChime();
        } else if (!soundEnabled && chimeHandle) {
          chimeHandle.stop();
          chimeHandle = null;
        }
      });
    }

    if (skipBtn) {
      skipBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        skipImmediately();
      });
    }

    overlay.addEventListener('click', () => {
      skipImmediately();
    });

    window.addEventListener('keydown', handleKeydown);

    if (prefersReducedMotion) {
      // Quick 0.4s simple fade
      rafId = window.requestAnimationFrame(() => {
        if (!finished) {
          overlay.classList.add('is-exiting');
        }
      });
      endTimer = window.setTimeout(
        cleanupAndUnmount,
        BOOT_TIMING.reducedMotionDurationMs
      );
      return;
    }

    // Play optional startup chime only if explicitly enabled by user (muted by default)
    if (soundEnabled) {
      chimeHandle = playStartupChime();
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const startTime = performance.now();

    function tick(now) {
      if (finished) return;
      const elapsedMs = now - startTime;
      if (ctx) {
        drawBootEnergyWaves(ctx, width, height, elapsedMs);
      }
      if (elapsedMs < BOOT_TIMING.totalDurationMs) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    rafId = window.requestAnimationFrame(tick);

    // Trigger exit dissolve at 2.2s -> 2.8s
    exitClassTimer = window.setTimeout(() => {
      if (!finished) {
        overlay.classList.add('is-exiting');
      }
    }, BOOT_TIMING.exitStartMs);

    endTimer = window.setTimeout(
      cleanupAndUnmount,
      BOOT_TIMING.totalDurationMs
    );
  });
}
