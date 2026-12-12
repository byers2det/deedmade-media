// node mrender.mjs stills t1,t2,...   |  node mrender.mjs scenes [k,k...]   |  node mrender.mjs info
import { spawn } from "node:child_process"; import { renameSync, mkdirSync, writeFileSync } from "node:fs";
const { chromium } = await import("/home/claude/deedmade-engine/node_modules/playwright-core/index.mjs");
const [mode, arg] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text().slice(0, 200)); });
await p.goto(`file:///dev/shm/nv/stage/master.html`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
const info = await p.evaluate(() => ({ dur: window.VID.dur, sfx: window.VID.sfx }));
mkdirSync("/dev/shm/nv/out", { recursive: true }); mkdirSync("/dev/shm/nv/stills", { recursive: true });
const sc = [...new Set(info.sfx.scenes.map((x) => Math.round(x * 30)))].sort((a, b) => a - b);
// merge chunks shorter than 1.5 s
const ch = [sc[0]]; for (const f of sc.slice(1)) { if (f - ch[ch.length - 1] >= 45 || f === sc[sc.length - 1]) ch.push(f); } if (ch[ch.length - 1] !== sc[sc.length - 1]) ch.push(sc[sc.length - 1]);
if (mode === "info") { writeFileSync("/dev/shm/nv/out/info.json", JSON.stringify({ ...info, chunks: ch })); console.log(JSON.stringify(info), ch); }
else if (mode === "stills") {
  for (const t of arg.split(",").map(Number)) { await p.evaluate((t) => window.renderAt(t), t); await p.screenshot({ path: `/dev/shm/nv/stills/m_${t.toFixed(2)}.jpg`, type: "jpeg", quality: 90 }); console.log("still", t); }
} else {
  const ks = arg ? arg.split(",").map(Number) : ch.slice(0, -1).map((_, i) => i);
  for (const k of ks) {
    const a = ch[k], z = ch[k + 1], out = `/dev/shm/nv/out/s${String(k).padStart(2, "0")}.mp4`, tmp = out.replace(".mp4", ".tmp.mp4");
    const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-r", "30", "-g", "60", "-profile:v", "high", "-level", "4.1", tmp], { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise((r) => ff.on("close", r)); const t0 = Date.now();
    for (let f = a; f < z; f++) { await p.evaluate((t) => window.renderAt(t), f / 30); const buf = await p.screenshot({ type: "jpeg", quality: 93 }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r)); }
    ff.stdin.end(); const code = await done;
    if (code === 0) { renameSync(tmp, out); console.log("scene", k, z - a, "frames", ((Date.now() - t0) / 1000).toFixed(0) + "s"); } else { console.log("ffmpeg failed", k); process.exit(1); }
  }
}
await b.close();
