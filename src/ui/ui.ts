// 介面總管：HUD、彈字、殿名字卡、標題、聯單、結局。只負責顯示，不碰遊戲規則。
import "./style.css";
import { CHARS, TUNING } from "../tuning";
import { BUTTON, CHAR_TEXT, COURTS, ELEMENTS, FIRST, POWERS } from "../content";
import { drawPower, type Power } from "./icons";
import { drawLogo, drawSignal } from "./logo";

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const on = (e: HTMLElement, name: string, v: boolean): void => { e.classList.toggle(name, v); };
export type PopKind = "" | "big" | "fine" | "near" | "good" | "bad" | "small";
export interface VerdictData { rows: [string, string][]; stats: [string, string][]; score: number; record: boolean; stamp: string }

export class Ui {
  private readonly lives = [...document.querySelectorAll<HTMLElement>(".lives i")]; private readonly shots = [...document.querySelectorAll<HTMLElement>("#btn-report .shots i")]; private readonly hp = [...document.querySelectorAll<HTMLElement>("#boss-hp i")];
  private readonly pops: HTMLElement[] = []; private popI = 0; private cardTimer = 0; private tipTimer = 0; private cache: Record<string, string> = {}; private sigT = 0;
  char = "boy"; from = 0; maxCourt = 0; private readonly ids = Object.keys(CHARS);
  constructor() { for (let i = 0; i < 14; i++) { const d = document.createElement("div"); d.className = "pop"; d.style.display = "none"; d.addEventListener("animationend", () => (d.style.display = "none")); $("pops").append(d); this.pops.push(d); } this.drawDrops(); }
  bind(h: { start(): void; again(): void; home(): void; share(): void; resume(): void; pause(): void; report(): void; fever(): void; mute(): void; charChanged(id: string): void; loop(): void; depart(): void; tap(): void }): void {
    const click = (id: string, f: () => void): void => $(id).addEventListener("click", () => { h.tap(); f(); $(id).blur(); });
    click("go", h.start); click("v-again", h.again); click("v-home", h.home); click("v-share", h.share); click("p-go", h.resume); click("p-home", h.home); click("btn-pause", h.pause); click("sound", h.mute); click("e-go", h.loop); click("s-go", h.depart); $("card").style.setProperty("--card-time", `${TUNING.intro.card}s`);
    // 檢舉鈕和小綠人鈕歸 input.ts 管：手指可能是要從那裡開始滑
    const ch = (d: number): void => { this.char = this.ids[(this.ids.indexOf(this.char) + d + this.ids.length) % this.ids.length]; this.menu(); h.charChanged(this.char); }; click("c-prev", () => ch(-1)); click("c-next", () => ch(1));
    const fr = (d: number): void => { this.from = (this.from + d + this.maxCourt + 1) % (this.maxCourt + 1); this.menu(); }; click("f-prev", () => fr(-1)); click("f-next", () => fr(1));
  }
  nav(d: number): void { $(d < 0 ? "c-prev" : "c-next").click(); }
  load(p: number): void { $("load-bar").style.setProperty("--p", `${p * 100}%`); }
  loaded(): void { drawLogo($<HTMLCanvasElement>("logo")); on($("load"), "done", true); }
  menu(best = -1): void {
    const t = CHAR_TEXT[this.char]; $("c-name").textContent = t.name; $("c-tag").textContent = t.tag; $("c-desc").textContent = t.desc; on($("from"), "hidden", this.maxCourt === 0); $("f-name").textContent = `從${COURTS[this.from].no}　${COURTS[this.from].name}出發`; if (best >= 0) $("t-best").textContent = best > 0 ? `最高功德 ${best.toLocaleString()}` : "";
  }
  screen(s: "title" | "story" | "run" | "verdict" | "ending" | "paused"): void { on($("title"), "hidden", s !== "title"); on($("verdict"), "hidden", s !== "verdict"); on($("ending"), "hidden", s !== "ending"); on($("story"), "hidden", s !== "story"); on($("paused"), "hidden", s !== "paused"); on($("hud"), "hidden", s === "title" || s === "story" || s === "ending" || s === "verdict"); if (s !== "run" && s !== "paused") { on($("speed"), "on", false); on($("tip"), "show", false); this.power(null, 0); this.teach(null); on($("card"), "show", false); this.rear(null); } }

