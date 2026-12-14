const { chromium } = await import("/home/claude/deedmade-engine/node_modules/playwright-core/index.mjs");
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto("file:///dev/shm/nv/stage/"+(process.env.STAGE||"master.html")+""); await p.evaluate(() => document.fonts.ready);
const ts = process.argv[2].split(",").map(Number); const { mkdirSync } = await import("node:fs"); mkdirSync("/dev/shm/nv/stills", { recursive: true });
for (const t of ts) { await p.evaluate((t) => window.renderAt(t), t); await p.waitForTimeout(50); await p.screenshot({ path: `/dev/shm/nv/stills/m_${t.toFixed(2)}.jpg`, type: "jpeg", quality: 80 }); }
await b.close();
