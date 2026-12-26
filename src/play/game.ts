// 遊戲規則：碰撞、檢舉、連擊、路權覺醒、命、殿與殿之間的推進、魔王、結局。
import * as THREE from "three";
import type { Library } from "../art/library";
import type { Synth } from "../audio/synth";
import type { Music } from "../audio/music";
import { BLAME, BOSSES, CHAR_TEXT, COURTS, DEATH_CAUSE, DRIVER_LINES, DRIVER_SAYS, ELEMENTS, LOOP_NAME, ME_END, POWERS, MOM_END, MOM_END2, MOM_START, MOM_START2, NEAR, REPORT_MISS, REPORT_OK, REPORT_PERFECT, SMASH, STUMBLE, TICKETS, VERDICTS, type DeathKind } from "../content";
import { setPalette, targetPalette } from "../gfx/palettes";
import { LANES, TRIPS, TUNING as T, tripOf } from "../tuning";
import type { PopKind, Ui, VerdictData } from "../ui/ui";
import { Boss, type BossLike } from "./boss";
import { GarbageBoss } from "./boss2";
import { Course } from "./course";
import { Elements } from "./elements";
import type { Fx } from "./fx";
import { Hazards, makeBand, type Hazard } from "./hazards";
import { Player, type Action } from "./player";
import { LOOKS } from "./skins";
import type { World } from "./world";

export type State = "title" | "story" | "run" | "hit" | "verdict" | "arrive" | "ending" | "paused";
const pick = <V,>(a: readonly V[]): V => a[Math.floor(Math.random() * a.length)];
const TOUCH = matchMedia("(hover: none)").matches;
const ZERO = new THREE.Vector3();
const CONFETTI = [0xffd21f, 0xff4f8b, 0x2dff9b, 0x53b7ff, 0xffffff], WATER = [0xd9cda0, 0xfffdf0, 0xa89a6a], SPARK = [0xffcf3f, 0xff3b30, 0xffffff];

export class Game {
  state: State = "title"; dist = 0; speed = 0; court = 0; loop = 0;
  score = 0; fine = 0; reports = 0; nears = 0; smashes = 0; lives = T.lives; combo = 0; comboT = 0; meter = 0; shots = T.report.shots; fever = 0; boba = 0; autoCam = 0; charm = 0;
  readonly player: Player; readonly hz: Hazards; boss: BossLike; readonly bosses: BossLike[]; readonly el = new Elements(); course!: Course;
  zoom = 0; // 鏡頭衝擊（撞擊、變身）
  slow = 1; // 慢動作倍率
  last: VerdictData | null = null;
  private stumbleAt = -99; private time = 0; private hitT = 0; private runT = 0; private coinRun = 0; private coinT = 0; private missT = 0; private from = 0; private target: Hazard | null = null; private distRun = 0; private dustT = 0; private lastFx = 0;
  private bossDone = false;
  known = new Set<string>(); onLearn: () => void = () => {}; private teachT = 0; // 哪些道具已經教過了（存檔裡有記）
  private readonly icons: Record<"boba" | "camera", THREE.BufferGeometry>;

  constructor(lib: Library, private readonly ui: Ui, private readonly world: World, private readonly fx: Fx, private readonly snd: Synth, private readonly music: Music, private readonly project: (x: number, y: number, z: number) => [number, number], private readonly onDeath: (score: number, court: number) => boolean) {
    this.player = new Player(lib.signs); this.hz = new Hazards(lib); this.bosses = [new Boss(lib), new GarbageBoss(lib, makeBand())]; this.boss = this.bosses[0]; this.icons = { boba: lib.models.boba[0], camera: lib.models.camera[0] };
  }
  speedAt(c: number): number { const t = TRIPS[tripOf(c)]; return Math.min(T.speedMax, t.speed + (c - t.first) * t.speedStep + this.loop * T.speedPerLoop); }
  private pop(t: string, x: number, y: number, z: number, k: PopKind = ""): void { const [u, v] = this.project(x, y, z); this.ui.pop(t, u, v, k); }
  private newCourse(from: number): void { const s = this.player.stat; this.course = new Course(from, this.loop, { jump: s.canJump, slide: s.canSlide }, (c) => this.speedAt(c)); this.dist = 0; this.world.reset(); this.hz.clear(); for (const b of this.bosses) b.stop(); this.boss = this.bosses[tripOf(from)]; this.el.reset(); this.bossDone = false; this.court = from; }
  // 換關時跟著換的東西：天氣、淹水、停電、身上那三袋垃圾
  private setScene(c: number): void { const k = LOOKS[c]; this.fx.setWeather(k.weather); this.el.water = !!k.water; this.el.dark = !!k.dark; this.player.bags = tripOf(c) ? 3 : 0; this.snd.muffleMusic(!!k.dark); }

