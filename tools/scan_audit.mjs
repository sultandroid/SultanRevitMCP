// Scan-vs-model audit for a scan-to-model existing-conditions job (SultanRevitMCP).
// Every scan point to the nearest model face, reported by height layer and by zone, plus model-face support per element.
// See skills/samaya-revit/references/scan-to-model.md, "Audit".
//
//   node tools/scan_audit.mjs <config.json> [--resample]
//
// config: {
//   "document": "Model title", "port": 48884 (optional), "point_cloud_id": 123,
//   "bounds": { "min": [x, y, z], "max": [x, y, z] },           // box to sample, model mm
//   "spacing_mm": 30, "tile_mm": 4500, "z_bands": [-300, 3000, 7000, 12700],
//   "room_polygon": [[x, y], ...],                              // optional: CCW room outline at floor level
//   "envelope_categories": ["Lighting Fixtures"],               // optional: points inside these elements' boxes count as inside
//   "layers": [["L0 floor", -300, 150], ...], "zones": [["West end", -1e9, -24750], ...] (zones split along x),
//   "sections_x": [-17400, 0], "sections_y": [-250], "out_dir": "audit"
// }
// Writes <out_dir>/audit.json and heat maps: green <= 50 mm, yellow <= 150, orange <= 300, red > 300,
// grey = loose set-up inside the room (not modelled), violet = inside an envelope element. Black lines = model cut.
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
import { call, useDocument } from "../revit-mcp/client/rvt.mjs";

const cfg = JSON.parse(fs.readFileSync(process.argv[2], "utf8").replace(/^﻿/, ""));
const OUT = path.resolve(path.dirname(process.argv[2]), cfg.out_dir || "audit"); fs.mkdirSync(OUT, { recursive: true });
const at = (f) => path.join(OUT, f);
if (cfg.port) process.env.REVIT_MCP_PORT = String(cfg.port);
useDocument(cfg.document);

// ---------- data ----------
let scan;
if (!fs.existsSync(at("scan.bin")) || process.argv.includes("--resample")) {
  const [x0, y0] = cfg.bounds.min, [x1, y1] = cfg.bounds.max, T = cfg.tile_mm || 4500, ZB = cfg.z_bands || [cfg.bounds.min[2], cfg.bounds.max[2]], pts = [];
  for (let x = x0; x < x1; x += T) for (let y = y0; y < y1; y += T) for (let k = 0; k < ZB.length - 1; k++) {
    const r = await call("sample_point_cloud", { id: cfg.point_cloud_id, min: { x, y, z: ZB[k] }, max: { x: Math.min(x + T, x1), y: Math.min(y + T, y1), z: ZB[k + 1] }, count: 200000, spacing_mm: cfg.spacing_mm || 30 });
    if (r.count >= 200000) console.warn(`tile ${x},${y},${ZB[k]} hit the 200 000 cap: use a smaller tile_mm`);
    for (const v of r.points) pts.push(v);
  }
  fs.writeFileSync(at("scan.bin"), Buffer.from(new Int32Array(pts).buffer));
}
scan = new Int32Array(fs.readFileSync(at("scan.bin")).buffer.slice(0));
const mesh = await call("export_model_mesh", { max_triangles: 3000000 });
fs.writeFileSync(at("mesh.json"), JSON.stringify(mesh));
const n = scan.length / 3;
console.log(`scan points ${n}, model triangles ${mesh.triangles}`);

// ---------- nearest model face ----------
const tris = []; mesh.elements.forEach((e, ei) => { for (let i = 0; i < e.triangles.length; i += 9) tris.push([...e.triangles.slice(i, i + 9), ei]); });
const C = 300, key = (i, j, k) => i + "," + j + "," + k, grid = new Map();
tris.forEach((t, ti) => { const xs = [t[0], t[3], t[6]], ys = [t[1], t[4], t[7]], zs = [t[2], t[5], t[8]];
  for (let i = Math.floor(Math.min(...xs) / C); i <= Math.floor(Math.max(...xs) / C); i++) for (let j = Math.floor(Math.min(...ys) / C); j <= Math.floor(Math.max(...ys) / C); j++)
    for (let k = Math.floor(Math.min(...zs) / C); k <= Math.floor(Math.max(...zs) / C); k++) { const kk = key(i, j, k); let a = grid.get(kk); if (!a) grid.set(kk, (a = [])); a.push(ti); } });
