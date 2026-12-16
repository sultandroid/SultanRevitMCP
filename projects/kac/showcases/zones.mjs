// Zone-based showcase model: fit-out and steel built from the same boxes, then a clash check.
// Wall module section (d from the front face, z from the floor):
//   d: 0-18 glass / skin | 18-68 front steel line | 68-(Dg-12) display | lining 12 | back band (Dg..D-18) | back skin 18
//   z: 0-60 kick (board recessed 40) | 60-670 plinth steel | 670-720 deck rails | 720.. deck + glass zone | head box 200 | bulkhead
import {TYPES, inFrame, GZ0} from './geom.mjs'; import {splitParts} from './split2.mjs'; import {glassZone} from './lod350_parts.mjs';
import {K, frameOf, make, rawCyl, spaced} from './stlhelpers.mjs';
export const Z = {R: 40, KB: 18, KICK: 60, C: 50, CT: 3, T: 80, TT: 3, BAND: 100, HEAD: 200, GAP: 20, FRONT: 100, TRK: 80, TOPG: 50};   // FRONT/TRK/TOPG: pull-and-slide track zone (17 Dec 2026)
const {R, KB, KICK, C, CT, T, TT} = Z; const CS = 'SHS 50x50x3', TS = 'SHS 80x80x3';
const par = (a, b) => Math.abs(Math.abs(a.u[0] * b.u[0] + a.u[1] * b.u[1]) - 1) < 1e-3 || Math.abs(a.u[0] * b.u[1] - a.u[1] * b.u[0]) > 1 - 1e-3;

// ---------- module geometry helpers ----------
function modFrame(m) {
  const P = m.P, F = frameOf(P, m.front), g = inFrame(m.G, P);
  const lr = r => m.front[0] === 't' ? [r.s0 - P.s0, r.s1 - P.s0] : [r.t0 - P.t0, r.t1 - P.t0];
  const dr = r => m.front === 't0' ? [r.t0 - P.t0, r.t1 - P.t0] : m.front === 't1' ? [P.t1 - r.t1, P.t1 - r.t0] : m.front === 's0' ? [r.s0 - P.s0, r.s1 - P.s0] : [P.s1 - r.s1, P.s1 - r.s0];
  const [gl0, gl1] = lr(g); let [gd0, gd1] = dr(g);
  const wall = F.D < 700; if (wall) gd1 = Math.min(gd1, F.D - Z.BAND);   // keep the 100 mm back band (U590 side module)
  return {F, P, L: F.L, D: F.D, lr, dr, gl: [gl0, gl1], gd: [gd0, gd1], wall};
}
// a rect in the module frame (l, d) as a geom rect in P's frame, for glassZone()
function rectIn(M, l0, l1, d0, d1, z0, z1) { const [s0, s1, t0, t1] = M.F.map(l0, l1, d0, d1); return {u: M.P.u, s0, s1, t0, t1, z0, z1}; }