  title(from: number): void { this.state = "title"; this.loop = 0; this.newCourse(from); this.player.reset(); setPalette(from); this.setScene(from); this.ui.screen("title"); this.ui.boss(null); this.music.play("title"); this.snd.muffle(false); this.speed = 0; this.slow = 1; this.fever = this.boba = 0; }
  // 出門前：先停在路邊看媽媽交代什麼，按了「出門」才開跑。只有每一趟的起點有劇情，從中間的關卡出發就直接跑
  private trip: { from: number; loop: number; keep: boolean } | null = null;
  open(from: number, loop = 0, keep = false): void {
    const lines = from === TRIPS[0].first ? MOM_START : from === TRIPS[1].first ? MOM_START2 : null; if (!lines) { this.start(from, loop, keep); return; }
    this.trip = { from, loop, keep }; this.state = "story"; this.loop = loop; this.newCourse(from); this.player.reset(); setPalette(from); this.setScene(from); this.ui.boss(null); this.speed = 0; this.slow = 1; this.fever = this.boba = 0; this.ui.story(lines, () => this.snd.ding());
  }
  depart(): void { const t = this.trip; if (this.state !== "story" || !t) return; this.trip = null; this.start(t.from, t.loop, t.keep); }
  // keep：上一趟的功德帶著走
  start(from: number, loop = 0, keep = false): void {
    this.loop = loop; this.from = from; this.newCourse(from); this.player.reset(); this.state = "run"; this.runT = 0; this.slow = 1;
    if (!keep) { this.score = this.fine = this.reports = this.nears = this.smashes = this.distRun = 0; this.meter = T.fever.start; }
    this.lives = T.lives; this.combo = 0; this.comboT = 0; this.shots = T.report.shots; this.fever = this.boba = this.autoCam = 0; this.charm = 0; this.stumbleAt = -99; this.speed = 2; this.teachT = 0;
    setPalette(from); this.setScene(from); this.ui.screen("run"); this.ui.boss(null); this.music.play("run", from); this.snd.muffle(false); this.snd.gong(); this.announce(from);
  }
  private announce(c: number): void { const q = COURTS[c]; this.ui.card(q.no, q.name, q.line); if (q.tip && this.loop === 0) window.setTimeout(() => { if (this.state === "run" && this.court === c) this.ui.tip((TOUCH && q.touch) || q.tip!, 5200); }, T.intro.tip * 1000); }

  act(a: Action): void {
    if (this.state !== "run") return; const p = this.player, before = p.lane, did = p.act(a); if (!did) return;
    if (did === "jump") this.snd.jump(); else if (did === "slide") { this.snd.slide(); this.fx.dust(p.x, 0.3); } else {
      this.snd.lane(); // 側撞：旁邊那條道的身邊正好有靜物 → 彈回來
      if (this.fever <= 0 && this.boba <= 0) for (const h of this.hz.list) if (h.used && h.state === "live" && !h.death && !h.cross && !h.flat && h.lanes.includes(p.lane) && Math.abs(this.hz.zOf(h, this.dist)) < h.hl + 0.05 && p.y < h.y1 && p.y + 1.4 > h.y0) { p.lane = before; p.bounceBack(); p.lane = before; this.stumble(h); break; }
    }
  }
  feverGo(): void { if (this.state !== "run" || this.meter < T.fever.need || this.fever > 0) return; this.fever = 1; this.meter = 0; this.zoom = 1; this.snd.fever(); this.music.play("fever"); this.ui.flash(); this.ui.pop("路權覺醒！", 0.5, 0.36, "big"); this.fx.burst(this.player.x, 1, 0, [0x2dff9b, 0xffffff], 30, 9, 0.3); this.player.invincible = 0; }

