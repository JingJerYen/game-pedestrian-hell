// 開機、鏡頭、主迴圈、存檔。規則在 play/game.ts，數字在 tuning.ts，文案在 content.ts。
import * as THREE from "three";
import { Library } from "./art/library";
import { Music } from "./audio/music";
import { Synth } from "./audio/synth";
import { loadFonts } from "./gfx/fonts";
import { Mirror } from "./gfx/mirror";
import { Pace } from "./gfx/pace";
import { updatePalette } from "./gfx/palettes";
import { Sky } from "./gfx/sky";
import { U } from "./gfx/toon";
import { warm } from "./gfx/warm";
import { Fx } from "./play/fx";
import { Game } from "./play/game";
import { bindInput } from "./play/input";
import { World } from "./play/world";
import { COURTS } from "./content";
import { CHARS, TRIPS, TUNING as T } from "./tuning";
import { setupInstall } from "./ui/install";
import { challenge, shareVerdict } from "./ui/share";
import { Ui } from "./ui/ui";

THREE.ColorManagement.enabled = false; // 所有顏色都是直接畫上去的 sRGB，不做線性轉換
interface Save { best: number; court: number; char: string; muted: boolean; v?: number; q?: number; seen?: string[] }
const KEY = "pedestrian-hell-2";
const save: Save = { best: 0, court: 0, char: "boy", muted: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) ?? "{}")); } catch { /* 無痕模式：不存 */ }
if (!save.v && save.court >= TRIPS[0].last) save.court = TRIPS[1].first; // 舊存檔已經走到第十殿的人，新的八層直接可以選
save.v = 2;
const persist = (): void => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 同上 */ } };

const ui = new Ui();
setupInstall((t) => ui.tip(t, 5000)); // 要早於 boot：瀏覽器的「可以安裝」事件只會送一次
const params = new URLSearchParams(location.search);
const nextFrame = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

