// 静的サイトを dist/ に出力する
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { FONTS, loadLocale, pdfStrings, ROOT, uiMessages } from "./common.mjs";
import { articlesBody, formBody, LOCALES, notFoundBody, page, privacyBody, robots, sitemap } from "./templates.mjs";

const DIST = `${ROOT}dist`;
const site = {
  url: (process.env.SITE_URL || "https://hankouki.pages.dev").replace(/\/$/, ""),
  ga: process.env.GA_TRACKING_ID || "",
  twitterHandle: "@eityamo",
  xUrl: "https://x.com/eityamo",
};
const hash = (data) => createHash("sha256").update(data).digest("hex").slice(0, 10);
const write = (path, data) => {
  mkdirSync(`${DIST}/${path}`.replace(/\/[^/]*$/, ""), { recursive: true });
  writeFileSync(`${DIST}/${path}`, data);
};

if (!existsSync(`${FONTS}/manifest.json`)) await import("./fonts.mjs");
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST);

// フォントは内容のハッシュをパスに入れ、長期キャッシュできるようにする
const manifestText = readFileSync(`${FONTS}/manifest.json`, "utf8");
const manifest = JSON.parse(manifestText);
const digest = createHash("sha256");
for (const family of Object.keys(manifest)) {
  for (const file of readdirSync(`${FONTS}/${family}`).sort()) digest.update(`${family}/${file}`).update(readFileSync(`${FONTS}/${family}/${file}`));
}
const fontBase = `/fonts/${digest.digest("hex").slice(0, 10)}`;
for (const family of Object.keys(manifest)) cpSync(`${FONTS}/${family}`, `${DIST}${fontBase}/${family}`, { recursive: true });
cpSync(`${ROOT}licenses`, `${DIST}/licenses`, { recursive: true });

cpSync(`${ROOT}public`, DIST, { recursive: true });
const fingerprint = readFileSync(`${ROOT}src/fingerprint.png`);
const fingerprintUrl = `/assets/fingerprint-${hash(fingerprint)}.png`;
write(fingerprintUrl.slice(1), fingerprint);
// 画面の拇印は小さく表示するので、縮小版（src/fingerprint-small.png）を使う
const fingerprintSmall = readFileSync(`${ROOT}src/fingerprint-small.png`);
const fingerprintSmallUrl = `/assets/fingerprint-small-${hash(fingerprintSmall)}.png`;
write(fingerprintSmallUrl.slice(1), fingerprintSmall);
write("robots.txt", robots(site));
write("sitemap.xml", sitemap(site));

const locales = Object.fromEntries(Object.keys(LOCALES).map((l) => [l, loadLocale(l)]));
const each = (fn) => Object.fromEntries(Object.entries(locales).map(([l, t]) => [l, fn(t, l)]));
const virtual = {
  "virtual:messages": `export const messages = ${JSON.stringify(each(uiMessages))};`,
  "virtual:site": `export const FONT_BASE = ${JSON.stringify(fontBase)};
export const FINGERPRINT_URL = ${JSON.stringify(fingerprintUrl)};
export const SITE_HOST = ${JSON.stringify(new URL(site.url).host)};
export const manifest = ${manifestText};
export const strings = ${JSON.stringify(each(pdfStrings))};`,
};
const js = await build({
  entryPoints: [`${ROOT}src/main.js`], outdir: `${DIST}/assets`, bundle: true, splitting: true, format: "esm", minify: true,
  target: ["es2021", "safari15"], charset: "utf8", entryNames: "[name]-[hash]", chunkNames: "[name]-[hash]", metafile: true, logLevel: "warning",
  plugins: [{
    name: "virtual",
    setup(b) {
      b.onResolve({ filter: /^virtual:/ }, (a) => ({ path: a.path, namespace: "virtual" }));
      b.onLoad({ filter: /.*/, namespace: "virtual" }, (a) => ({ contents: virtual[a.path], loader: "js" }));
    },
  }],
});
const entry = Object.entries(js.metafile.outputs).find(([, o]) => o.entryPoint?.endsWith("src/main.js"))[0];

const css = execFileSync(`${ROOT}node_modules/.bin/tailwindcss`, ["-i", `${ROOT}src/styles.css`, "--minify"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] });
const assets = { fingerprint: fingerprintSmallUrl, js: `/assets/${entry.split("/").pop()}`, css: `/assets/styles-${hash(css)}.css` };
write(assets.css.slice(1), css);

for (const [locale, t] of Object.entries(locales)) {
  const base = { t, locale, site, assets };
  const d = t.defaults;
  const top = page({ ...base, path: "", title: d.top_title, body: formBody(t, { assets, locale, site }) });
  write(`${locale}.html`, top);
  if (locale === "ja") write("index.html", top);
  write(`${locale}/terms.html`, page({ ...base, path: "/terms", title: `${d.terms} | ${d.title}`, body: articlesBody(t.records.terms), noindex: true }));
  write(`${locale}/privacy_policy.html`, page({ ...base, path: "/privacy_policy", title: `${d.privacy} | ${d.title}`, body: privacyBody(t.records.privacy_policy, site), noindex: true }));
  const notFound = page({ ...base, path: "", title: `404 | ${d.title}`, body: notFoundBody(t, locale), noindex: true });
  write(`${locale}/404.html`, notFound);
  if (locale === "ja") write("404.html", notFound);
}

// 旧 Rails 版の URL を引き継ぐ
write("_redirects", `/records / 301
/:locale/records /:locale 301
/terms /ja/terms 301
/privacy_policy /ja/privacy_policy 301
`);
const csp = [
  "default-src 'self'", "script-src 'self' https://www.googletagmanager.com", "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com", "img-src 'self' https://www.googletagmanager.com",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join("; ");
write("_headers", `/*
  Content-Security-Policy: ${csp}
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
`);
for (const [f, o] of Object.entries(js.metafile.outputs)) console.log(f.split("/").pop(), `${Math.round(o.bytes / 1024)}KB`);
console.log("dist/ を出力しました", site.url);
