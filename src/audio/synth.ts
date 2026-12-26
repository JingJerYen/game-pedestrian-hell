// 聲音全部用 Web Audio 現場合成，零音檔。這裡是合成器與音效；配樂在 music.ts。
import { TUNING } from "../tuning";

export class Synth {
  ctx: AudioContext | null = null;
  music!: GainNode; sfx!: GainNode; private master!: GainNode; lp!: BiquadFilterNode; private noiseBuf!: AudioBuffer;
  muted = false;
  unlock(): void {
    if (this.ctx) { if (this.ctx.state === "suspended") void this.ctx.resume(); return; }
    const c = this.ctx = new AudioContext(), T = TUNING.audio;
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : T.master; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; this.master.connect(comp).connect(c.destination);
    this.lp = c.createBiquadFilter(); this.lp.type = "lowpass"; this.lp.frequency.value = 18000;
    this.music = c.createGain(); this.music.gain.value = T.music; this.music.connect(this.lp).connect(this.master); this.sfx = c.createGain(); this.sfx.gain.value = T.sfx; this.sfx.connect(this.master);
    this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  setMuted(m: boolean): void { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : TUNING.audio.master, this.ctx.currentTime, 0.03); }
  private open = 18000; // 平常音樂多亮；停電時整個悶掉
  muffleMusic(on: boolean): void { this.open = on ? 760 : 18000; this.muffle(false); }
  muffle(on: boolean): void { if (this.ctx) this.lp.frequency.setTargetAtTime(on ? 480 : this.open, this.ctx.currentTime, on ? 0.08 : 0.25); }
  suspend(on: boolean): void { if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()); }

  tone(f: number, dur: number, o: { type?: OscillatorType; v?: number; to?: number; at?: number; bus?: GainNode; a?: number; detune?: number; vib?: number } = {}): void {
    const c = this.ctx; if (!c) return; const t = o.at ?? c.currentTime, os = c.createOscillator(), g = c.createGain(), v = o.v ?? 0.2;
    os.type = o.type ?? "square"; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + dur); if (o.detune) os.detune.value = o.detune;
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 6.2; lg.gain.value = f * o.vib; l.connect(lg).connect(os.frequency); l.start(t + 0.06); l.stop(t + dur + 0.02); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a ?? 0.006)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    os.connect(g).connect(o.bus ?? this.sfx); os.start(t); os.stop(t + dur + 0.03);
  }
  noise(dur: number, f: number, o: { v?: number; type?: BiquadFilterType; to?: number; at?: number; q?: number; bus?: GainNode } = {}): void {
    const c = this.ctx; if (!c) return; const t = o.at ?? c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; b.type = o.type ?? "bandpass"; b.Q.value = o.q ?? 1; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(o.v ?? 0.3, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(b).connect(g).connect(o.bus ?? this.sfx); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
  }
  private get now(): number { return this.ctx?.currentTime ?? 0; }

  lane(): void { this.noise(0.09, 1800, { v: 0.12, to: 900 }); }
  jump(): void { this.tone(330, 0.17, { type: "triangle", v: 0.28, to: 720 }); }
  land(): void { this.noise(0.08, 300, { v: 0.2, type: "lowpass" }); }
  slide(): void { this.noise(0.36, 2400, { v: 0.16, to: 600 }); }
  coin(n: number): void { const s = [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n)], f = 880 * 2 ** (s / 12); this.tone(f, 0.07, { v: 0.09 }); this.tone(f * 1.5, 0.14, { v: 0.09, at: this.now + 0.05 }); }
  near(): void { this.noise(0.28, 700, { v: 0.34, to: 3200, q: 2 }); this.tone(1200, 0.1, { type: "triangle", v: 0.13, to: 1900 }); }
  shutter(ok: boolean): void { this.noise(0.03, 5200, { v: 0.5 }); this.noise(0.04, 3600, { v: 0.4, at: this.now + 0.07 }); if (!ok) this.tone(170, 0.22, { v: 0.12, at: this.now + 0.1, to: 120 }); }
  stamp(perfect: boolean): void { const t = this.now + 0.13; this.noise(0.12, 260, { v: 0.9, type: "lowpass", at: t }); this.tone(110, 0.14, { type: "sine", v: 0.5, at: t, to: 60 }); if (perfect) [0, 4, 7, 12].forEach((s, i) => this.tone(784 * 2 ** (s / 12), 0.12, { v: 0.1, at: t + 0.08 + i * 0.05 })); }
  tow(): void { this.tone(180, 0.6, { type: "sawtooth", v: 0.07, to: 900, at: this.now + 0.3 }); }
  crash(): void { this.noise(0.5, 900, { v: 1, type: "lowpass", to: 90 }); this.tone(150, 0.4, { type: "sawtooth", v: 0.4, to: 38 }); this.noise(0.7, 5200, { v: 0.22, at: this.now + 0.05 }); }
  smash(): void { this.noise(0.24, 700, { v: 0.6, type: "lowpass", to: 120 }); this.tone(240, 0.2, { v: 0.16, to: 70 }); }
  stumble(): void { this.tone(300, 0.2, { v: 0.16, to: 110 }); this.noise(0.12, 500, { v: 0.4, type: "lowpass" }); }
  horn(big: boolean, scooter: boolean): void { const fs = big ? [196, 247] : scooter ? [523, 622] : [392, 494]; for (const f of fs) { this.tone(f, big ? 0.5 : 0.13, { type: "sawtooth", v: 0.07 }); if (!big) this.tone(f, 0.24, { type: "sawtooth", v: 0.07, at: this.now + 0.18 }); } }
  door(): void { this.noise(0.1, 420, { v: 0.6, type: "lowpass" }); this.tone(90, 0.12, { type: "sine", v: 0.4 }); }
  gong(): void { for (const [f, v] of [[98, 0.4], [147, 0.2], [233, 0.16], [311, 0.1], [523, 0.05]] as const) this.tone(f, 2.2, { type: "sine", v, vib: 0.004 }); this.noise(1.2, 3000, { v: 0.12, to: 900 }); }
  fever(): void { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => this.tone(392 * 2 ** (s / 12), 0.2, { v: 0.13, at: this.now + i * 0.05 })); this.noise(0.7, 400, { v: 0.3, to: 6000 }); }
  item(): void { [0, 5, 9, 12].forEach((s, i) => this.tone(587 * 2 ** (s / 12), 0.13, { type: "triangle", v: 0.2, at: this.now + i * 0.06 })); }
  beep(): void { this.tone(1046, 0.22, { v: 0.045 }); }
  ding(): void { this.tone(1568, 0.09, { type: "sine", v: 0.2 }); this.tone(1175, 0.2, { type: "sine", v: 0.2, at: this.now + 0.09 }); }
  ui(): void { this.tone(660, 0.06, { v: 0.1 }); this.tone(990, 0.08, { v: 0.1, at: this.now + 0.05 }); }
  revive(): void { [0, 3, 7, 10, 12].forEach((s, i) => this.tone(294 * 2 ** (s / 12), 0.3, { type: "triangle", v: 0.2, at: this.now + i * 0.07 })); }
  // ── 第二趟 ──
  bell(): void { this.tone(1865, 0.26, { type: "sine", v: 0.1 }); this.tone(2489, 0.2, { type: "sine", v: 0.06, at: this.now + 0.16 }); } // 平交道的噹噹
  trainHorn(): void { for (const f of [311, 370, 466]) this.tone(f, 1.1, { type: "sawtooth", v: 0.07, a: 0.06 }); }
  private rumbleAt = 0;
  rumble(): void { if (this.now < this.rumbleAt) return; this.rumbleAt = this.now + 0.13; this.noise(0.2, 130, { v: 0.7, type: "lowpass" }); this.tone(74, 0.09, { type: "sine", v: 0.3 }); }
  cracker(): void { this.noise(0.05, 2600 + Math.random() * 2600, { v: 0.34 }); }
  wind(): void { this.noise(1.7, 380, { v: 0.5, to: 1500, q: 2.4 }); this.noise(1.4, 900, { v: 0.22, to: 2600, q: 5, at: this.now + 0.3 }); }
  splash(): void { this.noise(0.5, 1500, { v: 0.5, to: 380 }); this.noise(0.24, 4200, { v: 0.2, at: this.now + 0.08 }); }
  zap(): void { this.noise(0.24, 5200, { v: 0.3, to: 900, q: 3 }); this.tone(96, 0.4, { type: "sawtooth", v: 0.1 }); }
  toss(): void { this.noise(0.18, 900, { v: 0.3, to: 2200 }); this.noise(0.26, 260, { v: 0.9, type: "lowpass", at: this.now + 0.36 }); [0, 4, 7, 12].forEach((s, i) => this.tone(659 * 2 ** (s / 12), 0.13, { v: 0.1, at: this.now + 0.4 + i * 0.06 })); }
  roar(): void { this.tone(88, 0.9, { type: "sawtooth", v: 0.3, to: 190 }); this.noise(0.8, 220, { v: 0.8, type: "lowpass", to: 700 }); }
}
