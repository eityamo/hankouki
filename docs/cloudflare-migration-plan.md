# Cloudflare Pages 移行プラン

作成日: 2026-05-14

> **実装済み（2026-12-20）**: 実装は `site/`、使い方は `site/README.md` を参照。以下は当初の計画で、次の点は実装と異なる。
> - フォントは文字コードごとに分割して必要な分だけ読み込むため、常用漢字の制限はない
> - Prawn も pdf-lib も原点は左下なので、Y 座標の反転は不要（余白 36pt を足すだけ）
> - ハンコ未入力のときは何も描かないのではなく、拇印の画像を描く

## 概要

Rails + Docker 構成を廃止し、**Cloudflare Pages（純静的サイト）** へ全面移行する。
PDF 生成はブラウザ側（client-side）で完結させることで、サーバーレス・Workers 不要・完全無料を実現する。

---

## 移行後アーキテクチャ

```
Cloudflare Pages（静的ホスティング）
├── HTML（フォーム / 利用規約 / プライバシーポリシー）
├── Tailwind CSS（CDN または ビルド済み CSS）
├── JavaScript
│   ├── フォームバリデーション（Vanilla JS）
│   ├── PDF生成（pdf-lib）
│   └── i18n（JSON）
└── assets/
    ├── fonts/（サブセット済みフォント）
    └── images/
```

**Workers / Functions は一切不要。** ブラウザが PDF を生成してダウンロードさせる。

---

## 技術選定

| 役割 | 現在（Rails） | 移行後 | 理由 |
|------|--------------|--------|------|
| ホスティング | Docker / VPS | **Cloudflare Pages** | 無料・CDN・HTTPS 込み |
| PDF 生成 | Prawn（Ruby） | **pdf-lib（JavaScript）** | ブラウザで動く・日本語フォント対応 |
| スタイリング | Tailwind CSS（tailwindcss-rails） | **Tailwind CSS（CDN or CLI）** | そのまま利用可能 |
| i18n | Rails i18n（YAML） | **JSON + URL パラメータ** | シンプルな JS 実装 |
| フォームバリデーション | ActiveModel::Validations | **Vanilla JS** | 依存ゼロ |
| フォント | SourceHanSans .ttc（36MB × 3）/ YujiSyuku .ttf（8MB） | **サブセット済み .ttf** | ブラウザ転送量を削減 |

---

## 最大の課題：フォントサイズ

現状のフォントファイル合計は **116MB**。ブラウザに全量ダウンロードさせると UX が壊滅する。

### 対応策：フォントサブセット化

`pyftsubset`（Python fonttools）でオフライン処理し、必要な文字だけ含むフォントを生成する。

```
# 固定文字列専用（ラベル・フッターなど）
# 含まれる文字: PDF内の固定テキスト全文字
SourceHanSans-Heavy-subset.ttf  →  目標 100KB 以下

# 固定ラベル用
SourceHanSans-Bold-subset.ttf   →  目標 200KB 以下

# ユーザー入力用（ひらがな・カタカナ・常用漢字 2136 字）
SourceHanSans-Light-subset.ttf  →  目標 1〜2MB 以下

# 判子用（ユーザーの名前文字を含む → 全漢字は不可避）
YujiSyuku-subset.ttf            →  目標 1MB 以下（ひらがな・カタカナ・常用漢字）
```

> **注意**: ユーザーが常用外漢字を入力した場合、サブセットに文字がなければ PDF に表示されない。
> 許容できない場合は、入力をひらがな・カタカナ・常用漢字のみに制限するバリデーションを追加する。

### サブセット化コマンド例

```bash
pip install fonttools brotli

# ユーザー入力用（常用漢字 + ひらがな + カタカナ + 記号）
pyftsubset SourceHanSans-Light.ttc \
  --unicodes="U+0020-007E,U+3000-303F,U+3040-309F,U+30A0-30FF,U+4E00-9FFF" \
  --output-file=SourceHanSans-Light-subset.ttf \
  --flavor=truetype

# 固定文字列専用（文字を列挙）
pyftsubset SourceHanSans-Heavy.ttc \
  --text="反抗期届" \
  --output-file=SourceHanSans-Heavy-subset.ttf \
  --flavor=truetype
```

> TTC（コレクションフォント）は `--font-number=0` で最初のフォントを指定する必要がある場合がある。

---

## 移行ステップ

### Phase 1: フォントサブセット化（1〜2日）

- [ ] Python + fonttools 環境セットアップ
- [ ] `SourceHanSans-Heavy.ttc` → `SourceHanSans-Heavy-subset.ttf`（タイトル固定文字のみ）
- [ ] `SourceHanSans-Bold.ttc` → `SourceHanSans-Bold-subset.ttf`（ラベル固定文字のみ）
- [ ] `SourceHanSans-Light.ttc` → `SourceHanSans-Light-subset.ttf`（常用漢字 + かな）
- [ ] `YujiSyuku-Regular.ttf` → `YujiSyuku-subset.ttf`（常用漢字 + かな）
- [ ] 各フォントのファイルサイズを確認し目標以内に収める

