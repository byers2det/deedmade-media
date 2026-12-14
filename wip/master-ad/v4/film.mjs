// node film.mjs <slug|order.json> <jobs.json> [--modules a,b] [--list]
// Builds an example (or a given order), fills it with its kind's made-up data (tools/kind-samples), and films each job
// as JPEG frames in /home/claude/nv/takes/<name>/ (desk 1440x900 @1.5, phone 390x844 @3). A job:
// { name, view: "desk"|"phone", who: "member"|"owner", pic?: kind picture name, path?: url path, frames: 60, scroll: 0, wait: 0 }
import { mkdirSync, writeFileSync, rmSync, mkdtempSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
const E = "/home/claude/deedmade-engine";
const { loadShowcase } = await import(E + "/tools/showcase.mjs");
const { startMembers } = await import(E + "/tools/members-dev.mjs");
const { localFonts } = await import(E + "/tools/shots-fonts.mjs");
const { chromium } = await import(E + "/node_modules/playwright-core/index.mjs");
const [src, jobsArg] = process.argv.slice(2);
const LIST = process.argv.includes("--list");
const mi = process.argv.indexOf("--modules"), extra = mi > 0 ? process.argv[mi + 1].split(",") : [];
let order;
if (src.endsWith(".json")) order = JSON.parse(readFileSync(src, "utf8"));
else { const s = loadShowcase().find((x) => x.slug === src); if (!s) throw new Error("no example " + src); order = { ...s.order, id: src.replace(/[^a-z0-9]/gi, "").slice(0, 12).toUpperCase() }; }
if (extra.length) order.answers = { ...order.answers, "order.path": "custom", "order.modules": [...new Set([...(order.answers["order.modules"] || []), ...extra])] };
const tmp = mkdtempSync(join(tmpdir(), "film-"));
writeFileSync(join(tmp, "o.json"), JSON.stringify(order));
const r = spawnSync(process.execPath, [E + "/tools/build.mjs", join(tmp, "o.json"), "--out", join(tmp, "dist")], { encoding: "utf8", cwd: E });
if (r.status !== 0) { console.log(r.stdout.slice(-1500), r.stderr.slice(-1500)); process.exit(1); }
const dist = join(tmp, "dist", order.id);
const srv = await startMembers({ dist, port: 8990 + Math.floor(Math.random() * 9), quiet: true, demo: true });
const kind = order.answers["order.kind"];
const kf = E + `/tools/kind-samples/${kind}.mjs`;
const KS = existsSync(kf) ? await import(pathToFileURL(kf).href) : null;
let data = null;
if (process.env.CLUB_SHAPE) { const { clubSeed } = await import(E + "/tools/club-sample.mjs"); const CS = await import(E + "/tools/club-shape.mjs"); data = await clubSeed(srv, dist, { brand: order.answers["brand.name"], season: CS.seasonFor(CS.clubShape(order)) }); }
else if (KS && KS.seed) data = await KS.seed(srv, dist);
console.log("seeded", kind, data ? Object.keys(data).slice(0, 12).join(",") : "none");
if (LIST) { console.log("member pics:", (KS && KS.pictures && KS.pictures.member || []).map((x) => x[0]).join(" "), "| owner pics:", (KS && KS.pictures && KS.pictures.owner || []).map((x) => x[0]).join(" ")); }
// the member we sign in as: a real-looking name
{ const { DEMO_CODE } = await import(E + "/tools/members-dev.mjs"); const K = srv.env.LICENSES, key = `license:${DEMO_CODE}`; const lic = JSON.parse(await K.get(key) || "{}"); if (lic && lic.code !== undefined || Object.keys(lic).length) await K.put(key, JSON.stringify({ ...lic, name: lic.name && !/sample/i.test(lic.name) ? lic.name : "Mia Chen" })); }
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const tidy = (pg) => pg.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/127\.0\.0\.1:\d+/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/https?:\/\/127\.0\.0\.1:\d+/g, "https://members.example.com"); });
const ctxs = {};
async function page(view) {
  if (ctxs[view]) return ctxs[view];
  const c = await b.newContext(view === "phone" ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
  await localFonts(c, "/tmp/claude-0/sp-homepage/fonts");
  await c.addInitScript(() => { window.__SA_ORIENTED_RUN = true; try { localStorage.setItem("sa_rank_seen", "99"); localStorage.setItem("fh_start_hide", "1"); } catch (e) {} document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#opToast{display:none!important}.fhp-res button.fhp-r .fhp-ic{flex:none!important}"; document.head.appendChild(st); }); });
  const p = await c.newPage(); p.on("pageerror", (e) => process.env.DBG && console.log("  pageerror", e.message.slice(0, 120)));
  ctxs[view] = { c, p, who: null }; return ctxs[view];
}
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const jobs = LIST ? [] : JSON.parse(readFileSync(jobsArg, "utf8"));
for (const j of jobs) {
  try {
    const P = await page(j.view || "desk"), p = P.p;
    if (P.who !== j.who) { await p.goto(srv.url + "/dev/" + (j.who || "member"), { waitUntil: "load" }); await p.waitForTimeout(2500); P.who = j.who; }
    if (j.pic) { const list = (KS.pictures[j.who === "owner" ? "owner" : "member"] || []); const fn = (list.find((x) => x[0] === j.pic) || [])[1]; if (!fn) throw new Error("no picture " + j.pic); await fn(p, srv.url, data, tidy); }
    if (j.path) { await p.goto("about:blank"); await p.goto(srv.url + j.path, { waitUntil: "load" }); await p.waitForTimeout(j.wait || 3500); }
    if (j.rail) { await p.goto(srv.url + "/admin.html", { waitUntil: "load" }); await p.waitForTimeout(2500);
      await p.evaluate(([g, l]) => { const all = [...document.querySelectorAll("#ckRail button, #ckRail a")]; const grp = all.find((x) => x.textContent.trim() === g); if (grp) grp.click(); const it = all.filter((x) => x.textContent.trim() === l).pop(); if (it) it.click(); }, j.rail);
      await p.keyboard.press("Escape").catch(() => {}); await p.mouse.move(1300, 850); await p.waitForTimeout(j.wait || 3500); }
    if (j.click) { for (const sel of j.click) { await p.locator(sel).first().click({ timeout: 5000 }).catch((e) => console.log("  click miss", sel)); await p.waitForTimeout(1200); } }
    const later = p.getByRole("button", { name: "Later" }); if (await later.count()) { await later.first().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(500); }
    await tidy(p).catch(() => {});
    if (j.top !== undefined) await p.evaluate((y) => window.scrollTo(0, y), j.top);
    const dir = `/home/claude/nv/takes/${j.name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const y0 = await p.evaluate(() => window.scrollY), max = await p.evaluate(() => document.scrollingElement.scrollHeight - innerHeight);
    const dist = Math.max(0, Math.min(j.scroll || 0, max - y0));
    const N = j.frames || 1;
    for (let i = 0; i < N; i++) {
      if (dist) { const t = Math.max(0, Math.min(1, (i - N * .15) / (N * .7))); await p.evaluate((y) => window.scrollTo(0, y), Math.round(y0 + ease(t) * dist)); }
      await p.screenshot({ path: `${dir}/f${String(i).padStart(5, "0")}.jpg`, type: "jpeg", quality: 90 });
    }
    console.log("filmed", j.name, N, "frames", (j.view || "desk"), "::", (await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 160))));
  } catch (e) { console.log("  ✗", j.name, String(e.message).split("\n")[0].slice(0, 140)); }
}
await b.close(); await srv.close(); rmSync(tmp, { recursive: true, force: true }); process.exit(0);
