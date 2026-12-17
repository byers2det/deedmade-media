// Real screen recording of the Deedmade builder: what it's for, a feel, a name typed, looks tapped, phone and members app.
import { chromium } from "/home/claude/deedmade-engine/node_modules/playwright-core/index.mjs";
import { startStore } from "/home/claude/deedmade-engine/tools/store-dev.mjs";
import { localFonts } from "/home/claude/deedmade-engine/tools/shots-fonts.mjs";
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; const require_tmp = join(tmpdir(), "bld-");
const DIR = mkdtempSync(require_tmp);
const store = await startStore({ port: 9334, dir: DIR, quiet: true, env: { TURNSTILE_SECRET: "test", TURNSTILE_SITEKEY: "1x-test", TURNSTILE_FAKE: "1", GOOGLE_CLIENT_ID: "x.apps.googleusercontent.com" } });
const TS = `(function(){var cb=(document.currentScript.src.match(/onload=([^&]+)/)||[])[1];var w={};window.turnstile={render:function(el,o){w=o;setTimeout(function(){o.callback("pass")},0);return "w1"},reset:function(){}};if(cb)setTimeout(function(){window[cb]()},0)})();`;
const CUR = `addEventListener('DOMContentLoaded',()=>{const c=document.createElement('div');c.id='__cur';c.style.cssText='position:fixed;z-index:2147483647;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(20,20,30,.28);border:2.5px solid rgba(255,255,255,.95);box-shadow:0 2px 10px rgba(0,0,0,.35);pointer-events:none;transition:transform .12s';document.body.appendChild(c);addEventListener('mousemove',e=>{c.style.left=e.clientX+'px';c.style.top=e.clientY+'px'},true);addEventListener('mousedown',()=>c.style.transform='scale(.7)',true);addEventListener('mouseup',()=>c.style.transform='scale(1)',true)});`;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const ctx = await b.newContext({ viewport: { width: 1440, height: +(process.env.BUILD_H || 828) }, recordVideo: { dir: process.env.REC, size: { width: 1440, height: +(process.env.BUILD_H || 828) } } }); // v7: the laptop screen's own shape
await localFonts(ctx, process.env.FONT_CACHE).catch((e) => console.log("fonts", e.message));
await ctx.route(/tracker\.metricool|connect\.facebook|cloudflarestream|accounts\.google|members\.yourbrand/, (r) => r.abort());
await ctx.route(/challenges\.cloudflare\.com\/turnstile/, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: TS }));
await ctx.addInitScript(CUR);
const p = await ctx.newPage();
const T0 = Date.now(), mark = (m) => console.log(((Date.now() - T0) / 1000).toFixed(2), m);
await p.goto(store.url + "/build/"); await p.waitForFunction(() => typeof go === "function", null, { timeout: 20000 }); await p.waitForTimeout(1500);
const move = async (sel, steps = 18) => { const bx = await p.locator(sel).first().boundingBox(); await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2, { steps }); return bx; };
const tap = async (sel, wait = 900) => { await move(sel); await p.waitForTimeout(150); await p.mouse.down(); await p.mouse.up(); await p.locator(sel).first().click({ force: true }).catch(() => {}); await p.waitForTimeout(wait); };
await p.mouse.move(700, 450);
console.log(await p.evaluate(() => [...document.querySelectorAll(".kchip")].map((e) => e.dataset.fkind + "|" + e.innerText).join(" ; ")));
mark("start");
const kind = await p.evaluate(() => { const k = [...document.querySelectorAll(".kchip")].find((e) => /trainer|fitness/i.test(e.innerText)); return k && k.dataset.fkind; });
await tap(`.kchip[data-fkind="${kind}"]`, 700); mark("kind");
const feel = await p.evaluate(() => document.querySelector(".feel").dataset.feel);
await p.evaluate((f) => document.querySelector(`.feel[data-feel="${f}"]`).scrollIntoView({ block: "center" }), feel); await p.waitForTimeout(300);
await tap(`.feel[data-feel="${feel}"]`, 1800); mark("feel");
await p.waitForFunction(() => step === "spark", null, { timeout: 15000 });
await tap('#pane [data-k="brand.name"]', 300);
await p.keyboard.type("Ironwood Strength", { delay: 95 }); await p.waitForTimeout(1500); mark("named");
const looks = await p.evaluate(() => [...document.querySelectorAll(".rail-i")].map((e) => e.dataset.design).filter(Boolean));
console.log(looks.join(","));
for (const lk of looks.slice(1, 5)) { await tap(`.rail-i[data-design="${lk}"]`, 1500); mark("look " + lk); }
await tap(`.rail-i[data-design="${looks[0]}"]`, 1600); mark("back");
const ph = await p.evaluate(() => { const e = [...document.querySelectorAll("button,a")].find((x) => x.offsetParent && /^\s*Phone\s*$/.test(x.innerText)); if (e) { e.setAttribute("data-film", "ph"); return 1; } return 0; });
if (ph) { await tap('[data-film="ph"]', 2200); mark("phone"); }
const ma = await p.evaluate(() => { const e = [...document.querySelectorAll("button,a")].find((x) => x.offsetParent && /^\s*Members app\s*$/.test(x.innerText)); if (e) { e.setAttribute("data-film", "ma"); return 1; } return 0; });
if (ma) { await tap('[data-film="ma"]', 2500); mark("members"); }
const cp = await p.evaluate(() => { const e = [...document.querySelectorAll("button,a")].find((x) => x.offsetParent && /^\s*Computer\s*$/.test(x.innerText)); if (e) { e.setAttribute("data-film", "cp"); return 1; } return 0; });
if (cp) { await tap('[data-film="cp"]', 2500); mark("computer"); }
const v = p.video(); await ctx.close(); console.log("video", await v.path()); await b.close(); process.exit(0);
