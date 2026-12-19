export type SfxKind =
  | "fryer-ready"
  | "market-paid"
  | "market-retry"
  | "sizzle"
  | "ding"
  | "order"
  | "cash"
  | "fever"
  | "burn"
  | "walkout"
  | "click"
  | "seat"
  | "clean"
  | "serve"
  | "combo"
  | "trash"
  | "baste";

/**
 * Self-contained WebAudio synthesizer. No external audio files.
 * Music is an original upbeat rondalla-style loop (marimba pentatonic + bass + shaker).
 */
export class AudioSystem {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private nextNoteTime = 0;
  private step = 0;
  private started = false;

  get isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.9;
  }

  toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  unlock(): void {
    const ctx = this.ensure();
    if (ctx.state === "suspended") void ctx.resume().catch(() => { /* A later user gesture can retry. */ });
  }

  startMusic(): void {
    this.unlock();
    if (this.musicTimer !== null) return;
    const ctx = this.ensure();
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.step = 0;
    this.started = true;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 80);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.started = false;
  }

  dispose(): void {
    this.stopMusic();
    void this.ctx?.close();
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
  }

  play(kind: SfxKind, pitch = 1): void {
    const marketCue=kind==="fryer-ready"||kind==="market-paid"||kind==="market-retry";
    if (marketCue && (this.muted || this.ctx?.state!=="running")) return;
    if (!this.ctx && !this.started && this.muted) return;
    const ctx = this.ensure();
    if (ctx.state === "suspended") return;

    switch (kind) {
      case "fryer-ready":
        this.tone(740, 0.10, "triangle", 0.075);
        this.tone(1110, 0.13, "sine", 0.054, 0.075);
        break;
      case "market-paid":
        this.noiseBurst(0.052, 2400, 1.1, 0.035);
        this.tone(1175, 0.075, "sine", 0.073);
        this.tone(1760, 0.12, "sine", 0.048, 0.044);
        break;
      case "market-retry":
        this.slide(355, 265, 0.115, "triangle", 0.055);
        break;
      case "sizzle":
        this.noiseBurst(0.16, 1700, 0.8, 0.08);
        break;
      case "ding":
        this.tone(880, 0.18, "sine", 0.12);
        this.tone(1320, 0.22, "sine", 0.06, 0.02);
        break;
      case "order":
        this.tone(523, 0.12, "triangle", 0.1);
        this.tone(659, 0.12, "triangle", 0.1, 0.07);
        this.tone(784, 0.16, "triangle", 0.1, 0.14);
        break;
      case "cash":
        this.noiseBurst(0.05, 3200, 0.6, 0.05);
        this.tone(1568, 0.12, "square", 0.05);
        this.tone(2093, 0.14, "sine", 0.06, 0.04);
        break;
      case "fever":
        [523, 659, 784, 1046].forEach((freq, index) => {
          this.tone(freq, 0.18, "triangle", 0.12, index * 0.09);
        });
        this.noiseBurst(0.2, 2400, 0.5, 0.05);
        break;
      case "burn":
        this.tone(98, 0.28, "sawtooth", 0.06);
        this.noiseBurst(0.22, 400, 1.2, 0.08);
        break;
      case "walkout":
        this.slide(420, 180, 0.32, "square", 0.07);
        break;
      case "click":
        this.tone(720 * pitch, 0.05, "sine", 0.06);
        break;
      case "seat":
        this.tone(392, 0.08, "triangle", 0.08);
        this.tone(523, 0.1, "triangle", 0.07, 0.05);
        break;
      case "clean":
        this.tone(640, 0.08, "sine", 0.06);
        this.tone(880, 0.1, "sine", 0.05, 0.05);
        break;
      case "serve":
        this.tone(784, 0.09, "triangle", 0.09);
        this.tone(988, 0.12, "triangle", 0.07, 0.05);
        break;
      case "combo":
        this.tone(520 * pitch, 0.1, "square", 0.05);
        this.tone(780 * pitch, 0.12, "triangle", 0.06, 0.04);
        break;
      case "trash":
        this.tone(160, 0.12, "sawtooth", 0.05);
        this.noiseBurst(0.1, 600, 1, 0.05);
        break;
      case "baste":
        this.noiseBurst(0.08, 2200, 0.7, 0.07);
        this.tone(540, 0.06, "triangle", 0.05);
        break;
    }
  }

  private ensure(): AudioContext {
    if (this.ctx) return this.ctx;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) throw new Error("WebAudio is not available");
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.9;
    master.connect(ctx.destination);
    const musicGain = ctx.createGain();
    musicGain.gain.value = 0.16;
    musicGain.connect(master);
    const sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.75;
    sfxGain.connect(master);
    this.ctx = ctx;
    this.master = master;
    this.musicGain = musicGain;
    this.sfxGain = sfxGain;
    return ctx;
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    delay = 0
  ): void {
    const ctx = this.ensure();
    const sfx = this.sfxGain;
    if (!sfx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(Math.max(0.0001, gain), t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp);
    amp.connect(sfx);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private slide(from: number, to: number, dur: number, type: OscillatorType, gain: number): void {
    const ctx = this.ensure();
    const sfx = this.sfxGain;
    if (!sfx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
    amp.gain.setValueAtTime(Math.max(0.0001, gain), t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp);
    amp.connect(sfx);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noiseBurst(dur: number, freq: number, q: number, gain: number): void {
    const ctx = this.ensure();
    const sfx = this.sfxGain;
    if (!sfx) return;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoise();
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = q;
    const amp = ctx.createGain();
    const t = ctx.currentTime;
    amp.gain.setValueAtTime(Math.max(0.0001, gain), t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(sfx);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private getNoise(): AudioBuffer {
    if (this.noiseBuffer && this.ctx) return this.noiseBuffer;
    const ctx = this.ensure();
    const length = Math.floor(ctx.sampleRate * 0.8);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    return buffer;
  }

  private scheduleMusic(): void {
    const ctx = this.ctx;
    const music = this.musicGain;
    if (!ctx || !music || !this.started) return;
    const eighth = 60 / 112 / 2;
    const melody = [392, 494, 440, 392, 330, 392, 440, 0, 494, 523, 494, 440, 392, 330, 294, 330];
    const bass = [196, 0, 0, 0, 146, 0, 0, 0, 130, 0, 0, 0, 146, 0, 0, 0];
    while (this.nextNoteTime < ctx.currentTime + 0.25) {
      const index = this.step % melody.length;
      const when = this.nextNoteTime;
      const note = melody[index];
      if (note) this.playVoice(music, note, when, 0.2, "triangle", 0.22);
      const low = bass[index];
      if (low) this.playVoice(music, low, when, 0.36, "sine", 0.16);
      if (index % 2 === 0) this.playShaker(music, when);
      this.nextNoteTime += eighth;
      this.step += 1;
    }
  }

  private playVoice(
    destination: GainNode,
    freq: number,
    when: number,
    dur: number,
    type: OscillatorType,
    gain: number
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    amp.gain.setValueAtTime(Math.max(0.0001, gain), when);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(amp);
    amp.connect(destination);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  private playShaker(destination: GainNode, when: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoise();
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 4000;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.03, when);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(destination);
    src.start(when);
    src.stop(when + 0.06);
  }
}
