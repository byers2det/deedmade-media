// node cover.mjs <video> <t> <out.jpg> : a blurred frame of the video, the headline on a dark card, the Deedmade™ pill
const { chromium } = await import("/home/claude/deedmade-engine/node_modules/playwright-core/index.mjs");
import { execFileSync } from "child_process"; import { writeFileSync } from "fs";
const [vid, t, out] = process.argv.slice(2); const A = "/dev/shm/nv/assets/";
execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", t, "-i", vid, "-frames:v", "1", "/dev/shm/nv/x/cov-f.jpg"]);
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:B;font-weight:800;src:url(file://${A}bricolage-grotesque-latin-800-normal.woff2)}
@font-face{font-family:B;font-weight:700;src:url(file://${A}bricolage-grotesque-latin-700-normal.woff2)}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;overflow:hidden;background:#070A14}
.bg{position:absolute;inset:-60px;background:url(file:///dev/shm/nv/x/cov-f.jpg) center/cover;filter:blur(22px) brightness(.5) saturate(1.15)}
.stamp{position:absolute;left:50%;top:470px;transform:translateX(-50%) rotate(-7deg);padding:16px 40px;border:12px solid #FF3B3B;border-radius:24px;color:#FF3B3B;font:800 120px/0.95 B;letter-spacing:3px;background:rgba(20,4,8,.55);white-space:nowrap}
.card{position:absolute;left:80px;right:80px;top:760px;padding:70px 50px;border-radius:44px;background:rgba(11,16,32,.93);border:2px solid rgba(255,255,255,.14);box-shadow:0 60px 140px rgba(0,0,0,.7);text-align:center;color:#fff;font:800 118px/1.02 B;letter-spacing:-.035em}
.card em{font-style:normal;color:#FF6A1A}.card small{display:block;margin-top:26px;font:700 46px/1.2 B;letter-spacing:0;color:#C9D2EA}
.pill{position:absolute;left:0;right:0;top:1380px;display:flex;justify-content:center}
.pill div{display:flex;align-items:center;gap:16px;padding:16px 34px 16px 22px;border-radius:999px;background:rgba(11,16,32,.85);border:1.5px solid rgba(255,255,255,.16);color:#fff;font:700 42px B}
.pill img{height:48px}
</style></head><body><div class="bg"></div><div class="stamp">RENT DUE</div><div class="card">Stop renting.<br><em>Own it.</em><small>Your whole platform, built free</small></div><div class="pill"><div><img src="file://${A}deedmade-mark.svg"><span>Deedmade™</span></div></div></body></html>`;
writeFileSync("/dev/shm/nv/x/cov.html", html);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--allow-file-access-from-files"] }); const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await pg.goto("file:///dev/shm/nv/x/cov.html"); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(200);
await pg.screenshot({ path: out, type: "jpeg", quality: 90 }); await b.close(); console.log("cover", out);
