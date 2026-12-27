// Poses, movement and pictures. A pose is a small set of joint targets; the limbs are
// solved from those, so every exercise shares one body (body.js) and one way of moving.
import { LEN, FLOOR, LOOKS, rad, deg, n1, lerp, add, mixP, unit, mixColor, curveThrough, P, C, line, onBody, drawFigure } from './body.js';
export { mixColor, LOOKS };

// Two-bone solve: returns the middle joint and the reachable end point.
function solve(a, t, l1, l2, sign) {
  t = [t[0], t[1]];
  let d = Math.hypot(t[0] - a[0], t[1] - a[1]);
  const u = unit(a, t), max = l1 + l2 - 0.4;
  if (d > max) { d = max; t = add(a, u, d); }
  d = Math.max(d, Math.abs(l1 - l2) + 1);
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  return { mid: [a[0] + u[0] * along + u[1] * h * sign, a[1] + u[1] * along - u[0] * h * sign], end: t };
}
const ang = (a, b) => deg(Math.atan2(b[1] - a[1], b[0] - a[0]));
const dirOf = (a) => [Math.cos(rad(a)), Math.sin(rad(a))];

// ---------- pose -> joints ----------
export function joints(p) {
  const T = p.torso || 0, H = p.head || 0, up = [Math.sin(rad(T)), -Math.cos(rad(T))], face = [-up[1], up[0]];
  const front = p.view === 'front', neck = add(p.hip, up, LEN.torso);
  const j = { view: p.view, back: p.back, squeeze: p.squeeze || 0, hip: p.hip, neck, up, face, torso: T, curve: p.curve || 0, belly: p.belly || 0, glow: p.glow ?? 0, headDir: T + H, limbs: {} };
  const nd = rad(T + H * 0.55 + (front ? 0 : 9)); // the neck shares the bend and leans a little forward
  j.hc = add(add(neck, up, (p.shrug || 0) * -0.1), [Math.sin(nd), -Math.cos(nd)], LEN.neck);
  (front ? ['l', 'r'] : ['n', 'f']).forEach((k, i) => {
    const side = front ? (i ? 1 : -1) : 0, HD = p[k + 'h'], F = p[k + 'f'];
    let sh = front ? add(add(neck, face, 21 * side), up, -5 + (p.shrug || 0)) : add(add(neck, up, -5 + (p.shrug || 0)), face, (p.roll || 0) + (k === 'f' ? 2 : 0));
    let hd = HD.r ? add(sh, HD.r) : HD;
    // The shoulder rises with the arm, as the shoulder blade turns.
    const rise = Math.max(0, Math.min(1, ((hd[0] - sh[0]) * up[0] + (hd[1] - sh[1]) * up[1]) / 85)) * 6;
    sh = add(sh, up, rise);
    if (HD.r) hd = add(hd, up, rise);
    const hp = front ? add(p.hip, face, 11 * side) : p.hip;
    const eSign = p[k + 'eb'] ?? (front ? side : -1), kSign = p[k + 'kb'] ?? (front ? side : 1);
    const A = solve(sh, hd, LEN.upper, LEN.fore, eSign);
    const G = p[k + 'k'] ? { mid: p[k + 'k'], end: [F[0], F[1]] } : solve(hp, F, LEN.thigh, LEN.shin, kSign);
    const l = { sh, el: A.mid, ha: A.end, handA: (HD.r ? HD.a : HD[2]) ?? ang(A.mid, A.end), free: !!HD.r, shape: p[k + 'hs'] || p.hs, hp, eSign, kSign, kn: G.mid, an: G.end, footA: F[2] || 0, legFree: F[3] === 'f', sideFoot: F[3] === 's', kFix: !!p[k + 'k'] };
    if (front) l.flip = thumb(l.handA, side);
    j.limbs[k] = l;
  });
  return j;
}
// Front view: turn the hand so the thumb points up and inward.
const thumb = (a, side) => (Math.sin(rad(a)) * -side * 0.6 + Math.cos(rad(a)) * 0.8 >= 0 ? 1 : -1);

