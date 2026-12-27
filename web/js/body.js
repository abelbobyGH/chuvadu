// Draws one woman from solved joints: body outline, clothes, hands, feet, face.
// All sizes are in board units (a standing woman is about 285 units tall).
export const LEN = { thigh: 70, shin: 68, torso: 82, upper: 46, fore: 42, neck: 30 };
export const FLOOR = 350;
export const rad = (d) => (d * Math.PI) / 180;
export const deg = (r) => (r * 180) / Math.PI;
export const n1 = (v) => Math.round(v * 10) / 10;
export const lerp = (a, b, t) => a + (b - a) * t;
export const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k];
export const mixP = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
export const rot = (p, a) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a));
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
};
export const unit = (a, b) => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
};
const hex = new Map();
export function mixColor(a, b, t) {
  const key = a + b + t;
  if (hex.has(key)) return hex.get(key);
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const A = h(a), B = h(b), v = '#' + A.map((x, i) => Math.round(lerp(x, B[i], t)).toString(16).padStart(2, '0')).join('');
  hex.set(key, v);
  return v;
}
const dark = (c, t) => mixColor(c, '#1E1830', t);
const light = (c, t) => mixColor(c, '#FFFFFF', t);
const inSkin = (c, t) => mixColor(c, '#4A1F1A', t);

export const LOOKS = {
  bun:   { skin: '#B87950', hair: '#3A3230', grey: '#8E8683', kurta: '#B5324C', trim: '#F0BE55', pants: '#46558C', head: 'bun', bindi: '#8E1B2E', anklet: true },
  short: { skin: '#A5683F', hair: '#8B8684', grey: '#C9C5C2', kurta: '#1F7C84', trim: '#F3CF7A', pants: '#7A4263', head: 'short', glasses: true },
  hijab: { skin: '#C48A5F', hair: '#5B73B8', grey: '#6F82C2', kurta: '#33457F', trim: '#F2C46A', pants: '#8E78B4', head: 'hijab' },
  green: { skin: '#8F5632', hair: '#4A4341', grey: '#A09895', kurta: '#3B8350', trim: '#F4C95D', pants: '#535A78', head: 'bun', bindi: '#7A1626', anklet: true },
};

