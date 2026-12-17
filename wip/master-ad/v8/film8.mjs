// node film8.mjs <slug|order.json> <jobs.json>      v8: a job says how tall its screen is ("h"), so each recording is filmed in the exact shape of the screen it plays in
// node film7.mjs <slug|order.json> <jobs.json>      (CLUB_SHAPE=1 for a club order; TAKES=<folder> where the frames go)
// v6's film6.mjs, for v7 (screens in the devices' own shape; a job can type: { type: [selector, text] }, and hide: [selectors]): every take is filmed on an ordinary weekday morning in a US timezone (as the outreach videos
// are: deedmade-engine tools/outreach/clock.mjs), so no screen says "Good evening", no practice is at midnight and no
// booking says Europe/Brussels. A job can also be a real 1-on-1 video call: { name, call: "<clip.mp4>", client, frames }
// (the owner rings from the Owner's Portal, the client answers in the members area, the two browsers really connect;
// only the test camera's picture is swapped for the made-up person's clip, as tools/outreach/film.mjs does).
import { mkdirSync, writeFileSync, rmSync, mkdtempSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
const E = process.env.ENGINE || "/home/claude/deedmade-engine", OUT = process.env.TAKES || "/dev/shm/nv/takes", FONTS = process.env.FONT_CACHE || "/tmp/claude-0/sp-homepage/fonts", TZ = process.env.FILM_TZ || "America/Chicago";
const { loadShowcase } = await import(E + "/tools/showcase.mjs");
const { startMembers, DEMO_CODE } = await import(E + "/tools/members-dev.mjs");
const { localFonts } = await import(E + "/tools/shots-fonts.mjs");
const { browser } = await import(E + "/tools/outreach/serve.mjs");
const { dayTime, fixClock, withRealDate } = await import(E + "/tools/outreach/clock.mjs");
const [src, jobsArg] = process.argv.slice(2);
// v7: every screen is filmed in the shape of the device it plays in (laptop screen 776x446, phone screen 306x631 less 46px above the content)
const DH = 828, PH = 759;
let order;
if (src.endsWith(".json")) order = JSON.parse(readFileSync(src, "utf8"));
else { const s = loadShowcase().find((x) => x.slug === src); if (!s) throw new Error("no example " + src); order = { ...s.order, id: src.replace(/[^a-z0-9]/gi, "").slice(0, 12).toUpperCase() }; }
order.answers = { ...order.answers, "owner.timezone": TZ, "business.currency": "USD" };
if (process.env.MODULES) order.answers = { ...order.answers, "order.path": "custom", "order.modules": [...new Set([...(order.answers["order.modules"] || []), ...process.env.MODULES.split(",")])] };
const fixed = dayTime(TZ), restore = fixClock(fixed, TZ);
const tmp = mkdtempSync(join(tmpdir(), "film-"));
writeFileSync(join(tmp, "o.json"), JSON.stringify(order));
const r = spawnSync(process.execPath, [E + "/tools/build.mjs", join(tmp, "o.json"), "--out", join(tmp, "dist")], { encoding: "utf8", cwd: E, maxBuffer: 64e6 });
if (r.status !== 0) { console.log(r.stdout.slice(-1500), r.stderr.slice(-1500)); process.exit(1); }
const dist = join(tmp, "dist", order.id);
const srv = await startMembers({ dist, port: 8940 + Math.floor(Math.random() * 40), quiet: true, demo: true });
const kind = order.answers["order.kind"];
const kf = E + `/tools/kind-samples/${kind}.mjs`;
const KS = existsSync(kf) ? await import(pathToFileURL(kf).href) : null;
let data = null;
if (process.env.CLUB_SHAPE) { const { clubSeed } = await import(E + "/tools/club-sample.mjs"); const CS = await import(E + "/tools/club-shape.mjs"); data = await clubSeed(srv, dist, { brand: order.answers["brand.name"], season: CS.seasonFor(CS.clubShape(order)) }); }
else if (KS && KS.seed) data = await KS.seed(srv, dist);
console.log("seeded", kind, "at", new Date(fixed).toString());
{ const K = srv.env.LICENSES, key = `license:${DEMO_CODE}`; const lic = JSON.parse(await K.get(key) || "{}"); if (Object.keys(lic).length) await K.put(key, JSON.stringify({ ...lic, name: lic.name && !/sample/i.test(lic.name) ? lic.name : "Mia Chen" })); }
const b = await browser(["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--disable-features=WebRtcHideLocalIpsWithMdns"]);
const tidy = (pg) => pg.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/127\.0\.0\.1:\d+/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/https?:\/\/127\.0\.0\.1:\d+/g, "https://members.example.com"); });
const INIT = () => { window.__SA_ORIENTED_RUN = true; try { localStorage.setItem("sa_rank_seen", "99"); localStorage.setItem("fh_start_hide", "1"); } catch (e) {} document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#opToast,#ckToasts{display:none!important}.fhp-res button.fhp-r .fhp-ic{flex:none!important}"; document.head.appendChild(st); }); };
const ctxs = {};
async function page(view, h) {
  const key = view + ":" + (h || ""); if (ctxs[key]) return ctxs[key];
  const c = await b.newContext(view === "phone" ? { viewport: { width: 390, height: h || PH }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, timezoneId: TZ } : { viewport: { width: 1440, height: h || DH }, deviceScaleFactor: 1.5, timezoneId: TZ });
  await withRealDate(() => c.clock.install({ time: fixed }));
  await localFonts(c, FONTS); await c.addInitScript(INIT);
  const p = await c.newPage(); p.on("pageerror", (e) => process.env.DBG && console.log("  pageerror", e.message.slice(0, 120)));
  ctxs[key] = { c, p, who: null }; return ctxs[key];
}
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const shot = (p, dir, i) => p.screenshot({ path: `${dir}/f${String(i).padStart(5, "0")}.jpg`, type: "jpeg", quality: 90 });
async function call(j) {
  const fdir = join(tmp, "clip-" + j.name); mkdirSync(fdir, { recursive: true });
  if (spawnSync("ffmpeg", ["-v", "error", "-y", "-i", j.call, "-vf", "fps=15,scale='min(1280,iw)':-2", "-q:v", "3", join(fdir, "%03d.jpg")]).status !== 0) throw new Error("the clip couldn't be read");
  const frames = readdirSync(fdir).sort(), img = (i) => "data:image/jpeg;base64," + readFileSync(join(fdir, frames[i % frames.length])).toString("base64");
  const open = async (who) => { const c = await b.newContext({ viewport: { width: 1440, height: j.h || DH }, deviceScaleFactor: 1.5, permissions: ["camera", "microphone"], timezoneId: TZ }); await localFonts(c, FONTS); await c.addInitScript(INIT); const p = await c.newPage(); await p.goto(srv.url + "/dev/" + who, { waitUntil: "load" }); await p.waitForTimeout(3000); return p; };
  const K = srv.env.LICENSES, key = `license:${DEMO_CODE}`, was = await K.get(key); await K.put(key, JSON.stringify({ ...JSON.parse(was), name: j.client || "Priya Nair" }));
  const m = await open("member"), p = await open("owner");
  await p.goto(srv.url + "/admin.html", { waitUntil: "load" }); await p.waitForTimeout(4000);
  await p.evaluate((code) => openChatThread(code), DEMO_CODE); await p.waitForTimeout(2500);
  await p.evaluate(() => document.getElementById("msgCallBtn").click()); await p.waitForTimeout(3000);
  const ring = p.locator("button:visible", { hasText: /^ring/i }).first(); if (await ring.count()) await ring.click();
  await p.waitForTimeout(3000); await m.evaluate(() => chatSync());
  try { await m.locator(".sc-b.ans").first().click({ timeout: 15000 }); }
  catch (e) { if (process.env.DBG) { await p.screenshot({ path: process.env.DBG + "-owner.png" }); await m.screenshot({ path: process.env.DBG + "-member.png" }); console.log("  owner:", await p.evaluate(() => [typeof openChatThread, !!document.getElementById("msgCallBtn"), [...document.querySelectorAll("button")].filter((x) => x.getClientRects().length).map((x) => x.innerText.trim()).filter(Boolean).slice(0, 40).join(" | ")])); } throw e; }
  await p.waitForFunction(() => { const v = document.querySelector(".sc-remote"); return v && v.videoWidth > 0; }, null, { timeout: 30000 });
  await K.put(key, was);
  await p.evaluate((pos) => {
    const v = document.querySelector(".sc-remote"), i = document.createElement("img"); i.className = "sc-remote"; i.id = "clip"; i.style.cssText = v.style.cssText + ";object-fit:cover;object-position:" + pos; v.after(i); v.style.display = "none";
    const back = document.querySelector(".sc-back"); if (back) back.style.display = "none";
    const st = document.querySelector("#sacallOv .sc-st"); if (st) { const keep = () => { if (st.textContent !== "Connected \u00b7 4:12") st.textContent = "Connected \u00b7 4:12"; }; keep(); new MutationObserver(keep).observe(st, { childList: true, characterData: true, subtree: true }); }
  }, j.pos || "50% 30%");
  for (const q of [p, m]) await q.evaluate(() => document.querySelectorAll("#sacallOv video").forEach((v) => { v.pause(); if (v.srcObject && v.classList.contains("sc-local")) v.srcObject.getVideoTracks().forEach((x) => x.stop()); })).catch(() => {});
  if (j.hideSelf) await p.evaluate(() => { const l = document.querySelector(".sc-local"); if (l) (l.closest(".sc-pip") || l).style.display = "none"; });
  const dir = `${OUT}/${j.name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const N = j.frames || 45, step = j.step || 1;
  for (let i = 0; i < N; i++) { await p.evaluate((d) => { const e = document.getElementById("clip"); e.src = d; return e.decode().catch(() => {}); }, img(Math.round(i * step))); await shot(p, dir, i); }
  console.log("filmed", j.name, N, "frames (a real call) ::", (await p.evaluate(() => (document.querySelector("#sacallOv") || document.body).innerText.replace(/\s+/g, " ").slice(0, 120))));
  await p.context().close(); await m.context().close();
}
const jobs = JSON.parse(readFileSync(jobsArg, "utf8"));
for (const j of jobs) {
  try {
    if (j.call) { await call(j); continue; }
    const P = await page(j.view || "desk", j.h), p = P.p;
    if (P.who !== j.who) { await p.goto(srv.url + "/dev/" + (j.who || "member"), { waitUntil: "load" }); await p.waitForTimeout(2500); P.who = j.who; }
    if (j.pic) { const list = (KS.pictures[j.who === "owner" ? "owner" : "member"] || []); const fn = (list.find((x) => x[0] === j.pic) || [])[1]; if (!fn) throw new Error("no picture " + j.pic); await fn(p, srv.url, data, tidy); }
    if (j.path) { await p.goto("about:blank"); await p.goto(srv.url + j.path, { waitUntil: "load" }); await p.waitForTimeout(j.wait || 3500); }
    if (j.rail) { await p.goto(srv.url + "/admin.html", { waitUntil: "load" }); await p.waitForTimeout(2500);
      const ok = await p.evaluate(([g, l]) => { const all = [...document.querySelectorAll("#ckRail button, #ckRail a, nav button, nav a")]; const grp = all.find((x) => x.textContent.trim() === g); if (grp) grp.click(); const it = all.filter((x) => x.textContent.trim() === l).pop(); if (it) it.click(); return [!!grp, !!it]; }, j.rail);
      console.log("  rail", j.rail.join(" > "), ok.join(",")); await p.keyboard.press("Escape").catch(() => {}); await p.mouse.move(1300, 780); await p.waitForTimeout(j.wait || 3500); }
    if (j.click) { for (const sel of j.click) { let ok = await p.locator(sel).first().click({ timeout: 3000 }).then(() => true, () => false); if (!ok) for (const fr of p.frames()) { ok = await fr.locator(sel).first().click({ timeout: 1500 }).then(() => true, () => false); if (ok) break; } if (!ok) console.log("  click miss", sel); await p.waitForTimeout(1200); } }
    const later = p.getByRole("button", { name: "Later" }); if (await later.count()) { await later.first().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(500); }
    await tidy(p).catch(() => {});
    if (j.hide) await p.addStyleTag({ content: j.hide.join(",") + "{display:none!important}" });
    if (j.zoom) await p.addStyleTag({ content: `html{zoom:${j.zoom}}` });
    if (j.top !== undefined) await p.evaluate((y) => window.scrollTo(0, y), j.top);
    const dir = `${OUT}/${j.name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const y0 = await p.evaluate(() => window.scrollY), max = await p.evaluate(() => document.scrollingElement.scrollHeight - innerHeight);
    const dist = Math.max(0, Math.min(j.scroll || 0, max - y0)), N = j.frames || 1;
    for (let i = 0; i < N; i++) {
      if (dist) { const t = Math.max(0, Math.min(1, (i - N * .15) / (N * .7))); await p.evaluate((y) => window.scrollTo(0, y), Math.round(y0 + ease(t) * dist)); }
      if (j.type) { const [sel, text] = j.type, k = Math.round(text.length * Math.max(0, Math.min(1, (i - N * .12) / (N * .6)))); if (i === 0) await p.locator(sel).first().click({ timeout: 5000 }).catch(() => console.log("  type miss", sel)); await p.locator(sel).first().fill(text.slice(0, k)).catch(() => {}); }
      await shot(p, dir, i);
    }
    const txt = await p.evaluate(() => document.body.innerText.replace(/\s+/g, " "));
    console.log("filmed", j.name, N, "frames", (j.view || "desk"), "::", txt.slice(0, 110), "| night or evening:", (txt.match(/Good evening|\b(1[0-2]|[1-9]):\d\d\s?AM\b|Europe\/\w+/g) || []).filter((x) => /evening|Europe|^(12|[1-5]):/.test(x)).slice(0, 5));
  } catch (e) { console.log("  ✗", j.name, String(e.message).split("\n")[0].slice(0, 160)); }
}
await b.close(); await srv.close(); restore(); rmSync(tmp, { recursive: true, force: true }); process.exit(0);