### Phase 2: プロジェクト骨格作成（1日）

- [ ] 新リポジトリ または `cloudflare/` ブランチ作成
- [ ] Tailwind CSS CLI を devDependencies に追加（Node.js が必要になるが静的ビルドのみ）
- [ ] ディレクトリ構成を作成（後述）
- [ ] `wrangler.toml`（Cloudflare Pages 設定）を作成
- [ ] i18n JSON ファイル作成（既存 YAML から変換）

### Phase 3: HTML / UI 移行（2〜3日）

- [ ] `index.html`（フォーム）を ERB から HTML に移植
  - Turbo 不要。通常の `<form>` + `fetch` または submit ハンドラ
  - `data-locale` 属性で言語切替を実装
- [ ] `terms.html` 移植
- [ ] `privacy-policy.html` 移植
- [ ] エラーページ（404 / 500）を静的 HTML で作成
- [ ] ナビゲーション・フッター・OGP タグを HTML に移植

### Phase 4: フォームバリデーション JS（1〜2日）

既存 `RecordsForm` のバリデーションを JS に移植する。

```javascript
// バリデーションルール（RecordsForm から移植）
const rules = {
  myname:   { required: true, maxLength: 10 },
  stamp:    { maxLength: 4 },
  old:      { required: true, min: 1, max: 99, integer: true },
  fromdate: { required: true },
  todate:   { required: true },
  getup:    { required: true },
  cleanup:  { required: true },
  remark:   { maxLength: 131 },
};

// start_end_check: todate > fromdate
```

- [ ] バリデーション関数実装
- [ ] エラーメッセージを i18n JSON から取得
- [ ] フォーム送信ボタンのローディング状態（既存の `pdf_submitting` キー相当）

### Phase 5: PDF 生成 JS（3〜5日）※最大の工数

pdf-lib を使って `PostPdf` クラスの内容を JS に移植する。

```javascript
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

async function generatePdf(formData, locale) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4

  // フォント読み込み（キャッシュ推奨）
  const heavyFont  = await loadFont(pdfDoc, '/fonts/SourceHanSans-Heavy-subset.ttf');
  const boldFont   = await loadFont(pdfDoc, '/fonts/SourceHanSans-Bold-subset.ttf');
  const normalFont = await loadFont(pdfDoc, '/fonts/SourceHanSans-Light-subset.ttf');
  const stampFont  = await loadFont(pdfDoc, '/fonts/YujiSyuku-subset.ttf');

  // 座標は Prawn と上下反転（pdf-lib は左下原点、Y は上向き）
  drawTitle(page, heavyFont, i18n.t('defaults.site', locale));
  drawHeader(page, boldFont, formData, locale);
  drawContents(page, boldFont, normalFont, locale);
  drawForm(page, normalFont, formData, locale);
  drawStamp(page, stampFont, formData.stamp);
  drawFooter(page, boldFont, locale);

  return await pdfDoc.save();
}
```

**Prawn → pdf-lib 座標変換の注意点:**
- Prawn: 左上原点、Y 軸下向き（A4 = 595 × 842 pt）
- pdf-lib: 左下原点、Y 軸上向き
- 変換式: `pdfLibY = pageHeight - prawnY`（例: `TITLE_Y=700` → `pdfLibY = 842 - 700 = 142`）

**移植対象メソッド:**

| Prawn メソッド | pdf-lib 相当 |
|---------------|-------------|
| `text_box text, at: [x,y], width:, align:` | `page.drawText(text, {x, y, font, size, ...})` |
| `stroke_circle [x,y], r` | `page.drawEllipse({x, y, xScale: r, yScale: r, borderColor})` |
| `stroke_ellipse [x,y], r` | `page.drawEllipse(...)` |
| `stroke { rounded_rectangle ... }` | `page.drawRectangle({...borderWidth, ...})` |

- [ ] `drawTitle` 実装
- [ ] `drawHeader` 実装（日付フォーマット: ja=`YYYY年M月D日(曜)` / en=`Month D, YYYY` / zh=`YYYY年M月D日`）
- [ ] `drawContents` 実装（ラベル + 選択肢テキスト）
- [ ] `drawForm` 実装（ユーザー入力値の配置・選択丸印の描画）
- [ ] `drawStamp` 実装（1〜4文字の形状 + 5文字以上は指紋画像）
- [ ] `drawFooter` 実装

**判子（Stamp）描画の移植:**

```javascript
// vertical 関数（4文字の縦書き並び替え）
// Ruby: part[2]+part[0]+part[3]+part[1]
function verticalStamp(s) {
  return s[2] + s[0] + s[3] + s[1]; // [0,1,2,3] → [2,0,3,1]
}

function drawStamp(page, font, stampText) {
  const red = rgb(0.808, 0.2, 0.216); // #ce3337
  const len = stampText.length;
  const [sx, sy] = [330, 842 - 530]; // STAMP_AT 変換

  if (len === 0) return;
  if (len <= 4) { /* 円/楕円/角丸矩形 */ }
  else { /* 指紋画像を埋め込む */ }
}
```

