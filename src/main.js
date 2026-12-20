import { messages } from "virtual:messages";
import { formatDate, localDate } from "./dates.js";

const root = document.documentElement;
const locale = root.lang;

// 旧 URL の ?locale=xx に対応する
const wanted = new URLSearchParams(location.search).get("locale");
if (wanted in messages && wanted !== locale) {
  const page = location.pathname.replace(/^\/(ja|en|zh)(?=\/|$)/, "").replace(/\/$/, "");
  location.replace(`/${wanted}${page}`);
}

if (root.dataset.ga) {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", root.dataset.ga);
}

for (const el of document.querySelectorAll("[data-year]")) el.textContent = new Date().getFullYear();

const form = document.querySelector("form[data-pdf-form]");
if (form) setupForm(form);

function setupForm(form) {
  const t = messages[locale];
  const button = form.querySelector("button[type=submit]");
  const errors = form.querySelector("[data-errors]");
  const result = form.querySelector("[data-result]");
  const load = () => import("./generate.js");
  let url;

  form.fromdate.value ||= localDate();
  form.todate.value ||= localDate(1);
  form.querySelector("[data-today]").textContent = formatDate(localDate(), locale);

  // 印鑑名に合わせて、PDF と同じ形のハンコをその場で押して見せる
  const seal = form.querySelector("[data-seal]");
  function showSeal() {
    const chars = [...form.stamp.value.trim()].slice(0, 4);
    if (seal.lastElementChild.textContent === chars.join("")) return;
    seal.lastElementChild.textContent = chars.join("");
    seal.dataset.length = chars.length;
    seal.classList.remove("pressed");
    void seal.offsetWidth; // アニメーションを最初からやり直す
    seal.classList.add("pressed");
  }
  form.stamp.addEventListener("input", showSeal);
  showSeal();
  // 届出後に書き直したら、前の PDF は渡さない
  form.addEventListener("input", () => { result.hidden = true; });

  // 入力を始めたら PDF ライブラリを先読みする（失敗しても送信時に再試行される）
  form.addEventListener("focusin", () => load().catch(() => {}), { once: true });

  function showErrors(list) {
    errors.hidden = list.length === 0;
    errors.querySelector("p").textContent = t.error_title.replace("%{count}", list.length);
    errors.querySelector("ul").replaceChildren(...list.map((m) => Object.assign(document.createElement("li"), { textContent: m })));
    if (list.length > 0) errors.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function validate(input) {
    const list = ["myname", "yourname"].filter((k) => input[k].trim() === "").map((k) => t.blank.replace("%{field}", t[k]));
    if (input.fromdate >= input.todate) list.push(t.end_before_start);
    return list;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    const input = Object.fromEntries(new FormData(form));
    const invalid = validate(input);
    showErrors(invalid);
    result.hidden = true;
    if (invalid.length > 0) return;

    button.disabled = true;
    button.textContent = t.pdf_submitting;
    try {
      const blob = await (await load()).generate(input, locale);
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      for (const a of result.querySelectorAll("a")) a.href = url;
      result.querySelector("[data-stamp-date]").textContent = localDate().replaceAll("-", ".");
      result.hidden = false;
      result.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (e) {
      if (!e.chars) console.error(e);
      showErrors([e.chars ? t.unsupported_chars.replace("%{chars}", e.chars.join(" ")) : t.pdf_error]);
    } finally {
      button.disabled = false;
      button.textContent = t.pdf;
    }
  });
}
