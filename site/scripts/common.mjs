import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

export const SITE = fileURLToPath(new URL("..", import.meta.url));
export const ROOT = fileURLToPath(new URL("../..", import.meta.url));
export const FONTS = `${SITE}.cache/fonts`;

// Rails と同じ翻訳ファイルを読む
export function loadLocale(locale) {
  const merge = (a, b) => {
    for (const [k, v] of Object.entries(b)) a[k] = v && typeof v === "object" ? merge(a[k] ?? {}, v) : v;
    return a;
  };
  return ["", "views/", "activerecord/"].reduce((acc, dir) => merge(acc, parse(readFileSync(`${ROOT}config/locales/${dir}${locale}.yml`, "utf8"))[locale]), {});
}

// PDF に印字する固定文言
export function pdfStrings(t) {
  const { necessary, unnecessary, consultation, create_header, from, to, create_footer1, create_footer2, age, seal } = t.records.new;
  const { myname, fromdate, yourname, getup, cleanup, remark } = t.activemodel.attributes.records_form;
  return { site: t.defaults.site, necessary, unnecessary, consultation, create_header, from, to, create_footer1, create_footer2, age, seal, myname, fromdate, yourname, getup, cleanup, remark };
}

// 画面側の JS が使う文言
export function uiMessages(t, locale) {
  const a = t.activemodel.attributes.records_form;
  return {
    myname: a.myname, yourname: a.yourname, pdf: t.records.new.pdf, pdf_submitting: t.records.new.pdf_submitting,
    pdf_error: t.defaults.pdf_error, error_title: t.defaults.error_title, blank: t.static.blank, unsupported_chars: t.static.unsupported_chars,
    end_before_start: a.todate + (locale === "en" ? " " : "") + t.errors.messages.end_before_start,
  };
}
