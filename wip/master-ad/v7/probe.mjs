// node probe.mjs <work folder> <out folder> <t1,t2,...>    single frames at the given seconds, for looking at
import { mkdirSync } from "node:fs";
const E = process.env.ENGINE || "/home/claude/deedmade-engine";
const { serve, browser } = await import(E + "/tools/outreach/serve.mjs");
const [work, out, ts] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const srv = await serve({ "/": work }), b = await browser([]);
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => m.type() === "error" && console.log("console", m.text().slice(0, 200)));
await p.goto(srv.url + "/v7/master7.html"); await p.waitForFunction(() => window.READY, null, { timeout: 60000 });
for (const t of ts.split(",").map(Number)) { await p.evaluate((t) => window.renderAt(t), t); await p.screenshot({ path: `${out}/t${t.toFixed(2).padStart(6, "0")}.jpg`, type: "jpeg", quality: 88 }); }
console.log("miss", JSON.stringify(await p.evaluate(() => window.MISS || [])));
await b.close(); await srv.close(); process.exit(0);
