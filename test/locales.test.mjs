import assert from "node:assert/strict";
import { test } from "node:test";
import { loadLocale } from "../scripts/common.mjs";

const keys = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v, `${p}${k}.`) : [p + k])).sort();

for (const locale of ["en", "zh"]) {
  test(`ja と ${locale} の翻訳キーが一致する`, () => assert.deepEqual(keys(loadLocale(locale)), keys(loadLocale("ja"))));
}
