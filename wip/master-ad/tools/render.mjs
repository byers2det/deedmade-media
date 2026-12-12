// node render.mjs <v> stills t1,t2,...   |  node render.mjs <v> scenes [k,k...]
import { spawn } from "node:child_process"; import { renameSync, mkdirSync, existsSync } from "node:fs";
const { chromium } = await import("/home/claude/deedmade-engine/node_modules/playwright-core/index.mjs");
const [v, mode, arg] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text().slice(0, 200)); });
await p.goto(`file:///dev/shm/nv/stage/stage.html?v=${v}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
const info = await p.evaluate(() => ({ dur: window.VID.dur, scenes: window.VID.scenes }));
mkdirSync("/dev/shm/nv/out", { recursive: true }); mkdirSync("/dev/shm/nv/stills", { recursive: true });
const cv = await p.$("#cv");
if (mode === "stills") {
  for (const t of arg.split(",").map(Number)) { await p.evaluate((t) => window.renderAt(t), t); await p.screenshot({ path: `/dev/shm/nv/stills/v${v}_${t.toFixed(2)}.jpg`, type: "jpeg", quality: 92 }); console.log("still", t); }
} else {
  const ks = arg ? arg.split(",").map(Number) : info.scenes.slice(0, -1).map((_, i) => i);
  for (const k of ks) {
    const a = Math.round(info.scenes[k] * 30), z = Math.round(info.scenes[k + 1] * 30), out = `/dev/shm/nv/out/v${v}_s${k}.mp4`, tmp = out.replace(".mp4", ".tmp.mp4");
    const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30", "-g", "60", "-profile:v", "high", "-level", "4.1", "-movflags", "+faststart", tmp], { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise((r) => ff.on("close", r)); const t0 = Date.now();
    for (let f = a; f < z; f++) { await p.evaluate((t) => window.renderAt(t), f / 30); const buf = await p.screenshot({ type: "jpeg", quality: 92 }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r)); }
    ff.stdin.end(); const code = await done;
    if (code === 0) { renameSync(tmp, out); console.log("scene", k, z - a, "frames", ((Date.now() - t0) / 1000).toFixed(0) + "s"); } else { console.log("ffmpeg failed scene", k, code); process.exit(1); }
  }
}
await b.close();
