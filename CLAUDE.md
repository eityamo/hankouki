# CLAUDE.md

## プロジェクト概要

反抗期届け — フォーム入力から PDF（反抗期届け）を生成する静的サイト。多言語対応（ja / en / zh）。
Cloudflare Pages で公開（https://hankouki.pages.dev）。サーバー・DB・認証なし。PDF はブラウザ内で生成する。

## 技術スタック

- Node.js（ビルドのみ）/ esbuild / Tailwind CSS 4
- PDF 生成: pdf-lib + @pdf-lib/fontkit
- フォント分割: Python 3 + fonttools（`npm run fonts` が専用の仮想環境に入れる）
- デプロイ: Cloudflare Pages（wrangler）

## 開発コマンド

```bash
npm ci
npm run fonts    # PDF 用フォントを .cache/ に生成（初回と、PDF の固定文言を変えたとき）
npm run ogp      # OGP 画像（public/images/ogp-{ja,en,zh}.png）を手元の Chrome で生成
npm run dev      # ローカル確認
npm run build    # dist/ に出力
npm test         # node:test
npm run deploy   # ビルド・テスト後に本番へ公開
```

## ディレクトリ構成

```
scripts/
  build.mjs         # dist/ を生成（HTML・JS・CSS・_headers・_redirects）
  templates.mjs     # ページの HTML
  scene.mjs         # ドアの絵（ファーストビューと OGP で共用。色は styles.css の .scene）
  ogp.mjs           # OGP 画像を生成
  build-fonts.py    # フォントを文字コードごとに分割
src/
  main.js           # フォームの動作
  generate.js       # 送信時に読み込む PDF 生成の入口
  layout.js         # PDF の配置計算（ハンコを含む）
  image.js          # PDF と同じ描画命令を画像用の図形に変換（届のシェア画像用）
  pdf.js            # フォントの読み分けと PDF 出力
locales/            # 翻訳（{lang}.yml / views/ / attributes/）
public/             # そのまま配信するファイル
fonts/              # 分割前の元フォント
test/fixtures/draw-ops.json  # PDF の描画命令の記録（レイアウトの照合用）
docs/               # 仕様書・ADR・TODO
```

## 注意事項

- PDF の届出用紙（`layout.js`）は、画面の用紙（`styles.css` の `.paper`）と見た目を揃える。描画位置はテストで記録と照合している。意図的に変えたら `UPDATE_FIXTURES=1 npm test` で記録し直す
- 座標は PDF の左下が原点
- 位置のテストだけでは字形の欠けに気付けない。PDF を変えたら画像にして目視も行う
- `build-fonts.py` の `glyf.padding = 4` は消さない（pdf-lib のサブセット化で文字が消える）
- シェア画像で伏せる項目は、描画前に値ごと取り除く（`planImage`）。個人情報の入力欄を増やしたら、伏せる対象にも加える
- 外部との通信（解析・フォント・配信元など）を変えたら、プライバシーポリシー（3 言語）も合わせる
- CSP でインラインスクリプトは禁止。JS は `src/` に書く

## コーディング規約

- コミットメッセージ・コメントは日本語 OK
- インデントはスペース 2 つ（Python は 4 つ）

## 境界線

### 常に実行
- `npm run build` と `npm test` を通すこと
- 3 言語（ja/en/zh）の翻訳キーを揃えること（日本語を先に書く）

### 要確認（人間の承認を得てから実行）
- npm パッケージの追加・削除
- URL の変更、`npm run deploy`、Cloudflare の設定変更

### 禁止
- `.env`、シークレットのコミット（公開リポジトリ）
- `package-lock.json` の手動編集
- 既存 URL を壊す変更

## 関連ドキュメント

- `docs/AI_DEVELOPMENT_WORKFLOW.md` — AI 駆動開発ワークフロー
- `docs/specs/` — 機能仕様書（TEMPLATE.md あり）
- `docs/decisions/` — ADR

リモート: `origin` → GitHub (`eityamo/hankouki`)
