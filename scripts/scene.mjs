// ファーストビューの絵。「入るな」の札が下がったドアの隙間から、袖と手だけが出て届を差し出す。
// 座標は viewBox（幅 600、高さ 480）。奥から DOOR・ARM → 届（文言は locales）→ THUMB の順に重ね、親指が届の手前、ほかの指が裏に回ってつまむ形になる。
// 色と線は styles.css の .scene（CSP のため style 属性は使えない）
import { esc } from "./templates.mjs";

const DOOR = `<path d="M-20 424H660"/>
  <path class="frame" d="M6 424V20H262V424"/>
  <path class="gap" d="M24 424V40H244V424Z"/>
  <path class="door" d="M24 40L176 60V464L24 424Z"/>
  <path class="panel" d="M43 74L155 88V220L43 210ZM43 290L155 304V436L43 408Z"/>
  <circle class="knob" cx="159" cy="262" r="10"/>`;

const ARM = `<path class="sleeve" d="M179 310C196 306 212 308 226 312L222 380C208 384 194 384 179 382Z"/>
  <path class="skin" d="M225 318C240 304 258 301 276 304L300 310V388C274 396 244 392 222 376Z"/>
  <path class="thin" d="M250 352H276M246 370H276"/>`;

const THUMB = `<path class="skin" d="M236 324C248 312 260 315 271 321L285 327C299 333 296 350 282 349L262 346C254 345 246 347 240 344"/>
  <path class="thin" d="M285 335L282 342"/>`;

export function scene(t) {
  const c = t.counter;
  const title = t.defaults.site.split(" "); // 英語は 2 行にする
  return `<svg class="scene" viewBox="-8 0 600 480" role="img" aria-label="${esc(c.scene_alt)}">
  ${DOOR}
  <g class="door-sign" transform="rotate(-5 102 150)">
    <path class="thin" d="M102 96V122"/>
    <rect x="36" y="122" width="132" height="58"/>
    <text x="102" y="163">${esc(c.scene_sign)}</text>
  </g>
  ${ARM}
  <g class="notice" transform="translate(104 -76) rotate(3 320 371)">
    <rect x="162" y="168" width="294" height="342"/>
    ${title.map((line, i) => `<text x="309" y="${258 + (i - (title.length - 1) / 2) * 46}">${esc(line)}</text>`).join("")}
    <path d="M206 318H412M206 362H412M206 406H412M206 450H330"/>
  </g>
  ${THUMB}
</svg>`;
}