// ---------- shapes ----------
const f2 = (p) => n1(p[0]) + ' ' + n1(p[1]);
// A smooth curve through the points.
export function curveThrough(p, closed = true) {
  const n = p.length, at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = 'M' + f2(p[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
    d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${f2(c)}`;
  }
  return closed ? d + 'Z' : d;
}
export const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const line = (d, col, w, extra = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const C = (p, r, fill, extra = '') => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${r}" fill="${fill}" ${extra}/>`;

// Points down one side of a bone and back up the other. prof: [t, front width, back width].
function sides(a, b, prof, s = 1) {
  const u = unit(a, b), nrm = [u[1] * s, -u[0] * s];
  const F = [], B = [];
  for (const [t, f, k] of prof) { const m = mixP(a, b, t); F.push(add(m, nrm, f)); B.push(add(m, nrm, -k)); }
  return { F, B, nrm, u };
}
const tube = (a, b, prof, s) => { const o = sides(a, b, prof, s); return curveThrough([...o.F, ...o.B.reverse()]); };
// A soft shadow along the back (or front) edge of a bone.
const edge = (a, b, prof, s, depth = 0.45) => {
  const o = sides(a, b, prof, s), inner = sides(a, b, prof.map(([t, , k]) => [t, 0, k * (1 - depth)]), s).B;
  return curveThrough([...o.B, ...inner.reverse()]);
};
function hem(a, b, t0, t1, wf, wb, fill, s = 1, bow = 3) {
  const { F, B, u } = sides(a, b, [[t0, wf, wb], [t1, wf + 0.4, wb + 0.4]], s);
  const m0 = add(mixP(F[0], B[0], 0.5), u, bow * 2), m1 = add(mixP(F[1], B[1], 0.5), u, bow * 2);
  return P(`M${f2(F[0])}L${f2(F[1])}Q${f2(m1)} ${f2(B[1])}L${f2(B[0])}Q${f2(m0)} ${f2(F[0])}Z`, fill);
}

// ---------- legs and feet ----------
const THIGH = [[-0.02, 17, 17], [0.12, 18.2, 18.4], [0.35, 17, 16.4], [0.62, 14.2, 13], [0.86, 12, 10.8], [1.02, 10.4, 10]];
const SHANK = [[-0.03, 10.4, 9.8], [0.08, 11, 10.2], [0.2, 9.2, 12], [0.34, 8.4, 13.2], [0.5, 7.6, 11.6], [0.7, 6.9, 8.2], [0.87, 6.7, 6.9]];
const ANKLE = [[0.78, 5.6, 5.8], [0.9, 5.3, 5.5], [1.02, 5.8, 6]];
const THIGH_F = [[0.08, 10.5, 11.5], [0.2, 12.6, 13], [0.42, 13.6, 13], [0.7, 12, 11], [0.92, 10.6, 10], [1.02, 10, 9.6]];
const SHANK_F = [[-0.03, 9.8, 9.4], [0.1, 10, 9.6], [0.28, 11, 10.6], [0.45, 9.8, 9.6], [0.7, 7.4, 7.2], [0.87, 6.8, 6.6]];

export const BALL = [17, 10], HEEL = [-7, 10];
function foot(l, c, far, shoe) {
  const skin = far ? inSkin(c.skin, 0.3) : c.skin, fill = shoe ? (far ? dark(shoe, 0.25) : shoe) : skin;
  const at = (p) => add(l.an, rot(p, l.footA));
  const ball = at([17, 6]);
  // Toes stay flat on the floor while the heel lifts.
  const flat = ball[1] > FLOOR - 9 && l.footA > 0 && l.footA < 88;
  const ta = flat ? 0 : l.footA > 95 ? l.footA + 6 : l.footA;
  const toe = (p) => add(ball, rot(p, ta));
  const main = [[-5.6, -8], [-6.6, -1], [-9.8, 4], [-9.4, 8.4], [-5, 10.4], [4, shoe ? 10 : 8.9], [13, 10.2], [19.6, 9.4], [21, 5.6], [15.6, 1.6], [9, -2.4], [6, -8]].map(at);
  const tip = [[-3, -4.4], [3.4, -3.3], [9.6, -1.6], [12.8, 1], [11.4, 3.5], [4, 4.1], [-3, 4.2]].map(toe);
  let o = P(curveThrough(main), fill) + P(curveThrough(tip), fill);
  if (far) return o;
  const ink = shoe ? dark(shoe, 0.35) : inSkin(c.skin, 0.38);
  if (shoe) {
    const sole = [[-9.6, 8.2], [-4, 10], [4, 9.8], [13, 10], [18, 9.6]].map(at).concat([[6, 3.6], [11.6, 3.2]].map(toe));
    return o + line(curveThrough(sole, false), '#FFFFFF', 3) + line(`M${f2(at([6, -1]))}L${f2(at([10, 2.4]))}M${f2(at([9.4, 0]))}L${f2(at([13, 3.4]))}`, '#FFFFFF', 1.5);
  }
  o += line(curveThrough([[5.4, -1.2], [8.4, 0.2], [11.4, 0.4]].map(toe), false), ink, 0.9) + line(curveThrough([[4.6, 1.2], [7.4, 1.9], [10.6, 1.6]].map(toe), false), ink, 0.7);
  o += line(curveThrough([[-2.2, 0.2], [0.2, 1.8], [2.6, 0.4]].map(at), false), ink, 0.9);
  return o;
}
function footFront(l, c, s, shoe) {
  const fill = shoe || c.skin, ink = inSkin(c.skin, 0.38), a = l.footA || 0;
  const at = (p) => add(l.an, rot([p[0] * s, p[1]], a));
  const o = P(curveThrough([[-5.2, -8], [-5.8, 0], [-7, 6], [-5.6, 10], [0, 11.6], [6, 11.6], [10, 9.4], [10.4, 5.6], [7.2, 0], [5.4, -8]].map(at)), fill);
  if (shoe) return o;
  return o + line([[-2.4, 7.4, -3, 10.6], [1, 7.6, 1, 11.2], [4, 7.4, 4.4, 11], [6.8, 6.6, 7.6, 10]].map(([a1, b1, a2, b2]) => `M${f2(at([a1, b1]))}L${f2(at([a2, b2]))}`).join(''), ink, 0.8);
}
const bendOf = (a, m, b) => { const u = unit(a, m), v = unit(m, b); return deg(Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])))); };

