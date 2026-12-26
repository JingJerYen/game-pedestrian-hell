// 安裝到電腦／手機。Chrome、Edge 可以直接跳安裝視窗；iPhone 和 Safari 不准網頁自己裝，只能教玩家按哪裡。
import { INSTALL, type InstallWay } from "../content";

interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
const ua = navigator.userAgent;
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), mobile = ios || /Android/.test(ua);
const way = (): InstallWay => {
  if (/\bLine\/|FBAN|FBAV|FB_IAB|Instagram|Threads|MicroMessenger/i.test(ua)) return "inapp";
  if (ios) return "ios"; if (mobile) return "android"; if (/Firefox\//.test(ua)) return "firefox";
  return /Macintosh/.test(ua) && !/Chrome|Chromium|Edg/.test(ua) ? "mac" : "desktop";
};
const installed = (): boolean => matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches || (navigator as { standalone?: boolean }).standalone === true;

export function setupInstall(tip: (t: string) => void): void {
  if (import.meta.env.PROD && "serviceWorker" in navigator) navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: "none" }).then((r) => r.update()).catch((e) => console.warn("offline", e));
  const btn = document.getElementById("install") as HTMLButtonElement, dlg = document.getElementById("howto") as HTMLDialogElement;
  let ready: InstallEvent | null = null;
  btn.textContent = `↓ ${mobile ? INSTALL.phone : INSTALL.computer}`; btn.classList.toggle("hidden", installed());
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ready = e as InstallEvent; });
  addEventListener("appinstalled", () => { ready = null; btn.classList.add("hidden"); tip(INSTALL.done); });
  btn.addEventListener("click", async () => {
    btn.blur();
    if (ready) { const e = ready; ready = null; await e.prompt(); return; } // 一個事件只能用一次；玩家按取消的話，瀏覽器之後會再給一個
    const h = INSTALL.how[way()]; document.getElementById("howto-title")!.textContent = h.title;
    document.getElementById("howto-steps")!.replaceChildren(...h.steps.map((t) => { const li = document.createElement("li"); li.textContent = t; return li; }));
    dlg.showModal();
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg || (e.target as HTMLElement).id === "howto-ok") dlg.close(); });
  dlg.addEventListener("keydown", (e) => e.stopPropagation()); // 說明開著時，Enter 不要順便開始遊戲
}