  // ── 檢舉 ──
  private findTarget(): Hazard | null {
    let best: Hazard | null = null, bs = 1e9;
    for (const h of this.hz.list) { if (!h.used || h.state !== "live" || !h.fine) continue; const z = h.root.position.z; const rear = h.k < -1; if (rear ? z > 9 || z < -30 : z > 0.4 || -z < 0.6) continue; if (Math.abs(z) > T.report.range) continue; const s = Math.abs(z) + (h.lanes.includes(this.player.lane) ? 0 : 9); if (s < bs) { bs = s; best = h; } }
    return best;
  }
  report(): void {
    if (this.state !== "run" || this.missT > 0) return;
    if (this.boss.kind === 1 && this.boss.state !== "off") { this.dump(); return; }
    if (this.shots < 1) { this.snd.shutter(false); this.ui.pop("記憶卡滿了", 0.8, 0.72, "small"); this.missT = 0.25; return; }
    this.shots -= 1; this.ui.flash("snap");
    if (this.boss.exposed > 0) {
      this.snd.shutter(true); this.snd.stamp(true); const why = TICKETS.boss[T.boss.hp - this.boss.hp], dead = this.boss.hit(ZERO); this.fine += T.report.fines.boss; this.score += T.report.fines.boss / 6; this.reports++; this.addCombo(2); this.fx.shake = 1; this.ui.boss(this.boss.hp); this.ui.pop(dead ? "吊銷駕照！" : `${why} $9,000`, 0.5, 0.32, "big"); this.fx.burst(this.boss.root.position.x, 4, -20, CONFETTI, 30, 12, 0.5); this.snd.crash(); this.addMeter(T.fever.boss);
      if (dead) { this.snd.tow(); this.slow = 0.35; } return;
    }
    const h = this.target ?? this.findTarget();
    if (!h) { this.snd.shutter(false); this.missT = T.report.missPenalty; this.ui.pop(pick(REPORT_MISS), 0.5, 0.42, "bad"); this.combo = 0; return; }
    this.doReport(h);
  }
  // 魔王二：把垃圾丟進車尾的大嘴
  private dump(): void {
    const b = this.boss, p = this.player; if (b.state !== "fight") return;
    if (b.exposed <= 0) { this.missT = 0.4; this.ui.pop(ELEMENTS.dumpLate, 0.5, 0.42, "bad"); return; }
    const word = ELEMENTS.dump[b.maxHp - b.hp], done = b.hit(new THREE.Vector3(p.x, 1.2, -0.4)); p.bags = b.hp; this.snd.toss(); this.reports++; this.addCombo(2); this.score += T.garbage.score; this.addMeter(T.fever.boss); this.fx.shake = 0.8; this.ui.boss(b.hp); this.ui.pop(word, 0.5, 0.32, "big"); this.fx.burst(b.root.position.x, 2, -9, [0x3aa0e0, 0xff8fb8, 0x2fae5a, 0xffffff], 26, 9, 0.4); if (done) this.slow = 0.35;
  }
  private doReport(h: Hazard): void {
    const d = Math.abs(h.root.position.z), perfect = d < T.report.perfectRange, kind = h.fine!, amt = Math.round(T.report.fines[kind] * this.player.stat.fine) * (perfect ? 2 : 1);
    this.hz.tow(h); this.snd.shutter(true); this.snd.stamp(perfect); this.snd.tow(); this.fine += amt; this.reports++; this.addCombo(1); this.addScore(amt / 12); this.addMeter(perfect ? T.report.meterPerfect : T.report.meter);
    const { x, z } = h.root.position, [u, v] = this.project(x, h.y1 + 0.9, z), top = Math.max(0.26, Math.min(0.7, v)); // 兩行字用畫面距離錯開，車再遠也不會疊在一起
    this.ui.pop(perfect ? REPORT_PERFECT : pick(REPORT_OK), u, top - 0.045, perfect ? "good" : ""); this.ui.pop(`${pick(TICKETS[kind])} $${amt.toLocaleString()}`, u, top + 0.045, "fine"); this.fx.burst(x, h.y1, z, [0xffb3c4, 0xffffff, 0xe0222a], 12, 6, 0.24);
  }

  private get mult(): number { return Math.min(T.score.comboMax, 1 + Math.floor(this.combo / T.score.comboStep)); }
  private addCombo(n: number): void { this.combo += n; this.comboT = T.score.comboTime; }
  private addScore(v: number): void { this.score += v * this.mult * this.player.stat.score; }
  private addMeter(v: number): void { if (this.fever > 0) return; const was = this.meter; this.meter = Math.min(T.fever.need, this.meter + v); if (was < T.fever.need && this.meter >= T.fever.need) { this.snd.item(); this.ui.tip(TOUCH ? "路權滿了！點左下角的小綠人" : "路權滿了！按 E 變身", 3800); } }