// ---------- movement ----------
const near = (a, ref) => ref + (((a - ref) % 360) + 540) % 360 - 180;
const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
// The speed curve of a real reach or step: slow start, fast middle, soft arrival.
const natural = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const NUM = ['torso', 'head', 'curve', 'belly', 'glow', 'shrug', 'roll', 'squeeze'];
// Planted hands never slide, so the body stays within arm's reach; knees rest on the
// floor, so the hips stay high enough. Each rule nudges the hips, so settle them together.
const sunk = (q) => Math.max(...Object.values(q.limbs).map((l) => l.kn[1])) > FLOOR - 6;
function settle(m, planted) {
  let J = joints(m);
  for (let round = 0; round < 4; round++) {
    let moved = false;
    for (const k of planted) {
      const l = J.limbs[k], h = m[k + 'h'], far = Math.hypot(h[0] - l.sh[0], h[1] - l.sh[1]) - (LEN.upper + LEN.fore - 1.5);
      if (far > 0.01) { m.hip = add(m.hip, unit(l.sh, h), far); J = joints(m); moved = true; }
    }
    if (sunk(J)) {
      // Hips rise while the shoulders stay where they are, so the trunk tips with them.
      const y = m.hip[1], T = m.torso, tip = 57 / (LEN.torso * Math.max(0.5, Math.sin(rad(T))));
      const lift = (c) => { m.hip = [m.hip[0], y - c]; if (T > 30) m.torso = T + c * tip; return joints(m); };
      let lo = 0, hi = 60;
      for (let q = 0; q < 9; q++) { const c = (lo + hi) / 2; if (sunk(lift(c))) lo = c; else hi = c; }
      J = lift(hi); moved = true;
    }
    if (!moved) break;
  }
  return J;
}
const ready = new WeakMap();
function prep(ex) {
  if (ready.has(ex)) return ready.get(ex);
  const fr = ex.frames, key = ex.key ?? 1, any = fr.some((f) => f.glow != null);
  const V = fr.map((f, i) => {
    const g = { ...f }, j = f.view === 'front' ? joints(f) : settle(g, ['n', 'f'].filter((k) => !f[k + 'h'].r)), v = { hx: g.hip[0], hy: g.hip[1] };
    for (const k of NUM) v[k] = g[k] || 0;
    if (!any) v.glow = i === key ? 1 : 0.15;
    for (const [k, l] of Object.entries(j.limbs))
      Object.assign(v, { [k + 'hx']: l.ha[0], [k + 'hy']: l.ha[1], [k + 'fx']: l.an[0], [k + 'fy']: l.an[1], [k + 'kx']: l.kn[0], [k + 'ky']: l.kn[1], [k + 'e']: l.eSign, [k + 'k']: l.kSign, [k + 'A']: l.handA, [k + 'U']: ang(l.sh, l.el), [k + 'W']: ang(l.el, l.ha), [k + 'F']: l.footA, [k + 'T']: ang(l.hp, l.kn), [k + 'S']: ang(l.kn, l.an) });
    for (const [k, l] of Object.entries(j.limbs)) if (!l.free) { v[k + 'hx'] = f[k + 'h'][0]; v[k + 'hy'] = f[k + 'h'][1]; }
    // From the side an arm always swings through the front of the body, never behind the head.
    if (f.view !== 'front') for (const k of Object.keys(j.limbs)) {
      v[k + 'U'] = j.torso + wrap(v[k + 'U'] - j.torso, -135);
      v[k + 'W'] = v[k + 'U'] + wrap(v[k + 'W'] - v[k + 'U'], -200);
    }
    return { v, j };
  });
  ready.set(ex, V);
  return V;
}
const ANGLE = /^.[AUWFTS]$/, SWING = /^[nf][UW]$/;
const wrap = (a, lo) => lo + ((((a - lo) % 360) + 360) % 360);
export const holdOf = (f) => f.hold ?? 600, moveOf = (f) => f.move ?? 1100;
export const cycle = (ex) => ex.frames.reduce((a, f) => a + holdOf(f) + moveOf(f), 0);

