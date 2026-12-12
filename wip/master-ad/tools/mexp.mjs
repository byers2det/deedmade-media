// node mexp.mjs ID tag [live 0|1] [query]
const E = "/home/claude/deedmade-engine";
const { startMembers, DEMO_CODE } = await import(E + "/tools/members-dev.mjs");
const { localFonts } = await import(E + "/tools/shots-fonts.mjs");
const { chromium } = await import(E + "/node_modules/playwright-core/index.mjs");
const [ID, tag, live = "1", q = ""] = process.argv.slice(2);
const srv = await startMembers({ dist: "/dev/shm/nv/dist/" + ID, port: 8932, quiet: true, demo: true });
const K = srv.env.LICENSES, key = `license:${DEMO_CODE}`; const lic = JSON.parse(await K.get(key));
await K.put(key, JSON.stringify({ ...lic, name: "Mia Chen", callsign: "Mia" }));
await K.put(`progress:${DEMO_CODE}`, JSON.stringify({ completed: [1], opened: [1, 2], profile: { callsign: "Mia", displayName: "Mia" }, watch: {}, updatedAt: new Date().toISOString() }));
if (live === "0") await K.put("live:state", JSON.stringify({ live: false }));
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await localFonts(c, "/tmp/claude-0/sp-homepage/fonts");
await c.addInitScript(() => { window.__SA_ORIENTED_RUN = true; try { localStorage.setItem("sa_rank_seen", "99"); localStorage.setItem("fh_start_hide", "1"); } catch (e) {} document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#opToast{display:none!important}"; document.head.appendChild(st); }); });
const p = await c.newPage(); p.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 150)));
await p.goto(srv.url + "/dev/member", { waitUntil: "load" }); await p.waitForTimeout(2500);
if (q) { await p.goto(srv.url + "/" + q, { waitUntil: "load" }); await p.waitForTimeout(3500); }
await p.waitForTimeout(+(process.env.WAIT||0));
await p.screenshot({ path: `/dev/shm/nv/x/${tag}.png` });
console.log(tag, (await p.evaluate(() => document.body.innerText.slice(0, 300))).replace(/\n/g, " | "));
await b.close(); await srv.close(); process.exit(0);
