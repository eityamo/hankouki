import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const FONTS = `${ROOT}.cache/fonts`;

// cloudflareinsights.com の 2 つは Cloudflare Web Analytics 用（計測のスクリプトは、管理画面で有効にすると配信時に入る）。
// スクリプトの URL には版の番号が付くことがあるので、パスは指定しない
export const CSP = [
  "default-src 'self'", "script-src 'self' https://static.cloudflareinsights.com", "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com", "img-src 'self'", "connect-src 'self' https://cloudflareinsights.com",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join("; ");

// locales/ の翻訳ファイルを 1 つにまとめて読む
export function loadLocale(locale) {
  const merge = (a, b) => {
    for (const [k, v] of Object.entries(b)) a[k] = v && typeof v === "object" ? merge(a[k] ?? {}, v) : v;
    return a;
  };
  return ["", "views/", "attributes/"].reduce((acc, dir) => merge(acc, parse(readFileSync(`${ROOT}locales/${dir}${locale}.yml`, "utf8"))[locale]), {});
}

// PDF に印字する固定文言
export function pdfStrings(t) {
  const { necessary, unnecessary, consultation, create_header, from, to, create_footer1, create_footer2, seal } = t.records.new;
  const { myname, old, fromdate, yourname, getup, cleanup, remark } = t.activemodel.attributes.records_form;
  return { site: t.defaults.site, necessary, unnecessary, consultation, create_header, from, to, create_footer1, create_footer2, seal, age_unit: t.counter.age_unit, old, myname, fromdate, yourname, getup, cleanup, remark };
}

// 画面側の JS が使う文言
export function uiMessages(t, locale) {
  const a = t.activemodel.attributes.records_form;
  return {
    myname: a.myname, yourname: a.yourname, pdf: t.records.new.pdf, pdf_submitting: t.records.new.pdf_submitting,
    pdf_error: t.defaults.pdf_error, error_title: t.defaults.error_title, blank: t.static.blank, unsupported_chars: t.static.unsupported_chars,
    share_text: t.share.text, share_preview: t.share.preview,
    end_before_start: a.todate + (locale === "en" ? " " : "") + t.errors.messages.end_before_start,
  };
}
