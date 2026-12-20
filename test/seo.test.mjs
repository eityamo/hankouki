import assert from "node:assert/strict";
import { test } from "node:test";
import { loadLocale } from "../scripts/common.mjs";
import { formBody, page, robots, sitemap } from "../scripts/templates.mjs";

const site = { url: "https://example.com", ga: "", twitterHandle: "@x", xUrl: "https://x.com/x" };
const LOCALES = ["ja", "en", "zh"];

for (const locale of LOCALES) {
  const t = loadLocale(locale);
  const render = (over) => page({ t, locale, path: "", title: t.defaults.top_title, body: formBody(t, { assets: {}, locale, site }), site, assets: {}, ...over });

  test(`検索向けの情報が、その言語のページを指す: ${locale}`, () => {
    const html = render();
    const url = `https://example.com/${locale}`;
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
    for (const [lang, l] of [...LOCALES.map((l) => [l, l]), ["x-default", "en"]]) {
      assert.ok(html.includes(`hreflang="${lang}" href="https://example.com/${l}">`));
    }
    const jsonLd = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.deepEqual([jsonLd.url, jsonLd.inLanguage], [url, locale]);
    assert.equal(html.match(/<h1>/g).length, 1);
    assert.ok(!/<a (?![^>]*href=)/.test(html));
  });

  test(`検索に載せないページには、canonical も構造化データも出さない: ${locale}`, () => {
    const html = render({ noindex: true });
    assert.ok(html.includes('content="noindex"'));
    assert.ok(!/rel="canonical"|rel="alternate"|ld\+json/.test(html));
  });
}

test("sitemap は各言語のトップを載せ、robots.txt から見つけられる", () => {
  assert.deepEqual([...sitemap(site).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]), LOCALES.map((l) => `https://example.com/${l}`));
  assert.ok(robots(site).includes("Sitemap: https://example.com/sitemap.xml"));
});
