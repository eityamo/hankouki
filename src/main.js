import { messages } from "virtual:messages";
import { formatDate, localDate } from "./dates.js";

// 画面用の書体を有効にする（media="print" で読み込み、最初の描画を待たせない）
document.querySelector("link[data-fonts]").media = "all";

const root = document.documentElement;
const locale = root.lang;

// 旧 URL の ?locale=xx に対応する
const wanted = new URLSearchParams(location.search).get("locale");
if (wanted in messages && wanted !== locale) {
  const page = location.pathname.replace(/^\/(ja|en|zh)(?=\/|$)/, "").replace(/\/$/, "");
  location.replace(`/${wanted}${page}`);
}

for (const el of document.querySelectorAll("[data-year]")) el.textContent = new Date().getFullYear();

// 見出しの比較用。?headline=b で主見出しと副見出しを入れ替える（案が決まったら消す）
const headline = document.querySelector(".counter h1");
if (headline && new URLSearchParams(location.search).get("headline") === "b") {
  const sub = document.querySelector(".subheadline");
  [headline.innerHTML, sub.innerHTML] = [sub.innerHTML, headline.innerHTML];
}

const form = document.querySelector("form[data-pdf-form]");
if (form) setupForm(form);

function setupForm(form) {
  const t = messages[locale];
  const button = form.querySelector("button[type=submit]");
  const errors = form.querySelector("[data-errors]");
  const result = form.querySelector("[data-result]");
  const load = () => import("./generate.js");
  let url;
  const share = setupShare(form.querySelector("[data-share]"), t, load);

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
  form.addEventListener("input", (event) => {
    if (result.contains(event.target)) return;
    result.hidden = true;
    share.clear();
  });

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
    share.clear();
    if (invalid.length > 0) return;

    button.disabled = true;
    button.textContent = t.pdf_submitting;
    try {
      const blob = await (await load()).generate(input, locale);
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      for (const a of result.querySelectorAll("[data-pdf-link]")) a.href = url;
      result.querySelector("[data-stamp-date]").textContent = localDate().replaceAll("-", ".");
      result.hidden = false;
      share.show(input);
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

// 届の画像を作って見せ、シェア・保存できるようにする。画像もブラウザの中だけで作る
function setupShare(root, t, load) {
  const $ = (name) => root.querySelector(`[data-share-${name}]`);
  const [personal, remark, warning, preview, error, send, save, post] = ["personal", "remark", "warning", "preview", "error", "send", "save", "post"].map($);
  let input;
  let file;
  let url;
  let run = 0;

  // 前の画像を渡せないようにする。作成中の画像も、run が変わるので使われない
  function reset() {
    run += 1;
    file = null;
    send.disabled = true;
    save.removeAttribute("href");
    if (url) URL.revokeObjectURL(url);
    url = null;
    error.hidden = true;
  }

  function clear() {
    reset();
    input = null;
    preview.replaceChildren();
  }

  async function render() {
    reset();
    const current = run;
    const mask = { personal: personal.checked, remark: remark.checked };
    warning.hidden = mask.personal && (mask.remark || input.remark.trim() === "");
    root.setAttribute("aria-busy", "true");
    try {
      const { preview: canvas, blob } = await (await load()).generateImage(input, locale, mask);
      if (current !== run) return;
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", t.share_preview);
      preview.replaceChildren(canvas);
      file = new File([blob], "hankouki.png", { type: "image/png" });
      url = URL.createObjectURL(file);
      save.href = url;
      send.disabled = false;
      // スマホは共有メニューへ画像ごと渡す。それ以外は画像の保存と X の投稿画面にする
      const native = matchMedia("(pointer: coarse)").matches && Boolean(navigator.canShare?.({ files: [file] }));
      send.hidden = !native;
      post.hidden = native;
    } catch (e) {
      if (current !== run) return;
      console.error(e);
      preview.replaceChildren();
      error.hidden = false;
    } finally {
      if (current === run) root.removeAttribute("aria-busy");
    }
  }

  personal.addEventListener("change", render);
  remark.addEventListener("change", render);
  send.addEventListener("click", async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file], text: `${t.share_text}\n${root.dataset.url}` });
    } catch (e) {
      // 利用者が閉じただけのときは何もしない
      if (e.name !== "AbortError") post.hidden = false;
    }
  });

  return {
    clear,
    // 届け出るたびに、伏せる設定へ戻す
    show(filed) {
      input = filed;
      personal.checked = true;
      remark.checked = filed.remark.trim() !== "";
      remark.closest("label").hidden = !remark.checked;
      render();
    },
  };
}