function ptTri(px, py, pz, t) { // squared distance, Ericson
  const [ax, ay, az, bx, by, bz, cx, cy, cz] = t, abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const sq = (x, y, z) => x * x + y * y + z * z, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) return sq(apx, apy, apz);
  const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) return sq(bpx, bpy, bpz);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return sq(apx - v * abx, apy - v * aby, apz - v * abz); }
  const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) return sq(cpx, cpy, cpz);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return sq(apx - w * acx, apy - w * acy, apz - w * acz); }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return sq(px - (bx + w * (cx - bx)), py - (by + w * (cy - by)), pz - (bz + w * (cz - bz))); }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; return sq(apx - abx * v - acx * w, apy - aby * v - acy * w, apz - abz * v - acz * w); }
function nearest(px, py, pz) { const i0 = Math.floor(px / C), j0 = Math.floor(py / C), k0 = Math.floor(pz / C); let best = Infinity, be = -1;
  for (let r = 0; r <= 4; r++) { for (let i = i0 - r; i <= i0 + r; i++) for (let j = j0 - r; j <= j0 + r; j++) for (let k = k0 - r; k <= k0 + r; k++) {
      if (Math.max(Math.abs(i - i0), Math.abs(j - j0), Math.abs(k - k0)) !== r) continue; const a = grid.get(key(i, j, k)); if (!a) continue;
      for (const ti of a) { const d = ptTri(px, py, pz, tris[ti]); if (d < best) { best = d; be = tris[ti][9]; } } }
    if (best < (r * C) ** 2) break; }
  return [Math.sqrt(best), be]; }

// ---------- classes: 0 surface, 1 loose set-up in the room, 2 beyond the room, 3 inside an envelope element ----------
const R = cfg.room_polygon;
const inPoly = (x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [xi, yi] = R[i], [xj, yj] = R[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const edgeDist = (x, y) => { let b = Infinity; for (let i = 0; i < R.length; i++) { const [ax, ay] = R[i], [bx, by] = R[(i + 1) % R.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); b = Math.min(b, Math.hypot(x - ax - t * dx, y - ay - t * dy)); } return b; };
const env = mesh.elements.filter((e) => (cfg.envelope_categories || []).includes(e.category)).map((e) => { const t = e.triangles, mn = [1e12, 1e12, 1e12], mx = [-1e12, -1e12, -1e12]; for (let i = 0; i < t.length; i++) { mn[i % 3] = Math.min(mn[i % 3], t[i]); mx[i % 3] = Math.max(mx[i % 3], t[i]); } return [mn, mx]; });
const D = new Float32Array(n), E = new Int32Array(n), K = new Uint8Array(n);
for (let p = 0; p < n; p++) { const x = scan[3 * p], y = scan[3 * p + 1], z = scan[3 * p + 2]; const [d, e] = nearest(x, y, z); D[p] = d; E[p] = e;
  if (env.some(([a, b]) => x >= a[0] && x <= b[0] && y >= a[1] && y <= b[1] && z >= a[2] && z <= b[2])) K[p] = 3;
  else if (R) { const inside = inPoly(x, y), ed = edgeDist(x, y); if (!inside && ed > 400) K[p] = 2; else if (inside && ed > 900 && z > 150 && z < 3200 && d > 250) K[p] = 1; } }

// ---------- statistics ----------
const pct = (a, q) => (a.length ? a[Math.min(a.length - 1, Math.floor(a.length * q))] : null);
const stats = (idx) => { const a = idx.map((p) => D[p]).sort((u, v) => u - v), over = (t) => Math.round((1000 * a.filter((v) => v > t).length) / Math.max(1, a.length)) / 10;
  return { n: a.length, median: Math.round(pct(a, 0.5) ?? 0), p80: Math.round(pct(a, 0.8) ?? 0), p95: Math.round(pct(a, 0.95) ?? 0), over100: over(100), over300: over(300) }; };
const LAY = cfg.layers || [["all", -1e9, 1e9]], ZON = cfg.zones || [["all", -1e9, 1e9]];
const surf = []; for (let p = 0; p < n; p++) if (K[p] === 0) surf.push(p);
const lay = (z) => LAY.findIndex(([, a, b]) => z >= a && z < b), zon = (x) => ZON.findIndex(([, a, b]) => x >= a && x < b);
const report = { date: new Date().toISOString(), points: n, surface: surf.length, loose: K.filter((k) => k === 1).length, beyond: K.filter((k) => k === 2).length, inside_envelopes: K.filter((k) => k === 3).length, overall: stats(surf), layers: [], zones: [], elements: [] };
LAY.forEach((L, l) => report.layers.push({ layer: L[0], ...stats(surf.filter((p) => lay(scan[3 * p + 2]) === l)) }));
ZON.forEach((Z, z) => report.zones.push({ zone: Z[0], ...stats(surf.filter((p) => zon(scan[3 * p]) === z)) }));
const perE = new Map(); for (const p of surf) if (D[p] < 600) { let a = perE.get(E[p]); if (!a) perE.set(E[p], (a = [])); a.push(D[p]); }
mesh.elements.forEach((e, ei) => { const a = (perE.get(ei) || []).sort((u, v) => u - v); report.elements.push({ id: e.id, category: e.category, name: e.name, scan_points: a.length, median: Math.round(pct(a, 0.5) ?? -1), p90: Math.round(pct(a, 0.9) ?? -1) }); });
fs.writeFileSync(at("audit.json"), JSON.stringify(report, null, 1));
console.log("overall", JSON.stringify(report.overall));
for (const r of [...report.layers, ...report.zones]) console.log((r.layer || r.zone).padEnd(36), JSON.stringify({ n: r.n, median: r.median, p80: r.p80, p95: r.p95, over300: r.over300 }));

// ---------- heat maps ----------
function png(file, W, H, rgb) { const raw = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) rgb.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
  const crc = (b) => { let c, t = []; for (let k = 0; k < 256; k++) { c = k; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[k] = c >>> 0; } let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const chunk = (tp, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(tp), d]), cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([l, td, cr]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
  fs.writeFileSync(at(file), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))])); }
