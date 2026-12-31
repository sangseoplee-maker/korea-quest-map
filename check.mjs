import { readdirSync, readFileSync, statSync } from "node:fs"; import { createHash } from "node:crypto";
const U = process.argv[2], sha = (b) => createHash("sha256").update(b).digest("hex"), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(d + "/" + f).isDirectory() ? walk(d + "/" + f) : [d + "/" + f]));
const files = walk("site").filter((f) => !f.endsWith("_headers")); let bad = [];
for (let t = 0; t < 12; t++) { const r = await fetch(U + "/").catch(() => null); if (r?.ok) break; await wait(5000); }
for (const f of files) { const p = f === "site/index.html" ? "/" : f.slice(4); let ok = false, why = ""; for (let t = 0; t < 3 && !ok; t++) { try { const r = await fetch(U + p); const b = Buffer.from(await r.arrayBuffer()); ok = r.status === 200 && sha(b) === sha(readFileSync(f)); why = r.status + " " + b.length + " " + r.headers.get("content-type"); } catch (e) { why = e.message; } if (!ok) await wait(3000); } if (!ok) bad.push(p + " " + why); }
const h = await fetch(U + "/"); console.log("head", JSON.stringify([...h.headers].filter(([k]) => /type|cache|policy|robots|encod/.test(k)))); const v = await fetch(U + "/assets/film/seoul-p.mp4"); console.log("film", v.status, v.headers.get("content-type"), v.headers.get("cache-control"));
const A = "https://sangseoplee-maker.github.io/korea-quest-map/", L = []; for (const l of ["ko", "en", "zh", "ja"]) L.push(A + l + "/app/", A + l + "/demo/"); L.push(A + "ko/app/?area=jongno");
for (const u of L) { const r = await fetch(u).catch((e) => ({ status: e.message })); console.log("link", r.status, u); }
console.log(`::notice::${files.length - bad.length}/${files.length} files match`); if (bad.length) { console.log("::error::" + bad.slice(0, 20).join(" | ")); process.exit(1); }
