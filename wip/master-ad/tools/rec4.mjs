// node rec3.mjs : Owner's Portal marketing screens (email, funnels) reached through the ask bar, as stills + a scroll
const E = "/home/claude/deedmade-engine";
const { startMembers } = await import(E + "/tools/members-dev.mjs");
const { localFonts } = await import(E + "/tools/shots-fonts.mjs");
const { chromium } = await import(E + "/node_modules/playwright-core/index.mjs");
const { mkdirSync, rmSync, writeFileSync } = await import("node:fs");
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const srv = await startMembers({ dist: "/dev/shm/nv/dist/" + (process.argv[2] || "JUNIPER"), port: 8961, quiet: true, demo: true });
const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await localFonts(c, "/tmp/claude-0/sp-homepage/fonts");
await c.addInitScript(() => { try { localStorage.setItem("sa_rank_seen", "99"); localStorage.setItem("fh_start_hide", "1"); } catch (e) {} document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#opToast{display:none!important}"; document.head.appendChild(st); }); });
const p = await c.newPage(); await p.clock.install({ time: new Date("2026-12-15T14:10:00") }); await p.clock.resume();
const W = (t) => p.waitForTimeout(t);
const shot = async (name) => { const d = `/dev/shm/nv/takes/${name}`; rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); await p.screenshot({ path: d + "/f00000.jpg", type: "jpeg", quality: 92 }); console.log("filmed", name); };
const home = async () => { await p.goto(srv.url + "/dev/owner", { waitUntil: "load" }); await p.waitForSelector("#fhpAsk1 .fhp-q", { timeout: 40000 }); await W(3500); };
const ID = process.argv[2] || "JUNIPER"; const Q = JSON.parse(process.argv[3]);
for (const [q, name] of Q) {
  await home(); await p.click("#fhpAsk1 .fhp-q"); await p.keyboard.type(q, { delay: 40 }); await W(600); await p.keyboard.press("Enter"); await W(4500);
  await p.evaluate(() => window.scrollTo(0, 0)); await W(400); await shot(name);
  console.log(await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 300)));
}
await c.close(); await srv.close(); await b.close(); process.exit(0);
