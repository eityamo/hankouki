// 届出用紙の配置計算。描画命令の配列を返す（PDF ライブラリには依存しない）。
// 座標は A4 用紙の左下が原点（単位 pt）。画面の届出用紙（src/styles.css の .paper）と見た目を揃える。
import { circleFor } from "./circles.js";

const LEFT = 72;
const FIELD = 180;
const RIGHT = 523;
const SEAL = { x: 500, y: 620 };
const REMARK = { top: 346, height: 132, maxRows: 24 };
const OPTIONS = ["necessary", "unnecessary", "consultation"];

const BREAK = " \\t\\u200B\\u00AD\\-";
const TOKENS = new RegExp(`[^${BREAK}]+\\u00AD|[^${BREAK}]+-+|[^${BREAK}]+|[ \\t\\u200B]+|-+[^${BREAK}]*|\\u00AD`, "gu");
const WORD_DIVISION = /[\t\v\r \u200B\u00AD-]/;

// 1 行分を取り出し [行, 残り] を返す
function takeLine(text, width, widthOf) {
  let line = "";
  let used = 0;
  text = text.trimStart();
  for (const token of text.match(TOKENS) ?? []) {
    const w = widthOf(token);
    if (used + w <= width) {
      line += token;
      used += w;
      continue;
    }
    // 単語の切れ目がまだない行だけ、文字単位で折り返す
    if (!WORD_DIVISION.test(line)) {
      for (const char of token) {
        const cw = widthOf(char);
        if (used + cw > width) break;
        line += char;
        used += cw;
      }
    }
    break;
  }
  return [line, text.slice(line.length)];
}

function wrap(text, width, widthOf) {
  const lines = [];
  for (const paragraph of text.trimEnd().split("\n")) {
    let rest = paragraph;
    do {
      const [line, next] = takeLine(rest, width, widthOf);
      lines.push(line.trimEnd());
      rest = next;
    } while (rest.trimStart() !== "");
  }
  return lines;
}

/**
 * @param input   フォームの値（日付は "YYYY-MM-DD"）
 * @param t       その言語の文言
 * @param today   届出日 "YYYY-MM-DD"
 * @param hand    記入欄ごとの書体 { myname, old, yourname, remark }
 * @param mask    黒塗りにする項目 { personal, remark }（シェア用の画像だけ。値は呼び出し側で取り除いておく）
 * @param measure (書体, 文字列) => 1pt あたりの幅
 */
