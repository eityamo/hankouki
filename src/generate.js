// フォーム送信時に初めて読み込まれる（PDF ライブラリを含むため大きい）
import { FONT_BASE, FINGERPRINT_URL, manifest, SITE_HOST, strings } from "virtual:site";
import { localDate } from "./dates.js";
import { drawImage, shapes } from "./image.js";
import { createPdf, FontBook, planImage } from "./pdf.js";

async function fetchOk(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res;
}
const fetchBytes = async (url) => new Uint8Array(await (await fetchOk(url)).arrayBuffer());

const fonts = new FontBook(manifest, (file) => fetchBytes(`${FONT_BASE}/${file}.ttf`));

export async function generate(input, locale) {
  const bytes = await createPdf({ input, strings, locale, today: localDate(), fonts, loadFingerprint: () => fetchBytes(FINGERPRINT_URL) });
  return new Blob([bytes], { type: "application/pdf" });
}

// シェア用の画像。mask は伏せる項目 { personal, remark }
export async function generateImage(input, locale, mask) {
  const list = shapes(await planImage({ input, strings, locale, today: localDate(), fonts, mask, host: SITE_HOST }), fonts);
  const fingerprint = list.some((s) => s.image) ? await createImageBitmap(await (await fetchOk(FINGERPRINT_URL)).blob()) : null;
  const canvas = document.createElement("canvas");
  drawImage(canvas, list, fingerprint);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("canvas.toBlob failed");
  // 大きな画像を縮めて見せると文字がかすれるので、プレビューは小さく描き直す
  const preview = document.createElement("canvas");
  drawImage(preview, list, fingerprint, 480);
  return { preview, blob };
}
