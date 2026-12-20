# ADR-002: Cloudflare Pages の静的サイトへ移行し、PDF をブラウザ内で生成する

## Status

Accepted（2026-12-20）

## Context

Rails + Docker 構成は、DB も認証も使わないアプリに対して運用の負担が大きく、無料で公開し続けられなかった。

## Decision

Rails 版を廃止し、Cloudflare Pages の静的サイトにする。PDF は pdf-lib でブラウザ内で生成する。

- フォントは文字コードごとに分割し、入力された文字に必要な分だけ読み込む
- Prawn の折り返し・縮小規則を移植し、Rails 版の描画命令を正解データとして照合する

## Consequences

- サーバー費用がなくなり、入力内容が外部に送信されなくなる
- JavaScript が無効の環境では PDF を作れない
- Rails 版のコードは Git の履歴（`066751c` など）から参照できる