async function boot(): Promise<void> {
  await loadFonts();
  const lib = new Library(); await nextFrame();
  for (const p of lib.build()) { ui.load(p * 0.85); await nextFrame(); }

  const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; document.getElementById("stage")!.append(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, 0.1, 400), sky = new Sky(), world = new World(lib), fx = new Fx(), mirror = new Mirror();
  const v = new THREE.Vector3(); const project = (x: number, y: number, z: number): [number, number] => { v.set(x, y, z).project(cam); return [v.x * 0.5 + 0.5, 0.5 - v.y * 0.5]; };
  const snd = new Synth(), music = new Music(snd); snd.muted = save.muted; ui.muted(save.muted);
  const game = new Game(lib, ui, world, fx, snd, music, project, (score, court) => {
    save.court = Math.max(save.court, court); ui.maxCourt = save.court; const rec = score > save.best; if (rec) save.best = score; persist(); return rec;
  });
  scene.add(sky.mesh, world.root, game.hz.root, ...game.bosses.map((b) => b.root), game.player.root, fx.root);
  world.prewarm(renderer); game.known = new Set(save.seen); game.onLearn = () => { save.seen = [...game.known]; persist(); };

  ui.char = CHARS[save.char] ? save.char : "boy"; ui.maxCourt = Math.min(COURTS.length - 1, save.court);
  const home = (): void => { snd.suspend(false); ui.from = Math.min(ui.from, ui.maxCourt); ui.menu(save.best); game.title(ui.from); };
  const start = (): void => { if (game.state !== "title") return; snd.unlock(); save.char = ui.char; persist(); game.player.setChar(ui.char); game.open(ui.from); };
  const mute = (): void => { save.muted = !save.muted; snd.unlock(); snd.setMuted(save.muted); ui.muted(save.muted); persist(); };
  const pause = (): void => { game.pause(game.state === "run"); };
  const share = (): void => { if (game.last) { ui.shareLabel("製作中…"); void shareVerdict(game.last).then((t) => ui.shareLabel(t)); } };
  ui.bind({ start, again: () => game.again(), home, share, resume: () => game.pause(false), pause, report: () => game.report(), fever: () => game.feverGo(), mute, charChanged: (id) => game.player.setChar(id), loop: () => game.nextLoop(), depart: () => game.depart(), tap: () => { snd.unlock(); snd.ui(); } });
  const confirm = (): void => { if (game.state === "title") start(); else if (game.state === "story") game.depart(); else if (game.state === "verdict") game.again(); else if (game.state === "paused") game.pause(false); };
  let debug = params.has("debug");
  bindInput({ action: (a) => { if (game.state === "title" && (a === "left" || a === "right")) ui.nav(a === "left" ? -1 : 1); else game.act(a); }, report: () => { if (game.state === "story") game.depart(); else if (game.state === "run") game.report(); }, fever: () => game.feverGo(), confirm, pause, mute, debug: () => { debug = !debug; } });
  addEventListener("pointerdown", () => snd.unlock(), { passive: true }); addEventListener("keydown", () => snd.unlock());
  document.addEventListener("visibilitychange", () => { if (document.hidden && game.state === "run") game.pause(true); });

  const pace = new Pace(save.q); let portrait = false;
  const resize = (): void => { const ratio = pace.ratio; renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; portrait = cam.aspect < 1; U.uDot.value = Math.max(3.4, 4.4 * ratio); };
  addEventListener("resize", resize); resize();

  // ── 鏡頭 ──
  const look = new THREE.Vector3(), pos = new THREE.Vector3(), lk = new THREE.Vector3(); let cx = 0, cv = 0, front = 1, phone = 0; // front：1＝從前面拍主角。phone：1＝把主角讓到旁邊，另一邊放媽媽的手機
  const camera = (dt: number): void => {
    const C = T.camera, q = portrait ? C.portrait : C, p = game.player, end = game.state === "ending" || game.state === "story", showing = game.state === "title" || end ? 1 : 0;
    if (showing) phone += ((end ? 1 : 0) - phone) * (front < 0.05 ? 1 : 1 - Math.exp(-dt * 5)); front += (showing - front) * (1 - Math.exp(-dt * 3.2)); { const w = 2 / C.smooth, e = cx - p.x * q.follow, k = (cv + w * e) * dt, d = Math.exp(-w * dt); cv = (cv - w * k) * d; cx = p.x * q.follow + (e + k) * d; } // 跟主角同一種彈簧：慢慢起步、慢慢停
    const g = p.giant, sh = fx.shake * 0.16, st = U.uTime.value, sx = Math.sin(st * 61) * 0.5 * sh, sy = Math.sin(st * 47 + 1) * 0.5 * sh; // 用波形晃，不用亂數抖
    pos.set(cx + sx, q.height + g * T.fever.camUp + sy, q.distance + g * T.fever.camBack - game.zoom * 0.8); lk.set(cx * 0.92, C.lookHeight + g * 0.6, -q.lookAhead);
    if (front > 0.002) { // 標題與結局：鏡頭繞到側前方拍主角
      const f = front * front * (3 - 2 * front); const tp = portrait ? [0.35, 1.7, 6.4] : [-1.0, 1.55, 4.7], tl = portrait ? [0, 1.5] : [-1.55, 1.75], ep = portrait ? [0.9, 2.0, 6.6] : [1.4, 1.9, 5.2], el = portrait ? [-0.4, 0.1] : [0.6, 1.5], m = (a: number, b: number): number => a + (b - a) * phone;
      pos.lerp(v.set(p.x + m(tp[0], ep[0]), m(tp[1], ep[1]), m(tp[2], ep[2])), f); lk.lerp(look.set(p.x + m(tl[0], el[0]), m(tl[1], el[1]), -4), f);
    }
    cam.position.copy(pos); cam.lookAt(lk); const fov = q.fov + Math.max(0, game.speed - 9) * C.fovSpeed * (1 - front) + game.zoom * 9; cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt * 6)); cam.updateProjectionMatrix();
    p.rig.root.rotation.y = p.fly ? p.rig.root.rotation.y : p.yaw + (Math.PI - (portrait ? 0 : 0.35) - p.yaw) * (showing || front > 0.01 ? front * front * (3 - 2 * front) : 0); // 出門時轉身再跑
    const pitch = Math.atan2(pos.y - lk.y, pos.z - lk.z), tf = Math.tan((cam.fov * Math.PI) / 360); sky.update(cam.aspect, 0.5 + 0.5 * (Math.tan(pitch - 0.075) / tf), U.uBend.value.x);
  };

  // ── 主迴圈 ──
  const dbg = document.getElementById("debug")!; let last = performance.now();
  const step = (now: number): void => {
    const raw = Math.min(0.12, (now - last) / 1000), real = pace.smooth(raw); last = now;
    let left = real; while (left > 0) { const dt = Math.min(left, 1 / 50); game.update(dt); left -= dt; }
    U.uTime.value += real; updatePalette(game.state === "paused" ? 0 : real); camera(real); renderer.render(scene, cam);
    mirror.draw(renderer, scene, real, game.boss.behind && (game.state === "run" || game.state === "paused"), game.player.x, () => { world.behindOnly(true); sky.update(1, 0.56, 0); }, () => { world.behindOnly(false); });
    if (pace.watch(raw)) { resize(); save.q = pace.ratio; persist(); } // 跑不動就自動降解析度，記住這台機器適合多少
    dbg.classList.toggle("hidden", !debug); if (debug) dbg.textContent = `fps ${pace.fps.toFixed(0)}  ratio ${pace.ratio.toFixed(2)}\nstate ${game.state}  court ${game.court + 1}\ndist ${game.dist.toFixed(0)}  speed ${game.speed.toFixed(1)}\nlane ${game.player.lane}  y ${game.player.y.toFixed(2)}\nhazards ${game.hz.count}  coins ${game.hz.coins.length}\ncalls ${renderer.info.render.calls}  tris ${(renderer.info.render.triangles / 1000).toFixed(0)}k`;
  };
  home(); const ch = challenge(); if (ch) ui.tip(`朋友走出 ${ch.toLocaleString()} 功德，換你`, 9000);
  camera(10); await warm(renderer, lib.all(), [[scene, cam], mirror.stage], async (p) => { ui.load(0.85 + p * 0.15); await nextFrame(); });
  last = performance.now(); renderer.setAnimationLoop(step); ui.loaded();
  if (import.meta.env.DEV) Object.assign(window, { game, ui, ready: 1, step, cam, save, renderer });
}
void boot();
