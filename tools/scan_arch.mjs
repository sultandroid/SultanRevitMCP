// Measure arches and openings in a wall plane from a linked point cloud (SultanRevitMCP).
// Used for scan-to-model existing conditions: see skills/samaya-revit/references/scan-to-model.md, "Arches".
//   import { call } from "../revit-mcp/client/rvt.mjs"; import { sampleFrame, reveal, depthPng } from "./scan_arch.mjs";
//   const f = await sampleFrame(call, { p0, p1, n, pc: <point cloud id> });   // u along p0->p1, d behind the face, z
//   const r = reveal(f.pts, { rev: [front + 30, front + thickness - 30] });   // per u bin: lowest soffit z, low jamb hits
//   depthPng(f.pts, "wall.png", { uMin: 0, uMax: f.L, dMax: 2000 });          // look at it before trusting numbers
// Measure an arched opening in a wall plane from the linked scan.
// Plane: a line p0 -> p1 in plan (the face of the wall or arch front, hall side), n = unit normal pointing AWAY from the hall.
// u runs along p0 -> p1 from 0; d is the depth behind the face (into the reveal); z is height.
// Soffit and jambs are reveal surfaces: they span many depth bins at one (u, z) cell, unlike door leaves, grilles and drapes.
export async function sampleFrame(call, { p0, p1, n, dMin = -100, dMax = 800, pad = 300, z0 = 0, z1 = 7600, pc, tile = 2500, zBands = 2, spacing = 10 }) {
  const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uy = (p1[1] - p0[1]) / L;
  const pts = [], tiles = Math.max(1, Math.ceil((L + 2 * pad) / tile));
  for (let t = 0; t < tiles; t++) for (let zb = 0; zb < zBands; zb++) {
    const ua = -pad + ((L + 2 * pad) * t) / tiles, ub = -pad + ((L + 2 * pad) * (t + 1)) / tiles;
    const za = z0 + ((z1 - z0) * zb) / zBands, zc = z0 + ((z1 - z0) * (zb + 1)) / zBands;
    const corners = [];
    for (const u of [ua, ub]) for (const d of [dMin, dMax]) corners.push([p0[0] + ux * u + n[0] * d, p0[1] + uy * u + n[1] * d]);
    const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
    const r = await call("sample_point_cloud", { id: pc, min: { x: Math.min(...xs), y: Math.min(...ys), z: za }, max: { x: Math.max(...xs), y: Math.max(...ys), z: zc }, count: 200000, spacing_mm: spacing });
    const p = r.points;
    for (let i = 0; i < p.length; i += 3) {
      const dx = p[i] - p0[0], dy = p[i + 1] - p0[1], u = dx * ux + dy * uy, d = dx * n[0] + dy * n[1];
      if (u < ua || u >= ub || d < dMin || d > dMax) continue;
      pts.push([u, d, p[i + 2]]);
    }
  }
  return { L, ux, uy, pts };
}

/** Reveal analysis. rev = [a, b] depth range of the reveal. Returns per-u-bin intrados (lowest soffit z above zMin) and jamb flags. */
export function reveal(pts, { rev, du = 50, dz = 50, dd = 50, minDepthBins = 3, zMin = 2500, low = [400, 2000] }) {
  const cells = new Map(); // key u|z -> Set of d bins
  for (const [u, d, z] of pts) {
    if (d < rev[0] || d > rev[1]) continue;
    const k = Math.round(u / du) + "|" + Math.round(z / dz);
    let s = cells.get(k); if (!s) cells.set(k, (s = new Set())); s.add(Math.round(d / dd));
  }
  const us = [...new Set([...cells.keys()].map((k) => +k.split("|")[0]))].sort((a, b) => a - b);
  const out = [];
  for (const ub of us) {
    let soffit = null, lowSolid = 0;
    for (let zb = Math.round(zMin / dz); zb <= Math.round(7600 / dz); zb++) { const s = cells.get(ub + "|" + zb); if (s && s.size >= minDepthBins) { soffit = zb * dz; break; } }
    for (let zb = Math.round(low[0] / dz); zb <= Math.round(low[1] / dz); zb++) { const s = cells.get(ub + "|" + zb); if (s && s.size >= minDepthBins) lowSolid++; }
    out.push({ u: ub * du, soffit, lowSolid });
  }
  return out;
}

