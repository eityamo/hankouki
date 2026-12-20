import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument } from "pdf-lib";
import { FONTS, loadLocale, pdfStrings, ROOT } from "../scripts/common.mjs";
import { localDate } from "../src/dates.js";
import { createPdf, FontBook, planPdf, UnsupportedCharactersError } from "../src/pdf.js";

const manifest = JSON.parse(readFileSync(`${FONTS}/manifest.json`, "utf8"));
const strings = Object.fromEntries(["ja", "en", "zh"].map((l) => [l, pdfStrings(loadLocale(l))]));
const fixtures = JSON.parse(readFileSync(new URL("./fixtures/rails-draw-ops.json", import.meta.url), "utf8"));
const fonts = new FontBook(manifest, async (file) => new Uint8Array(readFileSync(`${FONTS}/${file}.ttf`)));
const FONT_NAMES = { "SourceHanSans-Light": "light", "SourceHanSans-Bold": "bold", "SourceHanSans-Heavy": "heavy", "YujiSyuku-Regular": "stamp" };
const base = fixtures.cases.find((c) => c.name === "ja-stamp2");
const plan = (over) => planPdf({ input: { ...base.input, ...over }, strings, locale: "ja", today: base.today, fonts });

// pdf-lib が PDF に埋め込むときと同じ方法でサブセットを書き出す
const encode = (subset) =>
  new Promise((resolve, reject) => {
    const parts = [];
    subset.encodeStream().on("data", (b) => parts.push(b)).on("end", () => resolve(new Uint8Array(Buffer.concat(parts)))).on("error", reject);
  });

test("フォントの寸法が Prawn と同じ", () => {
  for (const [k, [ascender, descender, lineGap]] of Object.entries(fixtures.metrics)) {
    assert.deepEqual([manifest[k].ascender, manifest[k].descender, manifest[k].lineGap], [ascender, descender, lineGap]);
  }
});

for (const c of fixtures.cases) {
  test(`Rails 版と同じ位置に描画する: ${c.name}`, async () => {
    const actual = await planPdf({ input: c.input, strings, locale: c.locale, today: c.today, fonts });
    const expected = c.ops
      .map((o) => (o.font ? { ...o, text: o.text.trimEnd(), font: FONT_NAMES[o.font] } : o))
      .filter((o) => o.op !== "text" || o.text !== "");
    const shape = (o) => [o.op, o.text, o.font, !!o.red];
    assert.deepEqual(actual.map(shape), expected.map(shape));
    actual.forEach((a, i) => {
      for (const k of ["x", "y", "size", "rx", "ry", "w", "h", "r"]) {
        if (expected[i][k] === undefined) continue;
        assert.ok(Math.abs(a[k] - expected[i][k]) < 0.05, `${a.op} ${a.text ?? ""} の ${k}: ${a[k]} (Rails: ${expected[i][k]})`);
      }
    });
  });
}

test("常用漢字以外も、必要な分割フォントを読み込んで使える", async () => {
  const ops = await plan({ myname: "髙橋𠮷彅" });
  assert.ok(ops.some((o) => o.text === "髙橋𠮷彅"));
});

test("ハンコ用の書体にない漢字は本文の書体で代用する", async () => {
  const ops = await plan({ stamp: "𠮷" });
  assert.equal(ops.find((o) => o.red && o.op === "text").font, "light");
});

test("フォントにない文字（絵文字）はエラーにする", async () => {
  await assert.rejects(plan({ remark: "やだ😀" }), (e) => e instanceof UnsupportedCharactersError && e.chars.join() === "😀");
});

test("1 ページの A4 PDF を生成する", async () => {
  for (const stamp of ["", "林", "山田", "佐々木", "山田太郎"]) {
    const bytes = await createPdf({ input: { ...base.input, stamp }, strings, locale: "ja", today: base.today, fonts, loadFingerprint: async () => readFileSync(`${ROOT}src/fingerprint.png`) });
    const doc = await PDFDocument.load(bytes);
    assert.equal(doc.getPageCount(), 1);
    assert.deepEqual(Object.values(doc.getPage(0).getSize()), [595.28, 841.89]);
  }
});

test("PDF に埋め込むサブセットで字形が壊れない（全フォント・全文字）", async () => {
  const broken = [];
  for (const family of Object.keys(manifest)) {
    for (const file of readdirSync(`${FONTS}/${family}`)) {
      const font = fontkit.create(new Uint8Array(readFileSync(`${FONTS}/${family}/${file}`)));
      // 不具合は小さなサブセット（loca が短形式）でだけ起きるので、実際の PDF と同じく少数ずつ確かめる
      for (let i = 0; i < font.characterSet.length; i += 16) {
        const glyphs = font.characterSet.slice(i, i + 16).map((cp) => font.glyphForCodePoint(cp));
        const subset = font.createSubset();
        const ids = glyphs.map((g) => subset.includeGlyph(g));
        const embedded = fontkit.create(await encode(subset));
        glyphs.forEach((g, n) => {
          let svg;
          try { svg = embedded.getGlyph(ids[n]).path.toSVG(); } catch (e) { svg = e.message; }
          if (svg !== g.path.toSVG()) broken.push(`${family}/${file}:${g.codePoints}`);
        });
      }
    }
  }
  assert.deepEqual(broken.slice(0, 10), []);
});

test("日付の初期値は端末の日付で、月末をまたげる", () => {
  assert.equal(localDate(1, new Date(2026, 11, 31, 23, 59)), "2027-01-01");
});
