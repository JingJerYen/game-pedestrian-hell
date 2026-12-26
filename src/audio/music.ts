// 配樂：廟會電音。四四拍大鼓＋鑼鈸＋嗩吶般的主旋律（五聲音階），每一關換調子、越來越快；第二趟換兩段新旋律。
// 標題畫面用〈給愛麗絲〉——在台灣，這首歌的意思是「垃圾車來了」。
import type { Synth } from "./synth";

const N = (s: string): (number | null)[] => s.trim().split(/\s+/).map((n) => { if (n === ".") return null; const m = /^([A-G])(#?)(\d)$/.exec(n)!; return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]]! + (m[2] ? 1 : 0) + (Number(m[3]) + 1) * 12; });
const LEAD_A = N(`A4 . C5 D5 E5 . D5 C5  D5 . E5 G5 E5 D5 C5 A4  G4 . A4 C5 D5 . C5 A4  G4 A4 C5 A4 G4 . E4 .
  A4 . C5 D5 E5 . G5 E5  A5 . G5 E5 D5 E5 G5 .  E5 D5 C5 D5 E5 D5 C5 A4  G4 A4 C5 D5 A4 . . .`);
const LEAD_B = N(`E5 E5 . D5 E5 G5 . A5  G5 E5 D5 . C5 D5 E5 .  D5 D5 . C5 D5 E5 . G5  E5 D5 C5 . A4 C5 D5 .
  A5 A5 . G5 E5 G5 . E5  D5 E5 G5 . E5 D5 C5 .  A4 C5 D5 E5 G5 E5 D5 C5  A4 . A4 . A4 . . .`);
const LEAD_C = N(`A4 A4 C5 . E5 D5 C5 D5  E5 . G5 . E5 D5 C5 .  D5 D5 E5 . G5 E5 D5 C5  A4 . G4 A4 C5 . . .
  A4 A4 C5 . E5 G5 A5 .  G5 E5 D5 E5 C5 D5 E5 .  D5 C5 A4 G4 A4 C5 D5 E5  A4 . A4 A4 A4 . . .`);
const LEAD_D = N(`E5 . A5 . G5 E5 D5 E5  G5 . E5 D5 C5 . A4 .  C5 D5 E5 C5 D5 E5 G5 .  E5 D5 C5 A4 G4 . A4 .
  A5 G5 A5 . E5 G5 E5 .  D5 E5 D5 C5 A4 . C5 .  G4 A4 C5 D5 E5 D5 C5 A4  A4 . E5 . A4 . . .`);
const KEY = [0, 2, 0, -2, 3, -3, -2, 1, -4, -5, 2, 4, -1, -3, 0, -2, -5, -4]; // 每一關移幾個半音
const BASS = [45, 45, 43, 40, 45, 38, 43, 45];
const ELISE = N(`E5 D#5 E5 D#5 E5 B4 D5 C5  A4 . . C4 E4 A4 B4 .  . E4 G#4 B4 C5 . . E4  E5 D#5 E5 D#5 E5 B4 D5 C5  A4 . . C4 E4 A4 B4 .  . E4 C5 B4 A4 . . .`);
const ELISE_B = [null, 45, 40, null, 45, 40];
const hz = (m: number): number => 440 * 2 ** ((m - 69) / 12);

export class Music {
  private timer = 0; private step = 0; private next = 0; mode: "off" | "title" | "run" | "fever" | "boss" | "garbage" | "end" = "off"; court = 0;
  constructor(private readonly s: Synth) {}
  play(mode: Music["mode"], court = this.court): void {
    const live = ["run", "fever", "boss"], restart = mode !== this.mode && !(live.includes(mode) && live.includes(this.mode)); this.mode = mode; this.court = court;
    if (restart) { this.step = 0; this.next = 0; }
    if (!this.timer) this.timer = window.setInterval(() => this.tick(), 40);
  }
  private tick(): void {
    const c = this.s.ctx; if (!c || this.mode === "off" || c.state !== "running") return;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.06;
    while (this.next < c.currentTime + 0.16) { const slow = this.mode === "title" || this.mode === "end"; const bpm = slow ? 118 : this.mode === "garbage" ? 156 : (this.court < 10 ? 138 + this.court * 3.2 : 144 + (this.court - 10) * 3) + (this.mode === "fever" ? 14 : 0); if (slow) this.elise(this.next); else this.beat(this.next); this.next += 60 / bpm / (slow ? 2 : 4); this.step++; }
  }
  private elise(t: number): void { // 垃圾車音箱的質感：方波、微走音
    const i = this.step % 48, n = ELISE[i], bus = this.s.music;
    if (n !== null) { this.s.tone(hz(n), 0.42, { type: "square", v: 0.13, at: t, bus, detune: 9 }); this.s.tone(hz(n) * 2, 0.3, { type: "triangle", v: 0.08, at: t, bus, detune: -8 }); }
    const b = ELISE_B[Math.floor(i / 8)]; if (b && i % 8 < 3) this.s.tone(hz(b + [0, 7, 12][i % 8]), 0.4, { type: "triangle", v: 0.2, at: t, bus });
    if (i % 8 === 4) this.s.noise(0.05, 6000, { v: 0.05, at: t, bus });
  }
  private beat(t: number): void {
    const S = this.s, bus = S.music, i = this.step, s16 = i % 16, bar = Math.floor(i / 16) % 8, sect = Math.floor(i / 128) % 4, fever = this.mode === "fever", trash = this.mode === "garbage", boss = this.mode === "boss" || trash, down = this.court >= 10;
    const tr = (trash ? 0 : KEY[this.court]) + (fever ? 5 : 0);
    if (s16 % 4 === 0) { S.tone(150, 0.16, { type: "sine", v: 0.75, to: 42, at: t, bus }); }
    if (s16 === 4 || s16 === 12) { S.noise(0.13, 1900, { v: 0.32, at: t, bus }); S.tone(210, 0.07, { type: "triangle", v: 0.2, at: t, bus }); }
    if (s16 % 4 === 2) S.noise(0.05, 8200, { v: 0.16, at: t, bus, type: "highpass" }); else if (fever || this.court > 2) S.noise(0.02, 9500, { v: 0.06, at: t, bus, type: "highpass" });
    if ([0, 3, 6, 10, 11, 14].includes(s16) && (bar % 2 === 1 || boss)) S.tone(s16 % 3 ? 560 : 430, 0.05, { type: "triangle", v: 0.2, at: t, bus }); // 梆子
    if (this.court === 12 && !trash && (s16 === 0 || s16 === 6 || s16 === 12)) S.noise(0.34, 3600, { v: 0.2, at: t, bus, q: 0.8, to: 2200 }); // 廟會：鑼鈸一直敲
    if (s16 === 14 && bar % 4 === 3) S.noise(0.5, 5200, { v: 0.2, at: t, bus, q: 0.6 }); // 鑔
    if (s16 === 0 && bar === 0) for (const f of [196, 293, 415]) S.tone(f, 1.3, { type: "sine", v: 0.07, at: t, bus });
    const root = trash ? (ELISE_B[Math.floor(i / 16) % 6] ?? 45) - 12 : BASS[bar] + tr + (boss ? -1 : 0); if (s16 % 2 === 0) S.tone(hz(root + (s16 % 4 === 2 ? 12 : 0)), 0.13, { type: "sawtooth", v: 0.2, at: t, bus });
    if (trash) { // 垃圾車上的〈給愛麗絲〉，底下墊大鼓
      const n = i % 2 ? null : ELISE[(i / 2) % 48]; if (n !== null) { S.tone(hz(n), 0.3, { type: "square", v: 0.14, at: t, bus, detune: 10 }); S.tone(hz(n + 12), 0.2, { type: "sawtooth", v: 0.05, at: t, bus, detune: -10 }); }
    } else if (i % 2 === 0 && !(sect === 3 && !fever && !boss)) {
      const mel = down ? (sect % 2 ? LEAD_D : LEAD_C) : sect % 2 ? LEAD_B : LEAD_A, k = (i / 2) % 64, n = mel[k];
      if (n !== null) { let len = 1; while (mel[(k + len) % 64] === null && len < 4) len++; const f = hz(n + tr), d = (len * 60) / 138 / 2 * 0.95; S.tone(f, d, { type: "sawtooth", v: 0.1, at: t, bus, vib: 0.012, a: 0.015 }); S.tone(f, d, { type: "square", v: 0.07, at: t, bus, detune: 12, vib: 0.012, a: 0.02 }); if (fever) S.tone(f * 2, d * 0.7, { type: "square", v: 0.05, at: t, bus }); }
    }
  }
}