function leg(l, c, { far = false, front = false, s = 1, shoe } = {}) {
  const cloth = far ? dark(c.pants, 0.34) : c.pants, skin = far ? inSkin(c.skin, 0.3) : c.skin;
  const T = front ? THIGH_F : THIGH, K = front ? SHANK_F : SHANK, sg = front ? s : 1;
  let o = P(tube(l.kn, l.an, ANKLE, sg), skin);
  o += front && !l.sideFoot ? footFront(l, c, s, shoe) : foot(front ? { ...l } : l, c, far, shoe);
  if (c.anklet && !far && !shoe) o += line(curveThrough(sides(l.kn, l.an, [[0.93, 5.6, 5.8]], sg).F.concat([add(mixP(l.kn, l.an, 0.93), unit(l.kn, l.an), 2)], sides(l.kn, l.an, [[0.93, 5.6, 5.8]], sg).B), false), c.trim, 1.5);
  o += P(tube(l.hp, l.kn, T, sg), cloth) + P(tube(l.kn, l.an, K, sg), cloth) + C(l.kn, 10.3, cloth);
  if (far) return o + hem(l.kn, l.an, 0.82, 0.88, 6.8, 7, dark(cloth, 0.2), sg, 1);
  const sh = dark(c.pants, 0.2);
  o += P(edge(l.hp, l.kn, T.slice(1), sg, 0.42), sh) + P(edge(l.kn, l.an, K.slice(1), sg, 0.42), sh);
  const { u: ut } = sides(l.hp, l.kn, T, sg), { u: us, nrm: ns } = sides(l.kn, l.an, K, sg), bend = bendOf(l.hp, l.kn, l.an);
  if (!front) {
    // kneecap and the folds of cloth behind a bent knee
    const cap = add(add(l.kn, ns, 7.2), us, 1);
    o += line(curveThrough([add(cap, us, -6), add(add(cap, ns, -2.4), us, 0.5), add(cap, us, 7)], false), light(c.pants, 0.22), 1.5);
    if (bend > 28) {
      const inn = add(add(l.kn, ns, -5.5), ut, -3), k = Math.min(1, (bend - 28) / 50);
      o += line(`M${f2(inn)}Q${f2(add(add(inn, ut, -5), ns, 4))} ${f2(add(add(inn, ut, -4), ns, 9 * k + 2))}M${f2(add(inn, us, 5))}Q${f2(add(add(inn, us, 8), ns, 4))} ${f2(add(add(inn, us, 8), ns, 7 * k + 2))}`, dark(c.pants, 0.34), 1.3);
    }
  } else o += line(curveThrough([add(add(l.kn, ns, 5), us, 5), add(l.kn, us, 7.6), add(add(l.kn, ns, -5), us, 5)], false), sh, 1.4);
  return o + hem(l.kn, l.an, 0.82, 0.88, 6.9, 7.1, c.trim, sg, 1);
}

// ---------- arms and hands ----------
const UPPER = [[-0.06, 9, 9], [0.1, 9.8, 9.6], [0.4, 9.2, 8.8], [0.75, 7.6, 7.6], [1.02, 6.9, 7]];
const FORE = [[-0.04, 6.8, 6.8], [0.14, 7.8, 7.2], [0.32, 7.7, 7], [0.65, 5.9, 5.6], [0.92, 4.6, 4.5], [1.04, 4.5, 4.4]];
// Hand shapes in local units: wrist at 0,0, fingers along +x, thumb towards -y.
const finger = (a, b, w, col, ink) => line(`M${f2(a)}L${f2(b)}`, ink, w + 1.3) + line(`M${f2(a)}L${f2(b)}`, col, w);
const HANDS = {
  relax: (k, i) => {
    const bent = (a, m, b, w) => line(`M${f2(a)}Q${f2(m)} ${f2(b)}`, i, w + 1.2) + line(`M${f2(a)}Q${f2(m)} ${f2(b)}`, k, w);
    return bent([9, 2.8], [14, 4], [16, 7.4], 3) + bent([9.5, 1], [16, 1.6], [18.4, 5.4], 3.2) + bent([10, -1], [17, -0.8], [19.4, 3], 3.3) +
      P(curveThrough([[-1, -4.4], [4, -5.4], [10, -4], [12, -0.4], [10.6, 4], [5, 5], [-1, 4.4]]), k) + bent([10, -2.6], [15.6, -3], [18.6, 0], 3.3) + bent([4, -4], [8, -8], [13, -6.2], 3.3);
  },
  open: (k, i) => finger([9, 3], [16, 6.6], 2.9, k, i) + finger([10, 1.2], [19, 2.8], 3.1, k, i) + finger([10, -1], [20, -1], 3.2, k, i) + finger([9.6, -2.8], [18.6, -4.6], 3.1, k, i) + finger([4, -3.4], [10.6, -10], 3.4, k, i) +
    P(curveThrough([[-1, -4.4], [5, -5.6], [10.6, -4.4], [11.6, 0], [10.6, 4.4], [5, 5.4], [-1, 4.4]]), k) + line('M3 -3.4Q7 -1 6.4 3.6', i, 0.8),
  // Seen from the edge, pressed flat on a wall, the floor or the other palm.
  flat: (k, i) => P(curveThrough([[-1, -4.3], [4, -4.8], [10, -3.4], [17, -2], [20.4, 0], [18, 1.9], [10, 3], [4, 4], [-1, 4.3]]), k) + line('M10.6 -.2L18.4 .1', i, 0.8) + finger([4, -3.6], [11.4, -6], 3, k, i),
  grip: (k, i) => P(curveThrough([[-1, -4.4], [5, -6.4], [11, -6], [14, -2.4], [13.6, 3], [9.6, 6.2], [4, 5.6], [-1, 4.4]]), k) + line('M13.4 -3.2Q9.6 -3.6 7.6 -2.6M14 0Q10 -.4 7.8 .4M12.8 3.2Q9.6 2.4 7.6 3.2', i, 1) + finger([4.6, -4], [10.6, -5.2], 3.2, k, i),
};
function hand(l, c, far, held) {
  const k = far ? inSkin(c.skin, 0.3) : c.skin, i = inSkin(c.skin, far ? 0.52 : 0.36);
  const kind = l.shape || (l.free ? 'relax' : 'flat');
  return `<g transform="translate(${f2(l.ha)}) rotate(${n1(l.handA)})${l.flip < 0 ? ' scale(1 -1)' : ''}">${held ? bottle(far) : ''}${HANDS[kind](k, i)}</g>`;
}
function bottle(far) {
  const b = far ? '#5E97AB' : '#7CC4DC', k = far ? '#24557F' : '#2C6EA6';
  return `<g transform="translate(8 0)"><rect x="-6.5" y="-19" width="13" height="38" rx="4.5" fill="${b}"/><rect x="-6.5" y="-4" width="13" height="11" fill="#F7FBFD" opacity=".85"/><path d="M-3.6 -14V14" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".6"/><rect x="-3.8" y="-25" width="7.6" height="7" rx="2" fill="${k}"/></g>`;
}
function arm(l, c, { far = false, s = 1, held = false } = {}) {
  const skin = far ? inSkin(c.skin, 0.3) : c.skin, cloth = far ? dark(c.kurta, 0.32) : c.kurta, ink = dark(c.kurta, far ? 0.5 : 0.34);
  const SL = [[-0.27, 3.4, 3.4], [-0.2, 7.6, 7.6], [-0.08, 10.6, 10.6], [0.08, 11.7, 11.7], [0.27, 11.4, 11.3], [0.5, 10.6, 10.8], [0.6, 10.4, 10.8]];
  let o = hand(l, c, far, held);
  o += P(tube(l.el, l.ha, FORE, s), skin) + P(tube(l.sh, l.el, UPPER, s), skin) + C(l.el, 6.9, skin);
  if (!far) o += P(edge(l.el, l.ha, FORE.slice(1, 5), s, 0.4), inSkin(c.skin, 0.13)) + line(curveThrough(sides(l.sh, l.el, [[0.93, 0, 5.4], [1.04, 0, 4.4]], s).B, false), inSkin(c.skin, 0.32), 1.1);
  o += P(tube(l.sh, l.el, SL, s), cloth, `stroke="${ink}" stroke-width="1.1"`);
  if (!far) o += P(edge(l.sh, l.el, SL.slice(1), s, 0.4), dark(c.kurta, 0.16));
  return o + hem(l.sh, l.el, 0.53, 0.62, 10.6, 11, far ? dark(c.trim, 0.3) : c.trim, s, 2);
}

