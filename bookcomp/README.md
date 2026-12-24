# BookComp 紹介ページ（LP）

公開URL: https://showcase.p1st.app/bookcomp/

- `index.html`: 紹介ページ（このフォルダで直接編集する）
- `app/`: アプリのビルド結果。**直接編集しない**（`Players1st/book-comp` でビルドしてコピーする。手順はそちらの README）

## ローカル確認

リポジトリ直下で実行し、http://localhost:8000/bookcomp/?utm_source=test を開く。

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

## デプロイ

`main` にマージすると GitHub Pages で公開される。

## アプリへの導線と計測（GA4: G-FXY9TPFVZN）

- `.js-open-app` を付けたリンクは `app/` へ移動し、`utm_*`・`gclid`・`fbclid` を引き継ぐ
- クリックで `open_app`（`link_location`: `hero` / `pricing` / `bottom`）を送る
- `scroll_75` は `../js/lp-events.js` が送る
- アプリ側（`app/`）も同じ GA4 プロパティに送る。イベントには `lp=bookcomp_app` が付く。一覧は `Players1st/book-comp` の README