// Where the loop is at a moment: which movement, how far along, and how long is left.
function locate(ex, ms) {
  const fr = ex.frames, n = fr.length;
  let t = ((ms % cycle(ex)) + cycle(ex)) % cycle(ex), i = 0;
  while (t >= holdOf(fr[i]) + moveOf(fr[i])) t -= holdOf(fr[i]) + moveOf(fr[i++]);
  if (t < holdOf(fr[i])) return { i, a: i, span: 0, still: true, left: holdOf(fr[i]) - t };
  t -= holdOf(fr[i]);
  if (ex.linear) return { i, a: i, segs: 1, span: moveOf(fr[i]), t, to: (i + 1) % n };
  // Poses without a pause are passed through, so a movement never stutters halfway.
  let a = i, b = (i + 1) % n, segs = 1, span = moveOf(fr[i]), g = 0;
  while (holdOf(fr[a]) === 0 && g++ < n) { a = (a + n - 1) % n; t += moveOf(fr[a]); span += moveOf(fr[a]); segs++; }
  while (holdOf(fr[b]) === 0 && g++ < n) { span += moveOf(fr[b]); b = (b + 1) % n; segs++; }
  return { i, a, segs, span, t, to: b };
}
export function poseAt(ex, ms, alive = false) {
  return build(ex, locate(ex, ms), alive ? ms : null);
}
function build(ex, at, life) {
  const fr = ex.frames, n = fr.length, V = prep(ex);
  // Value of one channel, with a delay so that head and hands follow the body.
  const seg = (lag) => {
    if (at.still) return [at.i, 0];
    const k = Math.min(1, Math.max(0, (at.t / at.span) * (ex.linear ? 1 : 1.08) - (ex.linear ? 0 : lag)));
    let d = (ex.linear ? k : natural(k)) * at.span, i = at.a, c = 1;
    while (c < at.segs && d > moveOf(fr[i])) { d -= moveOf(fr[i]); i = (i + 1) % n; c++; }
    return [i, Math.min(1, d / moveOf(fr[i]))];
  };
  const get = (key, lag = 0) => {
    const [i, t] = seg(lag), b = V[i].v[key], j = (i + 1) % n;
    if (!t) return b;
    const soft = (x) => ex.linear || holdOf(fr[x]) === 0, isA = ANGLE.test(key) && !SWING.test(key);
    let c = V[j].v[key];
    if (isA) c = near(c, b);
    let a = soft(i) ? V[(i + n - 1) % n].v[key] : b, d = soft(j) ? V[(j + 1) % n].v[key] : c;
    if (isA) { a = near(a, b); d = near(d, c); }
    return spline(a, b, c, d, t);
  };
  const [ci, ct] = seg(0), base = fr[ct > 0.5 ? (ci + 1) % n : ci], A = V[ci].j.limbs, B = V[ct ? (ci + 1) % n : ci].j.limbs;
  const m = { ...base, hip: [get('hx'), get('hy')] };
  for (const k of NUM) m[k] = get(k, k === 'head' ? 0.07 : 0);
  if (life != null) {
    // Breathing and tiny balance shifts keep her from looking frozen.
    const br = Math.sin(life / 640);
    m.shrug += 0.7 * br; m.belly += 0.12 * br; m.head += 0.7 * Math.sin(life / 1100);
    if (!ex.floor && !ex.linear) m.hip = [m.hip[0] + 0.5 * Math.sin(life / 900), m.hip[1]];
  }
  for (const k of Object.keys(A)) {
    m[k + 'h'] = [get(k + 'hx'), get(k + 'hy'), get(k + 'A')];
    m[k + 'f'] = [get(k + 'fx'), get(k + 'fy'), get(k + 'F'), base[k + 'f'][3]];
    if (m.view !== 'front' && !ex.linear && ct) {
      // A foot that steps to a new place travels through the air, toes clear of the floor.
      const F = m[k + 'f'], far = Math.abs(V[ci].v[k + 'fx'] - V[(ci + 1) % n].v[k + 'fx']);
      if (far > 45) F[1] -= Math.min(16, far * 0.12) * Math.sin(Math.PI * ct);
      const low = F[1] + Math.max(...[-7, 21].map((x) => x * Math.sin(rad(F[2])) + 10 * Math.cos(rad(F[2]))));
      if (far > 45 && low > FLOOR) F[1] -= low - FLOOR;
    }
    m[k + 'eb'] = get(k + 'e'); m[k + 'kb'] = get(k + 'k');
    if (A[k].kFix && B[k].kFix) m[k + 'k'] = [get(k + 'kx'), get(k + 'ky')]; else delete m[k + 'k'];
  }
  let J = joints(m);
  if (m.view !== 'front') J = settle(m, Object.keys(A).filter((k) => !A[k].free && !B[k].free));
  for (const k of Object.keys(A)) {
    const o = J.limbs[k];
    if (A[k].free || (B[k].free && ct)) {
      o.el = add(o.sh, dirOf(get(k + 'U', 0.02)), LEN.upper);
      o.ha = add(o.el, dirOf(get(k + 'W', 0.045)), LEN.fore);
      o.handA = get(k + 'A', 0.08);
    }
    if (A[k].legFree && B[k].legFree) { o.kn = add(o.hp, dirOf(get(k + 'T')), LEN.thigh); o.an = add(o.kn, dirOf(get(k + 'S')), LEN.shin); }
    o.free = !!base[k + 'h'].r;
    if (m.view === 'front') o.flip = thumb(o.handA, k === 'r' ? 1 : -1);
  }
  return J;
}
const keyPose = (ex, i) => build(ex, { i, a: i, still: true, span: 0 }, null);
export function frameAt(ex, ms) {
  let t = ms % cycle(ex), i = 0;
  for (const f of ex.frames) { t -= holdOf(f) + moveOf(f) / 2; if (t < 0) return i; t -= moveOf(f) / 2; i++; if (t < 0) return i % ex.frames.length; }
  return 0;
}

