// OGP 画像（1200×630）を public/images/ogp-{ja,en,zh}.png に書き出す。見出しと絵はファーストビューと同じものを使う。
// 手元の Chrome で画像にする（場所が違うときは環境変数 CHROME で指定）
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { loadLocale, ROOT } from "./common.mjs";
import { scene } from "./scene.mjs";
import { esc } from "./templates.mjs";

const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const host = new URL(process.env.SITE_URL || "https://hankouki.pages.dev").host;

// 絵の色と線は、画面の CSS から :root の色と .scene まわりの行だけを抜き出して使う
const styles = readFileSync(`${ROOT}src/styles.css`, "utf8");
const sceneCss = [styles.match(/^:root \{[^}]*\}/m)[0], ...styles.match(/^(:lang\(\w+\) )?\.(scene|door-sign|notice)\b.*$/gm)].join("\n");

const font = (name) => `@font-face { font-family: ${name}; src: url("${pathToFileURL(`${ROOT}fonts/SourceHanSans-${name}.ttc`)}"); }`;
const html = (t, locale) => `<!DOCTYPE html><html lang="${locale}"><meta charset="UTF-8"><style>
${sceneCss}
${font("Heavy")} ${font("Bold")}
* { margin: 0; box-sizing: border-box; }
body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: var(--wall); color: var(--ink); font-family: Bold; }
.desk { position: absolute; inset: 538px 0 0; border-top: 10px solid #7d4a22; background: #b87a45; }
.picture { position: absolute; left: 652px; top: 62px; width: 528px; }
.picture text { font-family: Heavy; font-weight: 400; }
.name { position: absolute; left: 56px; top: 48px; display: flex; align-items: center; gap: 16px; font-size: 30px; line-height: 1; }
.name img { width: 60px; mix-blend-mode: multiply; }
h1 { position: absolute; left: 56px; top: 190px; font: ${locale === "en" ? 60 : 78}px/1.35 Heavy; white-space: nowrap; }
h1 span { display: block; }
.host { position: absolute; left: 56px; top: 562px; color: #fff; font-size: 30px; line-height: 1.4; }
</style><div class="desk"></div><div class="picture">${scene(t)}</div>
<p class="name"><img src="${pathToFileURL(`${ROOT}public/images/icon-192.png`)}" alt="">${esc(t.records.new.title)}</p>
<h1>${t.counter.headline.split("|").map((p) => `<span>${esc(p)}</span>`).join("")}</h1>
<p class="host">${host}</p></html>`;

const tmp = mkdtempSync(`${tmpdir()}/hankouki-ogp-`);
try {
  for (const locale of ["ja", "en", "zh"]) {
    writeFileSync(`${tmp}/${locale}.html`, html(loadLocale(locale), locale));
    execFileSync(CHROME, ["--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,630", "--allow-file-access-from-files",
      `--user-data-dir=${tmp}/profile`, "--virtual-time-budget=5000", `--screenshot=${ROOT}public/images/ogp-${locale}.png`, pathToFileURL(`${tmp}/${locale}.html`).href], { stdio: "ignore", timeout: 60000 });
    console.log(`public/images/ogp-${locale}.png`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
}