  // ── 撞到了 ──
  private stumble(h: Hazard | null): void {
    const p = this.player; if (p.invincible > 0 || this.fever > 0 || this.boba > 0) return;
    if (this.time - this.stumbleAt < T.stumbleWindow) { this.hit("trip", h); return; }
    this.stumbleAt = this.time; p.stumbleT = T.stumbleTime; p.invincible = 0.9; this.speed *= T.stumbleSpeed; this.combo = 0; this.meter = Math.max(0, this.meter - T.fever.stumble); this.fx.shake = 0.45; this.snd.stumble(); this.pop(h?.flat ? ELEMENTS.pit : pick(STUMBLE), p.x, 2.3, 0, "bad"); this.fx.burst(p.x, 0.6, -0.4, h?.flat ? WATER : [0xfff6e0, 0xffd21f], h?.flat ? 20 : 8, h?.flat ? 7 : 4, 0.18);
  }
  private hit(kind: DeathKind, h: Hazard | null): void {
    const p = this.player; if (p.invincible > 0) return;
    if (this.charm > 0) { this.charm = 0; p.invincible = 1.6; if (h) this.hz.smash(h, Math.random() < 0.5 ? -1 : 1); this.snd.smash(); this.snd.revive(); this.ui.flash(); this.ui.pop("平安符擋下！", 0.5, 0.4, "big"); this.fx.burst(p.x, 1.2, 0, [0xd3161c, 0xffcf3f], 24, 8, 0.28); return; }
    this.lives--; this.state = "hit"; this.hitT = 0; this.slow = 0.22; this.lastDeath = kind; p.launch((Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.5)); this.combo = 0; this.fever = this.boba = 0; this.fx.shake = 1.2; this.zoom = 0.6; this.snd.crash(); this.snd.muffle(true); this.ui.flash("red"); this.ui.speed(false, false); this.ui.pop(kind === "trip" ? "摔！" : "碰！", 0.5, 0.42, "big"); this.fx.burst(p.x, 1, 0, [0xffffff, 0xffd21f, 0xe0222a], 34, 11, 0.32); this.ui.rear(null);
  }
  private lastDeath: DeathKind = "car";
  private revive(): void { const p = this.player, l = p.lane; p.reset(); p.lane = p.lastLane = l; p.x = LANES[l]; p.invincible = T.invincibleAfterHit; this.state = "run"; this.hz.clearAhead(this.dist, 26); this.speed = 3; this.runT = 0.2; this.stumbleAt = -99; this.slow = 1; this.snd.muffle(false); this.snd.revive(); this.shots = T.report.shots; this.ui.pop(`還陽　剩 ${this.lives} 炷香`, 0.5, 0.36, "good"); this.tune(); }
  private tune(): void { this.music.play(this.fever > 0 ? "fever" : this.boss.state === "off" ? "run" : this.boss.kind ? "garbage" : "boss"); }
  private verdict(): void {
    const c = COURTS[this.court], round = LOOP_NAME(this.loop && this.loop * 2 + tripOf(this.court)); const record = this.onDeath(Math.floor(this.score), this.court);
    this.last = { rows: [["當事人", `${CHAR_TEXT[this.player.id].name}（行人）`], ["死因", pick(DEATH_CAUSE[this.lastDeath])], ["地點", `${round}${round ? " " : ""}${c.no} ${c.name}`], ["駕駛稱", pick(DRIVER_LINES[this.lastDeath] ?? DRIVER_SAYS)], ["肇責", pick(BLAME)], ["判決", pick(VERDICTS)]], stats: [["走了", `${Math.floor(this.distRun)}m`], ["檢舉", `${this.reports}件`], ["罰鍰", `$${this.fine >= 100000 ? `${Math.round(this.fine / 1000)}K` : this.fine.toLocaleString()}`], ["閃過", `${this.nears}次`], ["撞飛", `${this.smashes}台`]], score: Math.floor(this.score), record, stamp: pick(["已結案", "不起訴", "查無不法", "下次注意"]) };
    this.state = "verdict"; this.ui.verdict(this.last); this.ui.boss(null); window.setTimeout(() => this.snd.stamp(false), 720);
  }
  again(): void { this.start(this.court >= this.from ? this.court : this.from); }
  pause(on: boolean): void { if (on && this.state === "run") { this.state = "paused"; this.ui.screen("paused"); this.snd.suspend(true); } else if (!on && this.state === "paused") { this.state = "run"; this.ui.screen("run"); this.snd.suspend(false); } }

