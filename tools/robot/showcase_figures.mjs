// Report figures for a showcase frame, drawn from the model JSON, Robot results and showcase_checks output (white, metric).
// Usage: node showcase_figures.mjs <model.json> <results.json> <checks.json> <outDir>
// Views: 01_model (bars, groups, supports), 02_bar_numbers, 03_deck_loads (plan), 04_visitor (section), 05_utilisation,
//        06_deformed (SLS, scaled), 07_reactions (plan). PNG via Edge headless at 2x.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
const [mf, rf, cf, out] = process.argv.slice(2);
const rd = f => JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, ""));
const M = rd(mf), R = rd(rf), C = rd(cf), meta = M.meta || {};
fs.mkdirSync(out, { recursive: true });
const N = new Map(M.nodes.map(n => [n.id, n]));
const GC = { "top perimeter": "#1f5fa8", deck: "#2e9e44", "mid rail": "#8e44ad", bottom: "#d35400", post: "#334155", pedestal: "#16a085" };
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const W = 1400, H = 900, PAD = 90;
// oblique (cabinet) projection, Y receding at 35 degrees, half scale
const ob = (x, y, z) => [x + 0.5 * y * Math.cos(0.61), z + 0.5 * y * Math.sin(0.61)];
function frame(pts) { // fit projected points into the canvas
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min((W - 2 * PAD - 260) / (x1 - x0 || 1), (H - 2 * PAD - 60) / (y1 - y0 || 1));
  return (p) => [PAD + (p[0] - x0) * s, H - PAD - (p[1] - y0) * s];
}
const txt = (x, y, t, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="Calibri,Arial" font-size="${((o.size || 15) * 1.6).toFixed(0)}" fill="${o.fill || "#111"}" text-anchor="${o.anchor || "middle"}" font-weight="${o.bold ? 700 : 400}" paint-order="stroke" stroke="#fff" stroke-width="${o.halo ?? 4}">${esc(t)}</text>`;
const ln = (a, b, o = {}) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${o.c || "#333"}" stroke-width="${o.w || 2}" ${o.dash ? `stroke-dasharray="${o.dash}"` : ""} stroke-linecap="round"/>`;
const arrow = (a, b, c = "#b01e2f", w = 3) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, h = 12;
  return ln(a, b, { c, w }) + `<polygon points="${b[0]},${b[1]} ${b[0] - h * ux + h * 0.45 * uy},${b[1] - h * uy - h * 0.45 * ux} ${b[0] - h * ux - h * 0.45 * uy},${b[1] - h * uy + h * 0.45 * ux}" fill="${c}"/>`; };
const title = (t, sub) => txt(W / 2, 44, t, { size: 18, bold: true, fill: "#061428" }) + (sub ? txt(W / 2, 80, sub, { size: 13, fill: "#555" }) : "");
const legend = (items, x = W - 250, y = 130) => items.map(([c, t], i) => `<rect x="${x}" y="${y + i * 38 - 16}" width="34" height="16" fill="${c}"/>` + txt(x + 44, y + i * 38, t, { anchor: "start", size: 14 })).join("");
const ramp = r => r >= 1 ? "#b01e2f" : r >= 0.75 ? "#e67e22" : r >= 0.5 ? "#e6c229" : r >= 0.25 ? "#2e9e44" : "#1f5fa8";
const views = [];
const allP = M.nodes.map(n => ob(n.x, n.y, n.z)), F = frame(allP), P = n => F(ob(n.x, n.y, n.z));
const support = (n, c = "#111") => { const [x, y] = P(n); return `<polygon points="${x},${y + 2} ${x - 11},${y + 20} ${x + 11},${y + 20}" fill="none" stroke="${c}" stroke-width="2.5"/>` + ln([x - 16, y + 24], [x + 16, y + 24], { c, w: 2 }); };
// 01 model
{ let s = title(`${meta.job || ""} Robot model: ${M.nodes.length} nodes, ${M.bars.length} bars, ${meta.section || ""} S235`, "Bars on the tube centrelines; levelling feet with floor fixings as pinned supports");
  for (const b of M.bars) s += ln(P(N.get(b.n1)), P(N.get(b.n2)), { c: GC[b.grp] || "#555", w: 4 });
  for (const id of M.supports) s += support(N.get(id));
  for (const id of M.supports) { const n = N.get(id), [x, y] = P(n); s += txt(x, y + 44, `foot ${id}`, { size: 14 }); }
  const o = P({ x: 0, y: 0, z: 0 }); s += arrow([o[0] - 70, o[1] + 40], [o[0] - 10, o[1] + 40], "#061428", 2) + txt(o[0] - 2, o[1] + 45, "X", { anchor: "start", size: 14 });
  s += legend(Object.entries(GC).filter(([g]) => M.bars.some(b => b.grp === g)).map(([g, c]) => [c, g]));
  views.push({ name: "01_model", s }); }