const colour = (d, k) => (k === 3 ? [150, 120, 220] : k === 1 ? [190, 190, 190] : k === 2 ? [215, 215, 235] : d <= 50 ? [40, 170, 60] : d <= 150 ? [235, 200, 40] : d <= 300 ? [245, 130, 30] : [215, 35, 35]);
const cut = (axis, c, U, V) => { const s = []; for (const t of tris) { const P = [[t[0], t[1], t[2]], [t[3], t[4], t[5]], [t[6], t[7], t[8]]], f = P.map((q) => q[axis] - c), q = [];
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (f[i] < 0 !== f[j] < 0) { const r = f[i] / (f[i] - f[j]); q.push(P[i].map((v, m) => v + r * (P[j][m] - v))); } } if (q.length === 2) s.push([q[0][U], q[0][V], q[1][U], q[1][V]]); } return s; };
function render(file, { U, V, u0, u1, v0, v1, px, axis, c, select }) {
  const W = Math.ceil((u1 - u0) / px), H = Math.ceil((v1 - v0) / px), buf = Buffer.alloc(W * H * 3, 255), put = (x, y, rgb) => { if (x >= 0 && y >= 0 && x < W && y < H) buf.set(rgb, (y * W + x) * 3); };
  for (let p = 0; p < n; p++) { if (K[p] === 2 || !select(p)) continue; const a = [scan[3 * p], scan[3 * p + 1], scan[3 * p + 2]]; put(Math.floor((a[U] - u0) / px), H - 1 - Math.floor((a[V] - v0) / px), colour(D[p], K[p])); }
  for (const [a1, b1, a2, b2] of cut(axis, c, U, V)) { const st = Math.ceil(Math.hypot(a2 - a1, b2 - b1) / px) + 1; for (let s = 0; s <= st; s++) { const x = Math.floor((a1 + ((a2 - a1) * s) / st - u0) / px), y = H - 1 - Math.floor((b1 + ((b2 - b1) * s) / st - v0) / px); put(x, y, [0, 0, 0]); put(x + 1, y, [0, 0, 0]); } }
  png(file, W, H, buf); }
const [bx0, by0, bz0] = cfg.bounds.min, [bx1, by1, bz1] = cfg.bounds.max;
for (const [name, a, b] of LAY) if (isFinite(a) && isFinite(b)) render(`plan_${name.split(" ")[0]}.png`, { U: 0, V: 1, u0: bx0, u1: bx1, v0: by0, v1: by1, px: 25, axis: 2, c: (a + b) / 2, select: (p) => scan[3 * p + 2] >= a && scan[3 * p + 2] < b });
for (const x of cfg.sections_x || []) render(`xsec_${x}.png`, { U: 1, V: 2, u0: by0, u1: by1, v0: bz0, v1: bz1, px: 15, axis: 0, c: x, select: (p) => Math.abs(scan[3 * p] - x) < 400 });
for (const y of cfg.sections_y || []) render(`ysec_${y}.png`, { U: 0, V: 2, u0: bx0, u1: bx1, v0: bz0, v1: bz1, px: 25, axis: 1, c: y, select: (p) => Math.abs(scan[3 * p + 1] - y) < 400 });
console.log("written to", OUT);
