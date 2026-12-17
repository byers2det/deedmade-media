// node playcheck.mjs <work folder> <out.json>     for every device shot: the fit (the recording's four corners against the screen's
// four corners, measured in the page, and the recording's shape against the screen's), which recording frames show at its start and end (so
// we know the recordings play as video), and each sampled frame's screen box (for the leftover-green measure in greencheck.py)
import { writeFileSync } from "node:fs";
const E = process.env.ENGINE || "/home/claude/deedmade-engine";
const { serve, browser } = await import(E + "/tools/outreach/serve.mjs");
const [work, out] = process.argv.slice(2);
const srv = await serve({ "/": work }); const b = await browser([]);
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto(srv.url + "/v9/master9.html"); await p.waitForFunction(() => window.READY, null, { timeout: 120000 });
const SHOTS = await p.evaluate(() => window.SHOTS); const res = { shots: [], frames: {} };
res.fits = await p.evaluate(() => window.fitCheck()); console.log("FITS", JSON.stringify(res.fits));
if (process.env.FITONLY) { writeFileSync(out, JSON.stringify(res)); await b.close(); await srv.close(); process.exit(0); }
const src = async (t) => p.evaluate(async (t) => { await window.renderAt(t); const s = document.querySelectorAll(".shot"); for (const x of s) if (x.style.display === "block" && x.style.zIndex === "2") { const i = x.querySelector(".scr img.cur"); return i ? i.dataset.src.replace("/takes/", "") : null; } }, t);
for (const s of SHOTS) if (s.kind === "dev") { const seen = new Set(); for (let t = s.a; t < s.b; t += 1 / 30) seen.add(await src(t)); const rec = {}; seen.delete(null);   /* v9: the opening's lock screen is drawn live, not a recording */
  for (const x of seen) { const [n, f] = x.split("/"); (rec[n] = rec[n] || []).push(+f.slice(1, 6)); } for (const n in rec) rec[n].sort((a, b) => a - b);
  res.shots.push({ set: s.set, from: +s.a.toFixed(2), to: +s.b.toFixed(2), differentRecordingFrames: seen.size, first: [...seen][0], last: [...seen].pop(), recordings: rec }); }
for (let f = 0; f < 4098; f += 10) res.frames[f] = await p.evaluate(async (t) => { await window.renderAt(t); return window.BOXES.map((d) => d.screen.map(Math.round)); }, f / 30);
writeFileSync(out, JSON.stringify(res)); console.log(JSON.stringify(res.shots.map(({ recordings, ...x }) => x))); await b.close(); await srv.close(); process.exit(0);
