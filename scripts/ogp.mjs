// OGP 画像（1200×630）を public/images/ogp-{ja,en,zh}.png に書き出す。見本の届は名前を黒塗りにし、個人情報を含まない。
// 手元の Chrome で画像にする（場所が違うときは環境変数 CHROME で指定）。先に npm run fonts が必要
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { FONTS, loadLocale, pdfStrings, ROOT } from "./common.mjs";
import { esc } from "./templates.mjs";
import { FRAME, shapes } from "../src/image.js";
import { FontBook, planImage } from "../src/pdf.js";

const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const fonts = new FontBook(JSON.parse(readFileSync(`${FONTS}/manifest.json`, "utf8")), async (f) => new Uint8Array(readFileSync(`${FONTS}/${f}.ttf`)));
const fingerprint = `data:image/png;base64,${readFileSync(`${ROOT}src/fingerprint.png`).toString("base64")}`;
const host = new URL(process.env.SITE_URL || "https://hankouki.pages.dev").host;
const sample = { myname: "", old: "", stamp: "", yourname: "", fromdate: "2027-04-01", todate: "2028-03-31", getup: "unnecessary", cleanup: "consultation" };

const svg = (list) => `<svg class="paper" viewBox="0 0 ${FRAME.width} ${FRAME.height}">${list.map((s) => s.image
  ? `<image href="${fingerprint}" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}"/>`
  : `<path d="${s.d}" transform="matrix(${s.m.join(" ")})" ${s.fill ? `fill="${s.fill}"` : `fill="none" stroke="${s.stroke}" stroke-width="${s.lineWidth}"`}/>`).join("")}</svg>`;

const font = (name) => `@font-face { font-family: ${name}; src: url("${pathToFileURL(`${ROOT}fonts/SourceHanSans-${name}.ttc`)}"); }`;
const html = (t, locale, list) => `<!DOCTYPE html><html lang="${locale}"><meta charset="UTF-8"><style>
${font("Heavy")} ${font("Bold")}
* { margin: 0; box-sizing: border-box; }
body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #d6e6dc; color: #1e2b27; font-family: Bold; }
.desk { position: absolute; inset: 500px 0 0; border-top: 10px solid #7d4a22; background: #b87a45; }
.paper { position: absolute; left: 630px; top: 34px; width: 540px; background: #fff; transform: rotate(3deg); box-shadow: 0 3px 5px rgb(60 30 10 / .3), 0 14px 34px rgb(60 30 10 / .35); }
.sign { position: absolute; left: 64px; top: 64px; display: flex; align-items: center; background: #1d4a3d; color: #fff; border-radius: 6px; font-size: 34px; line-height: 72px; }
.sign b { width: 76px; margin-right: 24px; background: #ffcf1f; color: #1e2b27; text-align: center; font-size: 46px; border-radius: 6px 0 0 6px; }
.sign span { padding-right: 28px; }
h1 { position: absolute; left: 64px; top: 190px; width: 560px; font: ${locale === "en" ? 60 : 66}px/1.3 Heavy; }
h1 span { display: block; }
.sub { position: absolute; left: 64px; top: 408px; width: 540px; font-size: 25px; line-height: 1.5; }
.host { position: absolute; left: 64px; top: 545px; color: #fff; font-size: 32px; line-height: 1.4; }
</style><div class="desk"></div>${svg(list)}
<div class="sign"><b>3</b><span>${esc(t.counter.window)}</span></div>
<h1>${t.counter.subheadline.split("|").map((p) => `<span>${esc(p)}</span>`).join("")}</h1>
<p class="sub">${esc(t.ogp.sub)}</p><p class="host">${host}</p></html>`;

const tmp = mkdtempSync(`${tmpdir()}/hankouki-ogp-`);
try {
  for (const locale of ["ja", "en", "zh"]) {
    const t = loadLocale(locale);
    const ops = await planImage({ input: { ...sample, remark: t.ogp.remark }, strings: { [locale]: pdfStrings(t) }, locale, today: "2027-04-01", fonts, mask: { personal: true, remark: false }, host });
    writeFileSync(`${tmp}/${locale}.html`, html(t, locale, shapes(ops, fonts)));
    execFileSync(CHROME, ["--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,630", "--allow-file-access-from-files",
      `--user-data-dir=${tmp}/profile`, "--virtual-time-budget=5000", `--screenshot=${ROOT}public/images/ogp-${locale}.png`, pathToFileURL(`${tmp}/${locale}.html`).href], { stdio: "ignore", timeout: 60000 });
    console.log(`public/images/ogp-${locale}.png`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
}
