// Pure procedural Web Audio API organic nature soundscapes (0 KB external audio, 0 network calls)
export type SoundKind = 'off' | 'rain' | 'tide' | 'fire' | 'wind';

export const SOUNDS: Array<{ key: SoundKind; label: string }> = [
  { key: 'off', label: '静音' },
  { key: 'rain', label: '檐下细雨' },
  { key: 'tide', label: '月夜潮汐' },
  { key: 'fire', label: '雪夜炉火' },
  { key: 'wind', label: '空山松风' },
];

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private cleanup: (() => void) | null = null;
  public current: SoundKind = 'off';
  public volume = 0.35;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, brown = false): AudioBuffer {
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      } else {
        data[i] = white;
      }
    }
    return buf;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0.05, Math.min(1, v));
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.volume * 0.28, this.ctx.currentTime, 0.12);
    }
  }

  public play(kind: SoundKind): void {
    if (this.cleanup) {
      this.cleanup();
      this.cleanup = null;
    }
    this.current = kind;
    if (kind === 'off') return;

    const ctx = this.ensureContext();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.setTargetAtTime(this.volume * 0.28, ctx.currentTime, 0.35);
    master.connect(ctx.destination);
    this.master = master;

    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, kind === 'tide' || kind === 'wind');
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    const nodes: AudioNode[] = [src, filter, master];
    let timer = 0;

    if (kind === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.55;
      src.connect(filter);
      filter.connect(master);
    } else if (kind === 'tide') {
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      const waveGain = ctx.createGain();
      waveGain.gain.value = 0.55;
      const lfo = ctx.createOscillator();
      const lfoDepth = ctx.createGain();
      lfo.frequency.value = 0.11; // ~9s ocean wave cycle
      lfoDepth.gain.value = 0.42;
      lfo.connect(lfoDepth);
      lfoDepth.connect(waveGain.gain);
      src.connect(filter);
      filter.connect(waveGain);
      waveGain.connect(master);
      lfo.start();
      nodes.push(waveGain, lfo, lfoDepth);
    } else if (kind === 'wind') {
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 3.2;
      const lfo = ctx.createOscillator();
      const lfoDepth = ctx.createGain();
      lfo.frequency.value = 0.16;
      lfoDepth.gain.value = 190;
      lfo.connect(lfoDepth);
      lfoDepth.connect(filter.frequency);
      src.connect(filter);
      filter.connect(master);
      lfo.start();
      nodes.push(lfo, lfoDepth);
    } else if (kind === 'fire') {
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      src.connect(filter);
      filter.connect(master);
      timer = window.setInterval(() => {
        if (!this.ctx || this.current !== 'fire') return;
        if (Math.random() > 0.45) {
          const pop = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          pop.type = 'triangle';
          pop.frequency.value = 600 + Math.random() * 1400;
          g.gain.setValueAtTime(0.06 * this.volume, this.ctx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.045);
          pop.connect(g);
          g.connect(master);
          pop.start();
          pop.stop(this.ctx.currentTime + 0.05);
        }
      }, 190);
    }

    src.start();
    this.cleanup = () => {
      if (timer) window.clearInterval(timer);
      try {
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
        setTimeout(() => {
          try { src.stop(); } catch {}
          nodes.forEach((n) => { try { n.disconnect(); } catch {} });
        }, 180);
      } catch {}
    };
  }
}

export const soundEngine = new AmbientSoundEngine();
