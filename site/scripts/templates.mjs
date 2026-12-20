// Rails の ERB（app/views）を移植した静的ページのテンプレート
export const LOCALES = { ja: "JP", en: "EN", zh: "中" };
const OG_LOCALE = { ja: "ja_JP", en: "en_US", zh: "zh_CN" };
const KEYWORDS = "反抗期 PDF, 反抗期 反抗期届, 反抗期 ソフト, 反抗期 届け、反抗期, REBELLION NOTICE, LITTLE REBELLION, notification, a rebellion period, 叛乱通知";
const INPUT = "bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500";
const BUTTON = "inline-block bg-indigo-500 hover:bg-indigo-600 text-white font-semibold rounded-lg px-6 py-3 transition duration-100";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function header(t, locale, path) {
  const nav = ["en", "zh", "ja"].map((l) =>
    l === locale
      ? `<span class="text-indigo-600 text-sm md:text-lg font-bold border-b-2 border-indigo-500 pb-1" aria-current="true">${LOCALES[l]}</span>`
      : `<a href="/${l}${path}" hreflang="${l}" class="text-gray-500 hover:text-indigo-500 text-sm md:text-lg font-semibold transition duration-100">${LOCALES[l]}</a>`);
  return `<header class="flex justify-between items-center py-4 md:py-8">
  <a href="/${locale}" class="title inline-flex items-center text-black-800 text-2xl md:text-3xl font-bold gap-2.5 min-w-0 overflow-hidden">
    <img src="/images/children_crossing.png" alt="${esc(t.defaults.site)}" class="h-12 w-12 cursor-pointer mx-2 shrink-0">
    <span class="truncate">${esc(t.records.new.title)}</span>
  </a>
  <nav class="flex gap-3 md:gap-6">${nav.join("\n")}</nav>
</header>`;
}

function footer(t, locale, site) {
  const link = (href, label, ext) => `<li><a href="${href}" class="mr-4 hover:underline md:mr-6"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(label)}</a></li>`;
  const year = esc(t.defaults.footer).replace("%{year}", `<span data-year>${new Date().getFullYear()}</span>`);
  return `<footer class="p-4 bg-indigo-100 rounded-lg shadow md:flex md:items-center md:justify-between md:p-6 dark:bg-gray-800">
  <span class="text-sm text-gray-800 sm:text-center dark:text-gray-400 md:ml-4">${year}</span>
  <ul class="flex flex-wrap items-center gap-1 mt-3 text-sm text-gray-500 dark:text-gray-400 sm:mt-0">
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
    <meta name="theme-color" content="#6366f1">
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
    <div class="bg-white pb-6 sm:pb-8 lg:pb-12">
      <div class="max-w-screen-2xl px-4 md:px-8 mx-auto">
        ${header(t, locale, path)}
        ${body}
      </div>
    </div>
    ${footer(t, locale, site)}
  </body>
</html>
`;
}