// ---------- heads ----------
const eyeSide = (b) => (b > 0.6
  ? '<path d="M7.6 -.4Q11 1.6 14.6 -.6" fill="none" stroke="#2B1A17" stroke-width="1.7" stroke-linecap="round"/>'
  : '<path d="M7.6 -.2Q10.6 -4 14.8 -1.6Q15 .8 12.6 1.5Q9.6 1.9 7.6 -.2Z" fill="#FFFDF8"/><circle cx="12.7" cy="-.8" r="2.15" fill="#3B211A"/><circle cx="13.3" cy="-1.6" r=".65" fill="#fff"/><path d="M7 .2Q10.4 -4.4 15 -1.9" fill="none" stroke="#2B1A17" stroke-width="1.3" stroke-linecap="round"/>');
const eyesFront = (b) => [-1, 1].map((s) => `<g transform="translate(${s * 7.6} 0)">${b > 0.6
  ? '<path d="M-3.8 0Q0 2.2 3.8 0" fill="none" stroke="#2B1A17" stroke-width="1.7" stroke-linecap="round"/>'
  : '<path d="M-4 .2Q0 -4 4 .2Q0 2.8 -4 .2Z" fill="#FFFDF8"/><circle cy="-.4" r="2.1" fill="#3B211A"/><circle cx=".7" cy="-1.1" r=".6" fill="#fff"/><path d="M-4.4 .4Q0 -4.6 4.4 .4" fill="none" stroke="#2B1A17" stroke-width="1.3" stroke-linecap="round"/>'}</g>`).join('');
const streak = (c, d) => line(d, c.grey, 1.6);
const flowers = (list) => list.map((f) => C(f, 3, '#FFFDF3') + C(f, 0.9, '#F3D98A')).join('');

