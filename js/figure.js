// Draws the illustrated women. A pose is a small set of joint targets; the
// limbs are solved from those, so one drawing style covers every exercise and
// any pose can be animated into any other.
const LEN = { thigh: 70, shin: 68, torso: 82, upper: 46, fore: 42, neck: 38 };
const FLOOR = 350;
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const n1 = (v) => Math.round(v * 10) / 10;
const lerp = (a, b, t) => a + (b - a) * t;
const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k];
const mixP = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const rot = (p, a) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a));
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
};
const unit = (a, b) => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
};

export function mixColor(a, b, t) {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const A = h(a), B = h(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join('');
}

// ---------- looks ----------
export const LOOKS = {
  bun:   { skin: '#B87950', hair: '#3A3230', grey: '#8E8683', kurta: '#A8324A', trim: '#F0BE55', pants: '#F6E9D2', head: 'bun' },
  short: { skin: '#A5683F', hair: '#8B8684', grey: '#C9C5C2', kurta: '#1F6F78', trim: '#F3CF7A', pants: '#F2E6D6', head: 'short' },
  hijab: { skin: '#C48A5F', hair: '#4B5FA3', grey: '#6F82C2', kurta: '#33457F', trim: '#F2C46A', pants: '#CDBFE4', head: 'hijab' },
  green: { skin: '#8F5632', hair: '#4A4341', grey: '#A09895', kurta: '#3F7D4E', trim: '#F4C95D', pants: '#F7ECD8', head: 'bun' },
};

// ---------- geometry ----------
function hull(circles) {
  const pts = [];
  for (const [x, y, r] of circles)
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const h = [];
    for (const p of list) {
      while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
    return h;
  };
  return poly([...half(pts), ...half(pts.slice().reverse())]);
}
const poly = (pts) => 'M' + pts.map((p) => n1(p[0]) + ' ' + n1(p[1])).join('L') + 'Z';
const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const C = (p, r, fill, extra = '') => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${r}" fill="${fill}" ${extra}/>`;

// Two-bone solve: returns the middle joint and the reachable end point.
function solve(a, t, l1, l2, sign) {
  t = [t[0], t[1]];
  let d = Math.hypot(t[0] - a[0], t[1] - a[1]);
  const u = unit(a, t);
  const max = l1 + l2 - 0.4;
  if (d > max) { d = max; t = add(a, u, d); }
  d = Math.max(d, Math.abs(l1 - l2) + 1);
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  return { mid: [a[0] + u[0] * along + u[1] * h * sign, a[1] + u[1] * along - u[0] * h * sign], end: t };
}

// ---------- pose -> joints ----------
export function joints(p) {
  const up = [Math.sin(rad(p.torso || 0)), -Math.cos(rad(p.torso || 0))];
  const face = [-up[1], up[0]];
  const neck = add(p.hip, up, LEN.torso);
  const front = p.view === 'front';
  const j = { hip: p.hip, neck, up, face, view: p.view, head: p.head || 0, torso: p.torso || 0, curve: p.curve || 0, belly: p.belly || 0, glow: p.glow || 0, limbs: {} };
  const keys = front ? ['l', 'r'] : ['n', 'f'];
  keys.forEach((k, i) => {
    const side = front ? (i ? 1 : -1) : 0;
    const sh = front ? add(add(neck, face, 22 * side), up, -4) : add(add(neck, up, -3 + (p.shrug || 0)), face, p.roll || 0);
    const hp = front ? add(p.hip, face, 11 * side) : p.hip;
    const H = p[k + 'h'];
    const F = p[k + 'f'];
    const hand = H.r ? add(sh, H.r) : H;
    const eSign = p[k + 'eb'] ?? (front ? side : -1);
    const kSign = p[k + 'kb'] ?? (front ? side : 1);
    const arm = solve(sh, hand, LEN.upper, LEN.fore, eSign);
    const legJ = p[k + 'k'] ? { mid: p[k + 'k'], end: [F[0], F[1]] } : solve(hp, F, LEN.thigh, LEN.shin, kSign);
    const ha = H.r ? H.a : H[2];
    const fd = unit(arm.mid, arm.end);
    j.limbs[k] = { sh, el: arm.mid, ha: arm.end, handA: ha ?? deg(Math.atan2(fd[1], fd[0])), free: !!H.r, hp, eSign, kSign, kn: legJ.mid, an: legJ.end, footA: F[2] || 0, legFree: F[3] === 'f' };
  });
  return j;
}

const angLerp = (a, b, t) => {
  let d = ((b - a + 540) % 360) - 180;
  return a + d * t;
};
function swing(a0, m0, e0, a1, m1, e1, l1, l2, t, base) {
  const an = (p, q) => deg(Math.atan2(q[1] - p[1], q[0] - p[0]));
  const u = angLerp(an(a0, m0), an(a1, m1), t), v = angLerp(an(m0, e0), an(m1, e1), t);
  const mid = add(base, [Math.cos(rad(u)), Math.sin(rad(u))], l1);
  return [mid, add(mid, [Math.cos(rad(v)), Math.sin(rad(v))], l2)];
}

// Blend two poses. Planted hands and feet move in straight lines and stay on
// their support; free ones swing around the joint like a real limb.
export function blend(p, q, t) {
  if (t <= 0) return joints(p);
  if (t >= 1) return joints(q);
  const m = { ...p };
  for (const k of ['torso', 'head', 'curve', 'belly', 'glow', 'shrug', 'roll']) m[k] = lerp(p[k] || 0, q[k] || 0, t);
  m.hip = mixP(p.hip, q.hip, t);
  const A = joints(p), B = joints(q);
  for (const k of Object.keys(A.limbs)) {
    const a = A.limbs[k], b = B.limbs[k];
    m[k + 'h'] = [...mixP(a.ha, b.ha, t), angLerp(a.handA, b.handA, t)];
    m[k + 'f'] = [...mixP(a.an, b.an, t), angLerp(a.footA, b.footA, t)];
    m[k + 'eb'] = lerp(a.eSign, b.eSign, t);
    m[k + 'kb'] = lerp(a.kSign, b.kSign, t);
    if (p[k + 'k'] && q[k + 'k']) m[k + 'k'] = mixP(p[k + 'k'], q[k + 'k'], t);
  }
  const J = joints(m);
  for (const k of Object.keys(A.limbs)) {
    const a = A.limbs[k], b = B.limbs[k], o = J.limbs[k];
    if (a.free && b.free) [o.el, o.ha] = swing(a.sh, a.el, a.ha, b.sh, b.el, b.ha, LEN.upper, LEN.fore, t, o.sh);
    if (a.legFree && b.legFree) [o.kn, o.an] = swing(a.hp, a.kn, a.an, b.hp, b.kn, b.an, LEN.thigh, LEN.shin, t, o.hp);
  }
  return J;
}

// ---------- body parts ----------
function foot(l, c, front, side, shoe) {
  const fill = shoe || c;
  if (front) {
    const [x, y] = l.an, s = side;
    const drop = l.footA ? 1 : 0;
    return P(hull([[x, y - 1, 6.5], [x + s * 3, y + 4.5 + drop * 3, 6], [x + s * 6, y + 5.5 + drop * 6, 4.8]]), fill);
  }
  const at = (p) => add(l.an, rot(p, l.footA));
  const heel = at([-6, 4]), ball = at([18, 6]);
  const flat = ball[1] > FLOOR - 8 && l.footA > 0 && l.footA < 80;
  const toe = flat ? [ball[0] + 10, Math.min(ball[1] + 0.5, FLOOR - 3.5)] : at([28, 6.5]);
  return P(hull([[...l.an, 6.5], [...heel, 6], [...ball, 4.4]]), fill) + P(hull([[...ball, 4.4], [...toe, 3.6]]), fill);
}
const limb = (a, b, r1, r2, fill, ex) => P(hull([[...a, r1], [...b, r2]]), fill, ex);

function band(a, b, t0, t1, w0, w1, fill, bow = 0) {
  const u = unit(a, b), nrm = [-u[1], u[0]];
  const p0 = mixP(a, b, t0), p1 = mixP(a, b, t1);
  const A = add(p0, nrm, w0), B = add(p1, nrm, w1), D = add(p1, nrm, -w1), E = add(p0, nrm, -w0);
  const q1 = add(p1, u, bow), q0 = add(p0, u, bow);
  const f = (p) => n1(p[0]) + ' ' + n1(p[1]);
  return P(`M${f(A)}L${f(B)}Q${f(q1)} ${f(D)}L${f(E)}Q${f(q0)} ${f(A)}Z`, fill);
}

function leg(l, c, dim, front, side, shoe) {
  const pants = mixColor(c.pants, '#6B5A6E', dim), skin = mixColor(c.skin, '#4A2B2A', dim);
  const cuff = mixP(l.kn, l.an, 0.86);
  return (
    foot(l, skin, front, side, shoe && mixColor(shoe, '#222222', dim)) +
    limb(l.kn, l.an, 8, 6, skin) +
    limb(l.hp, l.kn, 16.5, 11.5, pants) +
    limb(l.kn, cuff, 11.5, 7.6, pants) +
    band(l.kn, l.an, 0.84, 0.95, 7.9, 7.6, mixColor(c.trim, '#6B5A6E', dim), 2)
  );
}

function hand(l, skin) {
  const d = [Math.cos(rad(l.handA)), Math.sin(rad(l.handA))];
  const palm = add(l.ha, d, 5), tip = add(l.ha, d, 14), th = add(add(l.ha, d, 8), [d[1], -d[0]], 5.5);
  return P(hull([[...l.ha, 4.8], [...palm, 5.6], [...tip, 3.4]]), skin) + P(hull([[...palm, 3], [...th, 2.3]]), skin);
}

function arm(l, c, dim) {
  const skin = mixColor(c.skin, '#4A2B2A', dim), cloth = mixColor(c.kurta, '#1E1830', dim), edge = mixColor(cloth, '#1E1830', 0.35);
  const cut = mixP(l.sh, l.el, 0.9);
  return (
    hand(l, skin) +
    limb(l.el, l.ha, 7, 5, skin) +
    limb(l.sh, l.el, 9, 7, skin) +
    `<g stroke="${edge}" stroke-width="${l.el[1] < l.sh[1] + 22 ? 0 : 1.4}" stroke-linejoin="round">` + P(hull([[...l.sh, 11.5], [...mixP(l.sh, cut, 0.86), 9.8]]), cloth) + '</g>' +
    limb(l.sh, mixP(l.sh, cut, 0.86), 11, 9.4, cloth) +
    band(l.sh, l.el, 0.7, 0.92, 9.8, 10.2, cloth, 2) +
    band(l.sh, l.el, 0.82, 0.92, 10, 10.3, mixColor(c.trim, '#1E1830', dim), 2)
  );
}

function skirt(l, c, dim, id) {
  const cloth = mixColor(c.kurta, '#1E1830', dim);
  const end = 0.86;
  return (
    P(hull([[...l.hp, 19.5], [...mixP(l.hp, l.kn, 0.3), 18.5]]), cloth) +
    band(l.hp, l.kn, 0.1, end, 19.5, 20, cloth, 4) +
    (dim ? '' : band(l.hp, l.kn, 0.1, end, 19.5, 20, `url(#${id})`, 4)) +
    band(l.hp, l.kn, end - 0.11, end, 19.9, 20, mixColor(c.trim, '#1E1830', dim), 4)
  );
}

function sideHead(c) {
  const line = mixColor(c.skin, '#2A1412', 0.62), blush = mixColor(c.skin, '#D8473F', 0.42);
  const face = P('M-4 -22C8 -23 17.5 -16 18.6 -6C18.9 -3.6 19.3 -1.6 20.2 .4L24 5.4C24.8 6.9 23.4 8.2 20.6 8.2C21.6 9.8 21.8 10.8 20.8 12C21.6 13.2 21 14.6 19.8 15.4C20.4 20 16 23.8 10 23.2C2 22.4 -6 18 -9 10L-14 -4C-14 -16 -10 -22 -4 -22Z', c.skin);
  const feat =
    `<ellipse cx="12" cy="9" rx="4.6" ry="3.4" fill="${blush}" opacity=".5"/>` +
    `<g fill="none" stroke="${line}" stroke-linecap="round"><path d="M9.6 -.6Q13 -4 16.4 -.8" stroke-width="2"/><path d="M8.6 -7.4Q12.6 -10 16.8 -7.6" stroke-width="1.8"/><path d="M13.6 12.6Q16.4 15.6 20 12.8" stroke-width="1.7"/></g>`;
  const ear = `<ellipse cx="-2.6" cy="3.4" rx="3.7" ry="5.2" fill="${mixColor(c.skin, '#4A2B2A', 0.12)}"/>` + C([-1.8, 9], 1.9, c.trim);
  if (c.head === 'hijab') {
    const dk = mixColor(c.hair, '#1E1830', 0.25);
    return (
      face + feat +
      P('M14 -17C7 -28 -12 -29 -21 -17C-29 -5 -27 14 -20 28C-14 38 8 40 16 33C15 29 13.6 26 10 23.6C2 22 -2 14 -1 5C0 -4 8 -8 14 -17Z', c.hair) +
      `<g fill="none" stroke="${dk}" stroke-width="1.6" stroke-linecap="round"><path d="M-3 12C-8 20 -14 24 -20 24"/><path d="M0 19C-3 27 -9 31 -15 32"/></g>` +
      `<path d="M14 -17C8 -8 0 -4 -1 5C-2 14 2 22 10 23.6" fill="none" stroke="${c.trim}" stroke-width="2" stroke-linecap="round"/>`
    );
  }
  const streak = (d) => `<path d="${d}" fill="none" stroke="${c.grey}" stroke-width="1.8" stroke-linecap="round"/>`;
  if (c.head === 'short')
    return (
      face + feat +
      P('M15 -14C13 -27 -7 -31 -18 -21C-27 -12 -26 4 -19 14C-15 19 -9 17 -7 12C-8 6 -7 2 -4 -2C3 -5 11 -7 15 -14Z', c.hair) +
      streak('M9 -17C1 -20 -10 -18 -16 -8') + streak('M4 -11C-6 -13 -15 -6 -17 4') + ear
    );
  const flowers = [[-19, -5], [-25, -5.5], [-31, -2], [-34.5, 4], [-33.5, 10.5], [-29, 15.5]];
  return (
    C([-25, 5], 10.5, c.hair) + streak('M-31 3Q-26 -1 -20 2') +
    flowers.map((f) => C(f, 3.1, '#FFFDF3') + C(f, 1, '#F3D98A')).join('') +
    face + feat +
    P('M13.5 -17C8 -27.5 -9 -28 -17.5 -19C-25.5 -10 -24 4 -17 12C-13 16 -8 15 -6.4 11C-8 6 -7 1 -4 -2C2 -5 9.5 -8 13.5 -17Z', c.hair) +
    streak('M9 -17C1 -18 -10 -15 -17 -4') + streak('M4 -11.5C-5 -11 -13 -5 -17 4') + ear
  );
}

function frontHead(c) {
  const line = mixColor(c.skin, '#2A1412', 0.62), blush = mixColor(c.skin, '#D8473F', 0.42), nose = mixColor(c.skin, '#4A2B2A', 0.32);
  const face = P('M0 -23C13 -23 19 -13 18.5 -2C18 12 9 23.5 0 23.5C-9 23.5 -18 12 -18.5 -2C-19 -13 -13 -23 0 -23Z', c.skin);
  const feat =
    `<ellipse cx="-10.5" cy="8" rx="4.2" ry="3.1" fill="${blush}" opacity=".5"/><ellipse cx="10.5" cy="8" rx="4.2" ry="3.1" fill="${blush}" opacity=".5"/>` +
    `<g fill="none" stroke="${line}" stroke-linecap="round"><path d="M-10.6 .2Q-7.4 -3.4 -4 0M4 0Q7.4 -3.4 10.6 .2" stroke-width="2"/><path d="M-11.6 -6.6Q-7.6 -9.2 -3.8 -7.2M3.8 -7.2Q7.6 -9.2 11.6 -6.6" stroke-width="1.8"/><path d="M-5.6 12.4Q0 17.4 5.6 12.4" stroke-width="1.8"/><path d="M-1.8 6.6Q0 8.2 1.8 6.6" stroke="${nose}" stroke-width="1.6"/></g>`;
  const ears = [-1, 1].map((s) => `<ellipse cx="${s * 18.6}" cy="2" rx="3.2" ry="5" fill="${mixColor(c.skin, '#4A2B2A', 0.12)}"/>` + C([s * 19, 7.6], 1.9, c.trim)).join('');
  const streak = (d) => `<path d="${d}" fill="none" stroke="${c.grey}" stroke-width="1.8" stroke-linecap="round"/>`;
  if (c.head === 'hijab')
    return (
      P('M0 -30C17 -30 25 -17 24 -1C24 10 26 22 29 32C18 42 -18 42 -29 32C-26 22 -24 10 -24 -1C-25 -17 -17 -30 0 -30Z', c.hair) +
      face + feat +
      `<path d="M0 -22C12 -22 17.6 -13 17.2 -2C16.8 11 8.6 22.4 0 22.4C-8.6 22.4 -16.8 11 -17.2 -2C-17.6 -13 -12 -22 0 -22Z" fill="none" stroke="${c.hair}" stroke-width="5"/>` +
      `<path d="M-12 25C-4 31 8 31 17 24M-17 31C-6 37 8 37 20 32" fill="none" stroke="${mixColor(c.hair, '#1E1830', 0.25)}" stroke-width="1.6" stroke-linecap="round"/>`
    );
  const cap = P('M0 -29C16 -29 24 -18 22.5 -2C21.6 2 20 3 18.6 -2C18 -10 10 -14 1 -20C-9 -14 -18 -10 -18.6 -2C-20 3 -21.6 2 -22.5 -2C-24 -18 -16 -29 0 -29Z', c.hair);
  const st = streak('M2 -23C9 -21 16 -16 19 -8') + streak('M-2 -23C-9 -21 -16 -16 -19 -8');
  if (c.head === 'short')
    return P('M0 -29C18 -29 26 -14 24 2C23 12 19 17 14 17L-14 17C-19 17 -23 12 -24 2C-26 -14 -18 -29 0 -29Z', c.hair) + face + feat + ears + cap + st;
  const fl = [[-20, 8], [-23.5, 13.5], [-22.5, 19.5], [20, 8], [23.5, 13.5], [22.5, 19.5]];
  return P(hull([[-13, 13, 9], [13, 13, 9]]), c.hair) + fl.map((f) => C(f, 3.3, '#FFFDF3') + C(f, 1, '#F3D98A')).join('') + face + feat + ears + cap + st;
}

function torso(j, c, id) {
  const { hip, up, face } = j;
  const at = (u, f) => add(add(hip, up, u), face, f);
  let body, neckline;
  if (j.view === 'front') {
    const circ = [[...at(0, -9), 17.5], [...at(0, 9), 17.5]], waist = [[...at(32, -7), 16], [...at(32, 7), 16]];
    const chest = [[...at(56, -11), 16], [...at(56, 11), 16]], sh = [[...at(74, -18), 8.5], [...at(74, 18), 8.5], [...at(79, 0), 9]];
    body = [hull([...circ, ...waist]), hull([...waist, ...chest]), hull([...chest, ...sh])];
    neckline = null;
  } else {
    const cv = j.curve;
    const h = [...at(0, 0), 20], w = [...at(30, cv + j.belly * 4), 18 + j.belly * 3.5], ch = [...at(55, 4 + cv * 0.6), 18], s = [...at(74, 0), 12];
    body = [hull([h, w]), hull([w, ch]), hull([ch, s])];
  }
  const all = body.join('');
  return P(all, c.kurta) + P(all, `url(#${id})`);
}

export function drawFigure(j, look, id, opt = {}) {
  const c = LOOKS[look], front = j.view === 'front';
  const L = j.limbs, headDir = j.torso + j.head;
  const hu = [Math.sin(rad(headDir)), -Math.cos(rad(headDir))];
  const base = add(j.neck, j.up, front ? 0 : -2);
  const hc = add(add(base, hu, LEN.neck), [-hu[1], hu[0]], front ? 0 : 4);
  const neckSkin = mixColor(c.skin, '#4A2B2A', 0.16);
  const neck = limb(add(j.neck, j.up, -6), add(hc, hu, -14), 9.5, 8.5, neckSkin);
  const head = `<g transform="translate(${n1(hc[0])} ${n1(hc[1])}) rotate(${n1(headDir)})">${front ? frontHead(c) : sideHead(c)}</g>`;
  const defs = `<pattern id="${id}" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="translate(${n1(j.hip[0])} ${n1(j.hip[1])}) rotate(${n1(j.torso)})"><circle cx="3.5" cy="3.5" r="1.3" fill="${c.trim}" opacity=".75"/><circle cx="11" cy="11" r="1.3" fill="${c.trim}" opacity=".75"/></pattern>`;
  const held = (l, dim) => (opt.bottle ? bottle(l, dim) : '');
  let out = `<defs>${defs}</defs>`;
  if (front) {
    const yoke = (() => {
      const at = (u, f) => { const p = add(add(j.hip, j.up, u), j.face, f); return n1(p[0]) + ' ' + n1(p[1]); };
      return P(`M${at(88, -10)}Q${at(70, -9)} ${at(62, 0)}Q${at(70, 9)} ${at(88, 10)}Z`, neckSkin, `stroke="${c.trim}" stroke-width="2.6"`);
    })();
    const w = (l) => mixP(l.hp, l.kn, opt.seated ? 1 : 0.78);
    const a = w(L.l), b = w(L.r);
    const fall = (p, s) => [p[0] + s * 17, p[1]];
    const hem = opt.seated
      ? P(hull([[...L.l.hp, 18], [...L.r.hp, 18], [...a, 15], [...b, 15]]), mixColor(c.kurta, '#1E1830', 0.1))
      : (() => {
          const al = fall(a, -1), br = fall(b, 1), hl = add(L.l.hp, [-17, 0]), hr = add(L.r.hp, [17, 0]);
          const f = (p) => n1(p[0]) + ' ' + n1(p[1]);
          const m = [(al[0] + br[0]) / 2, Math.max(al[1], br[1]) + 5];
          const upv = (p, k) => [p[0], p[1] - k];
          const d = `M${f(hl)}L${f(al)}Q${f(m)} ${f(br)}L${f(hr)}Z`;
          return P(d, c.kurta) + P(d, `url(#${id})`) + P(`M${f(upv(al, 7))}L${f(al)}Q${f(m)} ${f(br)}L${f(upv(br, 7))}Q${f(upv(m, 7))} ${f(upv(al, 7))}Z`, c.trim);
        })();
    const legs = leg(L.l, c, 0, true, -1, opt.shoes) + leg(L.r, c, 0, true, 1, opt.shoes);
    const arms = arm(L.l, c, 0) + held(L.l, 0) + arm(L.r, c, 0) + held(L.r, 0);
    out += (opt.armsBehind ? arms : '') + (opt.seated ? hem.replace(/$/, '') + legs + P(hull([[...L.l.hp, 17], [...L.r.hp, 17], [...mixP(L.l.hp, a, 0.55), 15], [...mixP(L.r.hp, b, 0.55), 15]]), c.kurta) : legs + hem) + torso(j, c, id) + neck + yoke + head + (opt.armsBehind ? '' : arms);
  } else {
    out +=
      arm(L.f, c, 0.28) + held(L.f, 0.25) +
      leg(L.f, c, 0.3, false, 0, opt.shoes) + skirt(L.f, c, 0.28, id) +
      leg(L.n, c, 0, false, 0, opt.shoes) + neck + torso(j, c, id) + skirt(L.n, c, 0, id) +
      head +
      (() => {
        // collar trim, following the neck
        const a = add(add(j.neck, j.up, 6), j.face, -9), b = add(add(j.neck, j.up, 0), j.face, 12);
        return c.head === 'hijab' ? '' : `<path d="M${n1(a[0])} ${n1(a[1])}Q${n1(j.neck[0])} ${n1(j.neck[1] + 1)} ${n1(b[0])} ${n1(b[1])}" fill="none" stroke="${c.trim}" stroke-width="3" stroke-linecap="round"/>`;
      })() +
      glow(j, opt.glowAt) +
      arm(L.n, c, 0) + held(L.n, 0);
  }
  return out;
}

function glow(j, at) {
  if (!at) return '';
  const p = add(add(j.hip, j.up, at === 'belly' ? 26 : 0), j.face, at === 'belly' ? 6 : 2), g = j.glow;
  return [22, 15, 8].map((r, i) => C(p, n1(r * (at === 'belly' ? 0.75 + g * 0.45 : 1.15 - g * 0.35)), '#FFE9A8', `opacity="${n1((0.25 + i * 0.18) * (0.45 + g * 0.55) * 10) / 10}"`)).join('');
}

function bottle(l, dim) {
  const d = add(l.ha, [Math.cos(rad(l.handA)), Math.sin(rad(l.handA))], 6);
  const b = mixColor('#7CC4DC', '#1E1830', dim), k = mixColor('#2C6EA6', '#1E1830', dim);
  return `<g transform="translate(${n1(d[0])} ${n1(d[1])}) rotate(${n1(l.handA)})"><rect x="-6.5" y="-21" width="13" height="38" rx="4.5" fill="${b}"/><rect x="-6.5" y="-7" width="13" height="12" fill="#F7FBFD" opacity=".85"/><rect x="-3.8" y="-27" width="7.6" height="7" rx="2" fill="${k}"/><path d="M-4 -5h9M-4 0h9" stroke="${LOOKS.bun.skin}" stroke-width="4.4" stroke-linecap="round" opacity="${dim ? 0 : 0.95}"/></g>`;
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
  mat: ([x, w]) => `<rect x="${x}" y="347" width="${w}" height="9" rx="4.5" fill="#C2556B"/><rect x="${x + 8}" y="347" width="${w - 16}" height="3" rx="1.5" fill="#E08A97"/>`,
  plant: ([x]) => `<g transform="translate(${x} 350)">${[-48, -24, 2, 27, 50].map((a, i) => `<g transform="translate(0 -34) rotate(${a})"><path d="M0 0C-15 -28 -12 -66 0 -${88 - Math.abs(a) * 0.4}C12 -66 15 -28 0 0Z" fill="${i % 2 ? '#4E9A63' : '#3A8154'}"/><path d="M0 0V-72" stroke="#A9D6A5" stroke-width="1.8"/></g>`).join('')}<path d="M-22 -36H22L16 0H-16Z" fill="#C8694A"/><rect x="-25" y="-41" width="50" height="11" rx="4" fill="#DE8462"/></g>`,
  window: ([x]) => `<g transform="translate(${x} 60)"><rect width="104" height="126" rx="52" fill="#FFFFFF" opacity=".55"/><path d="M52 4V126M4 66H100" stroke="#FFFFFF" stroke-width="5" opacity=".8"/></g>`,
  sunrise: (_, bg) => `<circle cx="150" cy="300" r="176" fill="${mixColor(bg, '#FFF1B8', 0.35)}"/><circle cx="150" cy="300" r="128" fill="${mixColor(bg, '#FFF1B8', 0.65)}"/><circle cx="150" cy="300" r="82" fill="#FFF0B0"/><path d="M-600 350V306C-300 282 -60 322 170 316S700 284 1000 306V350Z" fill="#7FB08A" opacity=".75"/>`,
  palms: () => `<g opacity=".55"><circle cx="318" cy="92" r="34" fill="#FFF3C9"/>${[[62, 214, 1], [352, 232, 0.8]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 170Q-10 80 4 0" fill="none" stroke="#8A6A4A" stroke-width="8"/>${[-160, -125, -90, -55, -20, 15, 165].map((a) => `<path d="M4 0Q30 -20 66 2Q32 0 4 0Z" transform="rotate(${a} 4 0)" fill="#3A8154"/>`).join('')}</g>`).join('')}</g>`,
};

export function scene(ex, j, { id = 'k', bg = '#DDEBE2', plain = false } = {}) {
  const floor = mixColor(bg, '#3A2A3A', 0.12);
  const list = plain ? [] : ex.set || [];
  // The setting runs past the board so wide or tall frames have no empty edges.
  let out = `<rect x="-600" y="-600" width="1600" height="1600" fill="${bg}"/>`;
  const draw = (a) => a.map(([k, ...v]) => props[k](v, bg)).join('');
  out += draw(list.filter((s) => s[0] !== 'plant'));
  out += `<rect x="-600" y="350" width="1600" height="700" fill="${floor}"/>`;
  out += draw(list.filter((s) => s[0] === 'plant'));
  out += draw((ex.props || []).filter((s) => s[0] !== 'mat'));
  const xs = Object.values(j.limbs).map((l) => l.an[0]).concat(ex.floor ? [j.neck[0], j.hip[0]] : []);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  out += `<ellipse cx="${n1((x0 + x1) / 2 + 6)}" cy="354" rx="${n1((x1 - x0) / 2 + 40)}" ry="7" fill="#2A1A2A" opacity=".13"/>`;
  out += draw((ex.props || []).filter((s) => s[0] === 'mat'));
  return out + drawFigure(j, ex.look, id, ex.opt);
}

// Position in the looping movement at time ms.
export const cycle = (ex) => ex.frames.reduce((a, f) => a + (f.hold ?? 600) + (f.move ?? 1100), 0);
export function frameAt(ex, ms) {
  let t = ms % cycle(ex), i = 0;
  for (const f of ex.frames) { t -= (f.hold ?? 600) + (f.move ?? 1100) / 2; if (t < 0) return i; t -= (f.move ?? 1100) / 2; i++; if (t < 0) return i % ex.frames.length; }
  return 0;
}
export function poseAt(ex, ms) {
  const fr = ex.frames;
  const dur = fr.map((f) => (f.hold ?? 600) + (f.move ?? 1100));
  let t = ms % dur.reduce((a, b) => a + b, 0), i = 0;
  while (t >= dur[i]) t -= dur[i++];
  const hold = fr[i].hold ?? 600, move = fr[i].move ?? 1100;
  const k = Math.min(1, Math.max(0, (t - hold) / move));
  const e = ex.linear ? k : k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
  return blend(fr[i], fr[(i + 1) % fr.length], e);
}

let uid = 0;
export function still(ex, bg, frame = ex.key ?? 1, label = '') {
  const id = 'k' + ++uid;
  return `<svg viewBox="0 0 400 400" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${scene(ex, joints(ex.frames[frame]), { id, bg })}</svg>`;
}

// clock: optional function giving the position in ms, so the picture can follow
// the session timer exactly.
export function animate(svg, ex, bg, { clock, speed = 1 } = {}) {
  const id = 'k' + ++uid;
  let raf = 0, at = 0, last = 0;
  const paint = () => (svg.innerHTML = scene(ex, poseAt(ex, at), { id, bg }));
  const tick = (now) => {
    if (!svg.isConnected) return;
    const gap = now - last;
    if (gap >= 30) { at = clock ? clock() : at + Math.min(gap, 60) * speed; last = now; paint(); }
    raf = requestAnimationFrame(tick);
  };
  paint();
  return {
    play() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } },
    pause() { cancelAnimationFrame(raf); raf = 0; },
    get playing() { return !!raf; },
    get at() { return at; },
    snap(i) { svg.innerHTML = scene(ex, joints(ex.frames[i]), { id, bg }); },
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