export function formBody(t) {
  const n = t.records.new;
  const a = t.activemodel.attributes.records_form;
  const label = (k) => `<label for="${k}">${esc(a[k])}</label>`;
  const select = (k) => `<div class="w-full sm:w-48">
        ${label(k)}
        <select id="${k}" name="${k}" required class="text-center ${INPUT}">
          <option value="">${esc(n.select_placeholder)}</option>
          ${["necessary", "unnecessary", "consultation"].map((v) => `<option value="${v}">${esc(n[v])}</option>`).join("")}
        </select>
      </div>`;
  return `<section class="flex justify-center items-center flex-1 shrink-0 bg-gray-100 overflow-hidden shadow-lg rounded-lg relative py-12 md:py-12 xl:py-24">
  <picture>
    <source srcset="/images/top4.webp" type="image/webp">
    <img src="/images/top4.png" alt="${esc(n.hero_alt)}" class="w-full h-full object-cover object-center absolute inset-0">
  </picture>
  <div class="bg-indigo-500 mix-blend-multiply absolute inset-0"></div>
  <div class="sm:max-w-xl flex flex-col items-center relative p-4">
    <h1 class="title text-white text-5xl sm:text-5xl md:text-7xl font-bold text-center mt-8 md:mt-20 mb-8 md:mb-8">${esc(n.title)}</h1>
    <p class="text-white text-2xl md:text-4xl sm:text-2xl text-center mb-4 md:mb-16 mt-8 md:mt-20">${esc(n.subtitle)}</p>
    <p class="text-white text-lg md:text-xl sm:text-xl text-center mb-2 md:mb-8 mt-8 md:mt-12 opacity-75">${esc(n.arrow_down)}</p>
    <button type="button" class="scroll-down-dude text-center" id="scroll-down" aria-label="${esc(n.arrow_down)}"></button>
  </div>
</section>

<div class="bg-white py-6 sm:py-8 lg:py-12" id="form">
  <div class="max-w-screen-2xl px-4 md:px-8 mx-auto">
    <div class="mb-10 md:mb-8">
      <h2 class="text-gray-800 text-2xl lg:text-5xl font-bold text-center mb-4 md:mb-10">${esc(n.form_title)}</h2>
      <p class="max-w-screen-md text-gray-500 md:text-lg mx-auto">${esc(n.form_header1)}<br>${esc(n.form_header2)}<br>${esc(n.form_header3)}</p>
    </div>

    <form data-pdf-form class="max-w-screen-md grid sm:grid-cols-2 gap-4 mx-auto">
      <noscript><p class="text-red-700 font-bold">${esc(t.static.noscript)}</p></noscript>
      <div data-errors hidden class="sm:col-span-2 bg-red-50 border border-red-300 text-red-700 rounded-lg px-4 py-3 w-full" role="alert">
        <p class="font-bold text-sm mb-1"></p>
        <ul class="text-sm list-disc list-inside"></ul>
      </div>
      <div class="sm:col-span-2">
        ${label("myname")}
        <input type="text" id="myname" name="myname" placeholder="${esc(n.name_placeholder)}" maxlength="10" required class="${INPUT}">
      </div>
      <div class="w-full sm:w-48">
        ${label("stamp")}
        <input type="text" id="stamp" name="stamp" placeholder="${esc(n.stamp_placeholder)}" maxlength="4" class="${INPUT}">
      </div>
      <div class="w-full sm:w-48">
        ${label("old")}
        <input type="number" id="old" name="old" min="1" max="99" required class="${INPUT}">
      </div>
      <div class="sm:col-span-2 flex flex-col">
        ${label("fromdate")}
        <div class="flex flex-col sm:flex-row items-start sm:items-center">
          <input type="date" id="fromdate" name="fromdate" required class="text-center ${INPUT} md:w-auto">
          <span class="my-2 sm:my-0 sm:mx-4 text-gray-500">〜</span>
          <input type="date" id="todate" name="todate" aria-label="${esc(a.todate)}" required class="text-center ${INPUT} md:w-auto">
        </div>
      </div>
      <div class="sm:col-span-2">
        ${label("yourname")}
        <input type="text" id="yourname" name="yourname" placeholder="${esc(n.name_placeholder)}" maxlength="10" required class="${INPUT}">
      </div>
      ${select("getup")}
      ${select("cleanup")}
      <div class="sm:col-span-2">
        ${label("remark")}
        <textarea id="remark" name="remark" placeholder="${esc(n.remarks_placeholder)}" maxlength="130" class="${INPUT} duration-100"></textarea>
      </div>
      <div class="sm:col-span-2 flex justify-between items-center">
        <button type="submit" class="inline-block bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 focus-visible:ring ring-indigo-300 text-white text-sm md:text-base font-semibold text-center rounded-lg outline-none transition duration-100 px-8 py-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">${esc(n.pdf)}</button>
      </div>
      <div data-result hidden class="sm:col-span-2 bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-4 w-full" role="status">
        <p class="font-bold text-gray-800 mb-3">${esc(t.static.pdf_ready)}</p>
        <div class="flex flex-wrap gap-3">
          <a target="_blank" class="${BUTTON}">${esc(t.static.pdf_open)}</a>
          <a download="hankouki.pdf" class="inline-block border border-indigo-500 text-indigo-600 hover:bg-indigo-100 font-semibold rounded-lg px-6 py-3 transition duration-100">${esc(t.static.pdf_download)}</a>
        </div>
      </div>
    </form>
  </div>
</div>`;
}

// 利用規約・プライバシーポリシー。翻訳ファイル内の HTML（<br> や <li>）はそのまま出力する
export function articlesBody(a) {
  const articles = [];
  for (let i = 1; a[`article${i}_title`]; i++) {
    const get = (k) => a[`article${i}_${k}`] ?? a[`article${i}_${k}_html`];
    const items = get("items");
    articles.push(`<div class="mb-4">
      <div class="h5">${get("title")}</div>
      ${get("body") ?? ""}
      ${items ? `<div class="list-decimal mt-2">${items}</div>` : ""}
      ${get("body2") ?? ""}
    </div>`);
  }
  return `<div class="container mx-auto mt-6 md:mt-24">
  <section class="bg-white mx-2 my-4 p-4 md:m-10 md:p-10 rounded-lg">
    <h1 class="text-xl md:text-2xl font-bold text-center mb-5">${a.title}</h1>
    ${a.intro}
    ${articles.join("\n    ")}
    <p class="text-right">${a.closing}</p>
    <p>${a.enacted_date}</p>
  </section>
</div>`;
}

export function notFoundBody(t, locale) {
  const d = t.defaults;
  return `<div class="container mx-auto mt-6 md:mt-24">
  <section class="bg-white mx-2 my-4 p-4 md:m-10 md:p-10 rounded-lg text-center">
    <h1 class="text-6xl font-bold text-gray-300 mb-4">404</h1>
    <h2 class="text-2xl font-bold text-gray-800 mb-4">${esc(d.error_404_title)}</h2>
    <p class="text-gray-500 mb-8">${esc(d.error_404_message)}</p>
    <a href="/${locale}" class="${BUTTON}">${esc(d.back_to_home)}</a>
  </section>
</div>`;
}
