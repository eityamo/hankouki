import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FONTS, loadLocale, pdfStrings, ROOT } from "../scripts/common.mjs";
import { page, postUrl } from "../scripts/templates.mjs";
import { FRAME, shapes } from "../src/image.js";
import { FontBook, planImage, planPdf } from "../src/pdf.js";

const LOCALES = ["ja", "en", "zh"];
const strings = Object.fromEntries(LOCALES.map((l) => [l, pdfStrings(loadLocale(l))]));
const fonts = new FontBook(JSON.parse(readFileSync(`${FONTS}/manifest.json`, "utf8")), async (f) => new Uint8Array(readFileSync(`${FONTS}/${f}.ttf`)));
const input = { myname: "髙橋花子", stamp: "髙橋", old: "14", fromdate: "2026-12-19", todate: "2027-03-01", yourname: "ママ", getup: "necessary", cleanup: "unnecessary", remark: "花子の部屋に入らないで" };
const common = { strings, today: "2026-12-20", fonts, host: "hankouki.pages.dev" };
const plan = (locale, mask, over) => planImage({ ...common, input: { ...input, ...over }, locale, mask });

for (const locale of LOCALES) {
  test(`伏せた画像には、個人情報も文字数の手がかりも残らない: ${locale}`, async () => {
    const ops = await plan(locale, { personal: true, remark: true });
    const other = { myname: "A", stamp: "", old: "9", yourname: "お父さんとお母さん", remark: "" };
    assert.deepEqual(ops, await plan(locale, { personal: true, remark: true }, other));
    assert.equal(ops.filter((o) => o.op === "bar").length, 6);
  });

  test(`伏せない画像は、PDF に URL を足しただけの内容になる: ${locale}`, async () => {
    const ops = await plan(locale, { personal: false, remark: false });
    assert.deepEqual(ops.slice(0, -1), await planPdf({ ...common, input, locale }));
    assert.equal(ops.at(-1).text, "hankouki.pages.dev");
  });

  test(`図形はすべて画像の範囲に収まる: ${locale}`, async () => {
    for (const s of shapes(await plan(locale, { personal: true, remark: true }), fonts)) {
      const [x, y] = s.image ? [s.x, s.y] : s.m.slice(4);
      assert.ok(x >= 0 && x < FRAME.width && y >= 0 && y < FRAME.height);
      if (!s.image) assert.ok(!/NaN|undefined/.test(s.d + s.m));
    }
  });

  test(`OGP のタグと画像がそろっている: ${locale}`, () => {
    const t = loadLocale(locale);
    const site = { url: "https://example.com", ga: "", twitterHandle: "@x", xUrl: "https://x.com/x" };
    const html = page({ t, locale, path: "", title: "t", body: "", site, assets: {} });
    for (const tag of ["og:image", "twitter:image"]) assert.ok(html.includes(`"${tag}" content="https://example.com/images/ogp-${locale}.png"`));
    const png = readFileSync(`${ROOT}public/images/ogp-${locale}.png`);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
    const post = new URL(postUrl(t, locale, site)).searchParams;
    assert.deepEqual([post.get("text"), post.get("url")], [t.share.text, `https://example.com/${locale}`]);
  });
}

test("備考だけを見せることもできる", async () => {
  const text = (await plan("ja", { personal: true, remark: false })).filter((o) => o.op === "text").map((o) => o.text).join("\n");
  assert.ok(text.includes(input.remark));
  for (const v of [input.myname, input.yourname]) assert.ok(!text.includes(v));
});
