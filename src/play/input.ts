// 輸入：鍵盤＋手勢。滑動＝動作（手指一超過門檻就觸發，不等放開），點一下＝檢舉。
import type { Action } from "./player";
export interface InputHandlers { action(a: Action): void; report(): void; fever(): void; confirm(): void; pause(): void; mute(): void; debug(): void }
const KEYS: Record<string, Action> = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "jump", KeyW: "jump", ArrowDown: "slide", KeyS: "slide" };
export function bindInput(h: InputHandlers): void {
  addEventListener("keydown", (e) => {
    if (e.repeat) return; const a = KEYS[e.code];
    if (a) { e.preventDefault(); h.action(a); return; }
    if (e.code === "Space") { e.preventDefault(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); h.report(); }
    else if (e.code === "KeyE" || e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyF") h.fever();
    else if (e.code === "Enter") h.confirm(); else if (e.code === "Escape" || e.code === "KeyP") h.pause(); else if (e.code === "KeyM") h.mute(); else if (e.code === "Backquote") h.debug();
  });
  let id = -1, x = 0, y = 0, used = false, t = 0;
  addEventListener("pointerdown", (e) => { if ((e.target as HTMLElement).closest("button,.panel")) return; id = e.pointerId; x = e.clientX; y = e.clientY; used = false; t = performance.now(); });
  addEventListener("pointermove", (e) => {
    if (e.pointerId !== id || used) return; const dx = e.clientX - x, dy = e.clientY - y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return; used = true;
    h.action(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "slide" : "jump");
    x = e.clientX; y = e.clientY; if (Math.abs(dx) > Math.abs(dy)) used = true;
  });
  addEventListener("pointerup", (e) => { if (e.pointerId !== id) return; id = -1; if (!used && performance.now() - t < 350) h.report(); });
  addEventListener("pointercancel", () => { id = -1; });
}
