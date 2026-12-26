// 輸入：鍵盤＋手勢。滑動＝動作（手指一超過門檻就觸發，不等放開），點一下＝檢舉。
// 手機要順，靠三件事：每根手指各記各的、手指不離開螢幕也能接下一招、從按鈕上開始滑也算滑（放開時沒滑才算按）。
import { TUNING } from "../tuning";
import type { Action } from "./player";
export interface InputHandlers { action(a: Action): void; report(): void; fever(): void; confirm(): void; pause(): void; mute(): void; debug(): void }
const KEYS: Record<string, Action> = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "jump", KeyW: "jump", ArrowDown: "slide", KeyS: "slide" };
const BACK: Record<Action, Action> = { left: "right", right: "left", jump: "slide", slide: "jump" };
interface Finger { pts: { x: number; y: number; t: number }[]; t: number; last: Action | null; tap: () => void } // pts：最近的軌跡

export function bindInput(h: InputHandlers): void {
  addEventListener("keydown", (e) => {
    const a = KEYS[e.code]; if (a) e.preventDefault(); if (e.repeat) return;
    if (a) { h.action(a); return; }
    if (e.code === "Space") { e.preventDefault(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); h.report(); }
    else if (e.code === "KeyE" || e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyF") h.fever();
    else if (e.code === "Enter") h.confirm(); else if (e.code === "Escape" || e.code === "KeyP") h.pause(); else if (e.code === "KeyM") h.mute(); else if (e.code === "Backquote") h.debug();
  });
  const S = TUNING.swipe, fingers = new Map<number, Finger>();
  addEventListener("pointerdown", (e) => {
    const el = e.target as HTMLElement, hud = el.closest<HTMLElement>("#btn-report,#btn-fever"); if (!hud && el.closest("button,.panel")) return;
    if (hud) e.preventDefault(); const tap = hud?.id === "btn-fever" ? h.fever : h.report;
    if (hud && e.pointerType === "mouse") { tap(); return; } // 滑鼠不會拿來滑，按下去就算
    fingers.set(e.pointerId, { pts: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }], t: e.timeStamp, last: null, tap });
  });
  addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId); if (!f) return; const now = e.timeStamp; f.pts.push({ x: e.clientX, y: e.clientY, t: now });
    if (f.last) while (f.pts.length > 2 && now - f.pts[0].t > S.window) f.pts.shift(); // 接招只看最近一小段，長長的弧線不會被當成轉向
    const dx = e.clientX - f.pts[0].x, dy = e.clientY - f.pts[0].y, ax = Math.abs(dx), ay = Math.abs(dy);
    if (Math.max(ax, ay) < S.first) return; const a: Action = ax > ay ? (dx > 0 ? "right" : "left") : dy > 0 ? "slide" : "jump";
    if (f.last && (a === f.last || Math.max(ax, ay) < (a === BACK[f.last] ? S.back : S.chain))) return;
    f.last = a; f.pts = [{ x: e.clientX, y: e.clientY, t: now }]; h.action(a);
  });
  addEventListener("pointerup", (e) => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (!f.last && e.timeStamp - f.t < S.tap) f.tap(); });
  addEventListener("pointercancel", (e) => { fingers.delete(e.pointerId); });
}
