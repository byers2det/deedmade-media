// node shot.mjs page.html t1,t2,... -> /home/claude/nv/x/k_<t>.jpg
const { chromium } = await import("/home/claude/deedmade-engine/node_modules/playwright-core/index.mjs");
const [pg, ts] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("CON", m.text().slice(0, 200)); });
await p.goto("http://127.0.0.1:8777/k3/" + pg); await p.waitForFunction(() => window.READY, null, { timeout: 60000 }); await p.evaluate(() => document.fonts.ready);
for (const t of ts.split(",").map(Number)) { const t0 = Date.now(); await p.evaluate((t) => window.renderAt(t), t); await p.screenshot({ path: `/home/claude/nv/x/k_${t.toFixed(2)}.jpg`, type: "jpeg", quality: 85 }); console.log(t, Date.now() - t0, "ms"); }
await b.close();
