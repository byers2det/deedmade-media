// node film-site.mjs <name=slug> ...   films each example's real website on a computer (1440 wide, SITE_H tall: the laptop screen's own shape),
// scrolling gently, as JPEG frames in $TAKES/<name>/ (v7: the "Have a website?" scene plays them inside the laptop)
import { mkdirSync, writeFileSync, rmSync, mkdtempSync, existsSync, cpSync } from "node:fs";
import { join } from "node:path"; import { tmpdir } from "node:os"; import { spawnSync } from "node:child_process";
const E = process.env.ENGINE || "/home/claude/deedmade-engine", OUT = process.env.TAKES, FONTS = process.env.FONT_CACHE;
const { loadShowcase } = await import(E + "/tools/showcase.mjs"); const { localFonts } = await import(E + "/tools/shots-fonts.mjs"); const { serve, browser } = await import(E + "/tools/outreach/serve.mjs");
const b = await browser(); const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
for (const arg of process.argv.slice(2)) { const [name, slug] = arg.split("=");
  try {
    const s = loadShowcase().find((x) => x.slug === slug); if (!s) throw new Error("no example " + slug);
    const order = { ...s.order, id: slug.replace(/[^a-z0-9]/gi, "").slice(0, 12).toUpperCase() }, tmp = mkdtempSync(join(tmpdir(), "site-"));
    writeFileSync(join(tmp, "o.json"), JSON.stringify(order));
    const r = spawnSync(process.execPath, [E + "/tools/build.mjs", join(tmp, "o.json"), "--out", join(tmp, "dist")], { encoding: "utf8", cwd: E, maxBuffer: 64e6 });
    if (r.status !== 0) throw new Error("build: " + (r.stdout + r.stderr).slice(-300));
    const site = join(tmp, "dist", order.id, "site"); if (!existsSync(site)) throw new Error("no site in the build");
    if (s.files && existsSync(join(E, s.files))) cpSync(join(E, s.files), join(site, "assets/uploads"), { recursive: true }); // the example's own pictures and hero film
    const srv = await serve({ "/": site }), c = await b.newContext({ viewport: { width: 1440, height: +(process.env.SITE_H || 828) }, deviceScaleFactor: 1.5 }); await localFonts(c, FONTS);
    const p = await c.newPage(); await p.goto(srv.url + "/", { waitUntil: "load" }); await p.waitForTimeout(3500);
    await p.addStyleTag({ content: ".preview-bar{display:none!important}" });
    const dir = `${OUT}/${name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const N = +(process.env.SITE_FRAMES || 75), max = await p.evaluate(() => document.scrollingElement.scrollHeight - innerHeight), dist = Math.min(+(process.env.SITE_SCROLL ?? 520), max);   // v8: SITE_SCROLL=0, each site held at its very top
    for (let i = 0; i < N; i++) { const t = Math.max(0, Math.min(1, (i - N * .2) / (N * .7))); await p.evaluate((y) => window.scrollTo(0, y), Math.round(ease(t) * dist)); await p.screenshot({ path: `${dir}/f${String(i).padStart(5, "0")}.jpg`, type: "jpeg", quality: 90 }); }
    writeFileSync(`${dir}/meta.json`, JSON.stringify({ name, view: "desk", frames: N, scrollY: dist ? null : Array(N).fill(0), start: { y: 0 }, end: { y: dist } }));
    console.log("filmed", name, slug, N, "::", (await p.evaluate(() => document.body.innerText.replace(/\s+/g, " "))).slice(0, 90));
    await c.close(); await srv.close(); rmSync(tmp, { recursive: true, force: true });
  } catch (e) { console.log("  ✗", name, String(e.message).split("\n")[0].slice(0, 200)); }
}
await b.close(); process.exit(0);
