# Wen-Yi Kenneth Lee

個人網站已搬到 **https://kennethwylee.pages.dev/**。

- `index.html`、`404.html`：舊網址 `kennethwylee.github.io` 只顯示「網站已經搬家」和新網址的連結。
- `_new-site/`：新網站的原始檔。底線開頭的資料夾，GitHub Pages 不會發布，所以這裡不要加 `.nojekyll`。
  更新新網站：在 `_new-site/` 執行 `node tools/build-cloudflare.mjs`，再執行 `npx wrangler pages deploy dist --project-name kennethwylee --branch master`。