// ---------- fit-out (zone rules) ----------
function cladModule(out, M, l0, l1, d0, d1, z0, z1, ctx) {
  if (ctx.gap) { z0 += Z.GAP; }
  const {F, D} = M, floor = z0 <= 10, front = d0 < 1, back = d1 > D - 1;
  // back strip behind the glass zone: back skin only (the band is for steel)
  if (d0 >= M.gd[1] - 1 && d1 - d0 < 150 && z1 - z0 >= 200) { make(out, F, 'clad', 'skin', l0, l1, D - K, D, z0, z1, 'z'); return; }
  if (Math.min(l1 - l0, d1 - d0) < 150 || z1 - z0 < 200) { make(out, F, 'clad', 'solid', l0, l1, d0, d1, z0, z1, 'z'); return; }
  const zf = floor && front ? KICK : z0, top = ctx.topSkin ? z1 - K : z1;
  const dBand = Math.min(d1, D - K - T);   // boards over the shadow gap stop at the wall-tube band
  if (ctx.topSkin) make(out, F, 'clad', 'skin', l0, l1, d0, ctx.band ? dBand : d1, z1 - K, z1, 'z');
  if (ctx.gap) make(out, F, 'clad', 'skin', l0 + K, l1 - K, front ? d0 + K : d0, Math.min(back ? d1 - K : d1, dBand), z0, z0 + K, 'z');   // setwork bottom board over the shadow gap
  if (front) make(out, F, 'clad', 'skin', l0 + K, l1 - K, d0, d0 + K, zf, top, 'z');
  if (back) make(out, F, 'clad', 'skin', l0 + K, l1 - K, d1 - K, d1, z0, top, 'z');
  // skirting: every face you can see stands on a 40 mm set-back kick; faces against a neighbour or the wall go to the floor
  const exL = floor && ctx.exL, exR = floor && ctx.exR, dk = back ? d1 - K : d1;
  make(out, F, 'clad', 'skin', l0, l0 + K, exL ? d0 + K : d0, d1, exL ? KICK : z0, top, 'z'); make(out, F, 'clad', 'skin', l1 - K, l1, exR ? d0 + K : d0, d1, exR ? KICK : z0, top, 'z');
  if (exL && front) make(out, F, 'clad', 'skin', l0, l0 + K, d0, d0 + K, KICK, top, 'z');   // corner post of the front and side skins
  if (exR && front) make(out, F, 'clad', 'skin', l1 - K, l1, d0, d0 + K, KICK, top, 'z');
  if (floor && front) make(out, F, 'kick', 'kick board', exL ? l0 + R : l0 + K, exR ? l1 - R : l1 - K, R, R + KB, 0, KICK, 'z');
  if (exL) make(out, F, 'kick', 'kick board', l0 + R, l0 + R + KB, front ? R + KB : d0 + K, dk, 0, KICK, 'z');
  if (exR) make(out, F, 'kick', 'kick board', l1 - R - KB, l1 - R, front ? R + KB : d0 + K, dk, 0, KICK, 'z');
}
function cladBlock(out, B, ctx) {   // pier / solid bay / column: kick on all four faces when on the floor
  const F = frameOf(B, 't0'); const {L, D} = F, floor = B.z0 <= 10, z0 = B.z0 + (ctx.gap ? Z.GAP : 0), z1 = B.z1, zf = floor ? KICK : z0, top = ctx.topSkin ? z1 - K : z1;
  if (Math.min(L, D) < 150 || z1 - z0 < 200) { make(out, F, 'clad', 'solid', 0, L, 0, D, z0, z1, 'z'); return; }
  if (ctx.topSkin) make(out, F, 'clad', 'skin', 0, L, 0, D, z1 - K, z1, 'z');
  if (ctx.gap) make(out, F, 'clad', 'skin', K, L - K, K, D - K, z0, z0 + K, 'z');
  make(out, F, 'clad', 'skin', K, L - K, 0, K, zf, top, 'z'); make(out, F, 'clad', 'skin', K, L - K, D - K, D, zf, top, 'z');
  make(out, F, 'clad', 'skin', 0, K, 0, D, zf, top, 'z'); make(out, F, 'clad', 'skin', L - K, L, 0, D, zf, top, 'z');
  if (floor) { make(out, F, 'kick', 'kick board', R + KB, L - R - KB, R, R + KB, 0, KICK, 'z'); make(out, F, 'kick', 'kick board', R + KB, L - R - KB, D - R - KB, D - R, 0, KICK, 'z');
    make(out, F, 'kick', 'kick board', R, R + KB, R, D - R, 0, KICK, 'z'); make(out, F, 'kick', 'kick board', L - R - KB, L - R, R, D - R, 0, KICK, 'z'); }
}

// ---------- steel (zone rules) ----------
const foot = (a, F, P, l, d) => { make(a, F, 'plate', 'Levelling pad 100x100x6', l - 50, l + 50, d - 50, d + 50, 0, 6, 'z'); const [s, , t] = F.map(l, l, d, d); a.push({...rawCyl(P, s, t, 10, 6, 10), _mat: 'fix', _sec: 'Levelling rod M10'}); };
const anchor = (a, F, P, l, d, z) => { const [s, , t] = F.map(l, l, d, d); a.push({...rawCyl(P, s, t, 18, z, z + 18), _mat: 'fix', _sec: 'Hilti HAS-U M10 + nut'}); };
function segs(L, cuts) { const e = [0, ...cuts.filter(c => c > K + 1 && c < L - K - 1), L]; const out = []; for (let i = 0; i < e.length - 1; i++) out.push([e[i] + K, e[i + 1] - K]); return out; }