  update(raw: number): void {
    if (this.state === "paused" || this.state === "verdict" || this.state === "ending") { if (this.state === "ending") { this.player.showcase(raw, true); this.world.update(this.course, this.dist, raw, 0); this.fx.update(raw, 0, this.player.x); } if (this.state === "verdict") this.fx.update(raw, 0, this.player.x); return; }
    if (this.teachT > 0) { this.teachT -= raw; this.slow = T.teach.slow; if (this.teachT <= 0) this.ui.teach(null); } else this.slow += (1 - this.slow) * (1 - Math.exp(-raw * (this.state === "hit" ? 2.4 : T.slowmo.recover))); const dt = raw * this.slow; this.time += dt; this.zoom = Math.max(0, this.zoom - raw * 2.2);
    if (this.state === "title" || this.state === "story") { this.player.showcase(dt, Math.floor(this.time / 4) % 2 === 0); this.world.update(this.course, 0, dt, 0); this.hz.update(0, dt, () => {}); this.fx.update(dt, 0, 0); return; }
    const p = this.player, running = this.state === "run"; this.runT += dt;
    // 速度：起跑加速、絆倒後恢復、衝刺倍率
    let want = running ? this.speedAt(this.court) * (this.fever > 0 ? T.fever.speed : 1) * (this.boba > 0 ? T.boba.speed : 1) : 0; if (this.state === "arrive") want = Math.max(0, Math.min(this.speed, (this.course.finishAt - this.dist) * 1.6 + 0.6));
    this.speed += (want - this.speed) * (1 - Math.exp(-dt * (this.state === "hit" ? 5 : this.speed < want ? 2.2 : 3))); this.dist += this.speed * dt; if (running) { this.distRun += this.speed * dt; this.addScoreRaw(this.speed * dt * T.score.perMeter); }
    // 生成
    const sp = this.course.spawns, base = this.speedAt(this.court); while (sp.length && sp[0].d < this.dist + (sp[0].t === "move" ? 62 : T.viewDistance)) { const q = sp.shift()!; if (q.t === "gust") this.el.add(q.d, q.dir); else this.hz.spawn(q, base); }
    this.world.update(this.course, this.dist, dt, this.speed); this.hz.update(this.dist, dt, (h) => { if (h.death === "train") this.snd.trainHorn(); else if (h.death !== "parade" && h.death !== "boat") this.snd.horn(h.death === "bus", h.death === "scooter" || h.death === "rear"); });
    const did = p.update(dt, this.speed, running || this.state === "arrive", running ? raw : dt); if (did === "jump") this.snd.jump(); else if (did === "slide") this.snd.slide(); this.fx.update(dt, this.speed, p.x);
    p.giant += ((this.fever > 0 ? 1 : 0) - p.giant) * (1 - Math.exp(-dt * 9));
    // 計時器
    this.missT = Math.max(0, this.missT - dt); this.shots = Math.min(T.report.shots, this.shots + dt / T.report.recharge); this.coinT -= dt; if (this.coinT <= 0) this.coinRun = 0; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    if (this.fever > 0) { this.fever = Math.max(0, this.fever - dt / T.fever.time); if (this.fever <= 0) { p.invincible = 1.4; this.tune(); this.ui.pop("路權用完了", 0.5, 0.4, "small"); } } if (this.boba > 0) { this.boba -= dt; if (this.boba <= 0) { p.invincible = Math.max(p.invincible, 1); this.ui.pop(POWERS.boba.end, 0.5, 0.4, "small"); } } if (this.autoCam > 0) { this.autoCam -= dt; if (this.autoCam <= 0) this.ui.pop(POWERS.camera.end, 0.5, 0.4, "small"); }
    const pw = this.boba > 0 ? "boba" : this.autoCam > 0 ? "camera" : null, left = pw === "boba" ? this.boba / T.boba.time : this.autoCam / T.autoCam.time; this.ui.power(pw, left); p.carry(pw && this.icons[pw], left);
    this.ui.speed(this.fever > 0 || this.boba > 0, this.fever > 0); this.dustT -= dt; if (running && this.dustT <= 0 && !p.airborne) { this.dustT = this.fever > 0 ? 0.16 : 0.3; if (this.fever > 0) { this.fx.shake = Math.max(this.fx.shake, 0.35); this.fx.burst(p.x, 0.1, 0, [0x2dff9b, 0xffffff], 4, 4, 0.2); } else if (this.el.water) this.fx.burst(p.x, 0.3, 0.2, WATER, 3, 2.6, 0.1, 9); else this.fx.dust(p.x, 0.3); }
    this.elements(dt, running);

    if (this.state === "hit") { this.hitT += raw; if (this.hitT > T.deathFly) { if (this.lives > 0) this.revive(); else this.verdict(); } this.refreshHud(raw); return; }
    this.target = this.findTarget(); if (this.autoCam > 0 && this.target && Math.abs(this.target.root.position.z) < T.autoCam.range && this.time - this.lastFx > 0.22) { this.lastFx = this.time; this.doReport(this.target); }
    if (running) this.collide(); this.pickups(); this.progress(dt); this.refreshHud(raw);
  }
  // 天災和場面：強風、水花、火花、鞭炮、火車經過
  private bellT = 0; private popT = 0;
  private elements(dt: number, running: boolean): void {
    const p = this.player, e = this.el.update(dt, this.dist, this.speed); this.fx.wind = this.el.wind; this.el.lamps(this.hz, p.x); this.bellT -= dt; this.popT -= dt;
    if (e?.ev === "spark") this.snd.zap(); if (!running) return;
    if (e?.ev === "warn") { this.ui.gust(e.dir); this.snd.wind(); }
    if (e?.ev === "blow") {
      this.fx.shake = Math.max(this.fx.shake, 0.4);
      if (p.sliding) { this.ui.pop(ELEMENTS.held, 0.5, 0.5, "good"); this.addCombo(1); this.addScore(T.score.near); } else if (this.fever <= 0) p.act(e.dir > 0 ? "right" : "left");
    }
    if (this.el.splash(this.hz, p.lane, p.airborne) && this.fever <= 0) { this.ui.splash(); this.snd.splash(); this.fx.burst(p.x, 0.4, -0.6, WATER, 26, 8, 0.22); }
    for (const h of this.hz.list) {
      if (!h.used || h.state !== "live") continue; const left = h.d0 - this.dist;
      if (h.train) { if (left > 0 && left < 85 && this.bellT <= 0) { this.bellT = 0.34; this.snd.bell(); } if (Math.abs(left) < 26 && Math.abs(h.root.position.x) < 40) { this.fx.shake = Math.max(this.fx.shake, 0.34); this.snd.rumble(); } }
      if (h.model === "cracker" && left < 17 && left > -2 && this.popT <= 0) { this.popT = 0.07; this.snd.cracker(); this.fx.burst(h.root.position.x + (Math.random() - 0.5) * 1.5, 0.25, h.root.position.z, SPARK, 4, 4, 0.13); }
    }
  }
  private addScoreRaw(v: number): void { this.score += v * this.player.stat.score; }

