import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";
import { formatDate } from "./dates.js";
import { layout } from "./layout.js";

const BLACK = rgb(0, 0, 0);
const RED = rgb(0xce / 255, 0x33 / 255, 0x37 / 255);

export class UnsupportedCharactersError extends Error {
  constructor(chars) {
    super(`unsupported characters: ${chars.join(" ")}`);
    this.chars = chars;
  }
}

// 文字ごとに、その文字を含む分割フォントを選ぶ
export class FontBook {
  constructor(manifest, load) {
    this.manifest = manifest;
    this.load = load;
    this.base = Object.fromEntries(Object.entries(manifest).map(([k, v]) => [k, new Set(v.base)]));
    this.fonts = new Map();
  }

  fileFor(family, char) {
    if (this.base[family].has(char)) return `${family}/base`;
    const chunk = (char.codePointAt(0) >> 8).toString(16);
    return this.manifest[family].chunks.includes(chunk) ? `${family}/${chunk}` : null;
  }

  // 必要なフォントを読み込み、書体にない文字を返す
  async prepare(family, text) {
    const chars = [...new Set(text)].filter((c) => !"\n\r\t".includes(c));
    const files = [...new Set(chars.map((c) => this.fileFor(family, c)).filter(Boolean))];
    await Promise.all(
      files.map(async (file) => {
        if (this.fonts.has(file)) return;
        const bytes = await this.load(file);
        this.fonts.set(file, { bytes, font: fontkit.create(bytes) });
      }),
    );
    return chars.filter((c) => !this.fontFor(family, c)?.font.hasGlyphForCodePoint(c.codePointAt(0)));
  }

  fontFor(family, char) {
    return this.fonts.get(this.fileFor(family, char));
  }

  measure = (family, text) => {
    let width = 0;
    for (const char of text) {
      const entry = this.fontFor(family, char);
      if (entry) width += entry.font.glyphForCodePoint(char.codePointAt(0)).advanceWidth / entry.font.unitsPerEm;
    }
    return width;
  };

  // 同じ分割フォントで描ける範囲にまとめる
  runs(family, text) {
    const runs = [];
    for (const char of text) {
      const file = this.fileFor(family, char);
      if (runs.at(-1)?.file === file) runs.at(-1).text += char;
      else runs.push({ file, text: char });
    }
    return runs;
  }
}

const clean = (s) => String(s ?? "").replace(/\r\n?/g, "\n").replace(/\t/g, " ");

export async function planPdf({ input, strings, locale, today, fonts }) {
  const values = { ...input, myname: clean(input.myname), yourname: clean(input.yourname), remark: clean(input.remark), stamp: clean(input.stamp).trim() };
  const t = strings[locale];
  const fixed = Object.values(t).join("");
  const dates = [today, values.fromdate, values.todate].map((d) => formatDate(d, locale)).join("");
  const missing = await Promise.all([
    fonts.prepare("heavy", t.site),
    fonts.prepare("bold", fixed + dates + "( )"),
    fonts.prepare("light", fixed + dates + values.myname + values.yourname + values.remark + values.old),
    fonts.prepare("stamp", values.stamp),
  ]);
  // ハンコ用の書体にない漢字は、本文の書体で代用する
  let stampFamily = "stamp";
  if (missing[3].length > 0) {
    stampFamily = "light";
    missing[3] = await fonts.prepare("light", values.stamp);
  }
  const unsupported = [...new Set(missing.flat())];
  if (unsupported.length > 0) throw new UnsupportedCharactersError(unsupported);

  const family = (f) => (f === "stamp" ? stampFamily : f);
  const ops = layout({
    input: values, t, today,
    formatDate: (d) => formatDate(d, locale),
    metrics: fonts.manifest,
    measure: (f, s) => fonts.measure(family(f), s),
  });
  return ops.map((o) => (o.font ? { ...o, font: family(o.font) } : o));
}

export async function createPdf({ input, strings, locale, today, fonts, loadFingerprint }) {
  const ops = await planPdf({ input, strings, locale, today, fonts });
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(strings[locale].site);
  doc.setLanguage(locale);
  const page = doc.addPage([595.28, 841.89]);

  const embedded = new Map();
  const embed = async (file) => {
    if (!embedded.has(file)) embedded.set(file, await doc.embedFont(fonts.fonts.get(file).bytes, { subset: true }));
    return embedded.get(file);
  };

  for (const o of ops) {
    const color = o.red ? RED : BLACK;
    if (o.op === "text") {
      let x = o.x;
      for (const run of fonts.runs(o.font, o.text)) {
        page.drawText(run.text, { x, y: o.y, size: o.size, font: await embed(run.file), color });
        x += fonts.measure(o.font, run.text) * o.size;
      }
    } else if (o.op === "ellipse") {
      page.drawEllipse({ x: o.x, y: o.y, xScale: o.rx, yScale: o.ry, borderColor: color, borderWidth: 1 });
    } else if (o.op === "rrect") {
      const { w, h, r } = o;
      const path = `M${r},0 H${w - r} A${r},${r} 0 0 1 ${w},${r} V${h - r} A${r},${r} 0 0 1 ${w - r},${h} H${r} A${r},${r} 0 0 1 0,${h - r} V${r} A${r},${r} 0 0 1 ${r},0 Z`;
      page.drawSvgPath(path, { x: o.x, y: o.y, borderColor: color, borderWidth: 1 });
    } else if (o.op === "image") {
      page.drawImage(await doc.embedPng(await loadFingerprint()), { x: o.x, y: o.y - o.h, width: o.w, height: o.h });
    }
  }
  return doc.save();
}
