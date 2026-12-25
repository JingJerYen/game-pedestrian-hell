import { defineConfig } from "vite";

// GitHub Pages 部署在 /game-pedestrian-hell/ 子路徑下；
// 本機開發（npm run dev）維持根路徑，網址不變；npm run preview 則跟正式站一樣走子路徑。
export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/game-pedestrian-hell/" : "/",
}));
