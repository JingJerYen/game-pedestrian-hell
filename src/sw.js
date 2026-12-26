// 離線用的背景程式（service worker）：第一次玩就把整個遊戲存進電腦／手機，之後沒網路也能開。
// 版本號和檔案清單在 build 時由 vite.config.ts 填進來；只要有任何檔案改過，版本就會變，舊的自動清掉。
const PREFIX = "pedestrian-hell-", CACHE = PREFIX + "__VERSION__", FILES = __FILES__;
const TIMEOUT = 4000; // 網路太慢就先開存好的那一份

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
});
self.addEventListener("activate", (e) => {
  // 同一個 github.io 底下可能還有別的專案，只清自己的
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request; if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  // ignoreVary：伺服器會依請求標頭標記不同版本，但這裡每個網址只有一份，不用分
  const saved = (key) => caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true, ignoreVary: true }));
  if (r.mode === "navigate") { // 網頁本體：有網路一律跟伺服器確認最新版（no-cache：GitHub Pages 預設會讓瀏覽器記住 10 分鐘），所以更新部署後玩家不用重裝
    const slow = new Promise((_, no) => setTimeout(() => no(new Error("slow")), TIMEOUT));
    e.respondWith(Promise.race([fetch(r, { cache: "no-cache" }), slow]).catch(async () => (await saved("./")) ?? fetch(r)));
  } else e.respondWith(saved(r).then((hit) => hit ?? fetch(r)));
});