// 02 bar numbers on three plan panels (top frame, mid rail with posts, bottom frame): no overlaps from the 3D projection
{ let s = title("Bar numbers by level (plan views)", "Posts: lower / upper bar number at each post position; feet as squares");
  const X1 = Math.max(...M.nodes.map(n => n.x)), Y1 = Math.max(...M.nodes.map(n => n.y)), zs = [...new Set(M.nodes.map(n => n.z))].sort((p, q) => q - p);
  const names = ["Top frame (deck), Z " + (zs[0] * 1000).toFixed(0), "Mid rail and posts, Z " + (zs[1] * 1000).toFixed(0), "Bottom frame, Z " + (zs[2] * 1000).toFixed(0)];
  const pan = [[70, 170], [740, 170], [70, 560]], sc = 430 / X1;
  zs.slice(0, 3).forEach((z, k) => { const [ox, oy] = pan[k], Q = (x, y) => [ox + x * sc, oy + 40 + (Y1 - y) * sc];
    s += txt(ox, oy - 22, names[k], { size: 13, bold: true, anchor: "start", fill: "#061428" });
    const hb = M.bars.filter(b => Math.abs(N.get(b.n1).z - z) < 1e-6 && Math.abs(N.get(b.n2).z - z) < 1e-6);
    for (const b of hb) s += ln(Q(N.get(b.n1).x, N.get(b.n1).y), Q(N.get(b.n2).x, N.get(b.n2).y), { c: GC[b.grp] || "#555", w: 3 });
    for (const b of hb) { const p = N.get(b.n1), q = N.get(b.n2), [x1, y1] = Q(p.x, p.y), [x2, y2] = Q(q.x, q.y), horiz = Math.abs(y1 - y2) < 1;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, outer = horiz ? (Math.abs(p.y) < 1e-6 ? 1 : -1) : (Math.abs(p.x) < 1e-6 ? -1 : Math.abs(p.x - X1) < 1e-6 ? 1 : (p.x < X1 / 2 ? 1 : -1));
      s += horiz ? txt(mx, my + (outer > 0 ? 24 : -9), b.id, { size: 10, bold: true }) : txt(mx + (outer > 0 ? 9 : -9), my + 5, b.id, { size: 10, bold: true, anchor: outer > 0 ? "start" : "end" }); }
    if (k === 1) for (const n of M.nodes.filter(n => Math.abs(n.z - z) < 1e-6)) { const up = M.bars.filter(b => b.grp === "post" && (b.n1 === n.id || b.n2 === n.id)).map(b => b.id).sort((p, q) => p - q);
      if (up.length) { const [x, y] = Q(n.x, n.y), top = n.y > Y1 / 2; s += `<circle cx="${x}" cy="${y}" r="6" fill="#334155"/>` + txt(x, y + (top ? -14 : 30), up.join(" / "), { size: 10, fill: "#334155" }); } }
    if (k === 2) for (const id of M.supports) { const n = N.get(id), [x, y] = Q(n.x, n.y); s += `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" fill="#061428"/>`; } });
  s += legend(Object.entries(GC).filter(([g]) => M.bars.some(b => b.grp === g)).map(([g, c]) => [c, g]), 780, 580);
  views.push({ name: "02_bar_numbers", s }); }
