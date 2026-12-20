# 反抗期届

フォーム入力から「反抗期届」の PDF とシェア用の画像を生成する Web アプリ。日本語 / English / 中文に対応。

https://hankouki.pages.dev

Cloudflare Pages だけで動く静的サイトで、サーバーも DB もない。PDF も画像もブラウザ内で作るため、入力内容は外部に送信されない。

## セットアップ

Node.js 22 以上と Python 3（フォント生成用）が必要。

```bash
git clone https://github.com/eityamo/hankouki.git
cd hankouki
npm ci
npm run fonts    # PDF 用フォントを .cache/ に生成（初回と、PDF の固定文言を変えたとき）
```

## コマンド

```bash
npm run dev      # ビルドして Cloudflare Pages のローカル環境で確認
npm run ogp      # OGP 画像を public/images/ に生成（届の見た目や見出しを変えたとき。手元の Chrome を使う）
npm run build    # dist/ に出力
npm test         # PDF の描画位置・字形・翻訳キーのテスト
npm run deploy   # ビルド・テスト後に本番へ公開（要 npx wrangler login）
```

公開 URL を変える場合は、ビルド時の環境変数 `SITE_URL` で指定する。

アクセス解析は Cloudflare Web Analytics。計測のスクリプトは Cloudflare Pages が配信時に入れるので、コードには含まれない（有効にする手順は `docs/marketing.md`）。

## ライセンス

フォントは SIL OFL 1.1（`licenses/`）。
