import { circleFor } from "../src/circles.js";
import { scene } from "./scene.mjs";
// 静的ページのテンプレート
export const LOCALES = { ja: "JP", en: "EN", zh: "中" };
// 画面用の書体。CSS が大きいので、描画を止めずに読み込み、main.js が有効にする
const FONT_CSS = "https://fonts.googleapis.com/css2?family=BIZ+UDPGothic:wght@400;700&family=Yomogi&family=Yuji+Syuku&display=swap";
const OG_LOCALE = { ja: "ja_JP", en: "en_US", zh: "zh_CN" };
const KEYWORDS = "反抗期 PDF, 反抗期 反抗期届, 反抗期 ソフト, 反抗期 届け、反抗期, REBELLION NOTICE, LITTLE REBELLION, notification, a rebellion period, 叛乱通知";
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const phrases = (s) => s.split("|").map((p) => `<span class="phrase">${esc(p)}</span>`).join(" ");

// 役所の日付印。日付は JS が入れる
const dateStamp = (dept, label, date = "") => `<svg class="date-stamp" viewBox="0 0 120 120" aria-hidden="true">
  <circle cx="60" cy="60" r="56"/><path d="M6 46H114M6 74H114"/>
  <text x="60" y="${dept.length > 6 ? 38 : 35}" class="${dept.length > 6 ? "narrow" : ""}">${esc(dept)}</text>
  <text x="60" y="66" class="date" data-stamp-date>${date}</text>
  <text x="60" y="95" class="label${label.length > 4 ? " narrow" : ""}">${esc(label)}</text>
</svg>`;

function header(t, locale, path) {
  const nav = ["ja", "en", "zh"].map((l) =>
    l === locale
      ? `<span aria-current="true">${LOCALES[l]}</span>`
      : `<a href="/${l}${path}" hreflang="${l}">${LOCALES[l]}</a>`);
  return `<header class="site-header">
  <a href="/${locale}" class="logo"><img src="/images/icon-192.png" alt="" width="44" height="44">${esc(t.records.new.title)}</a>
  <nav aria-label="Language">${nav.join("")}</nav>
</header>`;
}

function footer(t, locale, site) {
  const link = (href, label, ext) => `<li><a href="${href}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(label)}</a></li>`;
  const year = esc(t.defaults.footer).replace("%{year}", `<span data-year>${new Date().getFullYear()}</span>`);
  return `<footer class="site-footer">
  <p>${year}</p>
  <ul>
    ${link(`/${locale}/terms`, t.defaults.terms)}
    ${link(`/${locale}/privacy_policy`, t.defaults.privacy)}
    ${link(site.xUrl, t.defaults.x, true)}
  </ul>
</footer>`;
}

// 言語版の一覧。どの言語にも当てはまらない人には英語版を案内する
const languageUrls = (site, path = "") => [...Object.keys(LOCALES).map((l) => [l, `${site.url}/${l}${path}`]), ["x-default", `${site.url}/en${path}`]];

// 検索に載せるのは各言語のトップだけ（規約などは noindex）
export const sitemap = (site) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${Object.keys(LOCALES).map((l) => `  <url>
    <loc>${site.url}/${l}</loc>
${languageUrls(site).map(([lang, href]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`).join("\n")}
  </url>`).join("\n")}
</urlset>
`;

export const robots = (site) => `User-agent: *
Allow: /

Sitemap: ${site.url}/sitemap.xml
`;

export function page({ t, locale, path, title, body, site, assets, noindex, canonical = `/${locale}${path}` }) {
  const d = t.defaults;
  const url = site.url + canonical;
  const image = `${site.url}/images/ogp-${locale}.png`;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "WebApplication", name: d.site, description: d.description, url, image,
    applicationCategory: "EntertainmentApplication", operatingSystem: "All",
    offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" }, isAccessibleForFree: true, inLanguage: locale,
    author: { "@type": "Person", name: site.twitterHandle.slice(1), url: site.xUrl },
  };
  const alternates = noindex ? "" : languageUrls(site, path).map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${href}">`).join("\n    ");
  return `<!DOCTYPE html>
<html lang="${locale}">
  <head>
    <meta charset="UTF-8">
    <title>${esc(title)}</title>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="theme-color" content="#d6e6dc">
    <meta name="description" content="${esc(d.description)}">
    <meta name="keywords" content="${esc(KEYWORDS)}">
    ${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
    ${alternates}
    <link rel="icon" type="image/png" sizes="192x192" href="/images/icon-192.png">
    <link rel="apple-touch-icon" sizes="192x192" href="/images/icon-192.png">
    <link rel="manifest" href="/manifest.json">
    <meta property="og:site_name" content="${esc(d.site)}">
    <meta property="og:title" content="${esc(t.ogp.title)}">
    <meta property="og:description" content="${esc(d.description)}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${image}">
    <meta property="og:image:type" content="image/png">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${esc(t.ogp.image_alt)}">
    <meta property="og:locale" content="${OG_LOCALE[locale]}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(t.ogp.title)}">
    <meta name="twitter:description" content="${esc(d.description)}">
    <meta name="twitter:image" content="${image}">
    <meta name="twitter:image:alt" content="${esc(t.ogp.image_alt)}">
    <meta name="twitter:site" content="${esc(site.twitterHandle)}">
    ${noindex ? "" : `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`}
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="${assets.css}">
    <link rel="stylesheet" href="${esc(FONT_CSS)}" media="print" data-fonts>
    <noscript><link rel="stylesheet" href="${esc(FONT_CSS)}"></noscript>
    <script type="module" src="${assets.js}"></script>
  </head>
  <body>
    ${header(t, locale, path)}
    <main>${body}</main>
    ${footer(t, locale, site)}
  </body>
</html>
`;
}