// 03 deck plan with load points
{ const zt = meta.zt, top = M.bars.filter(b => Math.abs(N.get(b.n1).z - zt) < 1e-6 && Math.abs(N.get(b.n2).z - zt) < 1e-6);
  const xs = M.nodes.map(n => n.x), ys = M.nodes.map(n => n.y), X1 = Math.max(...xs), Y1 = Math.max(...ys);
  const s0 = Math.min((W - 2 * PAD - 420) / X1, (H - 2 * PAD - 80) / Y1), Q = (x, y) => [PAD + 40 + x * s0, H - PAD - 20 - y * s0];
  let s = title("Deck plan: payload, maintenance and hood actuator load points", `Top frame at Z ${(zt * 1000).toFixed(0)} mm; feet (squares) on the bottom frame below`);
  for (const b of top) s += ln(Q(N.get(b.n1).x, N.get(b.n1).y), Q(N.get(b.n2).x, N.get(b.n2).y), { c: GC[b.grp] || "#555", w: 4 });
  for (const id of M.supports) { const n = N.get(id), [x, y] = Q(n.x, n.y); s += `<rect x="${x - 0.05 * s0}" y="${y - 0.05 * s0}" width="${0.1 * s0}" height="${0.1 * s0}" fill="none" stroke="#111" stroke-width="2" stroke-dasharray="6 4"/>`; }
  const mark = (id, c, t, dy) => { const n = N.get(id), [x, y] = Q(n.x, n.y); return `<circle cx="${x}" cy="${y}" r="11" fill="${c}"/>` + txt(x + 18, y + dy - 6, t, { size: 14, bold: true, fill: c, anchor: "start" }); };
  if (meta.cNode) s += mark(meta.cNode, "#b01e2f", "Q1, M", -22);
  if (meta.qNode) s += mark(meta.qNode, "#e67e22", "Q2", -22);
  for (const id of meta.actNodes || []) { const n = N.get(id), [x, y] = Q(n.x, n.y); s += `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" fill="#8e44ad"/>`; }
  if (meta.qNode) { const n = N.get(meta.qNode), [x, y] = Q(n.x, n.y); s += `<rect x="${x - 0.2 * s0}" y="${y - 0.2 * s0}" width="${0.4 * s0}" height="${0.4 * s0}" fill="none" stroke="#e67e22" stroke-width="2" stroke-dasharray="8 5"/>`; }
  s += legend([["#b01e2f", "Q1 payload / maintenance"], ["#e67e22", "Q2 payload, 400 x 400 base"], ["#8e44ad", "hood linear unit (raised)"], ["#1f5fa8", "top perimeter (hood rim)"], ["#2e9e44", "deck members"]], W - 400, 140);
  const a = Q(0, 0), b = Q(X1, 0), c = Q(0, Y1);
  s += ln([a[0], a[1] + 40], [b[0], b[1] + 40], { c: "#666", w: 1.5 }) + txt((a[0] + b[0]) / 2, a[1] + 60, `${(X1 * 1000).toFixed(0)} (centrelines)`, { size: 15 });
  s += ln([a[0] - 40, a[1]], [c[0] - 40, c[1]], { c: "#666", w: 1.5 }) + `<text x="${a[0] - 52}" y="${(a[1] + c[1]) / 2}" font-family="Calibri" font-size="15" text-anchor="middle" transform="rotate(-90 ${a[0] - 52} ${(a[1] + c[1]) / 2})">${(Y1 * 1000).toFixed(0)}</text>`;
  views.push({ name: "03_deck_loads", s }); }
// 04 visitor section (Y-Z), schematic with real levels
{ const Ly = meta.Ly, zt = meta.zt, s0 = 330, Q = (y, z) => [PAD + 420 + y * s0, H - PAD + 20 - z * s0];
  let s = title("Visitor push at 1100 mm through the hood to the deck rim", `F = ${(meta.FvY / 1000).toFixed(2)} kN (Y) / ${(meta.FvX / 1000).toFixed(2)} kN (X); couple F x ${(meta.hArm * 1000).toFixed(0)} mm taken as vertical pair on the rim`);
  const fl = Q(-0.3, 0), fr = Q(Ly + 0.3, 0); s += ln(fl, fr, { c: "#777", w: 2 });
  s += `<rect x="${Q(0, zt)[0]}" y="${Q(0, zt)[1]}" width="${Ly * s0}" height="${Q(0, 0)[1] - Q(0, zt)[1]}" fill="#f1f5f9" stroke="#334155" stroke-width="3"/>`;
  const hz = zt + 0.07, ht = hz + 1.0; s += `<rect x="${Q(-0.02, ht)[0]}" y="${Q(0, ht)[1]}" width="${(Ly + 0.04) * s0}" height="${Q(0, hz)[1] - Q(0, ht)[1]}" fill="none" stroke="#3b82c4" stroke-width="3"/>`;
  const p = Q(-0.02, 1.1); s += arrow([p[0] - 120, p[1]], p) + txt(p[0] - 125, p[1] - 12, `F at 1100`, { anchor: "start", size: 16, fill: "#b01e2f" });
  for (const fy of meta.fy || []) { const q = Q(fy, 0); s += `<polygon points="${q[0]},${q[1]} ${q[0] - 10},${q[1] + 16} ${q[0] + 10},${q[1] + 16}" fill="none" stroke="#111" stroke-width="2"/>`; }
  s += txt(Q(Ly / 2, zt / 2)[0], Q(Ly / 2, zt / 2)[1], "plinth frame", { size: 16, fill: "#334155" }) + txt(Q(Ly / 2, hz + 0.5)[0], Q(Ly / 2, hz + 0.5)[1], "glass hood 11.52 mm", { size: 16, fill: "#1f5fa8" });
  views.push({ name: "04_visitor", s }); }
