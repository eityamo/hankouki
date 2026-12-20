import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument } from "pdf-lib";
import { FONTS, loadLocale, pdfStrings, ROOT } from "../scripts/common.mjs";
import { localDate } from "../src/dates.js";
import { createPdf, FontBook, planPdf, UnsupportedCharactersError } from "../src/pdf.js";

const manifest = JSON.parse(readFileSync(`${FONTS}/manifest.json`, "utf8"));
const strings = Object.fromEntries(["ja", "en", "zh"].map((l) => [l, pdfStrings(loadLocale(l))]));
const FIXTURE = new URL("./fixtures/draw-ops.json", import.meta.url);
const cases = JSON.parse(readFileSync(FIXTURE, "utf8"));
const fonts = new FontBook(manifest, async (file) => new Uint8Array(readFileSync(`${FONTS}/${file}.ttf`)));
const base = cases.find((c) => c.name === "ja-stamp2");
const plan = (over) => planPdf({ input: { ...base.input, ...over }, strings, locale: "ja", today: base.today, fonts });

// pdf-lib が PDF に埋め込むときと同じ方法でサブセットを書き出す
const encode = (subset) =>
  new Promise((resolve, reject) => {
    const parts = [];
    subset.encodeStream().on("data", (b) => parts.push(b)).on("end", () => resolve(new Uint8Array(Buffer.concat(parts)))).on("error", reject);
  });

const render = (c) => planPdf({ input: c.input, strings, locale: c.locale, today: c.today, fonts });
const round = (ops) => ops.map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? Math.round(v * 100) / 100 : v])));

// レイアウトを意図的に変えたときは UPDATE_FIXTURES=1 npm test で記録し直し、PDF を目視する
if (process.env.UPDATE_FIXTURES) {
  for (const c of cases) c.ops = round(await render(c));
  writeFileSync(FIXTURE, `${JSON.stringify(cases, null, 1)}\n`);
}

const right = (o) => o.x + fonts.measure(o.font, o.text) * o.size;

// 記録した位置とは別に、用紙として成り立っているかを確かめる
function checkForm(ops, t) {
  for (const o of ops.filter((o) => o.op === "text")) {
    assert.ok(o.x >= 71.9 && right(o) <= 523.1, `${o.text} が用紙の余白にはみ出す: ${o.x}〜${right(o)}`);
    assert.ok(o.y > 40 && o.y < 800, `${o.text} の高さ: ${o.y}`);
    // 同じ行の文字どうしは重ならない（ハンコは印の上に押すので除く）
    for (const p of ops) {
      if (p === o || p.op !== "text" || p.y !== o.y || o.color === "red" || p.color === "red" || p.x < o.x) continue;
      assert.ok(right(o) <= p.x + 0.1, `${o.text} と ${p.text} が重なる`);
    }
  }
  const circles = ops.filter((o) => o.op === "circle");
  assert.equal(circles.length, 2);
  for (const c of circles) {
    const inside = ops.filter((o) => o.op === "text" && o.y < c.y && o.y > c.y - c.h && o.x > c.x && right(o) < c.x + c.w);
    assert.deepEqual(inside.map((o) => [t.necessary, t.unnecessary, t.consultation].includes(o.text)), [true]);
  }
  const frame = ops.find((o) => o.color === "red" && ["ellipse", "rrect"].includes(o.op));
  for (const o of ops.filter((o) => o.op === "text" && o.color === "red")) {
    const [cx, cy] = [(o.x + right(o)) / 2, o.y + o.size * 0.38];
    const [dx, dy] = [(right(o) - o.x) / 2, o.size * 0.44];
    const [fx, fy] = frame.op === "rrect" ? [frame.x + frame.w / 2, frame.y - frame.h / 2] : [frame.x, frame.y];
    const [ex, ey] = [Math.abs(cx - fx) + dx, Math.abs(cy - fy) + dy];
    if (frame.op === "rrect") assert.ok(ex < frame.w / 2 && ey < frame.h / 2, `${o.text} がハンコの枠に収まらない`);
    else assert.ok((ex / frame.rx) ** 2 + (ey / frame.ry) ** 2 < 1.05, `${o.text} がハンコの枠に収まらない`);
  }
}

for (const c of cases) {
  test(`届出用紙のレイアウト: ${c.name}`, async () => {
    const ops = await render(c);
    assert.deepEqual(round(ops), c.ops);
    checkForm(ops, strings[c.locale]);
  });
}

test("長い入力でも欄に収まり、備考は最後まで載る", async () => {
  for (const locale of ["ja", "en", "zh"]) {
    for (const remark of ["あ".repeat(130), "W".repeat(130), "あ\n".repeat(20), "あ\n".repeat(65), `${"あ".repeat(50)}\n`.repeat(2) + "い\n".repeat(14), "please knock ".repeat(10)]) {
      const input = { ...base.input, myname: "鬱".repeat(10), yourname: "W".repeat(10), old: 99, stamp: "WWWW", fromdate: "2026-09-29", todate: "2026-09-30", remark };
      const ops = await planPdf({ input, strings, locale, today: "2026-09-29", fonts });
      checkForm(ops, strings[locale]);
      const body = ops.filter((o) => o.op === "text" && o.color === "pencil" && o.y < 346).map((o) => o.text).join("");
      assert.equal(body.replace(/\s/g, ""), remark.replace(/\s/g, ""));
    }
  }
});

test("手書きの書体にない文字を含む欄は、本文の書体で代用する", async () => {
  const ops = await plan({ myname: "𠮷田", yourname: "お母さん" });
  assert.equal(ops.find((o) => o.text === "𠮷田").font, "light");
  assert.equal(ops.find((o) => o.text === "お母さん").font, "hand");
});

test("常用漢字以外も、必要な分割フォントを読み込んで使える", async () => {
  const ops = await plan({ myname: "髙橋𠮷彅" });
  assert.ok(ops.some((o) => o.text === "髙橋𠮷彅"));
});

test("ハンコ用の書体にない漢字は本文の書体で代用する", async () => {
  const ops = await plan({ stamp: "𠮷" });
  assert.equal(ops.find((o) => o.color === "red" && o.op === "text").font, "light");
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