// X の投稿画面を、文面と URL を入れた状態で開く
export const postUrl = (t, locale, site) => `https://x.com/intent/post?${new URLSearchParams({ text: t.share.text, url: `${site.url}/${locale}` })}`;

// 結果欄のリンクの行き先は main.js が入れる。#form は、隠れている間の仮の値
export function formBody(t, { assets, locale, site }) {
  const s = t.share;
  const n = t.records.new;
  const c = t.counter;
  const a = t.activemodel.attributes.records_form;
  const label = (k) => `<label class="item" for="${k}">${esc(a[k])}</label>`;
  // 記入例（真顔のボケ）。日付や選択肢の欄には placeholder を出せないので、欄の下に添える
  const example = (k) => `<p class="hint" id="${k}-example">${esc(c.example)}<span>${esc(c[`sample_${k}`])}</span></p>`;
  const choices = (k) => `<fieldset class="row"${c[`sample_${k}`] ? ` aria-describedby="${k}-example"` : ""}>
      <legend class="item">${esc(a[k])}</legend>
      <div class="choices">
        ${["necessary", "unnecessary", "consultation"].map((v, i) => `<label class="choice"><input type="radio" name="${k}" value="${v}" required><span>${esc(n[v])}</span><svg viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="${circleFor(k, i)}"/></svg></label>`).join("\n        ")}
        ${c[`sample_${k}`] ? example(k) : ""}
      </div>
    </fieldset>`;
  const note = (s) => `<li>${esc(s.replace(/^※\s*/, ""))}</li>`;
  return `<section class="counter">
  <div class="counter-head">
    <h1>${phrases(c.headline)}</h1>
  </div>
  <div class="counter-scene">
    ${scene(t)}
  </div>
  <div class="counter-action">
    <a class="button" href="#form">${esc(c.cta)}</a>
    <p class="assurance">${esc(c.assurance)}</p>
  </div>
</section>

<section class="desk">
  <div class="reception">
    <p class="guide">${esc(c.lead)} ${esc(c.unofficial)}</p>
    <dl class="ticket">
      <div><dt>${esc(c.ticket)}</dt><dd class="ticket-number">014</dd></div>
      <div><dt>${esc(c.waiting)}</dt><dd>${esc(c.waiting_count)}</dd></div>
    </dl>
  </div>
  <div id="form">
  <div class="sign">
    <span class="sign-number">3</span>
    <p><strong>${esc(c.window)}</strong><span>${esc(c.window_task)}</span></p>
  </div>
  <form data-pdf-form class="paper">
    <p class="private"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zM12 14v3"/></svg><span><strong>${esc(c.private)}</strong> ${esc(c.private_detail)}</span></p>
    <h2>${esc(n.form_title)}</h2>
    <p class="paper-date" data-today></p>
    <p class="declaration">${esc(n.create_header)}</p>
    <noscript><p class="errors">${esc(t.static.noscript)}</p></noscript>

    <div class="row">
      ${label("myname")}
      <div class="name-line">
        <input type="text" id="myname" name="myname" placeholder="${esc(n.name_placeholder)}" maxlength="10" autocomplete="off" required>
        <span class="age"><label for="old">${esc(a.old)}</label><input type="number" id="old" name="old" min="1" max="99" inputmode="numeric" required>${esc(c.age_unit)}</span>
      </div>
    </div>
    <div class="row">
      ${label("stamp")}
      <div class="seal-line">
        <div>
          <input type="text" id="stamp" name="stamp" placeholder="${esc(n.stamp_placeholder)}" maxlength="4" autocomplete="off" aria-describedby="stamp-hint">
          <p class="hint" id="stamp-hint">${esc(c.seal_hint)}</p>
        </div>
        <div class="seal-box" aria-hidden="true">${esc(n.seal)}<div class="seal" data-seal data-length="0"><img src="${assets.fingerprint}" alt="" width="181" height="264"><span></span></div></div>
      </div>
    </div>
    <div class="row">
      ${label("fromdate")}
      <div class="period">
        <span><input type="date" id="fromdate" name="fromdate" aria-describedby="fromdate-example" required> ${esc(n.from)}</span>
        <span><input type="date" id="todate" name="todate" aria-label="${esc(a.todate)}" required> ${esc(n.to)}</span>
        ${example("fromdate")}
      </div>
    </div>
    <div class="row">
      ${label("yourname")}
      <div>
        <input type="text" id="yourname" name="yourname" placeholder="${esc(n.name_placeholder)}" maxlength="10" autocomplete="off" aria-describedby="yourname-example" required>
        ${example("yourname")}
      </div>
    </div>
    ${choices("getup")}
    ${choices("cleanup")}
    <div class="row">
      ${label("remark")}
      <textarea id="remark" name="remark" rows="3" placeholder="${esc(n.remarks_placeholder)}" maxlength="130"></textarea>
    </div>
    <ul class="paper-notes">${note(n.create_footer1)}${note(n.create_footer2)}</ul>

    <div data-errors hidden class="errors" role="alert"><p></p><ul></ul></div>
    <button type="submit" class="button">${esc(n.pdf)}</button>

    <div data-result hidden>
    <div class="receipt" role="status">
      ${dateStamp(c.window, c.stamp_accepted)}
      <div>
        <p class="receipt-title">${esc(c.accepted_title)}</p>
        <p>${esc(c.accepted_body)}</p>
        <p class="receipt-actions"><a class="button" href="#form" data-pdf-link target="_blank">${esc(t.static.pdf_open)}</a><a class="button button-plain" href="#form" data-pdf-link download="hankouki.pdf">${esc(t.static.pdf_download)}</a></p>
      </div>
    </div>
    <section class="share" data-share data-url="${site.url}/${locale}">
      <div class="share-preview" data-share-preview></div>
      <div>
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.lead)}</p>
        <label class="check"><input type="checkbox" data-share-personal checked>${esc(s.hide_personal)}</label>
        <label class="check"><input type="checkbox" data-share-remark checked>${esc(s.hide_remark)}</label>
        <p class="share-warning" data-share-warning role="status" hidden>${esc(s.warning)}</p>
        <p class="share-warning" data-share-error role="alert" hidden>${esc(s.error)}</p>
        <div class="receipt-actions">
          <button type="button" class="button" data-share-send hidden>${esc(s.send)}</button>
          <a class="button button-plain" href="#form" data-share-save download="hankouki.png">${esc(s.save)}</a>
          <div data-share-post><a class="button button-plain" href="${esc(postUrl(t, locale, site))}" target="_blank" rel="noopener noreferrer">${esc(s.post)}</a><p class="hint">${esc(s.post_hint)}</p></div>
        </div>
      </div>
    </section>
    </div>
  </form>
  </div>
</section>

<section class="board">
  <div>
    <h2>${esc(c.faq_title)}</h2>
    <dl>${[1, 2, 3, 4].map((i) => `<div><dt>${esc(c[`q${i}`])}</dt><dd>${esc(c[`a${i}`])}</dd></div>`).join("")}</dl>
  </div>
  <aside>
    <h2>${esc(c.notice_title)}</h2>
    <ul>${note(n.form_header1)}${note(n.form_header2)}${note(n.form_header3)}</ul>
  </aside>
</section>`;
}

