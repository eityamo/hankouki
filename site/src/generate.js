// フォーム送信時に初めて読み込まれる（PDF ライブラリを含むため大きい）
import { FONT_BASE, FINGERPRINT_URL, manifest, strings } from "virtual:site";
import { localDate } from "./dates.js";
import { createPdf, FontBook } from "./pdf.js";

async function fetchBytes(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

const fonts = new FontBook(manifest, (file) => fetchBytes(`${FONT_BASE}/${file}.ttf`));

export async function generate(input, locale) {
  const bytes = await createPdf({ input, strings, locale, today: localDate(), fonts, loadFingerprint: () => fetchBytes(FINGERPRINT_URL) });
  return new Blob([bytes], { type: "application/pdf" });
}
