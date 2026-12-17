// v9: the real builder filmed again as clean pictures. v8 used Playwright's own video, which is heavily compressed (soft
// text). This takes the browser's screencast frames (JPEG, quality 95) with their times; the whole session runs SLOW times
// slower (waits, cursor, typing and the page's own animations) so enough frames arrive, and is sped back up to 30 fps after.
// Twice the pixels was tried (device scale 2, screenshots one after another): the builder page crashed every time, and the
// screencast only gives 1440 wide, so this stays 1440x892: about one recording pixel per pixel of the 4K film's laptop screen.
// BUILD_H=892 SLOW=4 OUT=<frames folder> node builder-film9.mjs    -> OUT/r%06d.jpg, OUT/times.json, marks on stdout (in film seconds)
import { chromium } from "/home/claude/deedmade-engine/node_modules/playwright-core/index.mjs";
import { startStore } from "/home/claude/deedmade-engine/tools/store-dev.mjs";
import { localFonts } from "/home/claude/deedmade-engine/tools/shots-fonts.mjs";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
const SLOW = +(process.env.SLOW || 3), H = +(process.env.BUILD_H || 892), OUT = process.env.OUT; mkdirSync(OUT, { recursive: true });
const DIR = mkdtempSync(join(tmpdir(), "bld-"));
const store = await startStore({ port: 9334, dir: DIR, quiet: true, env: { TURNSTILE_SECRET: "test", TURNSTILE_SITEKEY: "1x-test", TURNSTILE_FAKE: "1", GOOGLE_CLIENT_ID: "x.apps.googleusercontent.com" } });
const TS = `(function(){var cb=(document.currentScript.src.match(/onload=([^&]+)/)||[])[1];var w={};window.turnstile={render:function(el,o){w=o;setTimeout(function(){o.callback("pass")},0);return "w1"},reset:function(){}};if(cb)setTimeout(function(){window[cb]()},0)})();`;
const CUR = `addEventListener('DOMContentLoaded',()=>{if(window.top!==window)return;const c=document.createElement('div');c.id='__cur';c.style.cssText='position:fixed;z-index:2147483647;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(20,20,30,.28);border:2.5px solid rgba(255,255,255,.95);box-shadow:0 2px 10px rgba(0,0,0,.35);pointer-events:none;transition:transform .12s';document.body.appendChild(c);addEventListener('mousemove',e=>{c.style.left=e.clientX+'px';c.style.top=e.clientY+'px'},true);addEventListener('mousedown',()=>c.style.transform='scale(.7)',true);addEventListener('mouseup',()=>c.style.transform='scale(1)',true)});`;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const ctx = await b.newContext({ viewport: { width: 1440, height: H }, });
await localFonts(ctx, process.env.FONT_CACHE).catch((e) => console.log("fonts", e.message));
await ctx.route(/tracker\.metricool|connect\.facebook|cloudflarestream|accounts\.google|members\.yourbrand/, (r) => r.abort());
await ctx.route(/challenges\.cloudflare\.com\/turnstile/, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: TS }));
await ctx.addInitScript(CUR);
const p = await ctx.newPage();
await p.goto(store.url + "/build/"); await p.waitForFunction(() => typeof go === "function", null, { timeout: 20000 }); await p.waitForTimeout(1500);
const cdp = await ctx.newCDPSession(p);
await cdp.send("Animation.enable"); await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 / SLOW });
const times = []; let n = 0, T0 = 0;
cdp.on("Page.screencastFrame", (f) => { cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); const t = Date.now(); if (!T0) T0 = t; times.push(+((t - T0) / 1000 / SLOW).toFixed(4)); writeFileSync(`${OUT}/r${String(n++).padStart(6, "0")}.jpg`, Buffer.from(f.data, "base64")); });
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, everyNthFrame: 1 }); T0 = Date.now();
const mark = (m) => console.log(((Date.now() - T0) / 1000 / SLOW).toFixed(2), m);
const W = (ms) => p.waitForTimeout(ms * SLOW);
const move = async (sel, steps = 18) => { const bx = await p.locator(sel).first().boundingBox(); const x0 = move.x ?? 700, y0 = move.y ?? 450, x1 = bx.x + bx.width / 2, y1 = bx.y + bx.height / 2, N = steps * SLOW * 3;
  for (let i = 1; i <= N; i++) { await p.mouse.move(x0 + (x1 - x0) * i / N, y0 + (y1 - y0) * i / N); await p.waitForTimeout(5); } move.x = x1; move.y = y1; return bx; };
const tap = async (sel, wait = 900) => { await move(sel); await W(150); await p.mouse.down(); await p.mouse.up(); await p.locator(sel).first().click({ force: true }).catch(() => {}); await W(wait); };
await p.mouse.move(700, 450);
mark("start");
const kind = await p.evaluate(() => { const k = [...document.querySelectorAll(".kchip")].find((e) => /trainer|fitness/i.test(e.innerText)); return k && k.dataset.fkind; });
await tap(`.kchip[data-fkind="${kind}"]`, 700); mark("kind");
const feel = await p.evaluate(() => document.querySelector(".feel").dataset.feel);
await p.evaluate((f) => document.querySelector(`.feel[data-feel="${f}"]`).scrollIntoView({ block: "center" }), feel); await W(300);
await tap(`.feel[data-feel="${feel}"]`, 1800); mark("feel");
await p.waitForFunction(() => step === "spark", null, { timeout: 60000 });
await tap('#pane [data-k="brand.name"]', 300); mark("typing");
await p.keyboard.type("Ironwood Strength", { delay: 95 * SLOW }); await W(1500); mark("named");
const looks = await p.evaluate(() => [...document.querySelectorAll(".rail-i")].map((e) => e.dataset.design).filter(Boolean));
console.log(looks.join(","));
for (const lk of looks.slice(1, 5)) { await tap(`.rail-i[data-design="${lk}"]`, 1500); mark("look " + lk); }
await tap(`.rail-i[data-design="${looks[0]}"]`, 1600); mark("back");
for (const [re, id, w] of [["Phone", "ph", 2200], ["Members app", "ma", 2500], ["Computer", "cp", 2500]]) {
  const ok = await p.evaluate(([re, id]) => { const e = [...document.querySelectorAll("button,a")].find((x) => x.offsetParent && new RegExp("^\\s*" + re + "\\s*$").test(x.innerText)); if (e) { e.setAttribute("data-film", id); return 1; } return 0; }, [re, id]);
  if (ok) { await tap(`[data-film="${id}"]`, w); mark(id); } }
await cdp.send("Page.stopScreencast"); writeFileSync(`${OUT}/times.json`, JSON.stringify(times));
console.log("frames", n, "film seconds", times[times.length - 1], "fps of film", (n / times[times.length - 1]).toFixed(1)); await b.close(); process.exit(0);
