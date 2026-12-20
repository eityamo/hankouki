// 静的ページのテンプレート
export const LOCALES = { ja: "JP", en: "EN", zh: "中" };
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
  <a href="/${locale}" class="logo"><img src="/images/children_crossing.png" alt="" width="44" height="44">${esc(t.records.new.title)}</a>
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
    ${link(site.twitterUrl, t.defaults.twitter, true)}
    ${link(site.facebookUrl, t.defaults.facebook, true)}
  </ul>
</footer>`;
}

export function page({ t, locale, path, title, body, site, assets, noindex, canonical = `/${locale}${path}` }) {
  const d = t.defaults;
  const url = site.url + canonical;
  const image = `${site.url}/images/ogp.png`;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "WebApplication", name: d.site, description: d.description, url: site.url,
    applicationCategory: "EntertainmentApplication", operatingSystem: "All",
    offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" }, inLanguage: Object.keys(LOCALES),
  };
  const alternates = noindex ? "" : Object.keys(LOCALES).map((l) => `<link rel="alternate" hreflang="${l}" href="${site.url}/${l}${path}">`).join("\n    ");
  return `<!DOCTYPE html>
<html lang="${locale}"${site.ga ? ` data-ga="${esc(site.ga)}"` : ""}>
  <head>
    <meta charset="UTF-8">
    <title>${esc(title)}</title>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="theme-color" content="#d6e6dc">
    <meta name="description" content="${esc(d.description)}">
    <meta name="keywords" content="${esc(KEYWORDS)}">
    ${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
    ${alternates}
    <link rel="icon" href="/images/children_crossing.png">
    <link rel="apple-touch-icon" sizes="180x180" href="/images/children_crossing.png">
    <link rel="manifest" href="/manifest.json">
    <meta property="og:site_name" content="${esc(d.site)}">
    <meta property="og:title" content="${esc(d.title)}">
    <meta property="og:description" content="${esc(d.description)}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${image}">
    <meta property="og:locale" content="${OG_LOCALE[locale]}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:site" content="${esc(site.twitterHandle)}">
    <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>
    <link rel="stylesheet" href="${assets.css}">
    <script type="module" src="${assets.js}"></script>
    ${site.ga ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(site.ga)}"></script>` : ""}
  </head>
  <body>
    ${header(t, locale, path)}
    <main>${body}</main>
    ${footer(t, locale, site)}
  </body>
</html>
`;
}

// 手書きの丸。選択肢ごとに少し形を変える
const CIRCLES = [
  "M62 5C34 1 6 9 5 26c-1 15 24 21 48 20 26-1 44-9 43-23C95 9 70 3 44 7",
  "M40 6C16 8 3 18 6 30c4 13 30 17 52 15 24-2 39-11 37-24C93 8 64 2 34 8",
  "M70 7C44 0 8 6 4 24c-3 15 22 23 50 22 25-1 43-10 42-22-1-13-22-20-46-18",
];

export function formBody(t, assets) {
  const n = t.records.new;
  const c = t.counter;
  const a = t.activemodel.attributes.records_form;
  const label = (k) => `<label class="item" for="${k}">${esc(a[k])}</label>`;
  const choices = (k) => `<fieldset class="row">
      <legend class="item">${esc(a[k])}</legend>
      <div class="choices">
        ${["necessary", "unnecessary", "consultation"].map((v, i) => `<label class="choice"><input type="radio" name="${k}" value="${v}" required><span>${esc(n[v])}</span><svg viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="${CIRCLES[(i + (k === "cleanup" ? 1 : 0)) % 3]}"/></svg></label>`).join("\n        ")}
      </div>
    </fieldset>`;
  const note = (s) => `<li>${esc(s.replace(/^※\s*/, ""))}</li>`;
  return `<section class="counter">
  <div class="sign">
    <span class="sign-number">3</span>
    <p><strong>${esc(c.window)}</strong><span>${esc(c.window_task)}</span></p>
  </div>
  <div class="counter-body">
    <div>
      <h1>${phrases(c.headline)}</h1>
      <p class="lead">${esc(c.lead)}</p>
      <a class="button" href="#form">${esc(c.cta)}</a>
    </div>
    <dl class="ticket">
      <div><dt>${esc(c.ticket)}</dt><dd class="ticket-number">014</dd></div>
      <div><dt>${esc(c.waiting)}</dt><dd>${esc(c.waiting_count)}</dd></div>
    </dl>
  </div>
</section>

<section class="desk" id="form">
  <form data-pdf-form class="paper">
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
        <div class="seal-box" aria-hidden="true">${esc(n.seal)}<div class="seal" data-seal data-length="0"><img src="${assets.fingerprint}" alt=""><span></span></div></div>
      </div>
    </div>
    <div class="row">
      ${label("fromdate")}
      <div class="period">
        <span><input type="date" id="fromdate" name="fromdate" required> ${esc(n.from)}</span>
        <span><input type="date" id="todate" name="todate" aria-label="${esc(a.todate)}" required> ${esc(n.to)}</span>
      </div>
    </div>
    <div class="row">
      ${label("yourname")}
      <input type="text" id="yourname" name="yourname" placeholder="${esc(n.name_placeholder)}" maxlength="10" autocomplete="off" required>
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

    <div data-result hidden class="receipt" role="status">
      ${dateStamp(c.window, c.stamp_accepted)}
      <div>
        <p class="receipt-title">${esc(c.accepted_title)}</p>
        <p>${esc(c.accepted_body)}</p>
        <p class="receipt-actions"><a class="button" target="_blank">${esc(t.static.pdf_open)}</a><a class="button button-plain" download="hankouki.pdf">${esc(t.static.pdf_download)}</a></p>
      </div>
    </div>
  </form>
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
