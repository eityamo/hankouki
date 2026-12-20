import assert from "node:assert/strict";
import { test } from "node:test";
import { loadLocale } from "../scripts/common.mjs";
import { privacyBody } from "../scripts/templates.mjs";

const keys = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v, `${p}${k}.`) : [p + k])).sort();

for (const locale of ["en", "zh"]) {
  test(`ja と ${locale} の翻訳キーが一致する`, () => assert.deepEqual(keys(loadLocale(locale)), keys(loadLocale("ja"))));
}

for (const locale of ["ja", "en", "zh"]) {
  test(`プライバシーポリシーのアクセス解析の条が、ビルドの設定と一致する: ${locale}`, () => {
    const a = loadLocale(locale).records.privacy_policy;
    const [off, on] = ["", "G-TEST"].map((ga) => privacyBody(a, { ga }));
    assert.ok(off.includes(a.article4_none) && !off.includes(a.article4_ga_html));
    assert.ok(on.includes(a.article4_ga_html) && !on.includes(a.article4_none));
    for (const html of [off, on]) assert.equal(html.match(/<h2>/g).length, 10);
  });
}
