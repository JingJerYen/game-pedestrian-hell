import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

// 產生 sw.js：把「離線要存哪些檔案」和「版本號」填進 src/sw.js 的樣板。
// 版本號是所有檔案內容算出來的指紋，內容有變才會讓玩家重新下載。
function offline(): Plugin {
  return {
    name: "offline", apply: "build", enforce: "post",
    generateBundle(_, bundle) {
      const hash = createHash("sha256"), files = ["./"];
      for (const [name, f] of Object.entries(bundle).sort(([a], [b]) => (a < b ? -1 : 1))) { hash.update(name).update(f.type === "chunk" ? f.code : f.source); if (name !== "index.html") files.push(name); }
      const extra = ["manifest.webmanifest", "pwa/icon-192.png", ...readdirSync("public/fonts").filter((f) => f.endsWith(".woff2")).sort().map((f) => `fonts/${f}`)];
      for (const f of extra) { hash.update(f).update(readFileSync(`public/${f}`)); files.push(f); }
      const tpl = readFileSync("src/sw.js", "utf8"); hash.update(tpl);
      this.emitFile({ type: "asset", fileName: "sw.js", source: tpl.replace("__VERSION__", hash.digest("hex").slice(0, 12)).replace("__FILES__", JSON.stringify(files)) });
    },
  };
}

// GitHub Pages 部署在 /game-pedestrian-hell/ 子路徑下；
// 本機開發（npm run dev）維持根路徑，網址不變；npm run preview 則跟正式站一樣走子路徑。
export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/game-pedestrian-hell/" : "/",
  plugins: [offline()],
}));
