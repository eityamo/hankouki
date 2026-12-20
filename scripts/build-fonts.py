"""PDF 用フォントを、ブラウザが必要な分だけ読み込める小さな TrueType に分割する。

- base.ttf : 画面の固定文言・英数字・かな（必ず使う文字）
- XX.ttf   : それ以外を文字コードの上位 (cp >> 8) ごとに分割したもの
SIL OFL の Reserved Font Name を避けるため、書体名は Hankouki に変更する。

使い方: python build-fonts.py <元フォントのディレクトリ> <出力先> <固定文言のファイル>
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont, newTable

FONTS = {
    # 出力名: (元ファイル, 全文字を対象にするか)
    "light": ("SourceHanSans-Light.ttc", True),
    "bold": ("SourceHanSans-Bold.ttc", False),
    "heavy": ("SourceHanSans-Heavy.ttc", False),
    "stamp": ("YujiSyuku-Regular.ttf", True),
}


def subset(font, codepoints):
    o = Options()
    o.layout_features = []
    o.hinting = False
    o.notdef_outline = True
    o.glyph_names = False
    o.name_IDs = []
    o.drop_tables += ["GSUB", "GPOS", "GDEF", "BASE", "VORG", "vhea", "vmtx", "DSIG", "kern", "meta", "STAT"]
    s = Subsetter(o)
    s.populate(unicodes=codepoints)
    s.subset(font)


def to_truetype(font):
    if "glyf" in font:
        return
    glyphs, order = font.getGlyphSet(), font.getGlyphOrder()
    out = {}
    for name in order:
        pen = TTGlyphPen(None)
        glyphs[name].draw(Cu2QuPen(pen, max_err=1.0, reverse_direction=True))
        out[name] = pen.glyph()
    font["loca"] = newTable("loca")
    font["glyf"] = glyf = newTable("glyf")
    glyf.glyphOrder, glyf.glyphs = order, out
    for name in order:
        out[name].recalcBounds(glyf)
        font["hmtx"][name] = (font["hmtx"][name][0], getattr(out[name], "xMin", 0))
    del font["CFF "]
    maxp = font["maxp"]
    maxp.tableVersion = 0x00010000
    for k in ("maxTwilightPoints", "maxStorage", "maxFunctionDefs", "maxInstructionDefs", "maxStackElements", "maxSizeOfInstructions"):
        setattr(maxp, k, 0)
    maxp.maxZones = 1
    maxp.maxComponentElements = 0
    font.sfntVersion = "\000\001\000\000"


def finish(font, family):
    font["post"].formatType = 3.0
    name = font["name"]
    name.names = []
    for i, v in {1: f"Hankouki {family}", 2: "Regular", 4: f"Hankouki {family}", 6: f"Hankouki-{family}",
                 13: "Licensed under the SIL Open Font License, Version 1.1", 14: "https://openfontlicense.org"}.items():
        name.setName(v, i, 3, 1, 0x409)


def write_chunk(args):
    src, dest, cps, family = args
    font = TTFont(src, lazy=True)
    subset(font, cps)
    finish(font, family)
    # pdf-lib のサブセット化はグリフのデータ長が偶数でないと壊れる（字形が消える）
    font["glyf"].padding = 4
    font.save(dest)


def main(src, out, fixed_file):
    src, out = Path(src), Path(out)
    fixed = {ord(c) for c in Path(fixed_file).read_text("utf-8")}
    common = fixed | set(range(0x20, 0x7F)) | set(range(0x3000, 0x3100))
    common -= {0x0A, 0x0D, 0x09}
    manifest, jobs = {}, []
    for family, (file, full) in FONTS.items():
        d = out / family
        d.mkdir(parents=True, exist_ok=True)
        font = TTFont(src / file, fontNumber=0 if file.endswith(".ttc") else -1)
        available = set(font.getBestCmap())
        base = (common if full else fixed) & available
        upm, os2 = font["head"].unitsPerEm, font["OS/2"]  # Prawn と同じく OS/2 の値を使う
        chunks = {}
        if full:
            for cp in sorted(available - base):
                if cp >= 0x20:
                    chunks.setdefault(cp >> 8, []).append(cp)
        subset(font, available if full else base)
        to_truetype(font)
        tmp = out / f"{family}-full.tmp.ttf"
        font.save(tmp)
        jobs.append((tmp, d / "base.ttf", base, family))
        jobs += [(tmp, d / f"{k:x}.ttf", v, family) for k, v in chunks.items()]
        manifest[family] = {
            "ascender": int(os2.sTypoAscender * 1000 / upm), "descender": int(os2.sTypoDescender * 1000 / upm),
            "lineGap": int(os2.sTypoLineGap * 1000 / upm),
            "base": "".join(map(chr, sorted(base))), "chunks": [f"{k:x}" for k in chunks],
        }
        print(family, len(available), "chars", len(chunks), "chunks", flush=True)
    with ProcessPoolExecutor() as p:
        list(p.map(write_chunk, jobs))
    for family in FONTS:
        (out / f"{family}-full.tmp.ttf").unlink()
    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False), "utf-8")


if __name__ == "__main__":
    main(*sys.argv[1:4])