function sideHead(c, blink) {
  const ink = inSkin(c.skin, 0.62), soft = inSkin(c.skin, 0.3), lip = mixColor(c.skin, '#A8303A', 0.5);
  const face = P('M-4 -22C5 -23.4 13.6 -19 16.4 -11C17.2 -8.4 17.2 -6 16.6 -3.4C16.6 -1.6 18.6 1 21.6 4.6C22.9 6.3 22 7.8 19.4 8C18.5 8.3 18.6 9 19 9.8C20.6 10.6 20.9 11.8 19.4 12.7C20.4 13.6 20.2 15 18.6 15.6C18 16.2 18.4 17 18.6 18C18.6 21.4 15.4 23.6 11.6 23.2C4 22.6 -4 18.6 -9 11L-14 -4C-14 -16 -10 -21.4 -4 -22Z', c.skin);
  const feat = P('M-6 13C0 20 6 22.6 12 23.2C6 23.8 -4 20 -9 11Z', soft, 'opacity=".55"') +
    `<ellipse cx="10.4" cy="8" rx="4.4" ry="3.2" fill="${mixColor(c.skin, '#D8473F', 0.4)}" opacity=".42"/>` + eyeSide(blink) +
    line('M7.2 -7.4Q11 -11 15.8 -8.6', mixColor(c.hair, '#3A2620', c.head === 'hijab' ? 0.85 : 0.5), 1.6) +
    P('M19.3 10.4C17.4 10.8 15 11 13 11C14.6 14.4 17.4 15.8 18.9 15C20 14.2 19.4 13.2 18.8 12.9C19.8 12.4 20 11 19.3 10.4Z', lip) + line('M12.4 10.5Q14.4 13 18.8 12.8', ink, 1) + line('M14.2 7.4Q11.4 8.6 10.8 11.6', soft, 1) + line('M18 7.2Q19 6.4 19.9 7', ink, 0.9) + line('M8.6 3.2Q11 4.4 13.4 3.6', soft, 0.8) +
    (c.bindi ? C([16.3, -5.4], 1.3, c.bindi) : '') +
    (c.glasses ? `<ellipse cx="13" cy="-.2" rx="4.9" ry="5.2" fill="#fff" fill-opacity=".14" stroke="#4A3B3A" stroke-width="1.3"/>` + line('M8 -1L-2 -.6', '#4A3B3A', 1.3) : '');
  const ear = P(curveThrough([[-5.4, -1.6], [-2.4, -2.6], [0.4, 0], [-0.4, 4.4], [-2.6, 8], [-5.2, 6]]), inSkin(c.skin, 0.08)) + line('M-3.8 .4Q-1.2 .4 -2 3.6', soft, 1) + C([-2.8, 9.6], 1.8, c.trim);
  if (c.head === 'hijab') {
    const dk = dark(c.hair, 0.24);
    return face + feat +
      P('M14.6 -16C8 -28 -12 -29 -21 -17C-29 -5 -27 14 -21 28C-14 39 8 41 17 33C16 29 14 26 10.6 23.8C3 22 -1.4 14 -.6 5C.4 -4 8.4 -8 14.6 -16Z', c.hair) +
      P('M-21 -17C-29 -5 -27 14 -21 28C-18 33 -13 36 -7 37.4C-16 28 -20 10 -17 -8C-16 -14 -13 -19 -9 -23C-14 -22.6 -18 -21 -21 -17Z', dk, 'opacity=".55"') +
      line('M-3 12C-8 20 -14 24 -20 24M0 19C-3 27 -9 31 -15 32M4 25C3 30 0 34 -5 36', dk, 1.5) + line('M14.6 -16C8.4 -8 .4 -4 -.6 5C-1.4 14 3 22 10.6 23.8', c.trim, 1.8);
  }
  if (c.head === 'short')
    return face + feat + P('M15.6 -13C13.6 -27 -7 -31 -18 -21C-27 -12 -26 4 -19 14C-15 19 -9 17 -7 12C-8 6 -7 2 -4 -2C3 -5 11 -7 15.6 -13Z', c.hair) +
      streak(c, 'M9 -17C1 -20 -10 -18 -16 -8M4 -11C-6 -13 -15 -6 -17 4M12 -19C4 -24 -8 -23 -15 -16') + ear;
  return C([-25, 5], 10.5, c.hair) + streak(c, 'M-31 3Q-26 -1 -20 2M-31 8Q-26 4 -20 7') + flowers([[-19, -5], [-25, -5.5], [-31, -2], [-34.5, 4], [-33.5, 10.5], [-29, 15.5]]) + face + feat +
    P('M14 -16.6C8 -27.5 -9 -28 -17.5 -19C-25.5 -10 -24 4 -17 12C-13 16 -8 15 -6.4 11C-8 6 -7 1 -4 -2C2 -5 10 -8 14 -16.6Z', c.hair) +
    streak(c, 'M9 -17C1 -18 -10 -15 -17 -4M4 -11.5C-5 -11 -13 -5 -17 4M11 -20C3 -24 -8 -22 -15 -14') + ear;
}
function frontHead(c, blink) {
  const soft = inSkin(c.skin, 0.3), lip = mixColor(c.skin, '#A8303A', 0.5), ink = inSkin(c.skin, 0.62);
  const face = P('M0 -23C13 -23 18.6 -13 18 -2C17.6 9 11.4 19.6 5 22.8C2 24 -2 24 -5 22.8C-11.4 19.6 -17.6 9 -18 -2C-18.6 -13 -13 -23 0 -23Z', c.skin);
  const brow = mixColor(c.hair, '#3A2620', c.head === 'hijab' ? 0.85 : 0.5);
  const feat = [-1, 1].map((s) => `<ellipse cx="${s * 10.4}" cy="8" rx="4" ry="3" fill="${mixColor(c.skin, '#D8473F', 0.4)}" opacity=".42"/>`).join('') + eyesFront(blink) +
    line('M-12 -6.8Q-8.4 -10.6 -4 -8.2M4 -8.2Q8.4 -10.6 12 -6.8', brow, 1.6) + line('M-1.2 -1Q-2 4 -3 6.4Q0 8.8 3 6.4', soft, 1.2) +
    P('M-6.6 11.6Q-2.8 11.2 0 12.2Q2.8 11.2 6.6 11.6Q4 17.6 0 17.6Q-4 17.6 -6.6 11.6Z', lip) + line('M-7.2 11Q-4 14.8 0 14.8Q4 14.8 7.2 11', ink, 1) + line('M-8 8.6Q-9.6 11 -8.6 14M8 8.6Q9.6 11 8.6 14', soft, 0.9) + (c.bindi ? C([0, -9.4], 1.7, c.bindi) : '') +
    (c.glasses ? [-1, 1].map((s) => `<ellipse cx="${s * 7.8}" cy=".2" rx="6.2" ry="5.6" fill="#fff" fill-opacity=".14" stroke="#4A3B3A" stroke-width="1.3"/>`).join('') + line('M-1.6 -.6Q0 -1.6 1.6 -.6M-14 -.6L-18 -1.4M14 -.6L18 -1.4', '#4A3B3A', 1.3) : '');
  const ears = [-1, 1].map((s) => `<ellipse cx="${s * 18.2}" cy="2" rx="3" ry="5" fill="${inSkin(c.skin, 0.12)}"/>` + C([s * 18.8, 8], 1.8, c.trim)).join('');
  if (c.head === 'hijab')
    return P('M0 -30C17 -30 25 -17 24 -1C24 10 26 22 29 32C18 42 -18 42 -29 32C-26 22 -24 10 -24 -1C-25 -17 -17 -30 0 -30Z', c.hair) + face + feat +
      line('M0 -22C12 -22 17.6 -13 17.2 -2C16.8 11 8.6 22.4 0 22.4C-8.6 22.4 -16.8 11 -17.2 -2C-17.6 -13 -12 -22 0 -22Z', c.hair, 5) + line('M-12 25C-4 31 8 31 17 24M-17 31C-6 37 8 37 20 32', dark(c.hair, 0.25), 1.6);
  const cap = P('M0 -29C16 -29 24 -18 22.5 -2C21.6 2 20 3 18.6 -2C18 -10 10 -14 1 -20C-9 -14 -18 -10 -18.6 -2C-20 3 -21.6 2 -22.5 -2C-24 -18 -16 -29 0 -29Z', c.hair) + streak(c, 'M2 -23C9 -21 16 -16 19 -8M-2 -23C-9 -21 -16 -16 -19 -8M4 -26C12 -24 18 -18 20.6 -10M-4 -26C-12 -24 -18 -18 -20.6 -10');
  if (c.head === 'short') return P('M0 -29C18 -29 26 -14 24 2C23 12 19 17 14 17L-14 17C-19 17 -23 12 -24 2C-26 -14 -18 -29 0 -29Z', c.hair) + face + ears + cap + feat;
  return P('M-20 4C-24 14 -18 22 -10 22L10 22C18 22 24 14 20 4Z', c.hair) + flowers([[-20, 8], [-23.5, 13.5], [-22.5, 19.5], [20, 8], [23.5, 13.5], [22.5, 19.5]]) + face + feat + ears + cap;
}
const backHead = (c) => P('M0 -29C17 -29 24 -16 22.6 -2C21.6 12 14 23 0 23C-14 23 -21.6 12 -22.6 -2C-24 -16 -17 -29 0 -29Z', c.hair) + streak(c, 'M-4 -26C-14 -20 -18 -8 -14 6M4 -26C14 -20 18 -8 14 6M0 -27C-3 -18 -4 -8 -3 0') + C([0, 8], 12, dark(c.hair, 0.14)) + streak(c, 'M-7 6Q0 0 7 6M-7 12Q0 7 7 12') +
  flowers([[-12, 3], [-9, -3.4], [-3, -6.4], [4, -6.2], [9.6, -2.8], [12.2, 3.6]]);

