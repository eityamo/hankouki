// 届出用紙を画像にするための図形。PDF と同じ描画命令を、文字も含めてパスに変換する。
// 画面（canvas）と OGP 画像（scripts/ogp.mjs の SVG）で共用する。
import { circlePath, roundRectPath } from "./circles.js";

const COLORS = { red: "#ce3337", pencil: "#3b4148", gray: "#b3bdb8" };
const BLACK = "#000";

// A4 用紙のうち画像にする範囲（pt）。スマホで切り抜かれにくい 3:4 にする
export const FRAME = { width: 595.28, height: 793.7, top: 828 };
export const IMAGE = { width: 1200, height: 1600 };

// 左上を原点とした { d, m: 変換行列, fill | stroke, lineWidth } の配列にする。拇印だけは { image: true, x, y, w, h }
export function shapes(ops, fonts) {
  const out = [];
  for (const o of ops) {
    const color = COLORS[o.color] ?? BLACK;
    const y = FRAME.top - o.y;
    const at = [1, 0, 0, 1, o.x, y];
    if (o.op === "text") {
      let x = o.x;
      for (const char of o.text) {
        const { font } = fonts.fontFor(o.font, char);
        const glyph = font.glyphForCodePoint(char.codePointAt(0));
        const s = o.size / font.unitsPerEm;
        const d = glyph.path.toSVG();
        if (d) out.push({ d, m: [s, 0, 0, -s, x, y], fill: color });
        x += glyph.advanceWidth * s;
      }
    } else if (o.op === "line") {
      out.push({ d: `M${o.x1},${y} H${o.x2}`, m: [1, 0, 0, 1, 0, 0], stroke: color, lineWidth: o.color ? 0.5 : 0.9 });
    } else if (o.op === "circle") {
      out.push({ d: circlePath(o.d, o.w, o.h), m: at, stroke: color, lineWidth: 1.2 });
    } else if (o.op === "ellipse") {
      out.push({ d: `M${-o.rx},0 A${o.rx},${o.ry} 0 1 1 ${o.rx},0 A${o.rx},${o.ry} 0 1 1 ${-o.rx},0 Z`, m: at, stroke: color, lineWidth: 1 });
    } else if (o.op === "rrect") {
      out.push({ d: roundRectPath(o), m: at, stroke: color, lineWidth: 1 });
    } else if (o.op === "bar") {
      out.push({ d: `M0,0 H${o.w} V${-o.h} H0 Z`, m: at, fill: color });
    } else if (o.op === "image") {
      out.push({ image: true, x: o.x, y: y - o.h, w: o.w, h: o.h });
    }
  }
  return out;
}

export function drawImage(canvas, list, fingerprint, width = IMAGE.width) {
  canvas.width = width;
  canvas.height = (width * IMAGE.height) / IMAGE.width;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const scale = canvas.width / FRAME.width;
  for (const s of list) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (s.image) {
      ctx.drawImage(fingerprint, s.x, s.y, s.w, s.h);
      continue;
    }
    ctx.transform(...s.m);
    const path = new Path2D(s.d);
    if (s.fill) {
      ctx.fillStyle = s.fill;
      ctx.fill(path);
    } else {
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = s.lineWidth;
      ctx.stroke(path);
    }
  }
}
