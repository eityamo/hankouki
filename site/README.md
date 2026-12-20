# 反抗期届け（静的サイト版）

Cloudflare Pages だけで動く版。サーバーも DB もなく、PDF はブラウザ内で作るため、入力内容は外部に送信されない。

## コマンド

```bash
npm ci
npm run fonts    # PDF 用フォントを .cache/ に生成（初回のみ。python3 が必要）
npm run build    # dist/ に出力
npm test         # Rails 版との描画位置の照合など
npm run dev      # Cloudflare Pages のローカル環境で確認
npm run deploy   # ビルド・テスト後に本番へ公開（要 npx wrangler login）
```

公開 URL は `SITE_URL`、Google アナリティクスを使う場合は `GA_TRACKING_ID` をビルド時の環境変数で指定する。

## 構成

- `scripts/templates.mjs` — ページの HTML（Rails の ERB を移植）
- `src/layout.js` — PDF の配置計算（Prawn の折り返し・縮小規則を再現）
- `src/pdf.js` — フォントの読み分けと PDF 出力
- `scripts/build-fonts.py` — フォントの分割。入力された文字に必要な分だけ読み込ませる
- `test/fixtures/rails-draw-ops.json` — Rails 版の描画命令。更新は `bin/rails runner site/scripts/dump-rails-fixtures.rb`

翻訳・画像・元フォントはリポジトリ直下の `config/locales`・`app/assets` を参照している。Rails 版を削除するときは先に `site/` へ移すこと。
フォントのライセンスは `licenses/`（SIL OFL 1.1）。