// ---------- torso ----------
// Forward or backward shift of the spine at height u: its natural S shape plus any bend.
const bump = (u, at, w) => Math.exp(-(((u - at) / w) ** 2));
export const spine = (j, u) => 2.4 * bump(u, 24, 15) - 2.6 * bump(u, 60, 16) + (j.curve || 0) * Math.sin(Math.PI * Math.max(0, Math.min(1, (u + 4) / 90)));
export const onBody = (j, u, f) => add(add(j.hip, j.up, u), j.face, f + (j.view === 'front' ? 0 : spine(j, u)));
const FRONT = [[-15, 7], [-6, 15], [4, 17.4], [16, 18.4], [28, 18], [38, 17], [47, 18.8], [55, 20.2], [63, 17.6], [71, 13], [78, 9.6], [84, 7]];
const BACK = [[90, 6.4], [83, 9.4], [75, 12.4], [64, 13.8], [50, 13], [36, 12.4], [23, 14.2], [11, 18.6], [1, 20.4], [-8, 18.8], [-16, 8]];
const HALF = [[-14, 19], [0, 21.4], [12, 20.6], [28, 18.4], [38, 18], [50, 19.8], [60, 20.8], [69, 22], [76, 19.4], [82, 12.6], [88, 8.8]];

function torso(j, c, id, opt) {
  const shade = dark(c.kurta, 0.17), fold = dark(c.kurta, 0.36);
  if (j.view === 'front') {
    const R = HALF.map(([u, w]) => onBody(j, u, w)), L = HALF.map(([u, w]) => onBody(j, u, -w));
    const d = curveThrough([...R, ...L.reverse()]), at = (u, f) => f2(onBody(j, u, f));
    let o = P(d, c.kurta) + P(d, `url(#${id})`) + P(curveThrough([...HALF.slice(1, 8).map(([u, w]) => onBody(j, u, -w)), ...HALF.slice(1, 8).reverse().map(([u, w]) => onBody(j, u, -w * 0.72))]), shade);
    if (j.back) {
      const k = j.squeeze || 0; // shoulder blades slide together
      return o + [-1, 1].map((s) => line(curveThrough([onBody(j, 70, s * (13 - 5 * k)), onBody(j, 60, s * (7.6 - 4.6 * k)), onBody(j, 50, s * (10 - 5 * k)), onBody(j, 56, s * (16 - 5 * k))], false), fold, 2)).join('') + line(`M${at(72, 0)}L${at(14, 0)}`, fold, 1.2, 'opacity=".6"');
    }
    return o + line(`M${at(53, -14)}Q${at(46, -8)} ${at(49, -2)}M${at(53, 14)}Q${at(46, 8)} ${at(49, 2)}`, shade, 1.5) + line(`M${at(24, 16)}Q${at(22, 9)} ${at(25, 4)}`, shade, 1.3);
  }
  const bl = (u) => (j.belly || 0) * 6 * bump(u, 24, 13);
  const F = FRONT.map(([u, w]) => onBody(j, u, w + bl(u))), B = BACK.map(([u, w]) => onBody(j, u, -w));
  const d = curveThrough([...F, ...B]), back = BACK.slice(2, 10);
  let o = P(d, c.kurta) + P(d, `url(#${id})`) + P(curveThrough([...back.map(([u, w]) => onBody(j, u, -w)), ...back.slice().reverse().map(([u, w]) => onBody(j, u, -w * 0.52))]), shade);
  o += line(curveThrough([onBody(j, 49, 17), onBody(j, 45.5, 11), onBody(j, 48, 5)], false), shade, 1.6);
  // Folds where the body bends at the hip or waist.
  const flex = opt.flex || 0;
  if (flex > 35) o += line(`M${f2(onBody(j, 13, 17))}Q${f2(onBody(j, 9, 8))} ${f2(onBody(j, 10, -1))}M${f2(onBody(j, 21, 16.6))}Q${f2(onBody(j, 17, 9))} ${f2(onBody(j, 18, 3))}`, fold, 1.4);
  return o;
}

