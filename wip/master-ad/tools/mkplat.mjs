// node mkplat.mjs <slug> <ID> [lessons json]  -> /dev/shm/nv/dist/<ID>
import { writeFileSync, mkdirSync } from "node:fs"; import { spawnSync } from "node:child_process";
const E = "/home/claude/deedmade-engine";
const { loadShowcase } = await import(E + "/tools/showcase.mjs");
const [slug, ID, les] = process.argv.slice(2);
const s = loadShowcase().find((x) => x.slug === slug); if (!s) { console.log("no", slug); process.exit(1); }
const lessons = les ? JSON.parse(les) : null;
const order = { ...s.order, id: ID, answers: { ...s.order.answers, "order.path": "custom", "order.modules": ["course", "library", "support", "wire", "realtime", "live", "studio", "community", "calls", "booking", "events", "forms", "mail", "automations", "ai"], ...(lessons ? { "course.title": lessons[0], "course.lessons": lessons[1].map((title) => ({ title })) } : {}) } };
for (const k of Object.keys(order.answers)) if (k.startsWith("booking.")) delete order.answers[k];
mkdirSync("/dev/shm/nv/orders", { recursive: true }); const f = `/dev/shm/nv/orders/${ID}.json`; writeFileSync(f, JSON.stringify(order, null, 1));
const r = spawnSync(process.execPath, [E + "/tools/build.mjs", f, "--out", "/dev/shm/nv/dist"], { encoding: "utf8", cwd: E });
if (r.status !== 0) { console.log(r.stdout.slice(-1500), r.stderr.slice(-1500)); process.exit(1); }
console.log("built", ID, s.order.answers["brand.name"], s.order.answers["owner.fullName"], s.order.answers["style.design"], s.order.answers["style.palette"]);
