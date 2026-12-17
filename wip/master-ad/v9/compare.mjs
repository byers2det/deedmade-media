// node compare.mjs <work folder> <out folder>     every device shot at the start, middle and end of its push, as full-size PNGs,
// with a list (list.json) of each one's screen box and the recording frame showing, for compare.py to set beside the raw frame
import { mkdirSync, writeFileSync } from "node:fs";
const E = process.env.ENGINE || "/home/claude/deedmade-engine";
const { serve, browser } = await import(E + "/tools/outreach/serve.mjs");
const [work, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const srv = await serve({ "/": work }); const b = await browser([]);
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto(srv.url + "/v9/master9.html"); await p.waitForFunction(() => window.READY, null, { timeout: 120000 });
const SHOTS = await p.evaluate(() => window.SHOTS), list = [];
for (const [i, s] of SHOTS.entries()) if (s.kind === "dev") for (const [k, t] of [["start", s.a + .45], ["middle", (s.a + s.b) / 2], ["end", s.b - .04]]) {
  const r = await p.evaluate(async (t) => { await window.renderAt(t); const d = window.BOXES[window.BOXES.length - 1]; let src = null; for (const x of document.querySelectorAll(".shot")) if (x.style.display === "block" && x.style.zIndex === "2") src = x.querySelector(".scr img.cur").dataset.src; return { screen: d.screen, box: [d.x, d.y, d.w, d.h], src, mixing: +document.querySelector(".shot[style*='z-index: 2'] .scr img.cur").style.opacity }; }, t);
  const f = `${out}/s${i}-${s.set}-${k}.png`; await p.screenshot({ path: f }); list.push({ shot: i, set: s.set, when: k, t: +t.toFixed(2), file: f, ...r }); }
writeFileSync(out + "/list.json", JSON.stringify(list)); console.log(list.length, "frames"); await b.close(); await srv.close(); process.exit(0);
