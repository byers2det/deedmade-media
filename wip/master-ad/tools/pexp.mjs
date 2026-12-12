const E = "/home/claude/deedmade-engine";
const { startMembers } = await import(E + "/tools/members-dev.mjs");
const { localFonts } = await import(E + "/tools/shots-fonts.mjs");
const { chromium } = await import(E + "/node_modules/playwright-core/index.mjs");
const ID = process.argv[2];
const srv = await startMembers({ dist: "/dev/shm/nv/dist/" + ID, port: 8933, quiet: true, demo: true });
const K = srv.env.LICENSES; await K.put("x:setup:ok", JSON.stringify(["look"])); await K.put("content:lessonvideos", JSON.stringify({ videos: { 1: "demo-video-1" } }));
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await localFonts(c, "/tmp/claude-0/sp-homepage/fonts");
await c.addInitScript(() => { window.__SA_ORIENTED_RUN = true; try { localStorage.setItem("sa_rank_seen", "99"); } catch (e) {} document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#opToast{display:none!important}"; document.head.appendChild(st); }); });
const p = await c.newPage(); await p.clock.install({ time: new Date("2026-12-15T14:10:00") }); await p.clock.resume();
p.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 150))); p.on("response", (r) => { if (r.url().includes("setup")) r.text().then(t=>console.log("RESP", r.status(), r.url().slice(-30), t.slice(0,300))).catch(()=>{}); });
const W = (t) => p.waitForTimeout(t), S = (n) => p.screenshot({ path: `/dev/shm/nv/x/p-${n}.png` });
await p.goto(srv.url + "/dev/member", { waitUntil: "load" }); await W(2000);
await p.goto(srv.url + "/dev/owner", { waitUntil: "load" }); await p.waitForFunction(() => window.FHP && window.FHP.launch(), null, { timeout: 30000 }); await W(1500); await S("home");
console.log(await p.evaluate(() => JSON.stringify(window.FHP.launch().stops.map(s=>s.id+":"+s.done))));
for (const st of ["clean", "bold"]) { await p.evaluate((s) => window.FHP.style(s), st); await W(800); await S("home-" + st); }
await p.evaluate(() => document.documentElement.setAttribute("data-fhp-mode", "dark"));
for (const st of ["editorial", "clean", "bold"]) { await p.evaluate((s) => window.FHP.style(s), st); await W(800); await S("homed-" + st); }
await p.evaluate(() => document.documentElement.setAttribute("data-fhp-mode", "light")); await p.evaluate(() => window.FHP.style("editorial")); await W(500);
await p.click("#fhpAsk1 input, #fhpAsk1").catch(e=>console.log("noclick")); await p.keyboard.type("add a member", { delay: 60 }); await W(800); await S("ask");
await p.keyboard.press("Enter"); await W(2500); await S("after");
await b.close(); await srv.close(); process.exit(0);