// 利用規約・プライバシーポリシー。翻訳ファイル内の HTML（<br> や <li>）はそのまま出力する
export function articlesBody(a) {
  const articles = [];
  for (let i = 1; a[`article${i}_title`]; i++) {
    const get = (k) => a[`article${i}_${k}`] ?? a[`article${i}_${k}_html`];
    const items = get("items");
    articles.push(`<section>
      <h2>${get("title")}</h2>
      ${get("body") ? `<p>${get("body")}</p>` : ""}
      ${items ? `<ol>${items}</ol>` : ""}
      ${get("body2") ? `<p>${get("body2")}</p>` : ""}
    </section>`);
  }
  return `<article class="paper document">
  <h1>${a.title}</h1>
  <p>${a.intro}</p>
  ${articles.join("\n  ")}
  <p class="closing">${a.closing}</p>
  <p>${a.enacted_date}</p>
</article>`;
}

export function notFoundBody(t, locale) {
  const d = t.defaults;
  return `<article class="paper not-found">
  ${dateStamp(t.counter.window, t.counter.stamp_rejected, "404")}
  <h1>${esc(d.error_404_title)}</h1>
  <p>${esc(d.error_404_message)}</p>
  <a href="/${locale}" class="button">${esc(d.back_to_home)}</a>
</article>`;
}
