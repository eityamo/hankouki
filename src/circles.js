// 手書きの丸（100×50 の枠に描いたパス）。選択肢ごとに少し形を変える。画面と PDF で共用する
export const CIRCLES = [
  "M62 5C34 1 6 9 5 26c-1 15 24 21 48 20 26-1 44-9 43-23C95 9 70 3 44 7",
  "M40 6C16 8 3 18 6 30c4 13 30 17 52 15 24-2 39-11 37-24C93 8 64 2 34 8",
  "M70 7C44 0 8 6 4 24c-3 15 22 23 50 22 25-1 43-10 42-22-1-13-22-20-46-18",
];
// 選択肢 i 番目（0〜2）に使う形。部屋掃除は朝起こすかと形をずらす
export const circleFor = (field, i) => CIRCLES[(i + (field === "cleanup" ? 1 : 0)) % 3];

// 100×50 の枠のパスを、縦横別々の倍率で w×h に合わせる（数値は x, y の順に並ぶ）
export function circlePath(d, w, h) {
  let i = 0;
  return d.replace(/-?\d+/g, (n) => ` ${(n * (i++ % 2 ? h / 50 : w / 100)).toFixed(2)}`);
}

// 4 文字のハンコの枠（角の丸い四角）
export const roundRectPath = ({ w, h, r }) =>
  `M${r},0 H${w - r} A${r},${r} 0 0 1 ${w},${r} V${h - r} A${r},${r} 0 0 1 ${w - r},${h} H${r} A${r},${r} 0 0 1 0,${h - r} V${r} A${r},${r} 0 0 1 ${r},0 Z`;
