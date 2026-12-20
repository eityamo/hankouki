// ファーストビューの絵。照れて目をそらした子が、見ている人に向けて届を両手で差し出す。
// 座標は viewBox（640×500）。下端は食卓の縁で切れる。奥から CHILD → 届（文言は locales）→ HANDS の順に重ねる。
// 絵を差し替えるときは CHILD と HANDS だけを入れ替える（ARM と HAND は左右共通）。色と線は styles.css の .scene（CSP のため style 属性は使えない）
import { esc } from "./templates.mjs";

// 左側に描いたものを、右側にも反転して置く
const both = (shape) => `<g>${shape}</g><g transform="translate(640 0) scale(-1 1)">${shape}</g>`;
const ARM = `<path class="top" d="M200 284C160 300 114 372 102 412C94 442 114 456 146 446L142 408C138 410 136 407 139 400C150 376 168 356 188 342"/>`;
const CHILD = `<path class="top" d="M172 520C164 420 166 326 204 290C240 262 280 252 320 252C360 252 400 262 436 290C474 326 476 420 468 520Z"/>
  <g transform="translate(215 -26)">
    <path class="skin" d="M80 226V280H134V222Z"/>
    <path class="top" d="M34 296C44 266 66 256 80 260C92 280 122 280 136 256C158 258 172 272 180 298Z"/>
    <path class="skin" d="M40 120C28 144 28 160 22 174C18 184 24 188 30 190C30 218 46 246 82 246C130 246 168 216 172 162C176 104 138 74 100 76C70 78 50 96 40 120Z"/>
    <path class="blush" d="M30 192a13 8 0 1 0 26 0a13 8 0 1 0 -26 0M92 194a19 10 0 1 0 38 0a19 10 0 1 0 -38 0"/>
    <path class="blush-line" d="M40 187L36 197M50 187L46 197M105 187L100 200M115 187L110 200M125 187L120 200"/>
    <path class="hair" d="M36 138C24 112 36 82 56 68L48 46L78 56L92 30L110 52L142 38L146 64L176 70L170 94L192 112L180 134L188 164L170 176L166 202L148 208C142 196 146 184 148 172C134 160 128 144 128 126L110 142L100 118L82 140L70 118L54 140L50 122Z"/>
    <path class="skin" d="M140 164C152 150 170 158 168 176C166 192 150 200 140 190Z"/>
    <path class="thin" d="M36 156L54 149M80 149L104 157"/>
    <path class="thin" d="M36 168H58M78 169H104"/>
    <path class="dot" d="M36 169H49A6.5 9 0 0 1 36 169ZM77 170H92A7.5 10 0 0 1 77 170Z"/>
    <path class="thin" d="M48 218C53 210 59 210 63 216C67 222 73 222 78 214"/>
  </g>
  <path class="thin" d="M206 70C196 64 190 56 188 46M198 98C186 98 176 94 168 88"/>
  ${both(ARM)}`;

const HAND = `<path class="skin" transform="translate(51 96) scale(.8)" d="M114 390C128 380 142 376 154 380L178 384C190 388 188 402 176 402L158 402C166 410 164 424 154 430C142 438 128 438 118 434Z"/>`;
const HANDS = both(HAND);

export function scene(t) {
  const c = t.counter;
  const a = t.activemodel.attributes.records_form;
  const rows = [[a.fromdate, c.sample_period], [a.yourname, c.sample_parent], [a.getup, c.sample_getup]];
  return `<svg class="scene" viewBox="0 0 640 500" role="img" aria-label="${esc(c.scene_alt)}">
  ${CHILD}
  <g class="notice" transform="rotate(-2 320 380)">
    <rect x="184" y="236" width="272" height="290"/>
    <text x="320" y="283" class="notice-title">${esc(t.defaults.site)}</text>
    <text x="196" y="256" class="notice-sample">${esc(c.sample)}</text>
    ${rows.map(([label, value], i) => `<text x="202" y="${308 + i * 62}" class="notice-label">${esc(label)}</text><text x="202" y="${332 + i * 62}" class="notice-value">${esc(value)}</text><path d="M200 ${341 + i * 62}H440"/>`).join("\n    ")}
  </g>
  ${HANDS}
</svg>`;
}