// ---------- props and setting ----------
const WOOD = '#A9683A', WOOD_D = '#7E4926', WOOD_L = '#C98A55';
const props = {
  chair: ([x, flip]) => `<g transform="translate(${x} 0)${flip ? ' scale(-1 1)' : ''}">
    <path d="M14 280V350M66 280V350" stroke="${WOOD_D}" stroke-width="7" stroke-linecap="round" transform="translate(0 -3)"/>
    <path d="M2 184L6 276V347" fill="none" stroke="${WOOD}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M74 282V347" stroke="${WOOD}" stroke-width="8" stroke-linecap="round"/><path d="M8 316H72" stroke="${WOOD_D}" stroke-width="5"/>
    <rect x="-1" y="273" width="82" height="11" rx="5" fill="${WOOD_L}"/><rect x="-5" y="180" width="13" height="30" rx="6" fill="${WOOD_L}"/></g>`,
  chairFront: ([x]) => `<g transform="translate(${x} 0)"><path d="M-40 188V347M40 188V347" stroke="${WOOD_D}" stroke-width="8" stroke-linecap="round"/><rect x="-46" y="180" width="92" height="22" rx="9" fill="${WOOD}"/><rect x="-42" y="222" width="84" height="12" rx="5" fill="${WOOD}"/><rect x="-48" y="272" width="96" height="13" rx="6" fill="${WOOD_L}"/><path d="M-42 286V347M42 286V347" stroke="${WOOD}" stroke-width="9" stroke-linecap="round"/></g>`,
  wall: ([x], bg) => `<rect x="${x}" y="-600" width="900" height="950" fill="${mixColor(bg, '#FFFFFF', 0.55)}"/><rect x="${x}" y="-600" width="5" height="950" fill="${mixColor(bg, '#3A2A3A', 0.22)}"/><rect x="${x + 5}" y="334" width="895" height="16" fill="${mixColor(bg, '#3A2A3A', 0.14)}"/>`,
  pillow: ([x]) => `<rect x="${x - 30}" y="331" width="72" height="16" rx="8" fill="#F7EBDD"/><rect x="${x - 30}" y="340" width="72" height="7" rx="3.5" fill="#E3CFB8"/>`,
  // A path that runs along the floor, for walking in a straight line.
  track: () => `<rect x="-600" y="349" width="1600" height="5" fill="#F4C95D"/>`,
  tufts: () => `<g fill="#3A8154" opacity=".6">${[30, 170, 330, 440].map((x, i) => `<path d="M${x} ${366 + (i % 2) * 14}q-3 -10 -8 -13q8 3 9 9q0 -10 4 -15q1 9 -1 16q4 -6 9 -7q-6 4 -8 10Z"/>`).join('')}</g>`,
  skirting: (_, bg) => `<rect x="-600" y="332" width="1600" height="18" fill="${mixColor(bg, '#3A2A3A', 0.14)}"/><rect x="-600" y="332" width="1600" height="2.5" fill="${mixColor(bg, '#3A2A3A', 0.24)}"/>`,
  mat: ([x, w]) => `<rect x="${x}" y="347" width="${w}" height="9" rx="4.5" fill="#C2556B"/><rect x="${x + 8}" y="347" width="${w - 16}" height="3" rx="1.5" fill="#E08A97"/>`,
  plant: ([x]) => `<g transform="translate(${x} 350)">${[-48, -24, 2, 27, 50].map((a, i) => `<g transform="translate(0 -34) rotate(${a})"><path d="M0 0C-15 -28 -12 -66 0 -${88 - Math.abs(a) * 0.4}C12 -66 15 -28 0 0Z" fill="${i % 2 ? '#4E9A63' : '#3A8154'}"/><path d="M0 0V-72" stroke="#A9D6A5" stroke-width="1.8"/></g>`).join('')}<path d="M-22 -36H22L16 0H-16Z" fill="#C8694A"/><rect x="-25" y="-41" width="50" height="11" rx="4" fill="#DE8462"/></g>`,
  window: ([x]) => `<g transform="translate(${x} 60)"><rect width="104" height="126" rx="52" fill="#FFFFFF" opacity=".55"/><path d="M52 4V126M4 66H100" stroke="#FFFFFF" stroke-width="5" opacity=".8"/></g>`,
  sunrise: (_, bg) => `<circle cx="150" cy="300" r="176" fill="${mixColor(bg, '#FFF1B8', 0.35)}"/><circle cx="150" cy="300" r="128" fill="${mixColor(bg, '#FFF1B8', 0.65)}"/><circle cx="150" cy="300" r="82" fill="#FFF0B0"/><path d="M-600 350V306C-300 282 -60 322 170 316S700 284 1000 306V350Z" fill="#7FB08A" opacity=".75"/>`,
  palms: () => `<g opacity=".55"><circle cx="318" cy="92" r="34" fill="#FFF3C9"/>${[[62, 214, 1], [352, 232, 0.8]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 170Q-10 80 4 0" fill="none" stroke="#8A6A4A" stroke-width="8"/>${[-160, -125, -90, -55, -20, 15, 165].map((a) => `<path d="M4 0Q30 -20 66 2Q32 0 4 0Z" transform="rotate(${a} 4 0)" fill="#3A8154"/>`).join('')}</g>`).join('')}</g>`,
};

// ---------- cues ----------
const jointAt = (j, k) => {
  if (k === 'hip' || k === 'neck') return j[k];
  if (k === 'head') return j.hc;
  if (k === 'chest') return onBody(j, 56, 18);
  const l = j.limbs[k[0]];
  return { h: l.ha, f: l.an, k: l.kn, e: l.el, s: l.sh }[k[1]];
};
export const CUE = '#D9480F';
// An arrow along the real path of a hand, foot or hip, so it always matches the movement.
function arrowPath(ex, a) {
  if (a.d) return a.d;
  const out = [];
  let i = a.from, segs = 1;
  while ((i + 1) % ex.frames.length !== a.to && segs < 9) { i = (i + 1) % ex.frames.length; segs++; }
  const span = Array.from({ length: segs }, (_, q) => moveOf(ex.frames[(a.from + q) % ex.frames.length])).reduce((x, y) => x + y, 0);
  for (let q = 0; q <= 10; q++) {
    const at = segs === 1 && q === 0 ? { still: true, i: a.from } : { i: a.from, a: a.from, segs, span, t: (span * q) / 10, to: a.to };
    out.push(add(jointAt(build(ex, at, null), a.j), a.o || [0, 0]));
  }
  const [t0, t1] = a.cut || [0.08, 1];
  return out.slice(Math.round(t0 * 10), Math.round(t1 * 10) + 1);
}
function drawArrow(pts, alpha = 1, size = 1) {
  const n = pts.length, tip = pts[n - 1], from = pts[Math.max(0, n - 3)], u = unit(from, tip), nr = [-u[1], u[0]], w = 9.5 * size;
  const headP = [add(tip, u, 10 * size), add(add(tip, u, -5 * size), nr, w), add(add(tip, u, -5 * size), nr, -w)], tri = 'M' + headP.map((p) => p.map(n1).join(' ')).join('L') + 'Z', d = curveThrough(pts, false);
  return `<g opacity="${n1(alpha * 10) / 10}">${line(d, '#fff', 10.5 * size)}<path d="${tri}" fill="#fff" stroke="#fff" stroke-width="${5 * size}" stroke-linejoin="round"/>${line(d, CUE, 5.4 * size)}<path d="${tri}" fill="${CUE}" stroke="${CUE}" stroke-width="1.5" stroke-linejoin="round"/></g>`;
}
// Soft highlight over the part that works. [region, limb]
const REGION = {
  thigh: (l) => [l.hp, l.kn, 0.55, 6, 31, 12], ham: (l) => [l.hp, l.kn, 0.55, -7, 31, 11], calf: (l) => [l.kn, l.an, 0.34, -6, 23, 10], shin: (l) => [l.kn, l.an, 0.45, 5, 23, 8],
  arm: (l) => [l.sh, l.el, 0.62, 3, 19, 10], shoulder: (l) => [l.sh, l.el, 0.08, 0, 15, 14], hipside: (l) => [l.hp, l.kn, 0.05, 9, 23, 13],
};
const TRUNK = { belly: [24, 9, 21, 14], pelvis: [-1, 3, 13, 13], lowback: [21, -9, 21, 10], upback: [60, -10, 20, 10], chest: [57, 11, 16, 12], glute: [1, -13, 17, 14] };
function feelGlow(j, list, id, k) {
  return (list || []).map(([r, limb]) => {
    let p, a, rx, ry;
    if (TRUNK[r]) { const q = TRUNK[r]; p = onBody(j, q[0], q[1]); a = j.torso - 90; rx = q[2]; ry = q[3]; }
    else if (r === 'neck') { p = add(mixP(j.neck, j.hc, 0.35), j.face, (j.headDir > j.torso ? -1 : 1) * 9); a = j.torso - 90; rx = 17; ry = 9; }
    else { const [A, B, t, off, x, y] = REGION[r](j.limbs[limb]), u = unit(A, B), s = limb === 'l' ? -1 : 1; p = add(mixP(A, B, t), [u[1] * s, -u[0] * s], off); a = deg(Math.atan2(u[1], u[0])); rx = x; ry = y; }
    return `<ellipse cx="${n1(p[0])}" cy="${n1(p[1])}" rx="${rx}" ry="${ry}" transform="rotate(${n1(a)} ${n1(p[0])} ${n1(p[1])})" fill="url(#${id}g)" opacity="${n1((0.25 + 0.75 * Math.max(0, Math.min(1, k))) * 10) / 10}"/>`;
  }).join('');
}
// A dashed line along the back, to show "keep this straight".
function straight(j, off = -33) {
  const l = j.limbs.n, a = onBody(j, 0, off), b = add(j.hc, j.face, off + 1);
  const pts = Math.abs(j.torso) < 30 && l.an[0] < j.hip[0] - 20 ? [add(l.an, j.face, off + 12), b] : [a, b];
  const d = `M${pts.map((p) => p.map(n1).join(' ')).join('L')}`;
  return line(d, '#fff', 6.5) + line(d, '#14614F', 3, 'stroke-dasharray="7 7"');
}

// ---------- pictures ----------
const PERIOD = 480;
function setting(ex, bg) {
  const floor = mixColor(bg, '#3A2A3A', 0.12), list = ex.set || [], draw = (a) => a.map(([k, ...v]) => props[k](v, bg)).join('');
  const far = list.filter((s) => !['plant', 'tufts', 'track'].includes(s[0])), front = list.filter((s) => ['plant', 'tufts', 'track'].includes(s[0]));
  const many = (h) => (ex.scroll ? `<g class="roll">${[-1, 0, 1, 2].map((k) => `<g transform="translate(${k * PERIOD} 0)">${h}</g>`).join('')}</g>` : h);
  // The setting runs past the board so wide or tall frames have no empty edges.
  return `<rect x="-600" y="-600" width="1600" height="1600" fill="${bg}"/>` + many(draw(far)) + `<rect x="-600" y="350" width="1600" height="700" fill="${floor}"/>` + many(draw(front)) + draw(ex.props || []);
}
function shadow(ex, j) {
  const spots = [];
  if (ex.floor) { const xs = [j.neck[0], j.hip[0], ...Object.values(j.limbs).map((l) => l.an[0])], a = Math.min(...xs) - 20, b = Math.max(...xs) + 20; spots.push([(a + b) / 2, (b - a) / 2, 5, 0.12]); }
  for (const l of Object.values(j.limbs)) { const up = Math.max(0, 340 - l.an[1]); spots.push([l.an[0] + (j.view === 'front' ? 0 : 9), 25 - Math.min(9, up / 6), 5, 0.17 * Math.max(0.3, 1 - up / 90)]); }
  return spots.map(([x, rx, ry, o]) => `<ellipse cx="${n1(x)}" cy="353" rx="${n1(rx)}" ry="${ry}" fill="#2A1A2A" opacity="${Math.round(o * 100) / 100}"/>`).join('');
}
function person(ex, j, id, { blink = 0, feel = 0, arrows = '', guide = false, ghost } = {}) {
  const grad = `<radialGradient id="${id}g"><stop offset="0" stop-color="#FFD166" stop-opacity=".98"/><stop offset=".5" stop-color="#FF9F1C" stop-opacity=".72"/><stop offset="1" stop-color="#FF7A1A" stop-opacity="0"/></radialGradient>`;
  return `<defs>${grad}</defs>${shadow(ex, j)}${ghost ? `<g opacity=".2">${drawFigure(ghost, ex.look, id + 'o', ex.opt)}</g>` : ''}${drawFigure(j, ex.look, id, ex.opt, blink)}${feel ? feelGlow(j, ex.feel, id, feel) : ''}${guide ? straight(j) : ''}${arrows}`;
}

// The part of the board that holds the whole movement, so she fills the picture.
const cams = new WeakMap();
const BOX = { chair: ([x, f]) => (f ? [x - 82, x + 8, 180] : [x - 6, x + 82, 180]), chairFront: ([x]) => [x - 50, x + 50, 178], mat: ([x, w]) => [x, x + w, 330], wall: ([x]) => [x, x + 14, 300] };
export function camera(ex) {
  if (cams.has(ex)) return cams.get(ex);
  let x0 = 999, x1 = -999, y0 = 999;
  const put = (p, r) => { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); y0 = Math.min(y0, p[1] - r); };
  for (const { j } of prep(ex)) {
    put(j.hc, 27); put(j.hip, 24); put(j.neck, 16);
    for (const l of Object.values(j.limbs)) { put(l.ha, 20); put(l.el, 9); put(l.kn, 12); put(l.an, 20); }
  }
  for (const [k, ...v] of [...(ex.props || []), ...(ex.set || [])]) if (BOX[k]) { const [a, b, y] = BOX[k](v); x0 = Math.min(x0, a); x1 = Math.max(x1, b); y0 = Math.min(y0, y); }
  for (const a of ex.arrows || []) for (const p of arrowPath(ex, a)) put(p, 15);
  const cam = [x0 - 10, y0 - 12, x1 - x0 + 20, 372 - y0 + 12];
  cams.set(ex, cam);
  return cam;
}
// Grow the box to the wanted shape, keeping the floor near the bottom.
function view(ex, ratio, z) {
  if (z) return `${n1(z[0] - z[2] / 2)} ${n1(z[1] - z[2] / ratio / 2)} ${n1(z[2])} ${n1(z[2] / ratio)}`;
  let [x, y, w, h] = camera(ex);
  if (w < 170) { x -= (170 - w) / 2; w = 170; }
  if (w / h > ratio) { const H = w / ratio; y -= (H - h) * 0.72; h = H; } else { const W = h * ratio; x -= (W - w) / 2; w = W; }
  return [x, y, w, h].map(n1).join(' ');
}

let uid = 0;
const svgTag = (box, label, body) => `<svg viewBox="${box}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;
export function still(ex, bg, frame = ex.key ?? 1, { label = '', ratio = 1 } = {}) {
  const id = 'k' + ++uid;
  return svgTag(view(ex, ratio), label, setting(ex, bg) + person(ex, keyPose(ex, frame), id));
}
// The picture beside a written step: the pose, where it came from and which way to move.
export function stepArt(ex, bg, n, ratio = 1) {
  const s = ex.pics?.[n];
  if (!s) return still(ex, bg, Math.min(n, ex.frames.length - 1), { ratio });
  const id = 'k' + ++uid, own = s.pose ? { ...ex, set: s.set ?? ex.set, props: s.props ?? ex.props, opt: s.opt ?? ex.opt } : ex, j = s.pose ? joints(s.pose) : keyPose(ex, s.f);
  const arrows = (s.a || []).map((a) => (typeof a === 'number' ? ex.arrows[a] : a)).map((a) => drawArrow(arrowPath(ex, a), 1, (a.size || 1) * (s.z ? Math.min(1, s.z[2] / 210) : 1))).join('');
  return svgTag(view(own, ratio, s.z), '', setting(own, bg) + person(own, j, id, { arrows, feel: s.feel ? 1 : 0, guide: s.guide, ghost: s.g != null ? keyPose(ex, s.g) : null }));
}

