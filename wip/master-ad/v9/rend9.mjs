// node rend9.mjs <work folder> <out folder> <from frame> <to frame>     frames [from, to) at 30 fps, as JPEGs
// The work folder holds v9/ (this folder), assets/ (fonts, logo), takes/, set/ (prepared stills), gen/ (clip frames) and takes.json.
// Every frame is checked: each device (its marked box, moved by the camera) must sit entirely inside the frame with at least
// 50 px to spare (in the 1080-wide stage; 100 px of the 4K frame); no words may sit over a device's screen or leave the frame. At the last frame of every device shot the
// screen's width is noted. Results go to <out>/check-<from>.json.
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
const E = process.env.ENGINE || "/home/claude/deedmade-engine";
const { serve, browser } = await import(E + "/tools/outreach/serve.mjs");
const [work, out, a, z] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const srv = await serve({ "/": work });
const b = await browser([]);
const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: +(process.env.DSF || 2) });   // v9: the 1080x1920 stage at twice the detail = 2160x3840 p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto(srv.url + "/v9/master9.html"); await p.waitForFunction(() => window.READY, null, { timeout: 120000 });
const SHOTS = await p.evaluate(() => window.SHOTS);
const t0 = Date.now(); let min = 1e9, minAt = -1, smallest = 1e9, overlaps = [], miss = []; const ends = {}, perShot = {};
for (let f = +a; f < +z; f++) {
  const path = `${out}/f${String(f).padStart(5, "0")}.jpg`;
  const r = await p.evaluate(async (t) => { await window.renderAt(t);
    const texts = [...document.querySelectorAll("#dom *, #lab")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()) && +getComputedStyle(e).opacity > 0).map((e) => { let o = 1; for (let x = e; x && x.id !== "f"; x = x.parentElement) o *= +getComputedStyle(x).opacity; const r = e.getBoundingClientRect(); return { o, x: r.left, y: r.top, w: r.width, h: r.height, s: parseFloat(getComputedStyle(e).fontSize), tx: e.textContent.slice(0, 40) }; }).filter((x) => x.o > .05 && x.w > 0);
    return { boxes: window.BOXES, texts, miss: window.MISS || [], shot: window.SHOT }; }, f / 30);
  for (const d of r.boxes) { const m = Math.min(d.x, d.y, 1080 - d.x - d.w, 1920 - d.y - d.h); if (m < min) { min = m; minAt = f; }
    perShot[d.shot] = Math.min(perShot[d.shot] ?? 1e9, m);
    if (d.shot === r.shot) ends[d.shot] = { set: d.name, kind: d.kind, screenWidth: Math.round(d.sw), frame: f };
    for (const x of r.texts) if (x.x < d.screen[0] + d.screen[2] && x.x + x.w > d.screen[0] && x.y < d.screen[1] + d.screen[3] && x.y + x.h > d.screen[1]) overlaps.push([f, d.name, x.tx]); }
  for (const x of r.texts) { if (x.s < smallest) smallest = x.s; if (x.x < 0 || x.x + x.w > 1080) overlaps.push([f, "off-frame", x.tx]); }
  if (r.miss.length) miss = r.miss;
  if (min < 50) { console.log("DEVICE TOO CLOSE TO THE EDGE at frame", f, min); process.exit(2); }
  if (existsSync(path) && !process.env.REDO) continue;
  if (process.env.CHECKONLY) continue;
  await p.screenshot({ path, type: "jpeg", quality: +(process.env.Q || 92) });
}
const res = { from: +a, to: +z, minMargin: Math.round(min * 10) / 10, minAt, marginPerShot: Object.fromEntries(Object.entries(perShot).map(([k, v]) => [k + ":" + SHOTS[k].set, Math.round(v)])), endOfPush: ends, smallestText: smallest, textProblems: [...new Set(overlaps.map((x) => x[1] + ": " + x[2]))].slice(0, 40), nTextProblems: overlaps.length, missing: [...new Set(miss)].slice(0, 20) };
writeFileSync(`${out}/check-${a}.json`, JSON.stringify(res, null, 1));
console.log("done", JSON.stringify(res), Math.round((Date.now() - t0) / 1000) + "s"); await b.close(); await srv.close(); process.exit(0);