### Phase 6: i18n 実装（1日）

```javascript
// config/locales/ja.yml → src/i18n/ja.json に変換
// URL: /?locale=en で言語切替（history.pushState）

const i18n = {
  t(key, locale = 'ja') {
    return translations[locale]?.[key] ?? key;
  }
};
```

- [ ] `ja.json` / `en.json` / `zh.json` 作成（既存 YAML から変換）
- [ ] 日付フォーマット関数の多言語対応
- [ ] 言語切替 UI の実装

### Phase 7: Cloudflare Pages デプロイ設定（0.5日）

```toml
# wrangler.toml
name = "hankouki-todoke"
pages_build_output_dir = "dist"

[build]
command = "npm run build"
```

- [ ] GitHub リポジトリと Cloudflare Pages を連携
- [ ] カスタムドメイン設定（任意）
- [ ] `_redirects` ファイルで言語ルーティング設定
- [ ] デプロイ確認・動作テスト

---

## 新ディレクトリ構成

```
hankouki-todoke-pages/          ← 新リポジトリ推奨（または別ブランチ）
├── src/
│   ├── index.html              ← フォーム（多言語対応）
│   ├── terms.html
│   ├── privacy-policy.html
│   ├── js/
│   │   ├── main.js             ← エントリーポイント
│   │   ├── pdf.js              ← PDF生成（pdf-lib）
│   │   ├── validate.js         ← バリデーション
│   │   └── i18n.js             ← 多言語
│   ├── i18n/
│   │   ├── ja.json
│   │   ├── en.json
│   │   └── zh.json
│   ├── css/
│   │   └── input.css           ← Tailwind エントリー
│   └── assets/
│       ├── fonts/              ← サブセット済みフォント
│       │   ├── SourceHanSans-Heavy-subset.ttf
│       │   ├── SourceHanSans-Bold-subset.ttf
│       │   ├── SourceHanSans-Light-subset.ttf
│       │   └── YujiSyuku-subset.ttf
│       └── images/
│           ├── fingerprint.jpg
│           ├── ogp.webp
│           └── ...
├── dist/                       ← ビルド出力（Cloudflare Pages が配信）
├── package.json
├── tailwind.config.js
├── wrangler.toml
└── _redirects                  ← Cloudflare Pages リダイレクト設定
```

---

## 工数見積もり

| Phase | 内容 | 工数 |
|-------|------|------|
| 1 | フォントサブセット化 | 1〜2 日 |
| 2 | プロジェクト骨格 | 1 日 |
| 3 | HTML / UI 移行 | 2〜3 日 |
| 4 | フォームバリデーション JS | 1〜2 日 |
| 5 | PDF 生成 JS | **3〜5 日** |
| 6 | i18n 実装 | 1 日 |
| 7 | デプロイ設定 | 0.5 日 |
| **合計** | | **約 10〜15 日** |

PDF 生成（Phase 5）が最大の工数。座標変換と Stamp 描画が特に注意が必要。

---

## 制約・リスク

### フォントの文字欠け
常用外漢字をユーザーが入力するとサブセット外のため PDF に表示されない。
→ 入力をひらがな・カタカナ・常用漢字に限定するか、警告を表示する。

### pdf-lib の text overflow 非対応
Prawn の `overflow: :shrink_to_fit` 相当機能が pdf-lib にはない。
→ 長いテキストは手動でフォントサイズを調整するか、折り返しロジックを実装する。

### 日付フォーマットの多言語対応
Prawn では `I18n.l(Date.current, format: :long)` で曜日を含む日本語表記。
→ JS の `Intl.DateTimeFormat` を利用して再現可能。

```javascript
new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric', month: 'long', day: 'numeric', weekday: 'short'
}).format(new Date()); // → "2026年5月14日(木)"
```

### Cloudflare Pages の制約
- 1 ファイル 25MB 以上はアップロード不可（サブセット後フォントは問題なし）
- 総アセット数 20,000 ファイル以内（問題なし）
- 月間リクエスト数 無制限（無料プラン）

---

## 廃止するもの

移行完了後、以下は不要になる：

- `Gemfile` / `Gemfile.lock`
- `Dockerfile` / `entrypoint.sh`
- `config/` 以下の Rails 設定全般
- `lib/pdf/`（Prawn コード）
- `app/forms/records_form.rb`
- `app/controllers/`
- `config/locales/*.yml`（JSON に置換）

---

## 参考リンク

- [pdf-lib ドキュメント](https://pdf-lib.js.org/)
- [Cloudflare Pages ドキュメント](https://developers.cloudflare.com/pages/)
- [fonttools / pyftsubset](https://fonttools.readthedocs.io/en/latest/subset.html)
- [Tailwind CSS CLI](https://tailwindcss.com/docs/installation)
