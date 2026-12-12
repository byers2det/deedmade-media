// node rec.mjs <set>   sets: portal | pphone | members | brands
// Clock-stepped recordings of the real platforms: fake clock paused, every frame advances it 1/30 s and steps every
// CSS animation by the same amount, then a JPEG q92 screenshot. Out: /dev/shm/nv/takes/<take>/f00000.jpg + meta.json
import { mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
const E = "/home/claude/deedmade-engine";
const { startMembers, DEMO_CODE } = await import(E + "/tools/members-dev.mjs");
const { localFonts } = await import(E + "/tools/shots-fonts.mjs");
const { chromium } = await import(E + "/node_modules/playwright-core/index.mjs");
const SET = process.argv[2]; const ONLY = process.argv[3] || "";
const T0 = new Date("2026-12-15T14:10:00");
const FIX = ".fhp-res button.fhp-r .fhp-ic{flex:none!important}#fhSetup.fhp-launch.fhp-done{grid-template-columns:auto 1fr auto}"; // the ask bar's result icon is meant to be 36px (shell.css sets width; a later span{flex:1} rule stretches it)
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const init = () => { window.__SA_ORIENTED_RUN = true; try { localStorage.setItem("sa_rank_seen", "99"); localStorage.setItem("fh_start_hide", "1"); } catch (e) {} document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#opToast{display:none!important}" + (window.__FIXCSS || ""); document.head.appendChild(st); }); };
async function ctx(phone, t0 = T0) {
  const c = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await localFonts(c, "/tmp/claude-0/sp-homepage/fonts"); await c.addInitScript(`window.__FIXCSS=${JSON.stringify(FIX)};`); await c.addInitScript(init);
  const p = await c.newPage(); p.on("pageerror", (e) => console.log("  pageerror", e.message.slice(0, 120)));
  await p.clock.install({ time: t0 }); await p.clock.resume(); return { c, p };
}
const STEP = () => { for (const a of document.getAnimations()) { if (!a.__dm) { a.__dm = 1; try { a.pause(); } catch (e) {} a.__ct = +a.currentTime || 0; } else a.__ct += 1000 / 30; try { a.currentTime = a.__ct; } catch (e) {} } };
// film(p, name, n, onFrame(i) -> may act; boxes: {key: selector} measured at given frames)
async function film(p, name, n, onFrame = async () => {}, measure = {}) {
  const dir = `/dev/shm/nv/takes/${name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const now = await p.evaluate(() => Date.now()); await p.clock.pauseAt(now + 1500);
  const meta = { n, boxes: {} };
  for (let i = 0; i < n; i++) {
    await onFrame(i);
    await p.clock.runFor(1000 / 30); await p.evaluate(STEP);
    if (measure[i]) for (const [k, sel] of Object.entries(measure[i])) meta.boxes[k] = await box(p, sel);
    await p.screenshot({ path: `${dir}/f${String(i).padStart(5, "0")}.jpg`, type: "jpeg", quality: 92 });
  }
  writeFileSync(`${dir}/meta.json`, JSON.stringify(meta)); await p.clock.resume(); console.log("filmed", name, n, JSON.stringify(meta.boxes));
}
async function still(p, name, measure = {}) { await film(p, name, 1, async () => {}, { 0: measure }); }
const box = (p, sel) => p.evaluate((s) => { const el = typeof s === "string" ? document.querySelector(s) : null; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel);
const W = (p, t) => p.waitForTimeout(t);
async function server(ID, { live = true, port = 8940, prog = true } = {}) {
  const srv = await startMembers({ dist: "/dev/shm/nv/dist/" + ID, port, quiet: true, demo: true });
  const K = srv.env.LICENSES, key = `license:${DEMO_CODE}`, lic = JSON.parse(await K.get(key));
  await K.put(key, JSON.stringify({ ...lic, name: "Mia Chen" }));
  if (prog) await K.put(`progress:${DEMO_CODE}`, JSON.stringify({ completed: [1], opened: [1, 2], profile: { callsign: "Mia", displayName: "Mia" }, watch: {}, updatedAt: new Date().toISOString() }));
  if (!live) await K.put("live:state", JSON.stringify({ live: false }));
  return srv;
}

if (SET === "portal") {
  const srv = await server("JUNIPER", { prog: false }); const K = srv.env.LICENSES;
  await K.put("x:setup:ok", JSON.stringify(["look"])); await K.put("content:lessonvideos", JSON.stringify({ videos: { 1: "demo-video-1" } }));
  const { c, p } = await ctx(false);
  await p.goto(srv.url + "/dev/member", { waitUntil: "load" }); await W(p, 2000);
  const home = async () => { await p.goto(srv.url + "/dev/owner", { waitUntil: "load" }); await p.waitForFunction(() => window.FHP && window.FHP.launch() && document.querySelector("#fhpScr iframe.on"), null, { timeout: 40000 }); await W(p, 2500); await p.evaluate(() => window.scrollTo(0, 0)); await W(p, 300); };
  await home();
  console.log(await p.evaluate(() => [document.getElementById("fhpHello").textContent, document.getElementById("fhpSum").textContent, document.querySelector("#fhpNums").innerText.replace(/\s+/g, " ")].join(" | ")));
  const M = { hello: "#fhpHello", sum: "#fhpSum", ask: "#fhpAsk1 .fhp-askbar", setup: "#fhSetup", app: "#fhpApp", stage: "#fhpStage", verbs: "#fhpVerbs" };
  await still(p, "p_home", M);
  // the ask bar: click, type, Enter
  const q = "add a member";
  await film(p, "p_ask", 96, async (i) => {
    if (i === 6) await p.click("#fhpAsk1 .fhp-q");
    if (i >= 12 && i < 12 + q.length * 2 && (i - 12) % 2 === 0) await p.keyboard.type(q[(i - 12) / 2]);
    if (i === 58) await p.keyboard.press("Enter");
  }, { 5: { ask: "#fhpAsk1 .fhp-askbar" }, 50: { res: "#fhpAsk1R" }, 95: { head: "#fhpHead", field: "input:focus" } });
  console.log(await p.evaluate(() => document.activeElement && (document.activeElement.outerHTML.slice(0, 200))));
  if (ONLY === "quick") { await c.close(); await srv.close(); await b.close(); process.exit(0); }
  // the launch path: Home, scrolled so the path and the Marketing card's switch are both on screen
  await home();
  const y = await p.evaluate(() => { const r = document.getElementById("fhSetup").getBoundingClientRect(); return Math.round(r.top + scrollY - 40); });
  await p.waitForSelector(".fhp-mkt [data-fhp-welcome]", { timeout: 30000 }); await p.evaluate((y) => window.scrollTo(0, y), y); await W(p, 800);
  const sw = await box(p, ".fhp-mkt [data-fhp-welcome]"); console.log("switch", JSON.stringify(sw));
  await film(p, "p_launch", 84, async (i) => { if (i === 14) await p.mouse.click(sw.x + sw.w / 2, sw.y + sw.h / 2); }, { 0: { setup: "#fhSetup", sw: ".fhp-mkt [data-fhp-welcome]", mkt: ".fhp-mkt" }, 83: { setup: "#fhSetup" } });
  console.log("after:", await p.evaluate(() => document.getElementById("fhSetup").innerText.replace(/\s+/g, " ")));
  // the three styles on Home (the path has gone: launched)
  await p.evaluate(() => window.scrollTo(0, 0)); await W(p, 400);
  for (const s of ["editorial", "clean", "bold"]) { await p.evaluate((s) => window.FHP.style(s), s); await W(p, 1500); await still(p, "p_style_" + s, M); }
  await p.evaluate(() => window.FHP.style("editorial"));
  await c.close(); await srv.close();
}
if (SET === "pphone") {
  const srv = await server("JUNIPER", { port: 8941, prog: false }); const K = srv.env.LICENSES;
  await K.put("x:setup:ok", JSON.stringify(["look", "launched"])); await K.put("content:lessonvideos", JSON.stringify({ videos: { 1: "demo-video-1" } }));
  const { c, p } = await ctx(true);
  await p.goto(srv.url + "/dev/owner", { waitUntil: "load" }); await p.waitForFunction(() => window.FHP && window.FHP.launch(), null, { timeout: 40000 }); await W(p, 3000);
  await p.waitForSelector(".fhp-mkt [data-fhp-welcome]", { timeout: 30000 }); await p.evaluate(() => document.querySelector(".fhp-mkt [data-fhp-welcome]").click()); await W(p, 4000);
  await p.goto(srv.url + "/admin.html", { waitUntil: "load" }); await p.waitForFunction(() => window.FHP && window.FHP.launch(), null, { timeout: 40000 }); await W(p, 4000);
  console.log("launch todo", await p.evaluate(() => window.FHP.launch().todo.length), await p.evaluate(() => document.getElementById("fhSetup").hidden));
  const max = await p.evaluate(() => document.scrollingElement.scrollHeight - innerHeight); console.log("max", max);
  const end = Math.min(max, 1150), N = 96;
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  await film(p, "pp_scroll", N, async (i) => { const t = Math.max(0, Math.min(1, (i - 24) / 60)); await p.evaluate((y) => window.scrollTo(0, y), Math.round(ease(t) * end)); });
  await c.close(); await srv.close();
}
if (SET === "members") {
  const srv = await server("FRET", { port: 8942 }); const env = srv.env;
  // the community a few weeks in: photos, faces, reactions (as tools/home-shots.mjs seeds one)
  { const MEDIA = E + "/tools/media/home-community", FL = E + "/showcase/files/fretlight-guitar-school/film/";
    const { cmDb, getCfg, putCfg } = await import(E + "/engine/overlay/functions/api/_lib/community-db.js");
    const D = await cmDb(env), now = Date.now(), H = 3600e3;
    const jpg = (src) => { if (!/\.webp$/.test(src)) return readFileSync(src); const o = "/dev/shm/nv/x/c-" + src.replace(/[^a-z0-9]/gi, "").slice(-30) + ".jpg"; spawnSync("ffmpeg", ["-v", "error", "-y", "-i", src, "-q:v", "3", o]); return readFileSync(o); };
    const put = async (f) => { const id = "nv" + f.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(-30); await env.BACKUPS.put(`community/${id}`, jpg(f), { httpMetadata: { contentType: "image/jpeg" } }); return id; };
    await D.prepare("INSERT OR IGNORE INTO cm_users (code, name, headline, joined_at, approved, pid) VALUES ('OWNER', ?, '', ?, 1, 'host')").bind("Rowan", now - 90 * 24 * H).run();
    const faces = ["av-alex.jpg", "av-priya.jpg", "av-sam.jpg", "av-jonas.jpg", "av-lucia.jpg", "av-ava.jpg"], codes = ["DEMO-100", "DEMO-101", "DEMO-102", "DEMO-104", "DEMO-105", "DEMO-107"], heads = ["Fingerstyle fan", "Back to guitar after 20 years", "Learning with my daughter", "Blues on Sundays", "First guitar this year", "Campfire songs"];
    for (let i = 0; i < codes.length; i++) await D.prepare("UPDATE cm_users SET photo = ?, headline = ?, seen_at = ? WHERE code = ?").bind(await put(MEDIA + "/" + faces[i]), heads[i], now, codes[i]).run();
    const cfg = await getCfg(env); await putCfg(env, { ...cfg, cover: await put(FL + "d015.webp"), welcome: "Share what you're playing this week. Every first song gets a cheer here." });
    for (const t of ["cm_reacts", "cm_comments", "cm_posts"]) await D.prepare(`DELETE FROM ${t}`).run();
    const sp = (cfg.spaces || []).map((x) => x.id), Sp = (i) => sp[i] || sp[0];
    const posts = [["Welcome to Fretlight", "Introduce yourself: what you play, and the one song you want to learn next.", [FL + "d005.webp"], "OWNER", 96, 1, { "❤️": 9, "👍": 4 }, 14],
      ["My first full song!", "Wonderwall, start to finish, no stopping. The chord changes from lesson 3 finally clicked.", [FL + "d025.webp"], "DEMO-102", 3, 0, { "🔥": 12, "❤️": 6, "🎉": 5 }, 9],
      ["Live Q&A tonight at 7", "Bring your strumming questions. I'll go through the patterns from lesson 2 live.", [], "OWNER", 11, 0, { "❤️": 7, "🙏": 2 }, 6],
      ["Steel or nylon strings?", "Picking up a second guitar. Which did you all start on?", [], "DEMO-104", 26, 0, { "👍": 3 }, 5]];
    for (let k = 0; k < posts.length; k++) { const [title, body, pics, by, ago, pin, re, cc] = posts[k];
      const imgs = []; for (const f of pics) imgs.push(await put(f));
      const at = now - ago * H, n = Object.values(re).reduce((a, b) => a + b, 0);
      await D.prepare("INSERT INTO cm_posts (id, space, code, title, body, images, at, last_at, pinned, reacts, comments) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind("nv" + k, Sp(k === 1 ? 1 : 0), by, title, body, JSON.stringify(imgs), at, at + H, pin, n, cc).run();
      let j = 0; for (const [e, c] of Object.entries(re)) for (let m = 0; m < c; m++) await D.prepare("INSERT OR IGNORE INTO cm_reacts (kind, target, code, emoji, at) VALUES ('p', ?, ?, ?, ?)").bind("nv" + k, codes[j % codes.length] + (j >= codes.length ? "x" + j : ""), e, at + 60e3 + j++).run();
    } }
  const { c, p } = await ctx(true, new Date());
  await p.goto(srv.url + "/dev/member", { waitUntil: "load" }); await W(p, 5000);
  const MH = { hero: ".mh-hero, #mhHero, [class*=hero]", short: ".mh-shorts, [class*=short]", tabs: ".mh-tabs, nav[class*=tab]" };
  if (!ONLY || ONLY === "home") {
    await p.goto(srv.url + "/", { waitUntil: "load" }); await W(p, 5000);
    console.log(await p.evaluate(() => [...document.querySelectorAll("[class]")].map((e) => e.className).filter((x) => typeof x === "string" && /^mh-/.test(x)).slice(0, 60).join(" ")));
    await still(p, "m_home_live");
  }
  if (!ONLY || ONLY === "calls") {
    await p.goto(srv.url + "/#calls", { waitUntil: "load" }); await W(p, 4000); await p.evaluate(() => window.scrollTo(0, 0));
    const pick = await p.evaluate(() => { const b = [...document.querySelectorAll("#callCard button")].find((x) => x.getClientRects().length); const r = b.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    let slot = null, bk = null;
    await film(p, "m_calls", 132, async (i) => {
      if (i === 8) await p.touchscreen.tap(pick.x + pick.w / 2, pick.y + pick.h / 2);
      if (i === 58) { const l = p.locator("#csBody .cs-s:not([disabled])").nth(4); const r = await l.boundingBox(); slot = r; await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); }
      if (i === 84) { bk = await p.evaluate(() => { const b = [...document.querySelectorAll("#callSheet button")].find((x) => /book this time/i.test(x.textContent) && x.getClientRects().length); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }); if (bk) await p.touchscreen.tap(bk.x + bk.width / 2, bk.y + bk.height / 2); }
    }, { 0: { pick: "#callCard button" }, 57: { sheet: "#callSheet .cs-p" } });
    console.log("book", JSON.stringify(bk));
    console.log("slot", JSON.stringify(slot), "pick", JSON.stringify(pick));
    console.log(await p.evaluate(() => (document.getElementById("callSheet") || {}).innerText.replace(/\s+/g, " ").slice(0, 300)));
  }
  if (!ONLY || ONLY === "comm") {
    await p.goto(srv.url + "/community.html", { waitUntil: "load" }); await W(p, 4000);
    const later = p.getByRole("button", { name: "Later" }); if (await later.count()) { await later.first().click({ timeout: 3000 }).catch(() => {}); await W(p, 800); }
    const max = await p.evaluate(() => document.scrollingElement.scrollHeight - innerHeight); console.log("comm max", max);
    const end = Math.min(max, 1300), N = 90, ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    await film(p, "m_comm", N, async (i) => { const t = Math.max(0, Math.min(1, (i - 10) / 72)); await p.evaluate((y) => window.scrollTo(0, y), Math.round(ease(t) * end)); });
  }
  await c.close(); await srv.close();
  if (!ONLY || ONLY === "cont") {
    const s2 = await server("FRET", { live: false, port: 8943 }); const { c, p } = await ctx(true, new Date());
    await p.goto(s2.url + "/dev/member", { waitUntil: "load" }); await W(p, 5000); await p.goto(s2.url + "/", { waitUntil: "load" }); await W(p, 5000);
    await still(p, "m_home_cont"); await c.close(); await s2.close();
  }
}
if (SET === "brands") {
  let port = 8950;
  for (const ID of (ONLY ? ONLY.split(",") : ["JUNIPER", "STEADY", "PLAYBOOK", "THUNDER"])) {
    const srv = await server(ID, { port: port++ }); const { c, p } = await ctx(true, new Date());
    await p.goto(srv.url + "/dev/member", { waitUntil: "load" }); await W(p, 4000); await p.goto(srv.url + "/", { waitUntil: "load" }); await W(p, 6000);
    await still(p, "b_" + ID); await c.close(); await srv.close();
  }
}

if (SET === "ai") {
  const srv = await server("FRET", { port: 8944 }); const env = srv.env;
  await env.LICENSES.put("content:lessonvideos", JSON.stringify({ videos: { 1: "demo-video-1", 2: "demo-video-2" } }));
  const ANSWER = "Keep your wrist loose and let the strum swing from your elbow, like shaking water off your hand [1]. Practise the down, down-up pattern slowly with the metronome, and only speed up when it feels easy [1]. If chord changes trip you up, go back to the one-minute drill [2].";
  env.AI = { run: async (model, inp) => (inp && inp.text ? { data: inp.text.map(() => [1, 0.2, 0.1, 0.05]) } : { response: ANSWER }) };
  await env.LICENSES.put("x:ai", JSON.stringify({ on: true, name: "Ask the course", intro: "Ask anything about the lessons", notes: "", daily: 25, quality: "fast" }));
  const { reindex } = await import("/dev/shm/nv/dist/FRET/members/functions/api/_lib/ai.js"); console.log("reindex", JSON.stringify(await reindex(env)));
  const { c, p } = await ctx(true, new Date());
  await p.goto(srv.url + "/dev/member", { waitUntil: "load" }); await W(p, 4000);
  await p.goto(srv.url + "/?lesson=2", { waitUntil: "load" }); await W(p, 7000);
  const has = await p.evaluate(() => !!document.querySelector(".lx-ai input")); console.log("ai box", has);
  if (!has) { await still(p, "m_ai_dbg"); await c.close(); await srv.close(); await b.close(); process.exit(0); }
  // scroll so the box sits in the upper middle of the phone
  await p.evaluate(() => { const r = document.querySelector(".lx-ai").getBoundingClientRect(); window.scrollTo(0, scrollY + r.top - 250); }); await W(p, 800);
  const q = "How do I stop my strumming sounding stiff?";
  await film(p, "m_ai", 120, async (i) => {
    if (i === 6) await p.tap(".lx-ai input");
    if (i >= 10 && i < 10 + q.length && true) await p.keyboard.type(q[i - 10]);
    if (i === 62) await p.tap(".lx-ai button");
    if (i === 64) await p.evaluate(() => { const r = document.querySelector(".lx-ai").getBoundingClientRect(); window.scrollTo({ top: scrollY + r.top - 160, behavior: "instant" }); });
  }, { 0: { box: ".lx-ai" }, 119: { box: ".lx-ai", ans: ".lx-ans" } });
  await c.close(); await srv.close();
}
if (SET === "imp") {
  const srv = await server("FRET", { port: 8945, prog: false });
  const { c, p } = await ctx(false);
  await p.goto(srv.url + "/dev/owner", { waitUntil: "load" }); await W(p, 3000);
  await p.goto(srv.url + "/import.html", { waitUntil: "load" }); await W(p, 3000);
  const rows = ["email,name,plan,next_billing_date"]; const nm = ["Ava Brooks", "Liam Carter", "Noah Patel", "Emma Reyes", "Mia Torres", "Lucas Kim", "Zoe Adams", "Ethan Ward", "Ivy Moreno", "Owen Hale", "Ruby Clarke", "Leo Grant"];
  for (let i = 0; i < 212; i++) { const n = nm[i % nm.length] + (i >= nm.length ? " " + String.fromCharCode(65 + (i % 26)) + "." : ""); rows.push(`m${i}@example.com,${n},Monthly,2027-01-${String(1 + (i % 28)).padStart(2, "0")}`); }
  writeFileSync("/dev/shm/nv/x/skool-export.csv", rows.join("\n"));
  const sk = await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "Skool"); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await film(p, "p_imp", 110, async (i) => {
    if (i === 10) await p.mouse.click(sk.x, sk.y);
    if (i === 44) { const inp = await p.$("input[type=file]"); if (inp) await inp.setInputFiles("/dev/shm/nv/x/skool-export.csv"); }
    if (i >= 60 && i < 100) await p.evaluate((k) => window.scrollTo(0, Math.round(320 * (1 - Math.cos(Math.PI * k / 40)) / 2)), i - 60);
  });
  console.log(await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 900)));
  await c.close(); await srv.close();
}
await b.close(); process.exit(0);
