// ファーストビューの絵。ふてくされた子が目をそらして届を差し出し、親が両手で受け取る。
// 座標は viewBox（640×500）。下端は食卓の縁で切れる。奥から PEOPLE → 届（文言は locales）→ HANDS の順に重ねる。
// 絵を差し替えるときは PEOPLE と HANDS だけを入れ替える。色と線は styles.css の .scene（CSP のため style 属性は使えない）
import { esc } from "./templates.mjs";

const PEOPLE = `<g class="child">
    <path class="top" d="M-12 512C-8 400 4 318 48 284C76 264 136 262 164 284C196 310 206 400 208 512Z"/>
    <path class="skin" d="M80 226V272C92 288 120 288 134 270V222Z"/>
    <path class="top" d="M40 290C50 262 70 254 82 258C92 282 122 282 136 254C156 256 168 270 174 292C140 322 74 322 40 290Z"/>
    <path class="thin" d="M86 312V352M124 312V346"/>
    <path class="skin" d="M40 120C28 144 28 160 22 174C18 184 24 188 30 190C30 218 46 246 82 246C130 246 168 216 172 162C176 104 138 74 100 76C70 78 50 96 40 120Z"/>
    <path class="hair" d="M36 138C24 112 36 82 56 68L48 46L78 56L92 30L110 52L142 38L146 64L176 70L170 94L192 112L180 134L188 164L170 176L166 202L148 208C142 196 146 184 148 172C134 160 128 144 128 126L110 142L100 118L82 140L70 118L54 140L50 122Z"/>
    <path class="skin" d="M140 164C152 150 170 158 168 176C166 192 150 200 140 190Z"/>
    <path d="M38 146L58 154M78 156L104 148"/>
    <path class="thin" d="M36 168H60M76 170H106"/>
    <path class="dot" d="M38 169H50A6 7 0 0 1 38 169ZM78 171H92A7 8 0 0 1 78 171Z"/>
    <path d="M46 220C54 208 68 206 80 214"/>
    <path class="blush" d="M100 190L94 202M112 190L106 202M124 190L118 202"/>
  </g>
  <g class="parent">
    <path class="top" d="M428 512C432 400 442 312 490 278C522 260 588 260 616 282C650 310 656 400 656 512Z"/>
    <path class="skin" d="M516 222V270C530 292 570 292 584 268V216Z"/>
    <path class="thin" d="M502 272C522 308 580 308 600 270"/>
    <path class="skin" d="M470 112C462 136 462 150 456 164C452 174 458 178 464 180C466 214 486 242 526 242C580 242 614 206 614 154C614 94 582 62 540 62C504 62 480 84 470 112Z"/>
    <path class="hair" d="M468 130C452 76 490 34 548 34C608 34 640 78 634 138C632 172 624 196 606 208C596 204 594 190 596 172C582 160 574 142 574 118C548 124 520 116 504 96C498 114 486 126 468 130Z"/>
    <path class="skin" d="M584 158C596 144 614 152 612 170C610 186 594 194 584 184Z"/>
    <path d="M474 144C480 136 490 134 498 138M524 138C534 132 546 134 554 142"/>
    <path class="thin" d="M474 166C480 174 490 174 496 168M524 168C532 178 544 178 552 170"/>
    <path d="M490 212C498 208 508 208 516 212"/>
  </g>`;

const HANDS = `<g class="child" transform="translate(-24 46)">
    <path class="top" d="M22 372C50 424 108 446 166 438L162 396C124 400 96 384 78 348"/>
    <path class="skin" d="M162 394C176 384 192 380 204 384L226 388C238 392 236 406 224 406L206 406C214 414 212 428 202 434C190 442 176 442 164 438Z"/>
  </g>
  <g class="parent">
    <path class="top" stroke="none" d="M484 312L506 302C524 324 532 352 532 388C532 418 512 428 492 420L468 406L478 362Z"/>
    <path d="M506 300C524 322 532 350 532 388C532 418 512 428 492 420L470 408"/>
    <path class="skin" transform="translate(-12 57)" d="M498 304C484 296 468 296 458 300L434 302C422 304 422 318 434 320L452 322C446 332 450 344 460 348C470 352 480 350 488 348Z"/>
    <path class="top" stroke="none" d="M592 356L630 400L636 508H498L502 464C540 466 572 452 584 424C592 402 594 380 592 356Z"/>
    <path d="M592 352C596 384 594 406 584 426C570 454 540 466 502 464L500 506"/>
    <path class="skin" transform="translate(8 38)" d="M494 424C480 414 464 412 452 416L428 418C416 422 418 436 430 436L448 438C442 448 446 460 456 466C468 472 482 472 492 470Z"/>
  </g>`;

export function scene(t) {
  const c = t.counter;
  const a = t.activemodel.attributes.records_form;
  const rows = [[a.fromdate, c.sample_period], [a.yourname, c.sample_parent], [a.getup, c.sample_getup]];
  return `<svg class="scene" viewBox="0 0 640 500" role="img" aria-label="${esc(c.scene_alt)}">
  ${PEOPLE}
  <g class="notice" transform="rotate(-3 320 320)">
    <rect x="184" y="176" width="272" height="300"/>
    <text x="320" y="226" class="notice-title">${esc(t.defaults.site)}</text>
    <text x="197" y="196" class="notice-sample">${esc(c.sample)}</text>
    ${rows.map(([label, value], i) => `<text x="202" y="${258 + i * 72}" class="notice-label">${esc(label)}</text><text x="202" y="${286 + i * 72}" class="notice-value">${esc(value)}</text><path d="M200 ${297 + i * 72}H440"/>`).join("\n    ")}
  </g>
  ${HANDS}
</svg>`;
}
