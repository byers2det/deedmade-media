import { resolve } from "node:path";
const E = "/home/claude/deedmade-engine";
const { startMembers } = await import(E + "/tools/members-dev.mjs");
const { localFonts } = await import(E + "/tools/shots-fonts.mjs");
const { chromium } = await import(E + "/node_modules/playwright-core/index.mjs");
const [ID, mode] = process.argv.slice(2); const out = "/dev/shm/nv/x";
const srv = await startMembers({ dist: "/dev/shm/nv/dist/" + ID, port: 8931, quiet: true, demo: true });
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const phone = mode === "phone";
const c = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await localFonts(c, "/tmp/claude-0/sp-homepage/fonts");
await c.addInitScript(() => { window.__SA_ORIENTED_RUN = true; try { localStorage.setItem("sa_rank_seen", "99"); } catch (e) {} document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#opToast{display:none!important}"; document.head.appendChild(st); }); });
const p = await c.newPage(); await p.clock.install({ time: new Date("2026-12-15T14:10:00") }); await p.clock.resume();
p.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 150)));
const W = (t) => p.waitForTimeout(t);
if (process.argv[4] === "member") {
  await p.goto(srv.url + "/dev/member", { waitUntil: "load" }); await W(4000);
  await p.screenshot({ path: out + `/${ID}-m-home.png`, fullPage: true });
  console.log(await p.evaluate(() => document.body.innerText.slice(0, 1500)));
} else {
  await p.goto(srv.url + "/dev/owner", { waitUntil: "load" }); await W(4500);
  await p.screenshot({ path: out + `/${ID}-${mode}-home.png`, fullPage: true });
  console.log(await p.evaluate(() => JSON.stringify({ st: window.FHP.style(), stats: window.FH_CK && window.FH_CK.stats && window.FH_CK.stats(), hello: document.getElementById("fhpHello")?.textContent, sum: document.getElementById("fhpSum")?.textContent }).slice(0, 3000)));
}
await b.close(); await srv.close(); process.exit(0);