function panel(l, c, id, far) {
  const cloth = far ? dark(c.kurta, 0.26) : c.kurta, W = [[-0.16, 15, 15], [0, 18.4, 18.6], [0.2, 18.8, 18.6], [0.36, 18.8, 18.2], [0.44, 18.9, 18]];
  const t = tube(l.hp, l.kn, W);
  return P(t, cloth) + (far ? '' : P(t, `url(#${id})`) + P(edge(l.hp, l.kn, W.slice(1), 1, 0.42), dark(c.kurta, 0.17))) + hem(l.hp, l.kn, 0.38, 0.47, 18.7, 18, far ? dark(c.trim, 0.3) : c.trim, 1, 3);
}

// ---------- the whole figure ----------
const thighA = (l) => deg(Math.atan2(l.kn[0] - l.hp[0], l.kn[1] - l.hp[1]));
export function drawFigure(j, look, id, opt = {}, blink = 0) {
  const c = LOOKS[look], front = j.view === 'front', L = j.limbs;
  const neckSkin = inSkin(c.skin, 0.16), hu = [Math.sin(rad(j.headDir)), -Math.cos(rad(j.headDir))];
  const nb = add(j.neck, j.up, -5), nt = add(j.hc, hu, -12);
  const neck = P(tube(nb, nt, [[-0.1, 11, 11.5], [0.25, 9.6, 9.8], [0.7, 9, 9.2], [1, 9, 9.4]]), neckSkin);
  const head = `<g transform="translate(${f2(j.hc)}) rotate(${n1(j.headDir)}) scale(.9)">${j.back ? backHead(c) : front ? frontHead(c, blink) : sideHead(c, blink)}</g>`;
  let out = `<defs><pattern id="${id}" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="translate(${f2(j.hip)}) rotate(${n1(j.torso)})"><path d="M3 1.6L4.4 3L3 4.4L1.6 3ZM9.5 8.1L10.9 9.5L9.5 10.9L8.1 9.5Z" fill="${c.trim}" opacity=".7"/></pattern></defs>`;
  if (!front) {
    const flex = Math.max(...['n', 'f'].map((k) => thighA(L[k]) + j.torso));
    out += arm(L.f, c, { far: true, held: opt.bottle }) + leg(L.f, c, { far: true, shoe: opt.shoes }) + panel(L.f, c, id, true) + leg(L.n, c, { shoe: opt.shoes }) + neck + torso(j, c, id, { flex }) + panel(L.n, c, id);
    if (c.head !== 'hijab') out += line(curveThrough([onBody(j, 86, -8), onBody(j, 80, 1), onBody(j, 79, 9)], false), c.trim, 2.6);
    return out + head + arm(L.n, c, { held: opt.bottle });
  }
  const at = (u, f) => f2(onBody(j, u, f));
  const yoke = j.back ? line(`M${at(82, -10)}Q${at(77, 0)} ${at(82, 10)}`, c.trim, 2.6) : P(`M${at(85, -9.5)}Q${at(70, -8)} ${at(63, 0)}Q${at(70, 8)} ${at(85, 9.5)}Z`, neckSkin, `stroke="${c.trim}" stroke-width="2.4" stroke-linejoin="round"`);
  const legs = leg(L.l, c, { front, s: -1, shoe: opt.shoes }) + leg(L.r, c, { front, s: 1, shoe: opt.shoes });
  const arms = arm(L.l, c, { s: -1 }) + arm(L.r, c, { s: 1 });
  let skirt;
  if (opt.seated) skirt = P(curveThrough([add(L.l.hp, [-15, -6]), add(mixP(L.l.hp, L.l.kn, 0.6), [-14, 0]), add(mixP(L.l.hp, L.l.kn, 0.7), [0, 6]), add(j.hip, [0, 6]), add(mixP(L.r.hp, L.r.kn, 0.7), [0, 6]), add(mixP(L.r.hp, L.r.kn, 0.6), [14, 0]), add(L.r.hp, [15, -6])]), dark(c.kurta, 0.08));
  else {
    const e = 0.5, a = add(mixP(L.l.hp, L.l.kn, e), [-17, 0]), b = add(mixP(L.r.hp, L.r.kn, e), [17, 0]), m = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 6];
    const tl = onBody(j, 12, -20.6), tr = onBody(j, 12, 20.6), up = (p, k) => [p[0], p[1] - k];
    const d = `M${f2(tl)}C${f2(add(L.l.hp, [-14, 4]))} ${f2(up(a, 14))} ${f2(a)}Q${f2(m)} ${f2(b)}C${f2(up(b, 14))} ${f2(add(L.r.hp, [14, 4]))} ${f2(tr)}Z`;
    skirt = P(d, c.kurta) + P(d, `url(#${id})`) + line(`M${f2(mixP(tl, a, 0.35))}L${f2(up(mixP(a, b, 0.22), 2))}M${f2(mixP(tr, b, 0.35))}L${f2(up(mixP(a, b, 0.78), 2))}`, dark(c.kurta, 0.2), 1.5) + P(`M${f2(up(a, 6))}L${f2(a)}Q${f2(m)} ${f2(b)}L${f2(up(b, 6))}Q${f2(up(m, 6))} ${f2(up(a, 6))}Z`, c.trim);
  }
  return out + (opt.armsBehind ? arms : '') + (opt.seated ? leg(L.l, c, { front, s: -1 }) + leg(L.r, c, { front, s: 1 }) + skirt : legs + skirt) + torso(j, c, id, {}) + neck + yoke + head + (opt.armsBehind ? '' : arms);
}
