// Rails 版 (lib/pdf/notification_pdf/post_pdf.rb) と同じ位置に描くための配置計算。
// Prawn の text_box の折り返し・縮小規則を再現し、描画命令の配列を返す（PDF ライブラリには依存しない）。
const MARGIN = 36;
const WIDTH = 595.28 - MARGIN * 2;
const STAMP_AT = [330, 530];
const OPTION_X = { necessary: 217, unnecessary: 294, consultation: 380 };
const OPTION_LABEL = { necessary: [190, 54], unnecessary: [260, 68], consultation: [345, 69] };

const BREAK = " \\t\\u200B\\u00AD\\-";
const TOKENS = new RegExp(`[^${BREAK}]+\\u00AD|[^${BREAK}]+-+|[^${BREAK}]+|[ \\t\\u200B]+|-+[^${BREAK}]*|\\u00AD`, "gu");
const WORD_DIVISION = /[\t\v\r \u200B\u00AD-]/;
const lstrip = (s) => s.replace(/^[\0\t\n\v\f\r ]+/, "");
const rstrip = (s) => s.replace(/[\0\t\n\v\f\r ]+$/, "");

// 1 行分を取り出し [行, 残り] を返す
function takeLine(text, width, widthOf) {
  let line = "";
  let used = 0;
  text = lstrip(text);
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

function wrap(text, { w, h, size }, metrics, measure) {
  const widthOf = (s) => measure(s) * size;
  const ascent = (metrics.ascender / 1000) * size;
  const descent = (-metrics.descender / 1000) * size;
  const lineHeight = ((metrics.ascender - metrics.descender + metrics.lineGap) / 1000) * size;
  const lines = [];
  let baseline = 0;
  const paragraphs = text.split("\n");
  if (paragraphs.at(-1) === "") paragraphs.pop();
  for (const paragraph of paragraphs) {
    let rest = paragraph;
    do {
      const [line, next] = takeLine(rest, w, widthOf);
      const needed = Math.abs(baseline) + (baseline === 0 ? ascent + descent : descent + lineHeight);
      // 1 文字も入らない幅なら打ち切る（無限ループ防止）
      if (needed > h + 0.0001 || (line === "" && next !== "")) return { lines, complete: false };
      baseline = baseline === 0 ? -ascent : baseline - lineHeight;
      const visible = rstrip(line);
      lines.push({ text: visible, dy: baseline, width: widthOf(visible) });
      rest = next;
    } while (lstrip(rest) !== "");
  }
  return { lines, complete: true };
}

// 4 文字のハンコは右上から縦に読めるよう並べ替える（山田太郎 → 太山 / 郎田）
export function arrangeStamp(stamp) {
  const c = [...stamp];
  return c.length === 4 ? c[2] + c[0] + c[3] + c[1] : stamp;
}

/**
 * @param input   フォームの値（日付は "YYYY-MM-DD"）
 * @param t       その言語の文言
 * @param today   届出日 "YYYY-MM-DD"
 * @param metrics { light, bold, heavy, stamp } の ascender / descender / lineGap（1000 分率）
 * @param measure (書体, 文字列) => 1pt あたりの幅
 */
export function layout({ input, t, today, formatDate, metrics, measure }) {
  const ops = [];

  // origin は本文領域の左下からの位置、red はハンコの中身
  function text(font, value, x, y, opts = {}) {
    const { w = WIDTH - x, h = y, align = "left", shrink = false, origin = [0, 0], red = false, stampFont = false } = opts;
    let { size = 12 } = opts;
    const string = String(value ?? "");
    if (string === "") return;
    const m = (s) => measure(font, s);
    let result = wrap(string, { w, h, size }, metrics[font], m);
    while (shrink && !result.complete && size > 5) {
      size = Math.max(size - 0.5, 5);
      result = wrap(string, { w, h, size }, metrics[font], m);
    }
    for (const line of result.lines) {
      if (line.text === "") continue;
      const dx = align === "center" ? w / 2 - line.width / 2 : 0;
      ops.push({ op: "text", text: line.text, x: MARGIN + origin[0] + x + dx, y: MARGIN + origin[1] + y + line.dy, size, font, ...(red && { red }) });
    }
  }
  const ellipse = (x, y, rx, ry, red) => ops.push({ op: "ellipse", x: MARGIN + x, y: MARGIN + y, rx, ry, ...(red && { red }) });

  // タイトル・日付・宣言文
  text("heavy", t.site, 0, 700, { w: WIDTH, align: "center", size: 40, shrink: true });
  text("bold", formatDate(today), 350, 640);
  text("bold", t.create_header, 75, 620, { w: WIDTH - 150, shrink: true });

  // 項目名
  const label = (value, y) => text("bold", value, 70, y, { w: 120, shrink: true });
  label(t.myname, 550);
  text("bold", t.seal, 350, 550, { w: 40 });
  text("bold", "(      )" + t.age, 385, 550, { w: 100 });
  label(t.fromdate, 490);
  text("bold", t.from, 350, 490, { w: 60 });
  text("bold", t.to, 350, 460, { w: 60 });
  label(t.yourname, 400);
  label(t.getup, 320);
  label(t.cleanup, 270);
  label(t.remark, 160);
  for (const y of [320, 270]) {
    for (const [key, [x, w]] of Object.entries(OPTION_LABEL)) text("light", t[key], x, y, { w, align: "center", shrink: true });
  }

  // 入力値
  text("light", input.myname, 0, 550, { align: "center" });
  text("light", input.old, 391, 550);
  text("light", formatDate(input.fromdate), 200, 490);
  text("light", formatDate(input.todate), 200, 460);
  text("light", input.yourname, 0, 400, { align: "center" });
  if (OPTION_X[input.getup]) ellipse(OPTION_X[input.getup], 313, 10, 10);
  if (OPTION_X[input.cleanup]) ellipse(OPTION_X[input.cleanup], 263, 10, 10);
  text("light", input.remark, 0, 100, { w: 312, origin: [115, 48] });

  stamp(arrangeStamp(input.stamp ?? ""));

  text("bold", t.create_footer1, 70, 70, { size: 10, w: WIDTH - 140, shrink: true });
  text("bold", t.create_footer2, 70, 60, { size: 10, w: WIDTH - 140, shrink: true });
  return ops;

  // 文字数で形が変わる。未入力のときは拇印
  function stamp(value) {
    const [sx, sy] = STAMP_AT;
    const inside = (x, y, left, bottom, w, size) => text("stamp", value, x, y, { origin: [sx + left, sy + bottom], w, size, shrink: true, red: true });
    switch ([...value].length) {
      case 0:
        ops.push({ op: "image", x: MARGIN + sx + 10, y: MARGIN + sy + 30, w: 20, h: 30, red: true });
        break;
      case 1:
        ellipse(sx + 16, sy + 16, 13, 13, true);
        inside(4, 23, 3, 3, 22, 18);
        break;
      case 2:
        ellipse(sx + 16, sy + 16, 16, 16, true);
        inside(0, 32, 8, 0, 16, 16);
        break;
      case 3:
        ellipse(sx + 12, sy + 14, 12, 20, true);
        inside(0, 37, 6, -5, 12, 12);
        break;
      default:
        ops.push({ op: "rrect", x: MARGIN + sx + 2, y: MARGIN + sy + 45, w: 30, h: 30, r: 3, red: true });
        inside(1, 37, 4, 5, 29, 13);
    }
  }
}