  private text(id: string, v: string): boolean { if (this.cache[id] === v) return false; this.cache[id] = v; $(id).textContent = v; return true; }
  hud(d: { score: number; fine: number; lives: number; mult: number; combo: number; shots: number; meter: number; fever: number; court: number; step: number; count: number; progress: number; loop: string; locked: boolean }, dt: number): void {
    this.text("h-score", Math.floor(d.score).toLocaleString()); this.text("h-fine", `$${d.fine.toLocaleString()}`); this.text("h-no", d.loop ? `${d.loop} ${COURTS[d.court].no}` : COURTS[d.court].no); this.text("h-name", COURTS[d.court].name);
    if (this.text("h-combo", d.combo > 1 ? `×${d.mult}　連${d.combo}` : "")) { const e = $("h-combo"); e.classList.remove("bump"); void e.offsetWidth; e.classList.add("bump"); }
    this.lives.forEach((e, i) => on(e, "out", i >= d.lives)); this.shots.forEach((e, i) => on(e, "on", i < Math.floor(d.shots))); on($("btn-report"), "empty", d.shots < 1); on($("btn-report"), "lock", d.locked && d.shots >= 1);
    if (this.cache.dots !== `${d.count}`) { this.cache.dots = `${d.count}`; $("track-dots").innerHTML = Array.from({ length: d.count }, (_, i) => `<i style="left:${(i * 100) / d.count + 1}%"></i>`).join(""); this.cache.track = ""; }
    const key = `${Math.round(d.progress * 500)}`; if (this.cache.track !== key) { this.cache.track = key; $("track-fill").style.width = `${d.progress * 100}%`; $("track-me").style.left = `${d.progress * 100}%`; $("track-dots").childNodes.forEach((n, i) => on(n as HTMLElement, "on", i <= d.step)); }
    this.sigT += dt; const f = d.fever > 0 ? d.fever : Math.min(1, d.meter / TUNING.fever.need), sk = d.fever > 0 || f >= 1 ? `${Math.floor(this.sigT * 20)}` : f.toFixed(2); if (this.cache.sig !== sk) { this.cache.sig = sk; drawSignal($<HTMLCanvasElement>("sig"), f, d.fever > 0, this.sigT); } on($("btn-fever"), "ready", f >= 1 && d.fever <= 0);
  }
  boss(hp: number | null, name = "", icon = ""): void { if (name) { $("boss-name").textContent = name; for (const e of this.hp) e.dataset.k = icon; } on($("boss-hp"), "hidden", hp === null); if (hp !== null) this.hp.forEach((e, i) => on(e, "x", i >= hp)); }
  pop(text: string, x: number, y: number, kind: PopKind = ""): void { const e = this.pops[this.popI]; this.popI = (this.popI + 1) % this.pops.length; e.className = ""; void e.offsetWidth; e.textContent = text; e.style.display = ""; e.style.left = `${Math.max(12, Math.min(88, x * 100))}%`; e.style.top = `${Math.max(16, Math.min(88, y * 100))}%`; e.style.setProperty("--r", `${(Math.random() - 0.5) * 16}deg`); e.className = `pop ${kind}`; }
  card(no: string, name: string, line: string): void { const e = $("card"); (e.querySelector(".no") as HTMLElement).textContent = no; (e.querySelector(".name") as HTMLElement).textContent = name; (e.querySelector(".line") as HTMLElement).textContent = line; on(e, "show", false); void e.offsetWidth; on(e, "show", true); clearTimeout(this.cardTimer); this.cardTimer = window.setTimeout(() => on(e, "show", false), TUNING.intro.card * 1000 + 50); }
  tip(t: string, ms = 4200): void { $("tip").textContent = t; on($("tip"), "show", true); clearTimeout(this.tipTimer); this.tipTimer = window.setTimeout(() => on($("tip"), "show", false), ms); }
  rear(x: number | null): void { on($("rear"), "hidden", x === null); if (x !== null) $("rear").style.left = `${x * 100}%`; }
  speed(on1: boolean, green: boolean): void { on($("speed"), "on", on1); on($("speed"), "green", green); }
  flash(kind: "" | "snap" | "red" = ""): void { const e = $("flash"); e.className = ""; void e.offsetWidth; e.className = `go ${kind}`; }
  private dumping = false; private powered: "boba" | "camera" | null = null;
  button(dump: boolean): void { this.dumping = dump; const auto = this.powered === "camera"; $("btn-cam").textContent = dump ? BUTTON.dump : auto ? BUTTON.auto : BUTTON.report; on($("btn-report"), "dump", dump); on($("btn-report"), "auto", auto); }
  // 生效中的道具：掛在上方的牌子，k＝剩下幾成時間
  power(kind: "boba" | "camera" | null, k: number): void {
    const e = $("power"); if (kind !== this.powered) {
      this.powered = kind; this.button(this.dumping); e.className = ""; if (!kind) return;
      void e.offsetWidth; e.className = `show ${kind}`; drawPower($<HTMLCanvasElement>("pw-icon"), kind); $("pw-name").textContent = POWERS[kind].name; $("pw-line").textContent = POWERS[kind].line;
    }
    if (kind) { const v = k.toFixed(2); if (this.cache.power !== v) { this.cache.power = v; $("pw-bar").style.setProperty("--k", v); on(e, "low", k < 0.3); } }
  }
  teach(kind: Power | null): void { if (kind) { drawPower($<HTMLCanvasElement>("th-icon"), kind); $("th-first").textContent = FIRST; $("th-name").textContent = POWERS[kind].name; $("th-line").textContent = POWERS[kind].first; } on($("teach"), "show", !!kind); }
  private replay(id: string, cls: string): void { const e = $(id); e.className = ""; void e.offsetWidth; e.className = cls; }
  // 強風預告：箭頭往被吹的方向掃過去
  gust(dir: number): void { $("gust-word").textContent = dir > 0 ? ELEMENTS.gustRight : ELEMENTS.gustLeft; this.replay("gust", dir > 0 ? "go right" : "go left"); }
  splash(): void { this.replay("splash", "go"); }
  private drawDrops(): void { // 螢幕上的水花：只畫一次，之後用 CSS 往下流
    const cv = $<HTMLCanvasElement>("splash"), c = cv.getContext("2d")!; let q = 11; const r = (): number => ((q = (q * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 19; i++) {
      const side = i % 2, x = (side ? 0.66 + r() * 0.36 : r() * 0.34 - 0.02) * cv.width, y = (r() * 0.86 - 0.02) * cv.height, s = 18 + r() * r() * 92, n = 9 + Math.floor(r() * 4), rad = Array.from({ length: n }, (_, k) => s * (k % 2 ? 0.62 + r() * 0.2 : 0.95 + r() * 0.55));
      const drips = Array.from({ length: s > 40 ? 3 : 1 }, () => [x + (r() - 0.5) * s, s * (0.08 + r() * 0.07), s * (1.2 + r() * 1.3)]), dots = Array.from({ length: 5 }, () => { const t = r() * 6.28, d = s * (1.5 + r() * 0.8); return [x + Math.cos(t) * d, y + Math.sin(t) * d, s * (0.06 + r() * 0.12)]; });
      const at = (k: number, e: number): [number, number] => { const t = (k / n) * Math.PI * 2, d = rad[k % n] + e; return [x + Math.cos(t) * d, y + Math.sin(t) * d]; };
      for (const [e, col] of [[7, "#1c1420"], [0, "#cbbd8c"]] as const) { // 先描邊、再上色
        c.fillStyle = col; c.beginPath(); for (let k = 0; k <= n; k++) { const [ax, ay] = at(k, e), [bx, by] = at(k + 1, e); if (!k) c.moveTo((ax + bx) / 2, (ay + by) / 2); else c.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); } c.fill();
        for (const [dx, w, l] of drips) { c.beginPath(); c.roundRect(dx - w - e, y, (w + e) * 2, l + e, w + e); c.fill(); } for (const [dx, dy, w] of dots) { c.beginPath(); c.arc(dx, dy, w + e * 0.8, 0, 7); c.fill(); }
      }
      c.fillStyle = "#efe6c4"; c.beginPath(); c.ellipse(x - s * 0.24, y - s * 0.3, s * 0.24, s * 0.11, -0.6, 0, 7); c.fill();
    }
  }
  muted(m: boolean): void { on($("sound"), "off", m); }
  shareLabel(t: string): void { $("v-share").textContent = t; }
  verdict(d: VerdictData): void {
    $("v-rows").innerHTML = ""; for (const [k, v] of d.rows) { const tr = document.createElement("tr"), th = document.createElement("th"), td = document.createElement("td"); th.textContent = k; td.textContent = v; tr.append(th, td); $("v-rows").append(tr); }
    $("v-stats").innerHTML = ""; for (const [k, v] of d.stats) { const e = document.createElement("div"), s = document.createElement("small"), b = document.createElement("b"); s.textContent = k; b.textContent = v; e.append(s, b); $("v-stats").append(e); }
    $("v-score").textContent = d.score.toLocaleString(); on($("v-new"), "hidden", !d.record); $("v-stamp").textContent = d.stamp; this.shareLabel("分享聯單"); const p = document.querySelector<HTMLElement>(".paper")!; p.style.animation = "none"; void p.offsetWidth; p.style.animation = ""; this.screen("verdict");
  }
  // 媽媽的手機：訊息一則一則跳出來，全部到齊後呼叫 done
  private phoneTimers: number[] = [];
  private phone(id: string, msgs: { t: string; me?: boolean }[], first: number, gap: number, ding: () => void, done?: () => void): void {
    const box = $(id); box.innerHTML = ""; this.phoneTimers.forEach(clearTimeout); this.phoneTimers = msgs.map((m, i) => window.setTimeout(() => { const b = document.createElement("div"); b.className = m.me ? "bubble me" : "bubble"; b.textContent = m.t; box.append(b); ding(); }, first + gap * i));
    if (done) this.phoneTimers.push(window.setTimeout(done, first + gap * msgs.length));
  }
  story(lines: string[], ding: () => void): void { this.screen("story"); this.phone("s-chat", lines.map((t) => ({ t })), 450, 800, ding); }
  ending(me: string, lines: string[], ding: () => void): void { this.screen("ending"); on($("e-go"), "hidden", true); this.phone("e-chat", [{ t: me, me: true }, ...lines.map((t) => ({ t }))], 0, 1100, ding, () => on($("e-go"), "hidden", false)); }
}
