#!/usr/bin/env node
// The product pictures on the store's homepage: one example business (Salt & Ember Supper Club) with every
// feature switched on, built by the real engine and photographed in its real members app, live room, call
// booking, community, email editor and Owner's Portal. Nothing is drawn by hand: rerun after changing a template.
//   node tools/home-shots.mjs            saves store/home/*.webp (the ones store-home-v2.mjs uses)
//   node tools/home-shots.mjs --list     only prints the Owner's Portal menu (to choose pictures)
import { mkdirSync, writeFileSync, rmSync, mkdtempSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { loadShowcase } from "/home/claude/deedmade-engine/tools/showcase.mjs";
import { startMembers } from "/home/claude/deedmade-engine/tools/members-dev.mjs";
import { localFonts } from "/home/claude/deedmade-engine/tools/shots-fonts.mjs";

const ROOT = "/home/claude/deedmade-engine";
export const HOME_SLUG = "salt-and-ember-supper-club";
// --slug <example>: the same pictures for another example on the rotating opening, saved in store/home/<slug>/
// (its own content: tools/home-shots-content.mjs). Without it: Salt & Ember, in store/home/.
const SLUG = (() => { const i = process.argv.indexOf("--slug"); return i > 0 ? process.argv[i + 1] : HOME_SLUG; })();
const HOME = SLUG === HOME_SLUG;
const { HOME_CONTENT } = await import("/home/claude/deedmade-engine/tools/home-shots-content.mjs");
const C = HOME ? null : HOME_CONTENT[SLUG];
if (!HOME && !C) { console.error("no homepage content for " + SLUG + " (tools/home-shots-content.mjs)"); process.exit(1); }
const OUT = HOME ? join(ROOT, "store/home") : join(ROOT, "store/home", SLUG);

async function webp(b, page, path, quality = 0.8, { clip, size, buf: given } = {}) {
  const buf = given || await page.screenshot({ type: "jpeg", quality: 92, ...(clip ? { clip } : {}) });
  const enc = await b.newPage();
  const data = await enc.evaluate(async ([b64, q, sz]) => { const img = new Image(); img.src = "data:image/jpeg;base64," + b64; await img.decode(); const c = document.createElement("canvas"); c.width = sz ? sz[0] : img.naturalWidth; c.height = sz ? sz[1] : img.naturalHeight; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL("image/webp", q).split(",")[1]; }, [buf.toString("base64"), quality, size || null]);
  await enc.close();
  writeFileSync(path, Buffer.from(data, "base64"));
}

// the laptop pictures: taken at twice the size, saved as <name>.webp (1280 wide) and <name>@2x.webp (2560 wide,
// for big and high-density screens: the homepage offers both)
async function webp2(b, page, name, quality = 0.8, clip) {
  const buf = await page.screenshot({ type: "jpeg", quality: 92, ...(clip ? { clip } : {}) });
  await webp(b, page, join(OUT, `${name}.webp`), quality, { buf, size: [1280, 800] });
  if (HOME) await webp(b, page, join(OUT, `${name}@2x.webp`), quality - 0.08, { buf, size: [2560, 1600] });
}
const list = process.argv.includes("--list");
// --only <name>: take just that picture (the rest stay as they are), e.g. --only registration
const ONLY = (() => { const i = process.argv.indexOf("--only"); return i > 0 ? process.argv[i + 1] : null; })();
const s = loadShowcase().find((x) => x.slug === SLUG);
if (!s) { console.error("no example " + SLUG); process.exit(1); }
const tmp = mkdtempSync(join(tmpdir(), "home-shots-"));
// the same business on the plan with every feature, so every part of the platform has something to show
const order = { ...s.order, id: "HOME", answers: { ...s.order.answers, "order.path": "custom", "order.modules": ["course", "library", "support", "wire", "realtime", "live", "studio", "community", "calls", "booking", "events", "forms", "esign", "shop", "invoices", "affiliates", "refer", "quiz", "challenges", "replays", "directory", "ai", "mail", "automations"], "members.shell": "dashboard", "console.shell": "rail",
  ...(HOME ? { "course.title": "The Supper Club Kitchen", "course.lessons": [{ "title": "Knife work that saves an hour" }, { "title": "Searing without the smoke alarm" }, { "title": "Sauces from the pan" }, { "title": "Fire and the cast-iron grill" }, { "title": "Hosting a table of ten" }] }
    : { "course.title": C.course[0], "course.lessons": C.course[1].map((title) => ({ title })) }) } };
// (an example that charges a deposit for its appointments shows a payment step instead of the time picker: the
// picture is of picking a time, so its own booking rules are left out here)
if (!HOME) for (const k of Object.keys(order.answers)) if (k.startsWith("booking.")) delete order.answers[k];
writeFileSync(join(tmp, "o.json"), JSON.stringify(order));
const r = spawnSync(process.execPath, [join(ROOT, "tools/build.mjs"), join(tmp, "o.json"), "--out", join(tmp, "dist")], { encoding: "utf8" });
if (r.status !== 0) { console.error(r.stdout.slice(-800), r.stderr.slice(-800)); process.exit(1); }
const { chromium } = await import("/home/claude/deedmade-engine/node_modules/playwright-core/index.mjs");
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const srv = await startMembers({ dist: join(tmp, "dist", "HOME"), port: 8977, quiet: true, demo: true });
mkdirSync(OUT, { recursive: true });
// the member we sign in as: a real-looking name, two lessons in (the dev server's sample member is "Sample Member", 0%)
{ const { DEMO_CODE } = await import("/home/claude/deedmade-engine/tools/members-dev.mjs"); const K = srv.env.LICENSES, key = `license:${DEMO_CODE}`;
  const lic = JSON.parse(await K.get(key)); await K.put(key, JSON.stringify({ ...lic, name: "Mia Chen", callsign: "Mia" }));
  await K.put(`progress:${DEMO_CODE}`, JSON.stringify({ completed: [1, 2], opened: [1, 2, 3], profile: { callsign: "Mia", displayName: "Mia" }, watch: {}, updatedAt: new Date().toISOString() }));
  // call times over the next three days, some already booked by other members (the dev server opens two empty blocks)
  const R2 = srv.env.BACKUPS, o = await R2.get("sched/board.json");
  if (o) { const doc = JSON.parse(await o.text()), at = (d, h) => { const t = new Date(Date.now() + d * 864e5); t.setHours(h, 0, 0, 0); return t; };
    const taken = [[1, [0, 2, 3, 6]], [2, [1, 2, 5]], [3, [0, 1, 4, 7]]], who = ["DEMO-101", "DEMO-102", "DEMO-104", "DEMO-105", "DEMO-107"];
    doc.blocks = taken.map(([d, idx], i) => { const st = at(d, d === 2 ? 14 : 10), booked = {};
      idx.forEach((k, j) => { booked[String(+st + k * 30 * 6e4)] = { code: who[(i + j) % who.length], topic: "", tz: "Europe/Brussels", at: new Date().toISOString(), src: "plan" }; });
      return { id: "home" + d, start: st.toISOString(), end: new Date(+st + 4 * 36e5).toISOString(), len: 30, gap: 0, booked, createdAt: new Date().toISOString() }; });
    await R2.put("sched/board.json", JSON.stringify(doc)); } }
// the community, the way a real one looks a few weeks in: a cover picture, members with their photos, photo posts
// (one, two and four pictures), a pinned welcome with a picture, the next supper with its picture, and reactions of
// every kind. Straight into this throwaway server's community database (tools/media/home-community/: pictures made
// for this example, or reused from its ad; every person shown is an imagined adult)
if (HOME) { const MEDIA = join(ROOT, "tools/media/home-community"), env = srv.env;
  const { cmDb, getCfg, putCfg } = await import("/home/claude/deedmade-engine/engine/overlay/functions/api/_lib/community-db.js");
  const D = await cmDb(env), now = Date.now(), H = 3600e3;
  const put = async (f) => { const id = "home" + f.replace(/[^a-z0-9]/g, ""); await env.BACKUPS.put(`community/${id}`, readFileSync(join(MEDIA, f)), { httpMetadata: { contentType: "image/jpeg" } }); return id; };
  await D.prepare("INSERT OR IGNORE INTO cm_users (code, name, headline, joined_at, approved, pid) VALUES ('OWNER', ?, '', ?, 1, 'host')").bind("Rosa", now - 90 * 24 * H).run();
  const faces = { OWNER: ["av-host.jpg", "Chef and host"], "DEMO-100": ["av-alex.jpg", "Weekend griller"], "DEMO-101": ["av-priya.jpg", "Sauces, slowly"], "DEMO-102": ["av-sam.jpg", "Cooks for six every Sunday"], "DEMO-104": ["av-jonas.jpg", "Cast iron convert"], "DEMO-105": ["av-lucia.jpg", "Bread and pastry"], "DEMO-107": ["av-ava.jpg", "Pasta beginner"] };
  for (const [code, [f, head]] of Object.entries(faces)) await D.prepare("UPDATE cm_users SET photo = ?, headline = ?, seen_at = ? WHERE code = ?").bind(await put(f), head, code === "OWNER" ? 0 : now, code).run();
  const cfg = await getCfg(env); await putCfg(env, { ...cfg, cover: await put("cover.jpg"), welcome: "Pull up a chair. Share what you cooked this week, and bring your questions to Thursday's live Q&A." });
  for (const t of ["cm_reacts", "cm_comments", "cm_posts"]) await D.prepare(`DELETE FROM ${t}`).run();
  const sp = (cfg.spaces || []).map((x) => x.id), S = (i) => sp[i] || sp[0];
  const who = ["DEMO-100", "DEMO-101", "DEMO-102", "DEMO-103", "DEMO-104", "DEMO-105", "DEMO-106", "DEMO-107", "DEMO-108", "DEMO-109"];
  const posts = [
    ["welcome", S(0), "OWNER", "Welcome to the Supper Club", "Introduce yourself below and tell us what you're cooking this week. Photos of your plates are always welcome here.", ["welcome.jpg"], 1, 96, { "❤️": 9, "🔥": 5, "👍": 4 }, 14],
    ["grill", S(1), "DEMO-102", "Saturday grill night, done the Supper Club way", "Charred corn with lime butter, blistered peppers and the lamb skewers from lesson 4. The flatbread went first.", ["grill.jpg", "sizzle.jpg", "pan.jpg", "sauce.jpg"], 0, 3, { "🔥": 14, "❤️": 6, "🎉": 3 }, 8],
    ["sauce", S(1), "DEMO-101", "My pan sauce finally didn't split!", "Took Rosa's tip from the live class: off the heat, cold butter, keep the pan moving. Silky.", ["herbs.jpg", "plate.jpg"], 0, 7, { "🎉": 11, "❤️": 7, "👍": 5 }, 6],
    ["supper", S(0), "OWNER", "Next supper: Fire & Smoke, Saturday 6 December", "Twelve seats at the long table, four courses cooked over fire. Members book first, from Events.", ["supper.jpg"], 0, 11, { "❤️": 12, "🔥": 8, "🙏": 2 }, 9],
    ["pasta", S(3), "DEMO-107", "Hello from a pasta beginner", "Rolled my first sheet by hand tonight. Uneven, and delicious.", ["pasta.jpg"], 0, 20, { "❤️": 8, "👍": 6, "😂": 1 }, 4],
    ["pan", S(2), "DEMO-104", "Which cast-iron pan do you all use?", "Mine is 30 years old and I'm finally learning to look after it.", [], 0, 26, { "👍": 3 }, 5],
  ];
  for (const [id, space, code, title, body, pics, pinned, ago, reacts, cc] of posts) {
    const imgs = []; for (const f of pics) imgs.push(await put(f));
    const at = now - ago * H, n = Object.values(reacts).reduce((a, b) => a + b, 0);
    await D.prepare("INSERT INTO cm_posts (id, space, code, title, body, images, at, last_at, pinned, reacts, comments) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind("hp" + id, space, code, title, body, JSON.stringify(imgs), at, at + H, pinned, n, cc).run();
    for (const [e, c] of Object.entries(reacts)) for (let j = 0; j < c; j++) await D.prepare("INSERT OR IGNORE INTO cm_reacts (kind, target, code, emoji, at) VALUES ('p', ?, ?, ?, ?)").bind("hp" + id, j < who.length ? who[j] : "X" + j, e, at + 60e3).run();
  } }
// another example's community: its own words and pictures, members with made-up faces (the owner shows their initial)
if (!HOME) { const MEDIA = join(ROOT, "tools/media/home-community"), env = srv.env;
  const { cmDb, getCfg, putCfg } = await import("/home/claude/deedmade-engine/engine/overlay/functions/api/_lib/community-db.js");
  const D = await cmDb(env), now = Date.now(), H = 3600e3;
  // (the community serves photos as JPEG, as members' phones upload them: an example's WebP pictures are converted first)
  const jpg = (f) => { const src = f.startsWith("/") ? f : join(ROOT, f); if (!/\.webp$/.test(src)) return readFileSync(src); const o = join(tmp, "c-" + f.replace(/[^a-z0-9]/gi, "").slice(-40) + ".jpg"); spawnSync("ffmpeg", ["-v", "error", "-y", "-i", src, "-q:v", "3", o]); return readFileSync(o); };
  const put = async (f) => { const id = "home" + f.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(-30); await env.BACKUPS.put(`community/${id}`, jpg(f), { httpMetadata: { contentType: "image/jpeg" } }); return id; };
  await D.prepare("INSERT OR IGNORE INTO cm_users (code, name, headline, joined_at, approved, pid) VALUES ('OWNER', ?, '', ?, 1, 'host')").bind(C.host, now - 90 * 24 * H).run();
  const faces = ["av-alex.jpg", "av-priya.jpg", "av-sam.jpg", "av-jonas.jpg", "av-lucia.jpg", "av-ava.jpg"], codes = ["DEMO-100", "DEMO-101", "DEMO-102", "DEMO-104", "DEMO-105", "DEMO-107"];
  for (let i = 0; i < codes.length; i++) await D.prepare("UPDATE cm_users SET photo = ?, headline = ?, seen_at = ? WHERE code = ?").bind(await put(join(MEDIA, faces[i])), C.heads[i] || "", now, codes[i]).run();
  const cfg = await getCfg(env); await putCfg(env, { ...cfg, cover: await put(C.cover), welcome: C.welcome });
  for (const t of ["cm_reacts", "cm_comments", "cm_posts"]) await D.prepare(`DELETE FROM ${t}`).run();
  const sp = (cfg.spaces || []).map((x) => x.id), Sp = (i) => sp[i] || sp[0];
  const by = ["OWNER", "DEMO-102", "OWNER", "DEMO-104"], ago = [96, 3, 11, 26], pin = [1, 0, 0, 0], re = [{ "❤️": 9, "👍": 4 }, { "🔥": 12, "❤️": 6, "🎉": 3 }, { "❤️": 7, "🙏": 2 }, { "👍": 3 }], cc = [14, 8, 6, 5];
  for (let k = 0; k < C.posts.length; k++) { const [title, body, pics] = C.posts[k];
    const imgs = []; for (const f of pics) imgs.push(await put(f));
    const at = now - ago[k] * H, n = Object.values(re[k]).reduce((a, b) => a + b, 0);
    await D.prepare("INSERT INTO cm_posts (id, space, code, title, body, images, at, last_at, pinned, reacts, comments) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind("hp" + k, Sp(k === 1 ? 1 : 0), by[k], title, body, JSON.stringify(imgs), at, at + H, pin[k], n, cc[k]).run();
    let j = 0; for (const [e, c] of Object.entries(re[k])) for (let m = 0; m < c; m++) await D.prepare("INSERT OR IGNORE INTO cm_reacts (kind, target, code, emoji, at) VALUES ('p', ?, ?, ?, ?)").bind("hp" + k, codes[j % codes.length] + (j >= codes.length ? "x" + j : ""), e, at + 60e3 + j++).run();
  } }
// email marketing a few months in: one list of people who signed up on the website, customers and members, three
// newsletters sent this month with their opens, clicks and the sales they brought, and the welcome series on.
// Made-up people at example.com, straight into this throwaway server's email database.
{ const { ready } = await import(pathToFileURL(join(tmp, "dist", "HOME", "members/functions/api/_lib/mail.js")).href);
  const D = await ready(srv.env), now = Date.now(), DAY = 864e5, iso = (t) => new Date(t).toISOString();
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const FIRST = ["Ana", "Ben", "Chloe", "Dev", "Ella", "Femi", "Grace", "Hugo", "Isla", "Jon", "Kai", "Lena", "Mateo", "Nora", "Omar", "Pia", "Quinn", "Rae", "Sofia", "Tom"], LAST = ["Adler", "Brooks", "Costa", "Dahl", "Evans", "Fox", "Garcia", "Hale", "Ito", "Jensen", "Khan", "Lopez", "Moreau", "Novak", "Okafor", "Price"];
  const N = 1240, rows = [];
  for (let i = 0; i < N; i++) {
    const age = Math.floor(Math.pow(rnd(), 1.7) * 200) * DAY + Math.floor(rnd() * DAY), src = i % 9 === 0 ? "buyer" : i % 5 === 0 ? "member" : "form";
    const f = FIRST[i % FIRST.length], l = LAST[(i * 7) % LAST.length], at = iso(now - age);
    rows.push(D.prepare("INSERT OR IGNORE INTO contacts (email, first, last, status, source, member_status, consent_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(`${f}.${l}${i}@example.com`.toLowerCase(), f, l, i % 41 === 0 ? "unsubscribed" : "subscribed", src, src === "member" ? "member" : null, at, at, at));
  }
  for (let i = 0; i < rows.length; i += 200) await D.batch(rows.slice(i, i + 200));
  const sent = HOME ? [["nl1", "Five sauces from one pan", "Your Sunday supper, sorted", 3], ["nl2", "The cast-iron guide (free)", "", 11], ["nl3", "Seats for Fire & Smoke are open", "12 seats at the long table", 24]]
    : [["nl1", C.mail[0], "", 3], ["nl2", C.mail[1], "", 11], ["nl3", C.mail[2], "", 24]];
  for (const [id, subject, b, ago] of sent) {
    const at = iso(now - ago * DAY);
    await D.prepare("INSERT OR IGNORE INTO emails (id, kind, name, subject, subject_b, status, created_at, updated_at, started_at, finished_at) VALUES (?, 'broadcast', ?, ?, ?, 'sent', ?, ?, ?, ?)").bind(id, subject, subject, b || null, at, at, at, at).run();
    const ss = [];
    for (let c = 1; c <= 1100; c++) {
      const o = rnd() < 0.47, k = o && rnd() < 0.13, rev = k && rnd() < 0.09 ? 4900 : 0;
      ss.push(D.prepare("INSERT OR IGNORE INTO sends (id, email_id, contact_id, variant, status, sent_at, opened_at, clicked_at, revenue) VALUES (?, ?, ?, ?, 'sent', ?, ?, ?, ?)")
        .bind(`${id}-${c}`, id, c, b && c % 2 ? "b" : "a", at, o ? at : null, k ? at : null, rev));
    }
    for (let i = 0; i < ss.length; i += 200) await D.batch(ss.slice(i, i + 200));
  }
  await D.prepare("UPDATE flows SET status = 'on' WHERE id = 'welcome'").run().catch(() => {}); }
const got = [];
if (process.env.FILM) { const KS = null, data = null;
const tidy = (pg) => pg.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/127\.0\.0\.1:\d+/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/https?:\/\/127\.0\.0\.1:\d+/g, "https://members.example.com"); });
const ctxs = {};
async function page(view) {
  if (ctxs[view]) return ctxs[view];
  const c = await b.newContext(view === "phone" ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
  await localFonts(c, "/tmp/claude-0/sp-homepage/fonts");
  { const HB = readFileSync("/home/claude/deedmade-engine/tools/media/salt-ember-host.jpg").toString("base64"); await c.route("**/dev/stage", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}</style><img src="data:image/jpeg;base64,${HB}">` })); }
  await c.addInitScript(() => { window.__SA_ORIENTED_RUN = true; try { localStorage.setItem("sa_rank_seen", "99"); localStorage.setItem("fh_start_hide", "1"); } catch (e) {} document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#opToast{display:none!important}.fhp-res button.fhp-r .fhp-ic{flex:none!important}"; document.head.appendChild(st); }); });
  const p = await c.newPage(); p.on("pageerror", (e) => process.env.DBG && console.log("  pageerror", e.message.slice(0, 120)));
  ctxs[view] = { c, p, who: null }; return ctxs[view];
}
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const jobs = JSON.parse(readFileSync(process.env.FILM, "utf8"));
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

 await b.close(); await srv.close(); process.exit(0); }
if (process.env.EXPLORE) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }); await localFonts(ctx, "/tmp/claude-0/sp-homepage/fonts");
  await ctx.addInitScript(() => { try { localStorage.setItem("sa_rank_seen", "99"); localStorage.setItem("fh_start_hide", "1"); } catch (e) {} });
  const p = await ctx.newPage(); await p.goto(srv.url + "/dev/owner", { waitUntil: "load" }); await p.waitForTimeout(2500);
  await p.goto(srv.url + "/admin.html", { waitUntil: "load" }); await p.waitForTimeout(3000);
  const items = await p.evaluate(() => [...document.querySelectorAll("#ckRail button, #ckRail a")].map((x) => x.textContent.trim()).filter(Boolean));
  console.log("RAIL", JSON.stringify(items));
  const pages = JSON.parse(process.env.EXPLORE);
  let n = 0; for (const [g, l] of pages) { try { await p.goto(srv.url + "/admin.html", { waitUntil: "load" }); await p.waitForTimeout(2200);
    const hit = await p.evaluate(([g, l]) => { const all = [...document.querySelectorAll("#ckRail button, #ckRail a")]; const grp = all.find((x) => x.textContent.trim() === g); if (grp) grp.click(); const it = all.filter((x) => x.textContent.trim() === l).pop(); if (it) { it.click(); return true; } return false; }, [g, l]);
    await p.keyboard.press("Escape").catch(() => {}); await p.waitForTimeout(3500);
    await p.screenshot({ path: `/home/claude/nv/x/rail-${String(n).padStart(2, "0")}.jpg`, type: "jpeg", quality: 70 });
    const txt = await p.evaluate(() => { const fr = [...document.querySelectorAll("iframe")].map((f) => { try { return f.contentDocument.body.innerText; } catch (e) { return ""; } }).join(" "); return (document.body.innerText + " " + fr).replace(/\s+/g, " ").slice(0, 260); });
    console.log(n, g, "/", l, hit, "::", txt); } catch (e) { console.log(n, l, "ERR", e.message.slice(0, 80)); } n++; }
  await b.close(); await srv.close(); process.exit(0);
}

// what the live room plays: the host at her stove (tools/media/salt-ember-host.jpg, a generated picture of an
// imagined chef), framed like a broadcast, in place of the dev server's drawn stand-in
const HOST = readFileSync(HOME ? join(ROOT, "tools/media/salt-ember-host.jpg") : join(ROOT, C.stage)).toString("base64");
const onAir = (c) => c.route("**/dev/stage", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#000;overflow:hidden;font-family:system-ui,sans-serif}img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 10%}.b{position:absolute;left:3%;top:5%;background:#e33;color:#fff;font:700 max(9px,1.3vw)/1 system-ui;padding:.45em .7em;border-radius:4px;letter-spacing:.1em}.l{position:absolute;left:3%;bottom:6%;background:rgba(0,0,0,.6);color:#fff;padding:.5em .9em;border-left:4px solid #e33;font-weight:700;font-size:max(11px,2vw)}.l small{display:block;font-weight:500;font-size:.65em;opacity:.85}</style><img src="data:image/${HOME || !/\.webp$/.test(C.stage) ? "jpeg" : "webp"};base64,${HOST}" alt=""><div class="b">● LIVE</div><div class="l">${String(s.title || "Live").replace(/&/g, "&amp;").replace(/</g, "&lt;")}<small>Live Q&amp;A</small></div>` }));
// the community's first-visit welcome would cover the posts: answer it "Later", as a member would
const later = async (pg) => { const b = pg.getByRole("button", { name: "Later" }); if (await b.count()) { await b.first().click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(600); } };
try {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await localFonts(ctx); await ctx.addInitScript(() => { window.__SA_ORIENTED_RUN = true; try { localStorage.setItem("sa_rank_seen", "99"); } catch (e) {} document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#opToast,#ckToasts{display:none!important}"; document.head.appendChild(st); }); }); await onAir(ctx);
  const p = await ctx.newPage();
  if (process.env.HS_DEBUG) { p.on("pageerror", (e) => console.log("  page error:", String(e.message).slice(0, 200))); p.on("console", (m) => { if (m.type() === "error") console.log("  console:", m.text().slice(0, 200)); }); p.on("response", (r) => { if (r.status() >= 400) console.log("  " + r.status(), r.url().slice(0, 120)); }); }
  const snap = async (name) => { await p.evaluate(() => document.fonts && document.fonts.ready); await webp2(b, p, name); got.push(name); };
  const step = async (name, fn) => { if (ONLY && name !== ONLY) return; try { await fn(); if (!list) await snap(name); } catch (e) { console.log(`  · no ${name} picture (${String(e.message).split("\n")[0].slice(0, 100)})`); if (list) await p.screenshot({ path: join(tmpdir(), `hs-fail-${name}.jpg`), type: "jpeg", quality: 60 }).catch(() => {}); } };
  const into = (id) => p.evaluate((x) => { const el = document.getElementById(x); if (!el) throw new Error("no " + x); el.scrollIntoView({ block: "start" }); window.scrollBy(0, -90); }, id);
  await p.goto(srv.url + "/dev/member", { waitUntil: "load" }); await p.waitForTimeout(3000);
  if (list) { console.log("member page ids:", await p.evaluate(() => [...document.querySelectorAll("[id]")].map((e) => e.id).filter((x) => /card|course|call|live|sign|form|book/i.test(x)).join(" "))); }
  // the course's lessons, two of them done (the heading just under the top bar)
  // (the members area has a page for each place since 2026.12.12-m: docs/MEMBERS-AREA.md; the address opens it)
  await step("course", async () => { await p.goto(srv.url + "/#course", { waitUntil: "load" }); await p.waitForTimeout(3000); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(800); });
  await step("live", async () => { await p.goto(srv.url + "/#live", { waitUntil: "load" }); await p.waitForTimeout(3500); if (await p.evaluate(() => { const b = document.getElementById("sitEnter"); if (!b || !b.getClientRects().length) return false; b.click(); return true; })) await p.waitForTimeout(2500); });
  // bookings: the member's time picker, some times already taken, one picked and a note typed, framed close enough to read
  if (!ONLY || ONLY === "calls") { const name = "calls"; try {
    await p.goto(srv.url + "/#calls", { waitUntil: "load" }); await p.waitForTimeout(3000);
    if (process.env.HS_DEBUG) console.log("  calls page:", await p.evaluate(() => document.documentElement.dataset.view + " " + [...document.querySelectorAll("#callCard button, #callCard a")].map((b) => b.textContent.trim().slice(0, 30) + (b.getClientRects().length ? "" : "(hidden)")).join(" | ")));
    await p.evaluate(() => { const b = [...document.querySelectorAll("#callCard button")].find((x) => x.getClientRects().length); if (!b) throw new Error("no Pick a time"); b.click(); }); await p.waitForTimeout(1500);
    if (process.env.HS_DEBUG) console.log("  call sheet:", await p.evaluate(() => { const c = document.getElementById("callSheet"); return c ? (c.hidden + " " + c.className + " slots:" + c.querySelectorAll(".cs-s").length + " enabled:" + c.querySelectorAll(".cs-s:not([disabled])").length + " " + (c.innerText || "").replace(/\s+/g, " ").slice(0, 200)) : "none"; }));
    await p.locator("#csBody .cs-s:not([disabled])").nth(2).click({ timeout: 5000 }); await p.waitForTimeout(500);
    await p.fill("#csTopic", HOME ? "Can you check my pan sauce? It keeps splitting." : C.ask); await p.waitForTimeout(300);
    const box = await p.evaluate(() => { const el = document.querySelector("#callSheet .cs-p"); el.scrollTop = 0; const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    // a 16:10 frame around the picker, as big as the page allows
    const W = Math.min(1280, Math.max(box.w + 120, (box.h + 60) * 1.6)), H = W / 1.6, cx = box.x + box.w / 2, cy = box.y + Math.min(box.h, H - 60) / 2 + 10;
    const clip = { x: Math.max(0, Math.min(1280 - W, cx - W / 2)), y: Math.max(0, Math.min(800 - H, cy - H / 2)), width: W, height: H };
    if (!list) { await p.evaluate(() => document.fonts && document.fonts.ready); await webp2(b, p, name, 0.82, clip); got.push(name); }
  } catch (e) { console.log(`  · no ${name} picture (${String(e.message).split("\n")[0].slice(0, 100)})`); } }
  // the community from its pinned welcome down: the photo posts, not the paragraph above them (the phone shows the cover)
  await step("community", async () => { await p.goto(srv.url + "/community.html", { waitUntil: "load" }); await p.waitForTimeout(3500); await later(p);
    await p.evaluate(() => { const c = document.querySelectorAll("article.post")[1]; if (c) window.scrollBy(0, c.getBoundingClientRect().top - 78); }); await p.waitForTimeout(1500); });
  await p.goto(srv.url + "/dev/owner", { waitUntil: "load" }); await p.waitForTimeout(3000);
  if (list) console.log("portal menu:", await p.evaluate(() => [...document.querySelectorAll("#ckRail .ck-nav button")].map((x) => x.textContent.trim()).join(" | ")));
  // the Owner's Portal's menu: a group (People, Money...), then the page inside it
  const rail = (group, label, name) => step(name, async () => { await p.goto(srv.url + "/admin.html", { waitUntil: "load" }); await p.waitForTimeout(2500);
    // the menu's own buttons, clicked by their words (a group folds its pages away until it's opened)
    const hit = await p.evaluate(([g, l]) => { const all = [...document.querySelectorAll("#ckRail button, #ckRail a")]; const grp = all.find((x) => x.textContent.trim() === g); if (grp) grp.click(); const it = all.filter((x) => x.textContent.trim() === l).pop(); if (it) { it.click(); return true; }
      // the members page goes by the example's own word for its people (Clients, Students...): open it by its card
      if (l === "Members" && window.FH_CK) { window.FH_CK.show("memCard"); return true; } return false; }, [group, label]);
    if (!hit) throw new Error("no menu item " + label); await p.waitForTimeout(600);
    // (a group's menu that opened on the way closes again: it isn't part of the picture)
    await p.keyboard.press("Escape").catch(() => {}); await p.mouse.move(900, 700); await p.waitForTimeout(1900);
    // the members list fills in a moment later: wait for its rows
    if (name === "portal-members") await p.waitForFunction(() => /DEMO-10\d/.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {}); });
  for (const [group, label, name] of [["Marketing", "Email marketing", "mail"], ["Money", "Agreements", "esign"], ["People", "Members", "portal-members"]]) await rail(group, label, name);
  // registration: a club's season roster, in this example's own look (James, 14 Dec 2026: it was one fixed picture
  // of the track club's, the only part that didn't change with the example on the laptop). Its own copy of the
  // platform: the club's season signs the sample member in as one of its parents.
  await step("registration", async () => {
    // its own copy of the platform with registration on, so no other picture shows a club's season (a supper
    // club's members app with a Register shortcut, say)
    const o2 = { ...order, id: "HOMEREG", answers: { ...order.answers, "order.modules": [...order.answers["order.modules"], "registration"] } };
    writeFileSync(join(tmp, "o2.json"), JSON.stringify(o2));
    const r2 = spawnSync(process.execPath, [join(ROOT, "tools/build.mjs"), join(tmp, "o2.json"), "--out", join(tmp, "dist2")], { encoding: "utf8" });
    if (r2.status !== 0) throw new Error("build with registration failed");
    const srv2 = await startMembers({ dist: join(tmp, "dist2", "HOMEREG"), port: 8978, quiet: true, demo: true });
    try {
    const { clubSeed } = await import("/home/claude/deedmade-engine/tools/club-sample.mjs");
    const d = await clubSeed(srv2, join(tmp, "dist2", "HOMEREG")); if (!d) throw new Error("no club season");
    await p.goto(srv2.url + "/dev/owner", { waitUntil: "load" }); await p.waitForTimeout(1500);
    await p.goto(srv2.url + "/admin.html", { waitUntil: "load" }); await p.waitForTimeout(2500);
    const hit = await p.evaluate(() => { const all = [...document.querySelectorAll("#ckRail button, #ckRail a")]; const grp = all.find((x) => x.textContent.trim() === "Sign-ups"); if (grp) grp.click(); const it = all.filter((x) => x.textContent.trim() === "Registration").pop(); if (!it) return false; it.click(); return true; });
    if (!hit) throw new Error("no menu item Registration"); await p.waitForTimeout(2500);
    const f = p.frameLocator("#regCard iframe");
    await f.locator(`[data-ros="${d.program}"]`).click({ timeout: 10000 }); await f.locator("#ro table").waitFor({ timeout: 10000 }); await p.waitForTimeout(1800);
    await p.evaluate(() => { const fr = document.querySelector("#regCard iframe"); const doc = fr && fr.contentDocument; if (!doc) return; const w = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/127\.0\.0\.1:\d+/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/https?:\/\/127\.0\.0\.1:\d+/g, "https://members.example.com"); });
    } finally { await srv2.close(); }
  });
  await ctx.close();
  // phones: the members app and the Owner's Portal, as members and the owner see them (Salt & Ember only: the
  // other examples' phones are their own showcase pictures)
  if (HOME && !ONLY) {
  const ph = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await localFonts(ph); await ph.addInitScript(() => { window.__SA_ORIENTED_RUN = true; try { localStorage.setItem("sa_rank_seen", "99"); } catch (e) {} document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#opToast,#ckToasts{display:none!important}"; document.head.appendChild(st); }); }); await onAir(ph);
  const q = await ph.newPage();
  const psnap = async (name) => { await q.evaluate(() => document.fonts && document.fonts.ready); if (!list) { await webp(b, q, join(OUT, `${name}.webp`)); got.push(name); } };
  await q.goto(srv.url + "/dev/member", { waitUntil: "load" }); await q.waitForTimeout(3000); await psnap("phone");
  try { await q.goto(srv.url + "/#live", { waitUntil: "load" }); await q.waitForTimeout(3500); if (await q.evaluate(() => { const b = document.getElementById("sitEnter"); if (!b || !b.getClientRects().length) return false; b.click(); return true; })) await q.waitForTimeout(2500); await psnap("phone-live"); } catch (e) { console.log("  · no phone-live: " + String(e.message).slice(0, 80)); }
  try { await q.goto(srv.url + "/community.html", { waitUntil: "load" }); await q.waitForTimeout(2500); await later(q); await psnap("phone-community"); } catch (e) {}
  await q.goto(srv.url + "/dev/owner", { waitUntil: "load" }); await q.waitForTimeout(3000); await psnap("phone-console");
  await ph.close();
  }
} finally { await b.close(); await srv.close(); if (process.env.KEEP_HOME) console.log("kept " + tmp); else rmSync(tmp, { recursive: true, force: true }); }
console.log("✓ home pictures: " + got.join(", "));
