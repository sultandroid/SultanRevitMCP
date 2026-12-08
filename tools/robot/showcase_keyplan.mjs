// Key plan of a showcase on the building grids: the grid bay around it, the case outline, its centre and every floor fixing,
// with the centre dimensioned to the two nearest grids. Fixing coordinates go in the report table (no text over the drawing).
// Input: model JSON with meta.location = { source, level, grids: { x: [{name, x}, {name, x}], y: [{name, y}, {name, y}] },
//   centre: {x, y} (drawing mm), rot (deg, model X axis to drawing), outer: [W, D] }, and the support nodes.
// Usage: node showcase_keyplan.mjs <model.json> <outDir>   -> 08_keyplan.png and keyplan.json (fixing coordinates)
import fs from "fs";
import path from "path";
import os from "os";
import { execFileSync } from "child_process";
const [mf, out] = process.argv.slice(2);
const M = JSON.parse(fs.readFileSync(mf, "utf8")), m = M.meta, Lc = m.location, N = Object.fromEntries(M.nodes.map(n => [n.id, n]));
fs.mkdirSync(out, { recursive: true });
// model frame (m, origin at a frame corner) -> drawing (mm): about the frame centre, rotated by rot
const rad = Lc.rot * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad);
const toW = (x, y) => { const dx = (x - m.Lx / 2) * 1000, dy = (y - m.Ly / 2) * 1000; return [Lc.centre.x + dx * cs - dy * sn, Lc.centre.y + dx * sn + dy * cs]; };
const [gx1, gx2] = Lc.grids.x, [gy1, gy2] = Lc.grids.y;   // gx1 / gy1: the reference grids the dimensions are taken from
const fixings = M.supports.map(id => { const [x, y] = toW(N[id].x, N[id].y); return { foot: id, X: +x.toFixed(0), Y: +y.toFixed(0), fromGx: +(Math.abs(gx1.x - x)).toFixed(0), fromGy: +(Math.abs(y - gy1.y)).toFixed(0) }; });
const centre = { fromGx: +Math.abs(gx1.x - Lc.centre.x).toFixed(0), fromGy: +Math.abs(Lc.centre.y - gy1.y).toFixed(0) };
fs.writeFileSync(path.join(out, "keyplan.json"), JSON.stringify({ centre, fixings, grids: Lc.grids, rot: Lc.rot }, null, 1));
// ---- drawing: the bay between the two grids each way, with a margin
const xs = [gx1.x, gx2.x], ys = [gy1.y, gy2.y], mg = 1200;
const X0 = Math.min(...xs) - mg, X1 = Math.max(...xs) + mg, Y0 = Math.min(...ys) - mg, Y1 = Math.max(...ys) + mg;
const W = 1500, sc = (W - 120) / (X1 - X0), H = Math.round((Y1 - Y0) * sc + 120);
const P = (x, y) => [60 + (x - X0) * sc, H - 60 - (y - Y0) * sc];
const t = (x, y, s, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="Arial" font-size="${o.size || 18}" text-anchor="${o.anchor || "middle"}" fill="${o.fill || "#111"}"${o.bold ? ' font-weight="bold"' : ""}>${s}</text>`;
let s = "";
// grids: dashed lines and bubbles at both ends
for (const g of Lc.grids.x) { const [a, b] = [P(g.x, Y0 + 300), P(g.x, Y1 - 300)]; s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#777" stroke-width="1.5" stroke-dasharray="18 6 4 6"/>`;
  for (const p of [a, b]) s += `<circle cx="${p[0]}" cy="${p[1] + (p === a ? 24 : -24)}" r="22" fill="#fff" stroke="#333" stroke-width="2"/>` + t(p[0], p[1] + (p === a ? 31 : -17), g.name, { size: 20, bold: true }); }
for (const g of Lc.grids.y) { const [a, b] = [P(X0 + 300, g.y), P(X1 - 300, g.y)]; s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#777" stroke-width="1.5" stroke-dasharray="18 6 4 6"/>`;
  for (const p of [a, b]) s += `<circle cx="${p[0] + (p === a ? -24 : 24)}" cy="${p[1]}" r="22" fill="#fff" stroke="#333" stroke-width="2"/>` + t(p[0] + (p === a ? -24 : 24), p[1] + 7, g.name, { size: 20, bold: true }); }
// case outline (outer size) and frame, centre mark
const [ow, od] = Lc.outer, corners = [[-ow / 2, -od / 2], [ow / 2, -od / 2], [ow / 2, od / 2], [-ow / 2, od / 2]].map(([dx, dy]) => P(Lc.centre.x + dx * cs - dy * sn, Lc.centre.y + dx * sn + dy * cs));
s += `<polygon points="${corners.map(c => c.join(",")).join(" ")}" fill="#e8f0fa" stroke="#1d4f91" stroke-width="3"/>`;
const C0 = P(Lc.centre.x, Lc.centre.y); s += `<line x1="${C0[0] - 14}" y1="${C0[1]}" x2="${C0[0] + 14}" y2="${C0[1]}" stroke="#1d4f91" stroke-width="2"/><line x1="${C0[0]}" y1="${C0[1] - 14}" x2="${C0[0]}" y2="${C0[1] + 14}" stroke="#1d4f91" stroke-width="2"/>`;
// fixing dots, each labelled outside the case outline, away from the centre
for (const f of fixings) { const p = P(f.X, f.Y), ux = Math.sign(p[0] - P(Lc.centre.x, Lc.centre.y)[0]) || 1, uy = Math.sign(p[1] - P(Lc.centre.x, Lc.centre.y)[1]) || 1;
  s += `<circle cx="${p[0]}" cy="${p[1]}" r="7" fill="#b01e2f"/>` + t(p[0] + ux * 30, p[1] + uy * 30 + 6, `F${f.foot}`, { size: 17, bold: true, fill: "#b01e2f", anchor: ux > 0 ? "start" : "end" }); }
// dimensions from the reference grids to the case centre (kept clear of the case: offset beyond the outline)
const dim = (a, b, off, label, horiz) => { const [p1, p2] = [P(...a), P(...b)]; let q;
  if (horiz) { const y = p1[1] + off; q = `<line x1="${p1[0]}" y1="${y}" x2="${p2[0]}" y2="${y}" stroke="#b01e2f" stroke-width="1.6"/><line x1="${p1[0]}" y1="${y - 10}" x2="${p1[0]}" y2="${y + 10}" stroke="#b01e2f" stroke-width="1.6"/><line x1="${p2[0]}" y1="${y - 10}" x2="${p2[0]}" y2="${y + 10}" stroke="#b01e2f" stroke-width="1.6"/>` + t((p1[0] + p2[0]) / 2, y - 10, label, { size: 19, fill: "#b01e2f", bold: true }); }
  else { const x = p1[0] + off; q = `<line x1="${x}" y1="${p1[1]}" x2="${x}" y2="${p2[1]}" stroke="#b01e2f" stroke-width="1.6"/><line x1="${x - 10}" y1="${p1[1]}" x2="${x + 10}" y2="${p1[1]}" stroke="#b01e2f" stroke-width="1.6"/><line x1="${x - 10}" y1="${p2[1]}" x2="${x + 10}" y2="${p2[1]}" stroke="#b01e2f" stroke-width="1.6"/>` + `<text x="${x - 12}" y="${(p1[1] + p2[1]) / 2}" font-family="Arial" font-size="19" fill="#b01e2f" font-weight="bold" text-anchor="middle" transform="rotate(-90 ${x - 12} ${(p1[1] + p2[1]) / 2})">${label}</text>`; }
  return q; };
const halfX = Math.max(...corners.map(c => c[0])) - C0[0], halfY = Math.max(...corners.map(c => c[1])) - C0[1];
s += dim([gx1.x, Lc.centre.y], [Lc.centre.x, Lc.centre.y], -(halfY + 80), `${centre.fromGx}`, true);
s += dim([Lc.centre.x, gy1.y], [Lc.centre.x, Lc.centre.y], -(halfX + 120), `${centre.fromGy}`, false);
// north arrow and scale note (bottom left corner, clear of the grids)
s += t(70, H - 20, `Plan, ${Lc.level}. Dimensions in mm to the case centre; fixings (red) in the table.`, { size: 16, anchor: "start", fill: "#555" });
const sf = path.resolve(out, "08_keyplan.svg"), pf = path.resolve(out, "08_keyplan.png");
fs.writeFileSync(sf, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>${s}</svg>`);
const br = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find(p => fs.existsSync(p));
if (fs.existsSync(pf)) fs.unlinkSync(pf);
if (br) execFileSync(br, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${path.join(os.tmpdir(), "showcase_keyplan_" + Date.now())}`, "--force-device-scale-factor=2", `--window-size=${W},${H}`, `--screenshot=${pf}`, "file:///" + sf.replace(/\\/g, "/")], { stdio: "ignore" });
console.log("keyplan", fs.existsSync(pf) ? "png" : "svg only", JSON.stringify(centre), JSON.stringify(fixings));
