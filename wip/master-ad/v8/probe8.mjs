// node probe8.mjs <work folder> <out folder> <seconds,seconds,...> [box]     single frames as PNGs; "box" draws each device's marked box and screen
import { mkdirSync } from "node:fs";
const E = process.env.ENGINE || "/home/claude/deedmade-engine";
const { serve, browser } = await import(E + "/tools/outreach/serve.mjs");
const [work, out, list, box] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const srv = await serve({ "/": work }); const b = await browser([]);
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("response", (r) => r.status() >= 400 && console.log("HTTP", r.status(), r.url()));
await p.goto(srv.url + "/v8/master8.html"); await p.waitForFunction(() => window.READY, null, { timeout: 120000 });
for (const s of list.split(",")) { const r = await p.evaluate(async ([t, box]) => { await window.renderAt(t); document.querySelectorAll(".dbg").forEach((e) => e.remove());
    if (box) for (const d of window.BOXES) for (const [q, c] of [[[d.x, d.y, d.w, d.h], "#f0f"], [d.screen, "#ff0"]]) { const e = document.createElement("div"); e.className = "dbg"; e.style.cssText = `position:absolute;left:${q[0]}px;top:${q[1]}px;width:${q[2]}px;height:${q[3]}px;outline:2px solid ${c};z-index:9`; document.getElementById("f").appendChild(e); }
    return window.BOXES.map((d) => [d.name, Math.round(Math.min(d.x, d.y, 1080 - d.x - d.w, 1920 - d.y - d.h)), Math.round(d.sw)]); }, [+s, !!box]);
  await p.screenshot({ path: `${out}/s${s}.png` }); console.log(s, JSON.stringify(r)); }
await b.close(); await srv.close(); process.exit(0);
