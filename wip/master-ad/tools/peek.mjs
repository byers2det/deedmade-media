// node peek.mjs ID phone|desk who path1,path2 ... -> /dev/shm/nv/x/peek-<n>.png
const E = "/home/claude/deedmade-engine";
const { startMembers } = await import(E + "/tools/members-dev.mjs");
const { chromium } = await import(E + "/node_modules/playwright-core/index.mjs");
const [ID, mode, who, paths] = process.argv.slice(2);
const srv = await startMembers({ dist: "/dev/shm/nv/dist/" + ID, port: 8990, quiet: true, demo: true });
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const c = await b.newContext(mode === "phone" ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
await c.addInitScript(() => { try { localStorage.setItem("sa_rank_seen", "99"); localStorage.setItem("fh_start_hide", "1"); } catch (e) {} });
const p = await c.newPage();
await p.goto(srv.url + "/dev/" + who, { waitUntil: "load" }); await p.waitForTimeout(2500);
let i = 0;
for (const path of paths.split(",")) { await p.goto(srv.url + path, { waitUntil: "load" }).catch(e => console.log(e.message)); await p.waitForTimeout(3500); await p.screenshot({ path: `/dev/shm/nv/x/peek-${i}.png`, fullPage: false }); console.log(i++, path, (await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 300)))); }
await b.close(); await srv.close(); process.exit(0);