  private collide(): void {
    const p = this.player, power = this.fever > 0 || this.boba > 0, HB = T.hitbox, w = HB.w / 2 + p.giant * 0.75, d = HB.d / 2 + p.giant * 0.7, y0 = p.y, y1 = p.y + (p.sliding ? HB.slideH : HB.h * p.stat.size); let rear: number | null = null;
    if (!power && this.boss.rams(p.x)) { this.hit("garbage", null); return; }
    for (const h of this.hz.list) {
      if (!h.used || h.state !== "live" || h.tossT > 0 || h.bumped) continue; const pos = h.root.position, dx = Math.abs(pos.x - p.x), dz = Math.abs(pos.z);
      if (h.k < -1 && pos.z > 1 && pos.z < 16) rear = pos.x;
      const turned = h.cross && Math.abs(Math.sin(h.root.rotation.y)) < 0.5, hw = turned ? h.hl : h.hw, hl = turned ? h.hw : h.hl;
      const over = dx < hw + w && dz < hl + d && y0 < h.y1 && y1 > h.y0; const door = !!h.doorSide && h.doorT > 0.6 && dz < 0.55 && (p.x - h.x) * h.doorSide > 0.8 && (p.x - h.x) * h.doorSide < 2.35 && y0 < 1.3;
      if (over || door) {
        if (h.flat && (power || p.invincible > 0)) continue;
        if (power) { this.hz.smash(h, pos.x < p.x ? -1 : pos.x > p.x ? 1 : Math.random() < 0.5 ? -1 : 1); this.smashes++; this.addCombo(1); this.addScore(T.score.smash); this.snd.smash(); this.fx.shake = 0.7; this.fx.burst(pos.x, 1.2, pos.z, CONFETTI, 14, 9, 0.3); this.pop(pick(SMASH), pos.x, 2.4, pos.z, "good"); continue; }
        if (p.invincible > 0) continue;
        if (door && !over) { this.snd.door(); this.hit("door", h); return; }
        if (h.death) { this.hit(h.death, h); return; }
        if (h.flat) { h.bumped = true; this.stumble(h); }
        else if (h.y1 < 0.7 || h.y0 > 0.5) { this.hz.smash(h, Math.random() < 0.5 ? -1 : 1); h.vz = -9; h.vy = 5; this.stumble(h); }
        else { // 撞上擋路的大東西：被彈到旁邊沒東西的道
          const free = [p.lane - 1, p.lane + 1].filter((l) => l >= 0 && l < 4 && !this.hz.list.some((q) => q.used && q.state === "live" && !q.cross && q.lane === l && Math.abs(q.root.position.z) < 5)); const to = free.length ? pick(free) : null;
          if (to !== null) p.act(to < p.lane ? "left" : "right"); else this.hz.smash(h, 1); this.stumble(h);
        }
        if (this.state !== "run") return; continue;
      }
      // 經過的那一刻：剛剛還在它的道上＝閃過；跳過／滑過也算
      if (!h.passed && this.dist > h.d0 + (h.k === 0 ? h.hl : 0)) {
        h.passed = true; const dodge = h.lanes.includes(p.lastLane) && !h.lanes.includes(p.lane) && this.nowSince(p.leftAt) < 0.55;
        if (h.model === "sedan" && h.lanes.includes(p.lane) && p.sliding) { this.addCombo(2); this.addScore(T.sedanBless); this.addMeter(T.fever.bless); this.snd.item(); this.snd.gong(); this.ui.pop(ELEMENTS.bless, 0.5, 0.36, "good"); this.fx.burst(p.x, 0.8, 0, SPARK, 20, 6, 0.22); }
        else if (h.death && dodge) { this.nears++; this.addCombo(1); this.addScore(T.score.near); this.addMeter(T.fever.near); this.snd.near(); this.pop(pick(NEAR), p.x, 2.6, 0, "near"); this.slow = Math.min(this.slow, T.slowmo.near); this.fx.shake = Math.max(this.fx.shake, 0.3); }
        else if (!h.death && h.lanes.includes(p.lane) && dx < 0.8) { this.addCombo(1); this.addScore(8); }
      }
    }
    this.ui.rear(rear === null || power ? null : this.project(rear, 0.5, 0)[0]);
  }
  private nowSince(t: number): number { return this.player.clock - t; }