function steelModule(sc, sw, M, H, headTop, isCase) {
  const FS = Z.FRONT, {F, P, L, D} = M, dB = D - K, tF = dB - T, bk = tF - C, gz0 = GZ0, gz1 = headTop - Z.HEAD;
  const fr = M.free || [0, L], f0 = fr[0] + K, f1 = fr[1] - K;
  const A0 = Math.max(M.caseL[0] > 1 ? M.caseL[0] + K : K, f0), A1 = Math.min(M.caseL[1] < L - 1 ? M.caseL[1] - K : L - K, f1);
  const top = H - K, hT = headTop - K;     // under the bulkhead top skin / the case head top
  // ---- SETWORK wall tubes: per segment (end bays and case), clear of the skin planes at the cuts ----
  const tubes = [], tseg = []; for (let [a, b] of segs(L, M.caseL)) { a = Math.max(a, f0, 2 * K + 2); b = Math.min(b, f1, L - 2 * K - 2); if (b - a >= T) for (const l of spaced(a, b, T, 1500)) { tubes.push(l); tseg.push([a, b]); } }
  const tTops = tubes.map(l => M.topAt ? Math.min(top, M.topAt(l + T / 2, dB - T / 2) - K) : top); for (let i = tubes.length - 1; i >= 0; i--) if (tTops[i] < 1500) { tubes.splice(i, 1); tseg.splice(i, 1); tTops.splice(i, 1); }
  tubes.forEach((l, ti) => { const [sa, sb] = tseg[ti]; const tTop = tTops[ti];
    make(sw, F, 'sw', TS, l, l + T, tF, dB, 10, tTop - 10, 'z', TT);
    const p0 = Math.max(sa, Math.min(sb - 200, l + T / 2 - 100)), pl = Math.min(200, sb - sa); make(sw, F, 'swplate', 'Wall tube base plate 200x80x10', p0, p0 + pl, tF, dB, 0, 10, 'z');
    make(sw, F, 'swplate', 'Wall tube top plate 200x80x10', p0, p0 + pl, tF, dB, tTop - 10, tTop, 'z');
    for (const a of [p0 + 15, p0 + pl - 15]) if (a < l - 10 || a > l + T + 10) anchor(sw, F, P, a, tF + T / 2, 10);
  });
  const nearTube = l => tubes.some(t => Math.abs(t + T / 2 - l) < 170);
  // ---- SHOWCASE (glass length A0..A1) ----
  const fb = R + KB + 25;                                                       // front base rail behind the kick board, pads clear of it
  make(sc, F, 'sc', CS, A0, A1, fb, fb + C, 10, 10 + C, 'L', CT);                 // front base rail
  make(sc, F, 'sc', CS, A0, A1, bk, bk + C, 10, 10 + C, 'L', CT);                 // back base rail
  for (const l of spaced(A0 + 50, A1 - 50, 0, 1000)) { foot(sc, F, P, l, fb + C / 2); if (!nearTube(l)) foot(sc, F, P, l, bk + C / 2); }
  make(sc, F, 'sc', CS, A0, A1, K, K + C, KICK, KICK + C, 'L', CT);                // front bottom rail on top of the kick
  const posts = spaced(A0, A1, C, 1000);
  posts.forEach((l, i) => {
    const end = i === 0 || i === posts.length - 1;
    make(sc, F, 'sc', CS, l, l + C, fb + C, bk, 10, 10 + C, 'D', CT);            // base tie
    make(sc, F, 'sc', CS, l, l + C, K + C, fb + C, KICK, KICK + C, 'D', CT);      // bottom rail to base rail
    make(sc, F, 'sc', CS, l, l + C, FS, FS + C, KICK + C, gz0 - C, 'z', CT);      // front plinth post, behind the track zone
    make(sc, F, 'sc', CS, l, l + C, bk, bk + C, 10 + C, gz0 - C, 'z', CT);        // back plinth post
    const dm = (FS + C + bk) / 2 - C / 2; make(sc, F, 'sc', CS, l, l + C, FS + C, dm, gz0 - C, gz0, 'D', CT); make(sc, F, 'sc', CS, l, l + C, dm + C, bk, gz0 - C, gz0, 'D', CT);   // deck ties either side of the middle rail
  });
  for (const d0 of [FS, (FS + C + bk) / 2 - C / 2, bk]) make(sc, F, 'sc', CS, A0, A1, d0, d0 + C, gz0 - C, gz0, 'L', CT);   // deck rails (front rail carries the sliding panes)
  if (hT - gz1 >= 2 * C) {
    make(sc, F, 'sc', CS, A0 + C, A1 - C, FS, FS + C, gz1, gz1 + C, 'L', CT);                                 // head rail over the glass, behind the top guide
    for (const d0 of [K, bk]) make(sc, F, 'sc', CS, A0, A1, d0, d0 + C, hT - C, hT, 'L', CT);                // head top rails
    posts.forEach((l, i) => { make(sc, F, 'sc', CS, l, l + C, K + C, bk, hT - C, hT, 'D', CT);             // head ties
      if (i > 0 && i < posts.length - 1 && hT - C - (gz1 + C) > 20) make(sc, F, 'sc', CS, l, l + C, FS, FS + C, gz1 + C, hT - C, 'z', CT); });
  }
  // hanging cleats: case back rails to the wall tubes (side plate, clear of posts)
  const postAt = l => posts.some(p => l < p + C + 1 && l + 6 > p - 1);
  for (const t of tubes) { if (t + T < A0 || t > A1) continue; let l = t + T; if (postAt(l) || l + 6 > A1) l = t - 6; if (postAt(l) || l < A0) continue;
    for (const z of [10, gz0 - C, hT - C]) make(sc, F, 'scplate', 'Hanging cleat 6 mm 50x50', l, l + 6, tF, tF + 50, z, z + C, 'z'); }
  // ---- SETWORK bulkhead above the case head ----
  const bh = M.aboveL ? M.aboveL(headTop) : [f0 - K, f1 + K]; const g0 = Math.max(f0, bh[0] + K), g1 = Math.min(f1, bh[1] - K);
  if (top - headTop > 2 * C + 20 && g1 - g0 > 2 * C) {
    const b0 = Math.max(headTop + Z.GAP + K, M.bhZ0 || 0);   // above the shadow gap and the bulkhead bottom board
    for (const d0 of [K, bk]) for (const z of [b0, top - C]) make(sw, F, 'sw', CS, g0, g1, d0, d0 + C, z, z + C, 'L', CT);
    for (const t of tubes.filter(t => t >= g0 && t + T <= g1)) for (const z of [b0, top - C]) make(sw, F, 'sw', CS, t + T / 2 - C / 2, t + T / 2 + C / 2, K + C, bk, z, z + C, 'D', CT);
    for (const l of spaced(g0, g1, C, 1000)) make(sw, F, 'sw', CS, l, l + C, K, K + C, b0 + C, top - C, 'z', CT);
    if (top - b0 > 600) for (const t of tubes.filter(t => t >= g0 && t + T <= g1)) make(sw, F, 'sw', CS, t + T / 2 - C / 2, t + T / 2 + C / 2, K + C, bk, (b0 + top) / 2 - C / 2, (b0 + top) / 2 + C / 2, 'D', CT);
  }
  // ---- SETWORK end bays beside the glass ----
  for (let [e0, e1] of [[K, A0 - 2 * K], [A1 + 2 * K, L - K]]) { e0 = Math.max(e0, f0); e1 = Math.min(e1, f1); if (e1 - e0 < 150) continue;
    const w = e1 - e0 >= 2 * T + 40 ? T : C, sec = w === T ? TS : CS, ls = e1 - e0 >= 2 * w + 40 ? [e0, e1 - w] : [e0 + (e1 - e0 - w) / 2];
    const pd = R + KB, covered = g1 - g0 > 2 * C && g0 <= e0 + 1 && g1 >= e1 - 1, pTop = covered ? headTop : (M.topAt ? M.topAt((e0 + e1) / 2, D / 2) - K - 10 : top - 10);   // posts behind the kick board, under the bulkhead
    for (const l of ls) { make(sw, F, 'sw', sec, l, l + w, pd, pd + w, 10, pTop, 'z', 3);
      const q0 = Math.max(e0, Math.min(e1 - 200, l + w / 2 - 100)); make(sw, F, 'swplate', 'Post base plate 200x' + w + 'x10', q0, q0 + 200, pd, pd + w, 0, 10, 'z'); for (const a of [q0 + 15, q0 + 185]) if (a < l - 10 || a > l + w + 10) anchor(sw, F, P, a, pd + w / 2, 10); }
    const zz = []; for (let z = KICK; z < pTop - 2 * C; z += 1500) zz.push(z); zz.push(pTop - C);
    for (const z of zz) { if (ls.length > 1) make(sw, F, 'sw', CS, e0 + w, e1 - w, K, K + C, z, z + C, 'L', CT);
      for (const l of ls) make(sw, F, 'sw', CS, l + w / 2 - C / 2, l + w / 2 + C / 2, pd + w, tF, z, z + C, 'D', CT); }
  }
}
function steelBlock(sw, B, topSkin, freeOf) {
  const F = frameOf(B, 't0'); let {L, D} = F; const fr = freeOf ? freeOf(F, B) : [0, L]; const h = B.z1 - B.z0, floor = B.z0 <= 10, inset = floor ? R + KB : K;
  const w = h > 2500 ? T : C, sec = w === T ? TS : CS; if (L < 2 * w + 2 * inset + 20 || D < 2 * w + 2 * inset + 20) return;
  const zb = floor ? 10 : B.z0, zt = topSkin ? B.z1 - K : B.z1;
  const la = Math.max(inset, fr[0] + K), lb = Math.min(L - inset, fr[1] - K); if (lb - la < 2 * w + 20) return; const ls = spaced(la, lb, w, 1500), ds = [inset, D - inset - w];
  for (const l of ls) for (const d of ds) { make(sw, F, 'sw', sec, l, l + w, d, d + w, zb, zt, 'z', 3);
    if (floor) { const q0 = Math.max(la, Math.min(lb - 200, l + w / 2 - 100)); make(sw, F, 'swplate', 'Post base plate 200x' + w + 'x10', q0, q0 + 200, d, d + w, 0, 10, 'z'); for (const a of [q0 + 15, q0 + 185]) if (a < l - 10 || a > l + w + 10) anchor(sw, F, B, a, d + w / 2, 10); } }
  const rings = []; for (let z = zb + (floor ? KICK : 0); z < zt - 2 * C; z += 1500) rings.push(z); rings.push(zt - C);
  for (const z of rings) { for (const d of ds) for (let i = 0; i < ls.length - 1; i++) make(sw, F, 'sw', CS, ls[i] + w, ls[i + 1], d + (w - C) / 2, d + (w + C) / 2, z, z + C, 'L', CT);
    for (const l of [ls[0], ls[ls.length - 1]]) make(sw, F, 'sw', CS, l + (w - C) / 2, l + (w + C) / 2, ds[0] + w, ds[1], z, z + C, 'D', CT); }
}
function table(sc, fit, bodies, glass) {
  const B = bodies.find(b => b.z1 - b.z0 > 300), base = bodies.find(b => b !== B);
  const F = frameOf(B, 't0'); const {L, D} = F, z0 = B.z0, z1 = B.z1;
  // fit-out: base as kick boards, body skins (no top: the deck covers it)
  const bi = (L - (base.s1 - base.s0)) / 2, bd = (D - (base.t1 - base.t0)) / 2;
  make(fit, F, 'kick', 'kick board', bi + KB, L - bi - KB, bd, bd + KB, 0, z0, 'z'); make(fit, F, 'kick', 'kick board', bi + KB, L - bi - KB, D - bd - KB, D - bd, 0, z0, 'z');
  make(fit, F, 'kick', 'kick board', bi, bi + KB, bd, D - bd, 0, z0, 'z'); make(fit, F, 'kick', 'kick board', L - bi - KB, L - bi, bd, D - bd, 0, z0, 'z');
  make(fit, F, 'clad', 'skin', K, L - K, 0, K, z0, z1, 'z'); make(fit, F, 'clad', 'skin', K, L - K, D - K, D, z0, z1, 'z');
  make(fit, F, 'clad', 'skin', 0, K, 0, D, z0, z1, 'z'); make(fit, F, 'clad', 'skin', L - K, L, 0, D, z0, z1, 'z');
  for (const G of glass) glassZone(G, bodies, fit);
  // steel inside the kick line
  const li = bi + KB + 27, di = bd + KB + 27, ls = spaced(li, L - li, C, 1000), ds = [di, D - di - C];
  for (const l of ls) for (const d of ds) { make(sc, F, 'sc', CS, l, l + C, d, d + C, 10 + C, z1 - C, 'z', CT); foot(sc, F, B, l + C / 2, d + C / 2); }
  for (const z of [10, z1 - C]) { for (const d of ds) for (let i = 0; i < ls.length - 1; i++) make(sc, F, 'sc', CS, ls[i] + C, ls[i + 1], d, d + C, z, z + C, 'L', CT);
    for (const l of [ls[0], ls[ls.length - 1]]) make(sc, F, 'sc', CS, l, l + C, ds[0] + C, ds[1], z, z + C, 'D', CT); }
  for (let i = 0; i < ls.length - 1; i++) make(sc, F, 'sc', CS, ls[i] + C, ls[i + 1], D / 2 - C / 2, D / 2 + C / 2, z1 - C, z1, 'L', CT);
}