// 05 utilisation
{ const r = new Map(C.allMembers.map(m => [m.bar, m])), wr = new Map(C.allWelds.map(w => [w.bar, w]));
  let s = title("Utilisation: member ratio (AISC 360-10 H1-1 / H3-6), all ULS combinations", `Highest member ${C.maxMember.ratio.toFixed(2)} (bar ${C.maxMember.bar}); highest weld ${C.maxWeld.ratio.toFixed(2)} (bar ${C.maxWeld.bar})`);
  for (const b of M.bars) s += ln(P(N.get(b.n1)), P(N.get(b.n2)), { c: ramp(r.get(b.id).ratio), w: 6 });
    for (const id of M.supports) s += support(N.get(id));
  s += legend([["#1f5fa8", "below 0.25"], ["#2e9e44", "0.25 to 0.50"], ["#e6c229", "0.50 to 0.75"], ["#e67e22", "0.75 to 1.00"], ["#b01e2f", "above 1.00 (FAILS)"]]);
  views.push({ name: "05_utilisation", s }); }
// 06 deformed SLS
{ const cn = (M.combos.find(c => /Q2/.test(c.name) && c.type === "SLS") || M.combos.find(c => c.type === "SLS")).no;
  const d = new Map(R.nodes.filter(r => r[1] === cn).map(r => [r[0], r])); const dm = Math.max(...[...d.values()].map(r => Math.hypot(r[2], r[3], r[4])));
  const k = 0.12 / (dm / 1000); let s = title(`Deformed shape, ${M.combos.find(c => c.no === cn).name} (scale x ${k.toFixed(0)})`, `Largest node displacement ${dm.toFixed(2)} mm; undeformed in grey`);
  const Pd = n => { const r = d.get(n.id); return F(ob(n.x + k * r[2] / 1000, n.y + k * r[3] / 1000, n.z + k * r[4] / 1000)); };
  for (const b of M.bars) s += ln(P(N.get(b.n1)), P(N.get(b.n2)), { c: "#c9d1da", w: 2 });
  for (const b of M.bars) s += ln(Pd(N.get(b.n1)), Pd(N.get(b.n2)), { c: "#1e5a9e", w: 3.5 });
  views.push({ name: "06_deformed", s }); }
// 07 reactions plan
{ const xs = M.supports.map(i => N.get(i).x), ys = M.supports.map(i => N.get(i).y), X1 = Math.max(...M.nodes.map(n => n.x)), Y1 = Math.max(...M.nodes.map(n => n.y));
  const s0 = Math.min((W - 2 * PAD - 200) / X1, (H - 2 * PAD - 160) / Y1), Q = (x, y) => [PAD + 100 + x * s0, H - PAD - 60 - y * s0];
  let s = title("Support reactions (kN, + = on the slab): service max / ULS max / ULS min", "Negative ULS min = uplift taken by the floor fixing at that foot");
  s += `<rect x="${Q(0, Y1)[0]}" y="${Q(0, Y1)[1]}" width="${X1 * s0}" height="${Y1 * s0}" fill="#f8fafc" stroke="#334155" stroke-width="2"/>`;
  for (const f of C.feet) { const [x, y] = Q(f.x / 1000, f.y / 1000); s += `<rect x="${x - 10}" y="${y - 10}" width="20" height="20" fill="#061428"/>`;
    const up = f.y / 1000 < Y1 / 2; s += txt(x, y + (up ? -44 : 36), `foot ${f.foot}`, { size: 15, bold: true }) + txt(x, y + (up ? -24 : 56), `${f.fzServ} / ${f.fzMax} / ${f.fzMin}`, { size: 16, fill: f.fzMin < 0 ? "#b01e2f" : "#111" }); }
  s += txt(Q(X1 / 2, Y1 / 2)[0], Q(X1 / 2, Y1 / 2)[1], `loaded case ${C.loadedWeight} kN`, { size: 18, fill: "#555" });
  views.push({ name: "07_reactions", s }); }
// headless browser with its own profile folder (a running Edge / Chrome otherwise swallows the job and writes nothing)
const edge = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find(p => fs.existsSync(p));
const prof = path.join(os.tmpdir(), "showcase_figures_profile");
for (const v of views) {
  const sf = path.resolve(out, v.name + ".svg"), pf = path.resolve(out, v.name + ".png"); if (fs.existsSync(pf)) fs.unlinkSync(pf);
  fs.writeFileSync(sf, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>${v.s}</svg>`);
  if (edge) execFileSync(edge, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${prof}_${v.name}_${Date.now()}`, "--force-device-scale-factor=2", `--window-size=${W},${H}`, `--screenshot=${pf}`, "file:///" + sf.replace(/\\/g, "/")], { stdio: "ignore" });
  console.log(v.name, fs.existsSync(pf) ? "png" : "svg only");
}
