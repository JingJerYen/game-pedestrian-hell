// 產生安裝用的圖示 public/pwa/icon-*.png。圖示沿用遊戲裡的小綠人，改圖案就改下面的 draw。
// 用法：node scripts/icons.mjs（需要另外裝 Playwright；圖示已經在版控裡，平常不用跑）
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { createServer } from "vite";
const { chromium } = createRequire(import.meta.url)("playwright");

const server = await createServer({ server: { port: 5199 }, logLevel: "error" }); await server.listen();
const browser = await chromium.launch(), page = await browser.newPage();
await page.goto("http://localhost:5199/manifest.webmanifest"); // 只借一個同源的空白頁，不用把遊戲跑起來
const out = await page.evaluate(async () => {
  const { walkman } = await import("/src/art/signs.ts"), INK = "#1c1420";
  const draw = (size, shape) => { // shape：any＝自帶圓角、mask＝滿版（系統會自己裁，重點縮在中間）、apple＝滿版
    const cv = document.createElement("canvas"); cv.width = cv.height = size; const c = cv.getContext("2d"); c.scale(size / 512, size / 512); c.lineJoin = "round";
    if (shape === "any") { c.beginPath(); c.roundRect(8, 8, 496, 496, 104); c.fillStyle = INK; c.fill(); c.beginPath(); c.roundRect(22, 22, 468, 468, 92); c.clip(); }
    c.fillStyle = "#e0222a"; c.fillRect(0, 0, 512, 512);
    c.fillStyle = "#a5141b"; for (let y = 0; y < 30; y++) for (let x = 0; x < 20; x++) { c.beginPath(); c.arc(x * 28 + (y % 2) * 14, y * 18, 1.5 + y * -0.12 + 5, 0, 7); c.fill(); }
    const k = shape === "mask" ? 0.8 : 1; c.translate(256, 262); c.scale(k, k);
    const flame = (h, w, col, base) => { c.beginPath(); c.moveTo(-420, 420); for (let x = -420, i = 0; x <= 420; x += w, i++) c.lineTo(x, base - (i % 2 ? h * (i % 4 === 1 ? 1 : 0.72) : 0)); c.lineTo(420, 420); c.closePath(); c.fillStyle = col; c.fill(); };
    for (const m of [-1, 1]) { c.save(); c.scale(m, 1); c.beginPath(); c.moveTo(44, -128); c.quadraticCurveTo(120, -150, 138, -232); c.quadraticCurveTo(190, -160, 146, -84); c.closePath(); c.strokeStyle = INK; c.lineWidth = 34; c.stroke(); c.strokeStyle = "#fff"; c.lineWidth = 14; c.stroke(); c.fillStyle = "#ffe9b0"; c.fill(); c.restore(); }
    c.fillStyle = INK; c.beginPath(); c.roundRect(-146, -152, 322, 372, 42); c.fill(); // 硬邊影
    c.beginPath(); c.roundRect(-158, -164, 316, 366, 42); c.fillStyle = "#24212b"; c.strokeStyle = INK; c.lineWidth = 30; c.stroke(); c.strokeStyle = "#fff"; c.lineWidth = 14; c.stroke(); c.fill();
    c.fillStyle = "#07130e"; c.beginPath(); c.roundRect(-132, -138, 264, 314, 24); c.fill(); walkman(c, 0, 48, 168, "#2dff9b");
    c.lineWidth = 16; c.strokeStyle = INK; flame(96, 52, "#ff8a1f", 214); c.stroke(); flame(96, 52, "#ff8a1f", 214); flame(52, 42, "#ffe14d", 236);
    return cv.toDataURL("image/png");
  };
  return { "icon-192": draw(192, "any"), "icon-512": draw(512, "any"), "icon-mask-512": draw(512, "mask"), "icon-180": draw(180, "apple") };
});
for (const [n, d] of Object.entries(out)) writeFileSync(`public/pwa/${n}.png`, Buffer.from(d.split(",")[1], "base64"));
await browser.close(); await server.close();