// ---------- build one type: fit-out (showcase / setwork) and steel (showcase / setwork) ----------
export function buildType(key) {
  const p = splitParts(key); const out = {fitSC: [], fitSW: [], stSC: [], stSW: []};
  if (key === 'B') { table(out.stSC, out.fitSC, p.showcase.bodies, p.showcase.glass); out.fitSC = resolveFit(out.fitSC.filter(Boolean).map(s => ({s, g: 'SC'}))).map(f => f.s); out.stSC = out.stSC.filter(Boolean); return out; }
  const all = p.all, scSet = new Set(p.showcase.bodies);
  const Ms = p.mods.map(m => ({...modFrame(m), caseL: m.caseL, mod: m}));
  // which module does a body belong to
  const owner = B => Ms.find(M => { if (!par(B, M.P)) return false; const b = inFrame(B, M.P), P = M.P, e = 25;
    const ov = Math.max(0, Math.min(P.s1 + e, b.s1) - Math.max(P.s0 - e, b.s0)) * Math.max(0, Math.min(P.t1 + e, b.t1) - Math.max(P.t0 - e, b.t0)); return ov > 0.5 * (b.s1 - b.s0) * (b.t1 - b.t0); });
  // a top skin only where nothing sits on the body (internal top skins dropped)
  // angled corners: the V between two case ends is one triangular setwork infill (replaces the design corner pier left over between them)
  const wedges = []; const pc = P => { const v = [-P.u[1], P.u[0]]; return [[P.s0, P.t0], [P.s1, P.t0], [P.s1, P.t1], [P.s0, P.t1]].map(([s, t]) => [s * P.u[0] + t * v[0], s * P.u[1] + t * v[1]]); };
  const inB = (B, x, y) => { const v = [-B.u[1], B.u[0]], s_ = x * B.u[0] + y * B.u[1], t_ = x * v[0] + y * v[1]; return s_ > B.s0 && s_ < B.s1 && t_ > B.t0 && t_ < B.t1; };
  for (let i = 0; i < Ms.length; i++) for (let j = i + 1; j < Ms.length; j++) { const A = Ms[i], C = Ms[j]; if (par(A.P, C.P)) continue;
    const ca = pc(A.P), cc = pc(C.P); let best = null; ca.forEach((p, a) => cc.forEach((q, b) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < 60 && (!best || d < best.d)) best = {a, b, d}; }));
    if (!best) continue; const back = (c, k) => { const n1 = c[(k + 1) % 4], n3 = c[(k + 3) % 4], e = q => Math.hypot(q[0] - c[k][0], q[1] - c[k][1]); return e(n1) < e(n3) ? n1 : n3; };
    const apex = [(ca[best.a][0] + cc[best.b][0]) / 2, (ca[best.a][1] + cc[best.b][1]) / 2], tri = [apex, back(ca, best.a), back(cc, best.b)];
    const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
    { const e = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), sA = e(tri[1], tri[2]), sB = e(tri[0], tri[2]), sC = e(tri[0], tri[1]), ar = Math.abs((tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[2][0] - tri[0][0]) * (tri[1][1] - tri[0][1])) / 2, rin = 2 * ar / (sA + sB + sC), k = 1 - 3 / rin;
      for (const q of tri) { q[0] = cx + (q[0] - cx) * k; q[1] = cy + (q[1] - cy) * k; } }   // 3 mm clear of the case ends
    const piers = all.filter(B => !owner(B) && B.z0 <= 10 && inB(B, cx, cy)); if (!piers.length) continue;
    for (const B of piers) all.splice(all.indexOf(B), 1);
    const zTop = Math.max(...p.showcase.bodies.filter(B => owner(B) === A || owner(B) === C).map(B => B.z1));
    wedges.push({profile: tri.map(([x, y]) => ({x, y, z: 0})), direction: {x: 0, y: 0, z: 1}, length_mm: zTop, _mat: 'clad', _sec: 'corner infill (triangle)', _len: zTop}); }
  const hasAbove = B => all.some(A => A !== B && Math.abs(A.z0 - B.z1) < 5 && par(A, B) && (() => { const a = inFrame(A, B);
    return Math.max(0, Math.min(B.s1, a.s1) - Math.max(B.s0, a.s0)) * Math.max(0, Math.min(B.t1, a.t1) - Math.max(B.t0, a.t0)) > 0.3 * (B.s1 - B.s0) * (B.t1 - B.t0); })());
  const glassOn = B => p.showcase.glass.some(G => Math.abs(G.z0 - B.z1) < 30);
  const planOv = (A, B) => { if (!par(A, B)) return 0; const a = inFrame(A, B); return Math.max(0, Math.min(B.s1, a.s1) - Math.max(B.s0, a.s0)) * Math.max(0, Math.min(B.t1, a.t1) - Math.max(B.t0, a.t0)); };
  const onCase = B => !scSet.has(B) && p.showcase.bodies.some(S => Math.abs(S.z1 - B.z0) < 25 && planOv(S, B) > 1000);   // setwork sitting on the showcase: shadow gap
  const underSW = B => scSet.has(B) && all.some(A => !scSet.has(A) && Math.abs(B.z1 - A.z0) < 25 && planOv(B, A) > 1000);
  // a side face is exposed when, just outside it at kick height, no other box stands
  const inBx = (B, x, y) => { const v = [-B.u[1], B.u[0]], s_ = x * B.u[0] + y * B.u[1], t_ = x * v[0] + y * v[1]; return s_ > B.s0 - 1 && s_ < B.s1 + 1 && t_ > B.t0 - 1 && t_ < B.t1 + 1; };
  const sideEx = (M, B, l, d0, d1) => { let free = 0, n = 0; for (let i = 1; i < 6; i++) { const d = d0 + (d1 - d0) * i / 6, [s0, , t0] = M.F.map(l, l, d, d), vx = -M.P.u[1], vy = M.P.u[0], x = s0 * M.P.u[0] + t0 * vx, y = s0 * M.P.u[1] + t0 * vy; n++; if (!all.some(A => A !== B && A.z0 < 30 && A.z1 > 30 && inBx(A, x, y))) free++; } return free > n / 2; };
  for (const B of all) {
    const arr = scSet.has(B) ? out.fitSC : out.fitSW, M = owner(B), ctx = {topSkin: (underSW(B) || !hasAbove(B)) && !(B.z0 <= 10 && glassOn(B)), gap: onCase(B), band: underSW(B)};
    if (M) { const b = inFrame(B, M.P); const [l0, l1] = M.lr(b), [d0, d1] = M.dr(b); if (B.z0 <= 10) { ctx.exL = sideEx(M, B, l0 - 15, d0, d1); ctx.exR = sideEx(M, B, l1 + 15, d0, d1); } cladModule(arr, M, l0, l1, d0, d1, B.z0, B.z1, ctx); }
    else cladBlock(arr, B, ctx);
  }
  for (const M of Ms) { const g = rectIn(M, M.gl[0], M.gl[1], M.gd[0], M.gd[1], M.mod.G.z0, M.mod.G.z1); glassZone(g, all, out.fitSC);
    make(out.fitSC, M.F, 'mech', 'Pull-slide track zone', M.gl[0], M.gl[1], 0, Z.FRONT, M.mod.G.z0 - Z.TRK, M.mod.G.z0, 'z');
    make(out.fitSC, M.F, 'mech', 'Pull-slide top guide zone', M.gl[0], M.gl[1], 0, Z.FRONT, M.mod.G.z1, M.mod.G.z1 + Z.TOPG, 'z'); }
  const inRect = (r, x, y) => { const v = [-r.u[1], r.u[0]], s_ = x * r.u[0] + y * r.u[1], t_ = x * v[0] + y * v[1]; return s_ > r.s0 + 1 && s_ < r.s1 - 1 && t_ > r.t0 + 1 && t_ < r.t1 - 1; };
  for (const M of Ms) { const others = [...Ms.filter(N => N !== M).map(N => N.P), ...all.filter(B => !owner(B) && B.z0 <= 10)];
    const blocked = l => Array.from({length: Math.ceil(M.D / 20) + 1}, (_, i) => Math.min(M.D - 2, Math.max(2, i * 20))).some(d => { const [s0, , t0] = M.F.map(l, l, d, d); const vx = -M.P.u[1], vy = M.P.u[0]; const x = s0 * M.P.u[0] + t0 * vx, y = s0 * M.P.u[1] + t0 * vy; return others.some(r => inRect(r, x, y)); });
    M.topAt = (l, d) => { const [s0, , t0] = M.F.map(l, l, d, d); const vx = -M.P.u[1], vy = M.P.u[0]; const x = s0 * M.P.u[0] + t0 * vx, y = s0 * M.P.u[1] + t0 * vy;
      const here = all.filter(B => owner(B) === M && inRect(B, x, y)).sort((a, b) => a.z0 - b.z0); let z = 0; for (const B of here) { if (B.z0 > z + 5) break; z = Math.max(z, B.z1); } return z || M.mod.G.z1; };
    const ab = all.filter(B => owner(B) === M && B.z1 > M.mod.headTop + 150 && B.z0 > 10); M.bhZ0 = ab.length ? Math.min(...ab.map(B => B.z0)) + Z.GAP + K : M.mod.headTop + Z.GAP + K;
    M.aboveL = hTop => { const r = all.filter(B => owner(B) === M && B.z1 > hTop + 150).map(B => M.lr(inFrame(B, M.P))); return r.length ? [Math.min(...r.map(x => x[0])), Math.max(...r.map(x => x[1]))] : [0, 0]; };
    const mid = (M.caseL[0] + M.caseL[1]) / 2; let lo = mid, hi = mid; while (lo > 0 && !blocked(lo - 5)) lo -= 5; while (hi < M.L && !blocked(hi + 5)) hi += 5; M.free = [Math.max(0, lo), Math.min(M.L, hi)];
    const kc = R + KB + 5 - K; if (sideEx(M, M.P, -15, 0, M.D)) M.free[0] = Math.max(M.free[0], kc); if (sideEx(M, M.P, M.L + 15, 0, M.D)) M.free[1] = Math.min(M.free[1], M.L - kc); }   // steel clear of the side kick at open ends
  // steel per module: header top over the footprint
  const used = new Set();
  for (const M of Ms) { let H = M.mod.G.z1; const A = (M.P.s1 - M.P.s0) * (M.P.t1 - M.P.t0);
    all.forEach((B, i) => { if (!par(B, M.P)) return; const b = inFrame(B, M.P);
      const ov = Math.max(0, Math.min(M.P.s1, b.s1) - Math.max(M.P.s0, b.s0)) * Math.max(0, Math.min(M.P.t1, b.t1) - Math.max(M.P.t0, b.t0));
      if (ov > 0.3 * A) { used.add(B); if (B.z0 < H + 20 && B.z1 > H) H = B.z1; } });
    steelModule(out.stSC, out.stSW, M, H, M.mod.headTop, true); }
  const clip = N => { const [a, b] = N.free; return N.mod.front[0] === 't' ? {...N.P, s0: N.P.s0 + a, s1: N.P.s0 + b} : {...N.P, t0: N.P.t0 + a, t1: N.P.t0 + b}; };
  const freeOf = (F, B) => { const others = [...Ms.map(N => N.P), ...all.filter(A => owner(A) && A.z1 > B.z0 + 5 && A.z0 < B.z1 - 5)]; const blk = l => Array.from({length: Math.ceil(F.D / 20) + 1}, (_, i) => Math.min(F.D - 2, Math.max(2, i * 20))).some(d => { const [s0, , t0] = F.map(l, l, d, d); const vx = -B.u[1], vy = B.u[0]; const x = s0 * B.u[0] + t0 * vx, y = s0 * B.u[1] + t0 * vy; return others.some(r => inRect(r, x, y)); });
    let best = [0, 0], cur = null; for (let l = 0; l <= F.L; l += 5) { if (!blk(l)) { if (!cur) cur = [l, l]; cur[1] = l; if (cur[1] - cur[0] > best[1] - best[0]) best = [...cur]; } else cur = null; } return best; };
  for (const B of all) if (!used.has(B) && !owner(B) && Math.min(B.s1 - B.s0, B.t1 - B.t0) >= 300 && B.z1 - B.z0 >= 1500) steelBlock(out.stSW, B, !hasAbove(B), freeOf);
  for (const k of Object.keys(out)) out[k] = out[k].filter(Boolean);
  const fit = resolveFit([...out.fitSC.map(s => ({s, g: 'SC'})), ...out.fitSW.map(s => ({s, g: 'SW'}))]);
  out.fitSC = fit.filter(f => f.g === 'SC').map(f => f.s); out.fitSW = fit.filter(f => f.g === 'SW').map(f => f.s);   // corner V left open (user 16 Dec 2026): no infill
  return out;
}