  private pickups(): void {
    const p = this.player, reach = 0.75 + p.giant * 2.2 + (this.boba > 0 ? 1.6 : 0);
    for (const c of this.hz.coins) { if (c.got) continue; const dz = c.d - this.dist; if (dz > 1.4) { if (dz > 3) continue; } if (Math.abs(dz) < 0.75 + p.giant && Math.abs(LANES[c.lane] - p.x) < reach && Math.abs(c.y - p.y) < 1.1 + p.giant * 2) { c.got = true; this.coinRun = this.coinT > 0 ? this.coinRun + 1 : 0; this.coinT = 0.7; this.snd.coin(this.coinRun); this.addScore(T.score.coin); this.addMeter(T.fever.coin); } }
    for (const i of [...this.hz.items]) if (Math.abs(i.d - this.dist) < 0.8 && Math.abs(LANES[i.lane] - p.x) < reach) {
      this.hz.takeItem(i); this.snd.item(); this.fx.burst(p.x, 1.2, 0, CONFETTI, 18, 6, 0.22);
      if (i.kind === "charm") { this.charm = 1; this.ui.pop("平安符　擋一次", 0.5, 0.38, "good"); p.rig.halo(0xffcf3f); } else if (i.kind === "boba") { this.boba = T.boba.time; this.zoom = 0.7; } else if (i.kind === "camera") { this.autoCam = T.autoCam.time; this.shots = T.report.shots; this.snd.shutter(true); } else if (this.lives < T.lives) { this.lives++; this.ui.pop("補一炷香", 0.5, 0.38, "good"); } else { this.addScore(200); this.ui.pop("香油錢 +200", 0.5, 0.38, "good"); }
      if (!this.known.has(i.kind)) { this.known.add(i.kind); this.onLearn(); this.teachT = T.teach.time; this.ui.teach(i.kind); }
    }
    if (this.charm <= 0) p.rig.halo(this.autoCam > 0 ? 0xff8fb8 : 0xffffff);
  }

