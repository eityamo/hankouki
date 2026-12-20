import assert from "node:assert/strict";
import { test } from "node:test";
import { CSP, loadLocale } from "../scripts/common.mjs";
import { articlesBody } from "../scripts/templates.mjs";

const keys = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v, `${p}${k}.`) : [p + k])).sort();

for (const locale of ["en", "zh"]) {
  test(`ja と ${locale} の翻訳キーが一致する`, () => assert.deepEqual(keys(loadLocale(locale)), keys(loadLocale("ja"))));
}

for (const locale of ["ja", "en", "zh"]) {
  test(`プライバシーポリシーに、使っているアクセス解析を書いている: ${locale}`, () => {
    const html = articlesBody(loadLocale(locale).records.privacy_policy);
    assert.ok(html.includes("Cloudflare Web Analytics"));
    assert.ok(!/Google ?(Analytics|アナリティクス)|undefined/.test(html));
    assert.equal(html.match(/<h2>/g).length, 10);
  });
}

test("CSP で許可する外部は、アクセス解析と Google Fonts だけ", () => {
  assert.deepEqual(CSP.match(/https:\/\/[^ ;]+/g).sort(), [
    "https://cloudflareinsights.com", "https://fonts.googleapis.com", "https://fonts.gstatic.com", "https://static.cloudflareinsights.com",
  ]);
});