// ---------- fit-out overlap resolution: higher priority keeps its volume, lower is trimmed or dropped ----------
const PRI = {glass: 0, mech: 0.5, deck: 1, chan: 2, fabric: 3, led: 4, clad: 5, kick: 6};
function toBox(s) {
  const pts = [...s.profile, ...s.profile.map(p => ({x: p.x + s.direction.x * s.length_mm, y: p.y + s.direction.y * s.length_mm, z: p.z + (s.direction.z || 0) * s.length_mm}))];
  let u = null; for (let i = 0; i < s.profile.length; i++) { const a = s.profile[i], b = s.profile[(i + 1) % s.profile.length]; const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); if (l > 0.5) { u = [dx / l, dy / l]; break; } }
  if (!u) u = [1, 0]; const v = [-u[1], u[0]]; const pu = pts.map(p => p.x * u[0] + p.y * u[1]), pv = pts.map(p => p.x * v[0] + p.y * v[1]);
  return {u, v, su: [Math.min(...pu), Math.max(...pu)], sv: [Math.min(...pv), Math.max(...pv)], z: [Math.min(...pts.map(p => p.z)), Math.max(...pts.map(p => p.z))], _mat: s._mat, _sec: s._sec};
}
function fromBox(b) { const P = (a, c) => ({x: a * b.u[0] + c * b.v[0], y: a * b.u[1] + c * b.v[1], z: b.z[0]});
  return {profile: [P(b.su[0], b.sv[0]), P(b.su[1], b.sv[0]), P(b.su[1], b.sv[1]), P(b.su[0], b.sv[1])], direction: {x: 0, y: 0, z: 1}, length_mm: b.z[1] - b.z[0], _mat: b._mat, _sec: b._sec}; }
