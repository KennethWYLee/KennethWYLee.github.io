// 產生放到 Cloudflare Pages 的個人網站：node tools/build-cloudflare.mjs → dist/
// 上傳：npx wrangler pages deploy dist --project-name kennethwylee --branch master
// 只放公開網頁。課程影片的播放頁和學生名單不屬於這個 repo。
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), out = join(root, "dist"), NEW = "https://kennethwylee.pages.dev/", OLD = "https://kennethwylee.github.io/";
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const f of readdirSync(root)) if (["assets", "css", "images", "js", "ml", "videos", "THIRD_PARTY_NOTICES.md"].includes(f) || f.endsWith(".html")) cpSync(join(root, f), join(out, f), { recursive: true });
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
for (const p of walk(out).filter(p => p.endsWith(".html"))) {
  let s = readFileSync(p, "utf8");
  s = s.replace(/href="\/(?!\/)/g, `href="${OLD}`);                                  // 其他課程仍在 GitHub Pages
  s = s.replaceAll(`"${OLD}"`, `"${NEW}"`).replaceAll(`${OLD}images/`, `${NEW}images/`); // 首頁自己的網址
  writeFileSync(p, s);
}
writeFileSync(join(out, "404.html"), `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>找不到網頁</title><body style="font-family:system-ui,'Microsoft JhengHei',sans-serif;max-width:640px;margin:0 auto;padding:28px 24px;color:#1d2939"><h1>找不到這個網頁</h1><p><a href="/" style="color:#215b67">回到 Wen-Yi Kenneth Lee 首頁</a></p>`);
console.log(walk(out).length, "個檔案", (walk(out).reduce((a, p) => a + statSync(p).size, 0) / 1e6).toFixed(1), "MB，最大", (Math.max(...walk(out).map(p => statSync(p).size)) / 1e6).toFixed(1), "MB");
