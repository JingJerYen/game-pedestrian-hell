#!/usr/bin/env python3
"""把六套開源字型（OFL）裁到只剩遊戲用到的字，輸出 public/fonts/*.woff2。
用法：npm run fonts（會先把字型包下載到 node_modules/.cache/ph-fonts）。需要 pip install fonttools brotli。"""
import glob, os, re, subprocess, sys
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.merge import Merger

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "node_modules/.cache/ph-fonts")
FONTS = {  # 輸出名: (套件, 主檔, 拉丁檔)
    "title": ("dela-gothic-one", "japanese-400", "latin-400"),
    "retro": ("wdxl-lubrifont-tc", "chinese-traditional-400", "latin-400"),
    "round": ("huninn", "chinese-traditional-400", "latin-400"),
    "black": ("noto-sans-tc", "chinese-traditional-900", "latin-900"),
    "ming": ("noto-serif-tc", "chinese-traditional-900", "latin-900"),
    "brush": ("yuji-boku", "japanese-400", "latin-400"),
}
os.makedirs(CACHE, exist_ok=True)
if not os.path.exists(os.path.join(CACHE, "node_modules/@fontsource/yuji-boku")):
    open(os.path.join(CACHE, "package.json"), "w").write('{"private":true}')
    subprocess.check_call(["npm", "i", "--no-audit", "--no-fund", *[f"@fontsource/{p}" for p, _, _ in FONTS.values()]], cwd=CACHE)

chars = set(map(chr, range(0x20, 0x7F))) | set("　、。，！？：；「」『』（）《》〈〉・…—～％＋－×÷＝／｜←→↑↓▲▼◀▶●○◎★☆■□◆◇※①②③④⑤⑥⑦⑧⑨⑩＄０１２３４５６７８９")
for f in glob.glob(os.path.join(ROOT, "src/**/*.ts"), recursive=True) + glob.glob(os.path.join(ROOT, "src/**/*.css"), recursive=True) + [os.path.join(ROOT, "index.html")]:
    text = re.sub(r'(^|\s)//.*$|/\*.*?\*/', '', open(f, encoding="utf8").read(), flags=re.M | re.S if f.endswith('.css') else re.M)  # 註解裡的字不用收
    chars |= {c for c in text if ord(c) > 0x7F}
os.makedirs(os.path.join(ROOT, "public/fonts"), exist_ok=True)
for out, (pkg, main, latin) in FONTS.items():
    parts = []
    for part in (main, latin):
        src = os.path.join(CACHE, f"node_modules/@fontsource/{pkg}/files/{pkg}-{part}-normal.woff2")
        font = TTFont(src)
        want = {ord(c) for c in chars}
        if part == latin: want = {c for c in want if c < 0x250}
        elif parts == []: want = {c for c in want if c >= 0x250 or c not in TTFont(src.replace(main, latin)).getBestCmap()}
        opt = subset.Options(); opt.layout_features = []; opt.hinting = False; opt.name_IDs = []; opt.notdef_outline = True; opt.glyph_names = False
        opt.drop_tables += ["GSUB", "GPOS", "GDEF", "BASE", "vhea", "vmtx", "VORG", "STAT", "DSIG", "gasp"]
        s = subset.Subsetter(opt); s.populate(unicodes=want); s.subset(font)
        font.flavor = None
        p = os.path.join(CACHE, f"{out}-{len(parts)}.ttf"); font.save(p); parts.append(p)
    m = Merger().merge(parts)
    m.flavor = "woff2"
    dst = os.path.join(ROOT, f"public/fonts/{out}.woff2"); m.save(dst)
    cm = m.getBestCmap()
    miss = "".join(sorted(c for c in chars if ord(c) not in cm and 0x4E00 <= ord(c) < 0x9FFF))
    print(f"{out:6} {os.path.getsize(dst)//1024:4} KB  缺字: {miss[:120]}", file=sys.stderr)