// clock: optional function giving the position in ms, so the picture can follow the
// session timer. onPhase(word, seconds) reports what she is doing now.
// wait() keeps her in the pose until the voice has finished; calm shows key poses only.
export function animate(svg, ex, bg, { clock, speed = 1, onPhase, ratio = 1, wait, calm } = {}) {
  const id = 'k' + ++uid, arrows = (ex.arrows || []).map((a) => ({ ...a, pts: arrowPath(ex, a) }));
  let raf = 0, at = 0, last = 0, life = 0, said = '', fg, roll;
  const mount = () => { svg.setAttribute('viewBox', view(ex, ratio)); svg.innerHTML = setting(ex, bg) + '<g></g>'; fg = svg.lastElementChild; roll = svg.querySelectorAll('.roll'); };
  // The word for this moment, and the seconds left when a pose is held for a while.
  const words = (w) => {
    const f = ex.frames[w.i], held = w.still && holdOf(f) >= 1200;
    // During a short rest, name the movement that comes next.
    const next = () => { let n = (w.i + 1) % ex.frames.length; while (!ex.linear && holdOf(ex.frames[n]) === 0 && n !== w.i) n = (n + 1) % ex.frames.length; return ex.frames[n].go; };
    return [w.still ? f.at || (held ? 'hold' : next()) : ex.frames[w.to].go, w.still && holdOf(f) >= 2000 ? Math.ceil(w.left / 1000) : 0];
  };
  const phase = (w) => { const p = words(w), k = p.join('|'); if (onPhase && k !== said) { said = k; onPhase(...p); } };
  const paint = (alive) => {
    const w = locate(ex, at), j = build(ex, w, alive ? life : null), k = w.still ? 0 : w.t / w.span;
    // The arrow for the next movement appears before it starts and fades as it ends.
    const show = arrows.map((a) => {
      if (a.always) return drawArrow(a.pts, 1, a.size);
      const next = w.still && a.from === w.i ? Math.min(1, 1 - (w.left - 450) / 350) : !w.still && a.from === w.a && a.to === w.to ? Math.min(1, (1 - k) * 2.2) : 0;
      return next > 0.05 ? drawArrow(a.pts, next, a.size) : '';
    }).join('');
    const b = life % 3900;
    fg.innerHTML = person(ex, j, id, { blink: alive && b > 3700 ? 1 : 0, feel: ex.feel ? j.glow : 0, arrows: show, guide: ex.guide != null && (w.still ? w.i === ex.guide : false) });
    if (ex.scroll) roll.forEach((g) => g.setAttribute('transform', `translate(${n1(-((at * ex.scroll) % PERIOD))} 0)`));
    phase(w);
  };
  const tick = (now) => {
    if (!svg.isConnected) return;
    const gap = now - last;
    if (gap >= 30) {
      const step = Math.min(gap, 300) * speed, to = clock ? clock() : at + step;
      if (clock || !wait?.() || words(locate(ex, to)).join('|') === said) at = to;
      life += step; last = now;
      if (!calm) paint(true);
      else { const w = locate(ex, at), was = said; phase(w); if (said !== was) snap(w.still ? w.i : w.to); }
    }
    raf = requestAnimationFrame(tick);
  };
  const snap = (i) => { fg.innerHTML = person(ex, keyPose(ex, i), id); };
  mount(); paint(false);
  return {
    play() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } },
    pause() { cancelAnimationFrame(raf); raf = 0; },
    get playing() { return !!raf; },
    get at() { return at; },
    set at(v) { at = v; paint(false); },
    restart() { at = 0; said = ''; paint(!calm); },
    snap,
  };
}

// Opening picture: three women moving together.
export function heroArt(M) {
  const one = (m, f, look, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${drawFigure(joints(M[m].frames[f]), look, 'h' + ++uid, M[m].opt)}</g>`;
  const sh = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="7" fill="#5A3A10" opacity=".18"/>`;
  return `<svg viewBox="0 0 400 340" aria-hidden="true"><rect width="400" height="340" fill="#FADB95"/><circle cx="200" cy="150" r="128" fill="#FDEBBE"/>
  <g opacity=".85">${props.palms().replace('<circle cx="318" cy="92" r="34" fill="#FFF3C9"/>', '')}</g><rect y="292" width="400" height="48" fill="#E9BE68"/>
  ${sh(60, 298, 38)}${sh(338, 298, 34)}${sh(196, 322, 56)}
  ${one('palm-stretch', 2, 'hijab', -84, 44, 0.72)}${one('tree', 1, 'short', 196, 44, 0.72)}${one('thiruvathira', 1, 'bun', 4, 6, 0.9)}</svg>`;
}