/** Face-plane density: which (u, z) cells have points on the face itself (|d| < tol). */
export function faceGrid(pts, { tol = 60, du = 50, dz = 50 }) {
  const g = new Set();
  for (const [u, d, z] of pts) if (Math.abs(d) < tol) g.add(Math.round(u / du) + "|" + Math.round(z / dz));
  return g;
}

/** Depth histogram (25 mm bins) of points in a z band, to find the face. */
export function depthHist(pts, { z0 = 5800, z1 = 7300, u0 = -1e9, u1 = 1e9, bin = 25 }) {
  const h = {};
  for (const [u, d, z] of pts) if (z >= z0 && z <= z1 && u >= u0 && u <= u1) { const k = Math.round(d / bin) * bin; h[k] = (h[k] || 0) + 1; }
  return Object.entries(h).map(([k, v]) => [+k, v]).sort((a, b) => a[0] - b[0]);
}

import zlib from "node:zlib"; import fsx from "node:fs";
/** Depth image: each (u, z) cell shows the nearest surface behind the face (dark = near, light = far, white = nothing). */
export function depthPng(pts, out, { cell = 25, uMin, uMax, zMax = 7700, dMax = 2000, dFloor = -60 }) {
  const W = Math.ceil((uMax - uMin) / cell), H = Math.ceil(zMax / cell), g = new Float32Array(W * H).fill(1e9);
  for (const [u, d, z] of pts) { if (d < dFloor) continue; const x = Math.floor((u - uMin) / cell), y = H - 1 - Math.floor(z / cell); if (x < 0 || y < 0 || x >= W || y >= H) continue; if (d < g[y * W + x]) g[y * W + x] = d; }
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) { const v = g[y * W + x], o = y * (W * 3 + 1) + 1 + x * 3;
    let r = 255, gg = 255, b = 255; if (v < 1e8) { const t = Math.max(0, Math.min(1, v / dMax)); r = Math.round(20 + 200 * t); gg = Math.round(40 + 120 * t); b = Math.round(200 - 150 * t); }
    if (((H - 1 - y) * cell) % 1000 < cell || ((x * cell + uMin) % 1000 + 1000) % 1000 < cell) { r = Math.min(r, 180); gg = Math.min(gg, 180); b = Math.min(b, 180); }
    raw[o] = r; raw[o + 1] = gg; raw[o + 2] = b; } }
  const crc = (buf) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xffffffff; for (const v of buf) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const chunk = (tp, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(tp), d]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([l, td, cr]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
  fsx.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
  return { W, H, grid: g };
}

/** Nearest-surface grid (min d per cell, ignoring d < dFloor). */
export function nearGrid(pts, { du = 50, dz = 50, dFloor = -60 }) {
  const g = new Map();
  for (const [u, d, z] of pts) { if (d < dFloor) continue; const k = Math.round(u / du) + "|" + Math.round(z / dz); const v = g.get(k); if (v === undefined || d < v) g.set(k, d); }
  return g;
}
/** Intrados through the frame: per u bin, scan down from zTop; the first run of >= run open cells (nearest d > dOpen) starts the opening. */
export function throughProfile(g, { u0, u1, dOpen, du = 50, dz = 50, zTop = 7450, zBottom = 300, run = 3 }) {
  const out = [];
  for (let ub = Math.round(u0 / du); ub <= Math.round(u1 / du); ub++) {
    let open = 0, top = null, lastSolid = null, seen = 0;
    for (let zb = Math.round(zTop / dz); zb >= Math.round(zBottom / dz); zb--) {
      const v = g.get(ub + "|" + zb); if (v === undefined) continue;
      if (v > dOpen) { if (seen < 4) continue; if (open === 0) top = (lastSolid ?? (zb + 1)) * dz; open++; if (open >= run) break; }
      else { open = 0; top = null; lastSolid = zb; seen++; }
    }
    out.push({ u: ub * du, z: open >= run ? top : null });
  }
  return out;
}


