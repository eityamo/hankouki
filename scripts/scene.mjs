// ファーストビューの絵。「入るな」の札が下がったドアの隙間から、袖と手だけが出て届を差し出す。床には手つかずの夕食。
// 座標は viewBox（640×500）。奥から DOOR・ARM → 届（文言は locales）→ THUMB・DINNER の順に重ね、親指が届の手前、ほかの指が裏に回ってつまむ形になる。
// 色と線は styles.css の .scene（CSP のため style 属性は使えない）。右上は受付番号の札（HTML）のために空けておく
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

const DINNER = `<path class="tray" d="M424 462H622L606 486H440Z"/>
  <path class="skin" d="M540 432H604C602 452 592 461 572 461S542 452 540 432Z"/>
  <path class="skin" d="M543 432C551 410 593 410 601 432Z"/>
  <path class="soup" d="M446 438H512C508 455 498 461 479 461S450 455 446 438Z"/>`;

export function scene(t) {
  const c = t.counter;
  const a = t.activemodel.attributes.records_form;
  const rows = [[a.fromdate, c.sample_period], [a.yourname, c.sample_parent], [a.getup, c.sample_getup]];
  return `<svg class="scene" viewBox="0 0 640 500" role="img" aria-label="${esc(c.scene_alt)}">
  ${DOOR}
  <g class="door-sign" transform="rotate(-5 102 150)">
    <path class="thin" d="M102 96V122"/>
    <rect x="36" y="122" width="132" height="58"/>
    <text x="102" y="163">${esc(c.scene_sign)}</text>
  </g>
  ${ARM}
  <g class="notice-zoom"><g class="notice" transform="translate(104 -76) rotate(3 320 371)">
    <rect x="162" y="236" width="294" height="270"/>
    <text x="320" y="283" class="notice-title">${esc(t.defaults.site)}</text>
    <text x="176" y="256" class="notice-sample">${esc(c.sample)}</text>
    ${rows.map(([label, value], i) => `<text x="202" y="${308 + i * 62}" class="notice-label">${esc(label)}</text><text x="202" y="${332 + i * 62}" class="notice-value">${esc(value)}</text><path d="M200 ${341 + i * 62}H440"/>`).join("\n    ")}
  </g></g>
  ${THUMB}
  ${DINNER}
</svg>`;
}
