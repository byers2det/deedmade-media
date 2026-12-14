import { spawn } from "node:child_process"; import { renameSync } from "node:fs";
const { chromium } = await import("/home/claude/deedmade-engine/node_modules/playwright-core/index.mjs");
const [a, z, out] = process.argv.slice(2).map((x, i) => i < 2 ? +x : x);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto("file:///dev/shm/nv/stage/"+(process.env.STAGE||"master.html")+""); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-r", "30", "-g", "60", out + ".tmp.mp4"], { stdio: ["pipe", "inherit", "inherit"] });
const done = new Promise((r) => ff.on("close", r));
for (let f = a; f < z; f++) { await p.evaluate((t) => window.renderAt(t), f / 30); const buf = await p.screenshot({ type: "jpeg", quality: 92 }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r)); }
ff.stdin.end(); if ((await done) === 0) renameSync(out + ".tmp.mp4", out); await b.close(); console.log("done", out);
