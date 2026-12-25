// 字型：全部自架（public/fonts，已裁到只剩用到的字），canvas 招牌和 DOM 介面共用同一套。
export const FONT = {
  title: '"PH Title","PH Black"', // 粗黑、壓扁有力：標題、罵人的字
  retro: '"PH Retro"', // 老招牌美術字
  round: '"PH Round"', // 圓體招牌、對話
  black: '"PH Black"', // 一般粗黑體、介面內文
  ming: '"PH Ming"', // 粗明體：當舖、公文
  brush: '"PH Brush","PH Ming"', // 毛筆：宮廟、國術館
} as const;

export async function loadFonts(): Promise<void> {
  const base = import.meta.env.BASE_URL;
  const names: [string, string][] = [
    ["PH Title", "title"], ["PH Retro", "retro"], ["PH Round", "round"],
    ["PH Black", "black"], ["PH Ming", "ming"], ["PH Brush", "brush"],
  ];
  await Promise.all(names.map(async ([family, file]) => {
    try {
      const f = new FontFace(family, `url(${base}fonts/${file}.woff2)`);
      await f.load();
      document.fonts.add(f);
    } catch (e) { console.warn("font", family, e); }
  }));
}
