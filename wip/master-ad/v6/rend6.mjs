// node rend6.mjs <work folder> <out folder> <from frame> <to frame> [query]   frames [from, to) at 30 fps, as JPEGs
// The work folder holds k3/ (master6.html, data.json, plan5.json, node_modules/three), assets/, takes6/ (and takes/, clips/, gen/).
import { mkdirSync, existsSync } from "node:fs";
const E = process.env.ENGINE || "/home/claude/deedmade-engine";
const { serve, browser } = await import(E + "/tools/outreach/serve.mjs");
const [work, out, a, z, query = ""] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const srv = await serve({ "/": work });
const b = await browser(["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]);
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto(srv.url + "/k3/master6.html" + (query ? "?" + query : "")); await p.waitForFunction(() => window.READY, null, { timeout: 120000 }); await p.evaluate(() => document.fonts.ready);
const t0 = Date.now();
for (let f = +a; f < +z; f++) { const path = `${out}/f${String(f).padStart(5, "0")}.jpg`; if (existsSync(path) && !process.env.REDO) continue; await p.evaluate((t) => window.renderAt(t), f / 30); await p.screenshot({ path, type: "jpeg", quality: 96 }); }
console.log("done", out, a, z, Math.round((Date.now() - t0) / 1000) + "s"); await b.close(); await srv.close(); process.exit(0);
