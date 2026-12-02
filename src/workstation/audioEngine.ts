import type { AmbientVolumes } from './types';

interface ChannelNodes {
  gain: GainNode;
}

/**
 * Procedural Web Audio API soundscape mixer supporting 4 independent channels:
 * Brown Noise, Soft Rain, Library Ambience, and Lo-Fi warm harmonic pad.
 */
class AmbientSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private channels: Record<keyof AmbientVolumes, ChannelNodes> | null = null;
  private lofiInterval: number | null = null;
  private currentVolumes: AmbientVolumes = {
    brownNoise: 0,
    softRain: 0,
    library: 0,
    lofi: 0,
  };

  private ensureInitialized(): boolean {
    if (this.ctx && this.channels) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    const AudioCtx =
      typeof window !== 'undefined' &&
      (window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext);
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    const sampleRate = ctx.sampleRate;
    const bufferLength = sampleRate * 4;

    // 1. Brown Noise channel
    const brownBuffer = ctx.createBuffer(1, bufferLength, sampleRate);
    const brownData = brownBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferLength; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      brownData[i] = lastOut * 3.2;
    }
    const brownSrc = ctx.createBufferSource();
    brownSrc.buffer = brownBuffer;
    brownSrc.loop = true;
    const brownFilter = ctx.createBiquadFilter();
    brownFilter.type = 'lowpass';
    brownFilter.frequency.value = 340;
    const brownGain = ctx.createGain();
    brownGain.gain.value = 0;
    brownSrc.connect(brownFilter);
    brownFilter.connect(brownGain);
    brownGain.connect(ctx.destination);
    brownSrc.start();

    // 2. Soft Rain channel (pink-like noise through soft bandpass + gentle LFO)
    const rainBuffer = ctx.createBuffer(1, bufferLength, sampleRate);
    const rainData = rainBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferLength; i += 1) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.95 * b2 + w * 0.048;
      rainData[i] = (b0 + b1 + b2 + w * 0.06) * 1.4;
    }
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = rainBuffer;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1150;
    rainFilter.Q.value = 0.55;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(ctx.destination);
    rainSrc.start();

    // 3. Library Ambience channel (warm quiet room air + subtle low-mid hum)
    const libSrc = ctx.createBufferSource();
    libSrc.buffer = brownBuffer;
    libSrc.loop = true;
    const libFilter = ctx.createBiquadFilter();
    libFilter.type = 'bandpass';
    libFilter.frequency.value = 520;
    libFilter.Q.value = 0.9;
    const libGain = ctx.createGain();
    libGain.gain.value = 0;
    libSrc.connect(libFilter);
    libFilter.connect(libGain);
    libGain.connect(ctx.destination);
    libSrc.start();

    // 4. Lo-Fi warm Rhodes-like ambient chord progression
    const lofiGain = ctx.createGain();
    lofiGain.gain.value = 0;
    const lofiFilter = ctx.createBiquadFilter();
    lofiFilter.type = 'lowpass';
    lofiFilter.frequency.value = 1050;
    lofiFilter.connect(lofiGain);
    lofiGain.connect(ctx.destination);

    const chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G7
    ];
    let chordIndex = 0;

    const triggerChord = () => {
      if (!this.ctx || this.currentVolumes.lofi <= 0) return;
      const now = this.ctx.currentTime;
      const notes = chords[chordIndex % chords.length];
      chordIndex += 1;

      for (const freq of notes) {
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((Math.random() - 0.5) * 6, now);

        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.exponentialRampToValueAtTime(0.055, now + 0.35);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

        osc.connect(noteGain);
        noteGain.connect(lofiFilter);
        osc.start(now);
        osc.stop(now + 3.5);
      }
    };

    this.lofiInterval = window.setInterval(triggerChord, 3400);

    this.ctx = ctx;
    this.channels = {
      brownNoise: { gain: brownGain },
      softRain: { gain: rainGain },
      library: { gain: libGain },
      lofi: { gain: lofiGain },
    };

    return true;
  }

  public updateVolumes(volumes: AmbientVolumes): void {
    this.currentVolumes = { ...volumes };
    const anyActive =
      volumes.brownNoise > 0 ||
      volumes.softRain > 0 ||
      volumes.library > 0 ||
      volumes.lofi > 0;

    if (!anyActive && !this.ctx) return;
    if (!this.ensureInitialized() || !this.ctx || !this.channels) return;

    const now = this.ctx.currentTime;
    const scaleMap: Record<keyof AmbientVolumes, number> = {
      brownNoise: 0.22,
      softRain: 0.24,
      library: 0.18,
      lofi: 0.45,
    };

    (Object.keys(scaleMap) as Array<keyof AmbientVolumes>).forEach((key) => {
      const target = Math.max(0, Math.min(100, volumes[key])) / 100;
      const gainNode = this.channels![key].gain;
      gainNode.gain.setTargetAtTime(target * scaleMap[key], now, 0.08);
    });
  }

  public stopAll(): void {
    if (this.lofiInterval !== null) {
      window.clearInterval(this.lofiInterval);
      this.lofiInterval = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.channels = null;
    }
  }
}

export const ambientAudioEngine = new AmbientSoundscapeEngine();
