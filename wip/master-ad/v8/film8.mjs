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
// Is anything sliced by the screen's top edge (or by the bottom of a header that stays put)? Run in the page. "top" is true
// when no card, picture, control or line of text crosses that edge and the first one starts at least `pad` px below it;
// "bottom" is true when no line of text is cut by the bottom edge. Things that stay put (fixed, or sticky and stuck) are whole
// by nature and are left out, as are plain page-wide backgrounds.
const EDGES = (pad) => { const H = innerHeight, Wd = innerWidth, off = [];
  const stays = (e) => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); if (c.position === "fixed") return true; if (c.position === "sticky") { const r = x.getBoundingClientRect(), t = parseFloat(c.top); if (!isNaN(t) && Math.abs(r.top - t) < 1.5) return true; } } return false; };
  let B = 0; for (const e of document.querySelectorAll("body *")) { const c = getComputedStyle(e); if (c.position !== "fixed" && c.position !== "sticky") continue; if (c.display === "none" || c.visibility === "hidden" || +c.opacity === 0) continue; const r = e.getBoundingClientRect(); if (r.width > Wd * .6 && r.top <= 1 && r.bottom > 4 && r.bottom < H * .4 && stays(e)) B = Math.max(B, r.bottom); }
  const seen = (e) => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === "none" || c.visibility === "hidden" || +c.opacity === 0) return false; } return true; };
  let top = true, bottom = true;
  for (const e of document.querySelectorAll("body *")) { const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom <= B || r.top >= B + pad) continue; if (r.right <= 0 || r.left >= Wd) continue;
    const c = getComputedStyle(e), media = /^(IMG|SVG|VIDEO|CANVAS|INPUT|BUTTON|SELECT|TEXTAREA)$/i.test(e.tagName), card = parseFloat(c.borderTopLeftRadius) > 0 && (c.backgroundColor !== "rgba(0, 0, 0, 0)" || c.backgroundImage !== "none" || parseFloat(c.borderTopWidth) > 0 || c.boxShadow !== "none") || parseFloat(c.borderTopWidth) > 0;
    if (!(media || card) || !seen(e) || stays(e)) continue; top = false; if (off.length < 4) off.push(e.tagName + "." + String(e.className).slice(0, 30) + " " + Math.round(r.top - B)); }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; const rg = document.createRange();
  while ((n = w.nextNode())) { if (!n.nodeValue.trim() || !n.parentElement || !seen(n.parentElement)) continue; rg.selectNodeContents(n); const st = stays(n.parentElement);
    for (const r of rg.getClientRects()) { if (!r.width || r.right <= 0 || r.left >= Wd) continue; if (!st && r.bottom > B && r.top < B + pad) { top = false; if (off.length < 6) off.push("text '" + n.nodeValue.trim().slice(0, 24) + "' " + Math.round(r.top - B)); } if (r.top < H - 1 && r.bottom > H + 1) bottom = false; } }
  return { y: Math.round(scrollY), edge: Math.round(B), top, bottom, off }; };
// the nearest place to rest near y: top edge in clear space, and if possible the bottom edge between lines too
async function snap(p, y, max) { if (y <= 0) return 0; let best = null;
  for (let d = 0; d <= 240; d += 3) for (const c of d ? [y - d, y + d] : [y]) { if (c < 1 || c > max) continue; await p.evaluate((v) => window.scrollTo(0, v), c); const e = await p.evaluate(EDGES, 12);
    if (e.top && e.bottom) return c; if (e.top && !best) best = c; if (best && d > Math.abs(best - y) + 60) return best; }
  return best ?? 0; }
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
  writeFileSync(`${dir}/meta.json`, JSON.stringify({ name: j.name, view: "desk", h: j.h, frames: j.frames || 45, scrollY: Array(j.frames || 45).fill(0), start: { y: 0 }, end: { y: 0 } }));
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
    // v8: a recording starts and ends at rest: at the page's very top, or where nothing is sliced by the screen's top edge
    let Y0 = y0 > 0 ? await snap(p, y0, max) : 0, Y1 = (j.scroll || 0) > 0 ? await snap(p, Math.min(Y0 + j.scroll, max), max) : Y0; if (Y1 < Y0) Y1 = Y0;
    await p.evaluate((y) => window.scrollTo(0, y), Y1); const e1 = await p.evaluate(EDGES, 12); await p.evaluate((y) => window.scrollTo(0, y), Y0); const e0 = await p.evaluate(EDGES, 12); await p.waitForTimeout(300);
    const dist = Y1 - Y0, N = j.frames || 1, ys = [];
    for (let i = 0; i < N; i++) {
      if (dist) { const t = Math.max(0, Math.min(1, (i - N * .15) / (N * .7))); await p.evaluate((y) => window.scrollTo(0, y), Math.round(Y0 + ease(t) * dist)); }
      ys.push(await p.evaluate(() => Math.round(scrollY)));
      if (j.type) { const [sel, text] = j.type, k = Math.round(text.length * Math.max(0, Math.min(1, (i - N * .12) / (N * .6)))); if (i === 0) await p.locator(sel).first().click({ timeout: 5000 }).catch(() => console.log("  type miss", sel)); await p.locator(sel).first().fill(text.slice(0, k)).catch(() => {}); }
      await shot(p, dir, i);
    }
    writeFileSync(`${dir}/meta.json`, JSON.stringify({ name: j.name, view: j.view || "desk", h: j.h, frames: N, scrollY: ys, start: e0, end: e1 }));
    console.log("  rest", j.name, "start y", e0.y, e0.y === 0 ? "(page top)" : JSON.stringify(e0), "| end y", e1.y, e1.y === 0 ? "(page top)" : JSON.stringify(e1));
    const txt = await p.evaluate(() => document.body.innerText.replace(/\s+/g, " "));
    console.log("filmed", j.name, N, "frames", (j.view || "desk"), "::", txt.slice(0, 110), "| night or evening:", (txt.match(/Good evening|\b(1[0-2]|[1-9]):\d\d\s?AM\b|Europe\/\w+/g) || []).filter((x) => /evening|Europe|^(12|[1-5]):/.test(x)).slice(0, 5));
  } catch (e) { console.log("  ✗", j.name, String(e.message).split("\n")[0].slice(0, 160)); }
}
await b.close(); await srv.close(); restore(); rmSync(tmp, { recursive: true, force: true }); process.exit(0);