export function layout({ input, t, today, formatDate, hand, mask = {}, measure }) {
  const ops = [];

  // 1 行の文字。max に収まらなければ縮める。y はベースライン
  function text(font, value, x, y, { size = 12, max = RIGHT - x, align = "left", color } = {}) {
    const string = String(value ?? "").trim();
    if (string === "") return;
    while (size > 5 && measure(font, string) * size > max) size -= 0.5;
    const width = measure(font, string) * size;
    const dx = { left: 0, center: -width / 2, right: -width }[align];
    ops.push({ op: "text", text: string, x: x + dx, y, size, font, ...(color && { color }) });
  }
  const rule = (x1, x2, y, color) => ops.push({ op: "line", x1, x2, y, ...(color && { color }) });
  const label = (value, y) => text("bold", value, LEFT, y, { max: FIELD - LEFT - 10 });
  const written = (font, value, x, y, opts) => text(font, value, x, y, { size: 16, color: "pencil", ...opts });

  // 黒塗り。元の文字数が分からないよう、長さは固定にする
  const bar = (x, y, w, h = 17) => ops.push({ op: "bar", x, y, w, h });

  const center = (LEFT + RIGHT) / 2;
  text("heavy", t.site, center, 742, { size: 26, max: RIGHT - LEFT, align: "center" });
  text("light", formatDate(today), RIGHT, 706, { max: 200, align: "right" });
  text("light", t.create_header, center, 672, { max: RIGHT - LEFT, align: "center" });

  // 名前・年齢・印
  label(t.myname, 614);
  rule(FIELD, 372, 608);
  written(hand.myname, input.myname, FIELD + 6, 614, { max: 180 });
  text("bold", t.old, 386, 614, { max: 26 });
  rule(415, 447, 608);
  written(hand.old, input.old, 431, 614, { max: 28, align: "center" });
  text("bold", t.age_unit, 451, 614, { max: 14 });
  if (mask.personal) {
    bar(FIELD + 6, 612, 96);
    bar(420, 612, 22);
    bar(FIELD + 6, 472, 96);
  }
  text("light", t.seal, SEAL.x, SEAL.y - 4.5, { max: 36, align: "center", color: "gray" });
  seal([...(input.stamp ?? "")].slice(0, 4));

  // 期間
  label(t.fromdate, 558);
  for (const [value, suffix, y] of [[input.fromdate, t.from, 558], [input.todate, t.to, 526]]) {
    rule(FIELD, 345, y - 6);
    written("hand", formatDate(value), FIELD + 6, y, { size: 15, max: 155 });
    text("bold", suffix, 354, y);
  }

  label(t.yourname, 474);
  rule(FIELD, RIGHT, 468);
  written(hand.yourname, input.yourname, FIELD + 6, 474);

  choices("getup", 424);
  choices("cleanup", 382);

  label(t.remark, 332);
  remark();

  text("light", t.create_footer1, LEFT, 170, { size: 11 });
  text("light", t.create_footer2, LEFT, 152, { size: 11 });
  return ops;

  // 「要 ・ 不要 ・ 都度相談」を並べ、選んだものを手書きの丸で囲む
  function choices(field, y) {
    label(t[field], y);
    let x = FIELD + 14;
    OPTIONS.forEach((key, i) => {
      const width = measure("light", t[key]) * 12;
      text("light", t[key], x, y);
      if (input[field] === key) ops.push({ op: "circle", d: circleFor(field, i), x: x - 11, y: y + 17, w: width + 22, h: 26, color: "pencil" });
      if (i < OPTIONS.length - 1) text("light", "・", x + width + 20, y, { align: "center" });
      x += width + 40;
    });
  }

  // 備考。行数が増えたら、罫線の間隔ごと小さくして欄に収める
  function remark() {
    const width = RIGHT - FIELD - 10;
    let rows = 6;
    let size = 14;
    let value = (input.remark ?? "").trimEnd();
    // 改行が多すぎて欄に入りきらないときは、改行を空白にして全文を載せる
    if (value.split("\n").length > REMARK.maxRows) value = value.replace(/\n+/g, " ");
    const lines = () => wrap(value, width, (s) => measure(hand.remark, s) * size);
    while (lines().length > rows && rows < REMARK.maxRows) {
      rows += 1;
      size = Math.max(5, (14 * 6) / rows);
    }
    const leading = REMARK.height / rows;
    for (let i = 1; i <= rows; i++) rule(FIELD, RIGHT, REMARK.top - leading * i, i < rows ? "gray" : undefined);
    if (mask.remark) [250, 290, 130].forEach((w, i) => bar(FIELD + 6, REMARK.top - leading * (i + 1) + 4, w, 14));
    lines().slice(0, rows).forEach((line, i) => written(hand.remark, line, FIELD + 6, REMARK.top - leading * (i + 1) + leading * 0.27, { size, max: width + 1 }));
  }

  // ハンコは文字数で形が変わる。未入力のときは拇印。1 文字ずつ枠の中央に置く
  function seal(chars) {
    const { x, y } = SEAL;
    const put = (char, dx, dy, size) => text("stamp", char, x + dx, y + dy - size * 0.38, { size, align: "center", max: size * 1.2, color: "red" });
    const column = (size) => chars.forEach((c, i) => put(c, 0, ((chars.length - 1) / 2 - i) * size, size));
    const ellipse = (rx, ry) => ops.push({ op: "ellipse", x, y, rx, ry, color: "red" });
    switch (chars.length) {
      case 0:
        ops.push({ op: "image", x: x - 14, y: y - 21, w: 28, h: 42 });
        break;
      case 1:
        ellipse(16, 16);
        column(21);
        break;
      case 2:
        ellipse(19, 19);
        column(16);
        break;
      case 3:
        ellipse(14.5, 24);
        column(13.5);
        break;
      default:
        // 右上から縦に読む
        ops.push({ op: "rrect", x: x - 19, y: y + 19, w: 38, h: 38, r: 4, color: "red" });
        chars.forEach((c, i) => put(c, i < 2 ? 8.5 : -8.5, i % 2 ? -8.5 : 8.5, 16));
    }
  }
}