const corners = b => [[b.su[0], b.sv[0]], [b.su[1], b.sv[0]], [b.su[1], b.sv[1]], [b.su[0], b.sv[1]]].map(([a, c]) => [a * b.u[0] + c * b.v[0], a * b.u[1] + c * b.v[1]]);
const range = (b, ax) => { const p = corners(b).map(([x, y]) => x * ax[0] + y * ax[1]); return [Math.min(...p), Math.max(...p)]; };
function overlap(a, b) { let m = Math.min(a.z[1], b.z[1]) - Math.max(a.z[0], b.z[0]); if (m <= 1) return 0;
  for (const ax of [a.u, a.v, b.u, b.v]) { const ra = range(a, ax), rb = range(b, ax), o = Math.min(ra[1], rb[1]) - Math.max(ra[0], rb[0]); if (o <= 1) return 0; m = Math.min(m, o); } return m; }
const vol = b => (b.su[1] - b.su[0]) * (b.sv[1] - b.sv[0]) * (b.z[1] - b.z[0]);
function trim(c, k) {   // cut c so it no longer enters k; try the six faces, keep the largest remainder
  const ku = range(k, c.u), kv = range(k, c.v), opts = [];
  opts.push({...c, su: [c.su[0], Math.min(c.su[1], ku[0])]}, {...c, su: [Math.max(c.su[0], ku[1]), c.su[1]]});
  opts.push({...c, sv: [c.sv[0], Math.min(c.sv[1], kv[0])]}, {...c, sv: [Math.max(c.sv[0], kv[1]), c.sv[1]]});
  opts.push({...c, z: [c.z[0], Math.min(c.z[1], k.z[0])]}, {...c, z: [Math.max(c.z[0], k.z[1]), c.z[1]]});
  const ok = opts.filter(o => o.su[1] - o.su[0] >= 5 && o.sv[1] - o.sv[0] >= 5 && o.z[1] - o.z[0] >= 5 && overlap(o, k) === 0).sort((a, b) => vol(b) - vol(a));
  return ok[0] || null;
}
export function resolveFit(items) {   // items: [{s, g}] ; returns kept [{s, g}]
  const order = items.map((it, i) => ({...it, b: toBox(it.s), i})).filter(it => it.s.profile.length === 4).sort((a, b) => (PRI[a.s._mat] ?? 9) - (PRI[b.s._mat] ?? 9) || a.i - b.i);
  const kept = [];
  for (const it of order) { let c = it.b, guard = 0;
    for (let again = true; again && c && guard < 20; guard++) { again = false;
      for (const k of kept) if (overlap(c, k.b) > 0) { c = trim(c, k.b); again = true; break; } }
    if (c) kept.push({g: it.g, b: c}); }
  return kept.map(k => ({g: k.g, s: fromBox(k.b)}));
}
