// node rend3.mjs page.html a b out.mp4  (frames a..b at 30 fps)
import { spawn } from "node:child_process"; import { renameSync } from "node:fs";
const { chromium } = await import("/home/claude/deedmade-engine/node_modules/playwright-core/index.mjs");
const [pg, a, z, out] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto("http://127.0.0.1:8777/k3/" + pg); await p.waitForFunction(() => window.READY, null, { timeout: 90000 }); await p.evaluate(() => document.fonts.ready);
const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-r", "30", out + ".tmp.mp4"], { stdio: ["pipe", "inherit", "inherit"] });
const done = new Promise((r) => ff.on("close", r));
for (let f = +a; f < +z; f++) { await p.evaluate((t) => window.renderAt(t), f / 30); const buf = await p.screenshot({ type: "jpeg", quality: 93 }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r)); }
ff.stdin.end(); if ((await done) === 0) renameSync(out + ".tmp.mp4", out); await b.close(); console.log("done", out);