  private progress(dt: number): void {
    const cs = this.course.courts; for (let c = this.court + 1; c <= this.course.trip.last; c++) if (cs[c] && this.dist > cs[c].start) { this.court = c; this.addScore(T.score.gate); targetPalette(c); this.setScene(c); this.music.play(this.fever > 0 ? "fever" : "run", c); this.snd.gong(); this.fx.shake = 0.5; this.announce(c); if (T.healAt.includes(c) && this.lives < T.lives) { this.lives++; this.snd.item(); this.ui.pop("補一炷香", 0.5, 0.42, "good"); } this.onDeath(-1, c); }
    const b = this.boss, B = BOSSES[b.kind], p = this.player, last = this.course.trip.last;
    if (!this.bossDone && b.state === "off" && this.dist > this.course.bossAt - 20) { b.start(p.lane); this.ui.boss(b.hp, B.name, B.icon); this.tune(); this.ui.card(B.no, B.name, B.line); this.snd.horn(true, false); this.fx.shake = 1; }
    this.world.back = b.kind && b.state !== "off" ? 50 : 12; const open = b.kind === 1 && b.exposed > 0; if (open !== this.dumping) { this.dumping = open; this.ui.button(open); }
    const ev = b.update(dt, this.dist, this.hz, this.state !== "run", p.lane);
    if (ev === "beep") this.snd.beep(); else if (ev === "throw") this.snd.slide(); else if (ev === "aim") { this.snd.horn(true, false); this.ui.tip(ELEMENTS.aim, 1300); } else if (ev === "lunge") { this.snd.roar(); this.fx.shake = 1; }
    else if (ev === "expose") { this.snd.item(); this.ui.tip(b.kind ? (TOUCH ? ELEMENTS.openTouch : ELEMENTS.open) : "他違規了！快檢舉！", 2400); }
    else if (ev === "gone") { this.bossDone = true; this.ui.boss(null); this.course.setFinish(this.dist + 70); this.music.play("run", 0); targetPalette(0); this.fx.setWeather("petal"); p.bags = 0; this.ui.pop("巷口到了！", 0.5, 0.4, "big"); }
    if (this.state === "run" && this.dist > this.course.finishAt - 7) { this.state = "arrive"; p.walkTo(1); }
    if (this.state === "arrive" && this.speed < 0.9) { const t = tripOf(last); this.onDeath(Math.floor(this.score), Math.min(COURTS.length - 1, last + 1)); this.state = "ending"; this.ui.boss(null); this.music.play("end"); this.fx.burst(p.x, 2, -1, CONFETTI, 40, 9, 0.3); this.ui.ending(ME_END[t], t ? MOM_END2 : MOM_END, () => this.snd.ding()); }
  }
  private dumping = false;
  // 第一趟走完 → 往下走第二趟；第二趟走完 → 從頭再來，更快
  nextLoop(): void { if (this.course.trip === TRIPS[0]) this.open(TRIPS[1].first, this.loop, true); else this.open(0, this.loop + 1, true); }
  private refreshHud(dt: number): void {
    const t = this.course.trip, count = t.last - t.first + 1, cs = this.course.courts[this.court], len = cs ? cs.end - cs.start : 1, pr = Math.min(1, (this.court - t.first + Math.max(0, Math.min(1, (this.dist - (cs?.start ?? 0)) / len))) / count);
    this.ui.hud({ score: this.score, fine: this.fine, lives: this.lives, mult: this.mult, combo: this.combo, shots: this.shots, meter: this.meter, fever: this.fever, court: this.court, step: this.court - t.first, count, progress: pr, loop: LOOP_NAME(this.loop && this.loop * 2 + tripOf(this.court)), locked: !!this.target || this.boss.exposed > 0 }, dt);
  }
}
