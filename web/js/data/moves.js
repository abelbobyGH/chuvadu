// How each exercise is drawn: poses, props, setting, cues and character.
// Coordinates are on a 400 x 400 board with the floor at y = 350.
// n = near side, f = far side (side view); l / r = screen left / right (front view).
// Hands: [x, y, angle] is planted on something; { r: [dx, dy] } hangs from the shoulder.
// Frames: go = word shown while moving into the pose, at = word while staying in it.
// arrows: drawn along the real path of a joint between two poses. feel: where it works.
// pics: one picture per written step. f = pose, a = arrows, g = faint starting pose, z = close-up.
const S = (o) => ({ view: 'side', hip: [190, 203], torso: 1, nf: [187, 340, 0], ff: [195, 340, 0], nh: { r: [7, 86] }, fh: { r: [13, 85] }, ...o });
const F = (o) => ({ view: 'front', hip: [200, 203], torso: 0, lf: [188, 340], rf: [212, 340], lh: { r: [-13, 85] }, rh: { r: [13, 85] }, ...o });
const SIT = (o) => S({ hip: [164, 254], torso: 1, nf: [226, 340, 0], ff: [234, 340, 0], nh: [212, 243, 14], fh: [222, 243, 14], ...o });
const LIE = (o) => S({ hip: [206, 328], torso: -90, head: -6, nf: [270, 340, 0], ff: [279, 340, 0], nh: { r: [85, 15], a: 0 }, fh: { r: [85, 11], a: 0 }, nhs: 'flat', fhs: 'flat', ...o });
const SITF = (o) => F({ hip: [200, 256], lk: [178, 274], rk: [222, 274], lf: [176, 340], rf: [224, 340], lh: [181, 258, 84], rh: [219, 258, 96], ...o });
const hold = { nh: [250, 176, 24], fh: [256, 176, 24], hs: 'grip' };
const seat = { nh: [172, 266, 66], fh: [182, 266, 66], hs: 'grip' };
const slow = (f) => ({ ...f, hold: 3300, move: 1700 });
const room = [['window', 40], ['plant', 356]], roomR = [['window', 236], ['plant', 322]];
const rotate = ([x, y], a) => { const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return [x * c - y * s, x * s + y * c]; };
// Ankle position when the ball (toe) or the heel stays on the floor and the foot tips by a degrees.
const toe = (x, a) => { const [u, v] = rotate([17, 10], a); return [x + 17 - u, 350 - v, a]; };
const heel = (x, a) => { const [u, v] = rotate([-7, 10], a); return [x - 7 - u, 350 - v, a]; };
const arc = (x, y, rx, ry, a0, a1) => Array.from({ length: 9 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / 8) * Math.PI) / 180; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });

// Walking, built from how a foot really travels: heel strike, foot flat, roll over the
// toes, then swing through. While on the floor the foot moves back at a steady speed.
function gait({ step, stance, lift, strike, push, ms, hipY, bob, lean = 3, arms, n = 12 }) {
  const mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
  const footAt = (p) => {
    p = ((p % 1) + 1) % 1;
    const x0 = 190 + step / 2 - 6, X = (q) => x0 - step * (q / stance);
    if (p <= stance) {
      const q = p / stance;
      return q < 0.16 ? heel(X(p), strike * (1 - q / 0.16)) : q > 0.55 ? toe(X(p), push * ((q - 0.55) / 0.45) ** 1.6) : [X(p), 340, 0];
    }
    const t = (p - stance) / (1 - stance), A = toe(X(stance), push), B = heel(X(0), strike), e = ease(t);
    return [mix(A[0], B[0], e), mix(A[1], B[1], e) - Math.sin(Math.PI * t) * lift, t < 0.55 ? mix(push, 4, t / 0.55) : mix(4, strike, (t - 0.55) / 0.45)];
  };
  return Array.from({ length: n }, (_, i) => {
    const p = i / n;
    return S({ hip: [190, hipY - bob * Math.cos(4 * Math.PI * (p - stance / 2))], torso: lean, head: -lean, nf: footAt(p), ff: footAt(p + 0.5), nh: arms(p), fh: arms(p + 0.5), hold: 0, move: ms / n });
  });
}
const swingArm = (back, fwd, elbow) => (p) => {
  const c = -Math.cos(2 * Math.PI * (p - 0.03)), u = ((c > 0 ? fwd : back) * c * Math.PI) / 180, w = u + ((elbow + 12 * c) * Math.PI) / 180;
  return { r: [46 * Math.sin(u) + 42 * Math.sin(w), 46 * Math.cos(u) + 42 * Math.cos(w)] };
};

const tandem = S({ hip: [190, 205], nf: [212, 340, 0], ff: [168, 340, 0], nh: { r: [14, 84] }, fh: [240, 158, -60], fhs: 'flat' });
// The same front pose seen from the other side.
const flipF = ({ lf, rf, lh, rh, leb, reb, ...p }) => { const h = (o) => ({ r: [-o.r[0], o.r[1]], ...(o.a != null ? { a: 180 - o.a } : {}) }), f = (o) => [400 - o[0], o[1], -(o[2] || 0)]; return { ...p, hip: [400 - p.hip[0], p.hip[1]], torso: -p.torso, head: -(p.head || 0), lf: f(rf), rf: f(lf), lh: h(rh), rh: h(lh), ...(leb != null ? { leb: -reb, reb: -leb } : {}) }; };

export const MOVES = {
  'sit-to-stand': { look: 'bun', key: 2, set: [['window', 268], ['plant', 356]], props: [['chair', 126]], feel: [['thigh', 'n'], ['glute']], frames: [
    SIT({ hip: [172, 254], nf: [214, 340, 0], ff: [223, 340, 0], hold: 900, move: 1000, go: 'sit' }),
    SIT({ hip: [174, 254], torso: 38, head: -20, nf: [214, 340, 0], ff: [223, 340, 0], nh: { r: [80, 14] }, fh: { r: [83, 11] }, hold: 250, move: 500, go: 'lean' }),
    S({ hip: [186, 234], torso: 39, head: -22, nf: [214, 340, 0], ff: [223, 340, 0], nh: { r: [82, 16] }, fh: { r: [85, 12] }, hold: 0, move: 800, glow: 1 }),
    S({ hip: [217, 203], nf: [214, 340, 0], ff: [223, 340, 0], hold: 900, move: 900, go: 'up' }),
    S({ hip: [184, 232], torso: 37, head: -20, nf: [214, 340, 0], ff: [223, 340, 0], nh: { r: [80, 26] }, fh: { r: [83, 22] }, hold: 0, move: 900, glow: 1 }),
  ], arrows: [{ from: 0, to: 1, j: 'head', o: [8, -44], cut: [0.1, 1] }, { from: 1, to: 3, j: 'hip', o: [-46, -26] }, { from: 3, to: 0, j: 'hip', o: [-44, 0] }],
  pics: [{ f: 0 }, { f: 1, g: 0, a: [0] }, { f: 3, g: 2, a: [1], feel: 1 }, { f: 4, g: 3, a: [2], feel: 1 }] },

  'wall-push-up': { look: 'short', key: 1, guide: 0, set: [['window', 36], ['wall', 306]], feel: [['chest'], ['shoulder', 'n']], frames: [
    S({ hip: [197, 206.5], torso: 13, head: -10, nf: [166, 340, 0], ff: [174, 340, 0], nh: [301, 137, -86], fh: [303, 132, -86], hs: 'flat', hold: 700, move: 1500, go: 'pushOut' }),
    S({ hip: [221, 214], torso: 24, head: -14, nf: toe(166, 7), ff: toe(174, 7), nh: [301, 137, -86], fh: [303, 132, -86], hs: 'flat', hold: 500, move: 1300, go: 'bendIn' }),
  ], arrows: [{ from: 0, to: 1, j: 'chest', o: [-54, 26] }, { from: 1, to: 0, j: 'chest', o: [-72, 26] }],
  pics: [{ f: 0 }, { f: 0, guide: 1 }, { f: 1, g: 0, a: [0], feel: 1 }, { f: 0, g: 1, a: [1] }] },

  'heel-raise': { look: 'green', key: 1, set: [['plant', 60]], props: [['chair', 254]], feel: [['calf', 'n'], ['calf', 'f']], frames: [
    S({ ...hold, hold: 700, move: 1300, go: 'lower' }),
    S({ ...hold, hip: [196, 187], nf: toe(187, 42), ff: toe(195, 42), hold: 1300, move: 1500, go: 'lift' }),
  ], arrows: [{ d: [[162, 344], [160, 326], [162, 306]], from: 0, to: 1 }, { d: [[162, 304], [160, 322], [162, 340]], from: 1, to: 0 }],
  pics: [{ f: 0 }, { f: 1, g: 0, a: [0], feel: 1 }, { f: 1, feel: 1, z: [196, 304, 120] }, { f: 0, a: [1], g: 1, z: [196, 304, 120] }] },

  'bottle-curl': { look: 'hijab', key: 2, set: room, opt: { bottle: true }, feel: [['arm', 'n']], frames: [
    S({ nh: { r: [5, 87] }, fh: { r: [15, 86] }, hs: 'grip', hold: 700, move: 700, go: 'lower' }),
    S({ nh: { r: [43, 46] }, fh: { r: [51, 45] }, hs: 'grip', hold: 0, move: 700, glow: 0.7 }),
    S({ nh: { r: [28, 13] }, fh: { r: [37, 13] }, hs: 'grip', hold: 700, move: 900, go: 'curl', glow: 1 }),
    S({ nh: { r: [43, 46] }, fh: { r: [51, 45] }, hs: 'grip', hold: 0, move: 900, glow: 0.7 }),
  ], arrows: [{ from: 0, to: 2, j: 'nh', o: [30, -2] }, { from: 2, to: 0, j: 'nh', o: [30, 6] }],
  pics: [{ f: 0 }, { f: 0, z: [204, 166, 170], guide: 0 }, { f: 2, g: 0, a: [0], feel: 1 }, { f: 1, g: 2, a: [1] }] },

  'back-leg-lift': { look: 'bun', key: 1, set: [['plant', 60]], props: [['chair', 254]], feel: [['glute'], ['ham', 'n']], frames: [
    S({ ...hold, hold: 700, move: 1400, go: 'lower' }),
    S({ ...hold, torso: 5, head: -4, hip: [190, 203], nf: [134, 328, 36], hold: 1500, move: 1500, go: 'legBack' }),
  ], arrows: [{ from: 0, to: 1, j: 'nf', o: [-24, -10], cut: [0.2, 1] }, { from: 1, to: 0, j: 'nf', o: [-24, -10], cut: [0, 0.8] }],
  pics: [{ f: 0 }, { f: 1, g: 0, a: [0] }, { f: 1, feel: 1 }, { f: 0, g: 1, a: [1] }] },

  'bridge': { look: 'short', key: 1, floor: true, set: [['window', 250]], props: [['mat', 40, 300]], feel: [['glute'], ['ham', 'n']], frames: [
    LIE({ hold: 800, move: 1500, go: 'lower' }),
    LIE({ hip: [200.6, 298.6], torso: -111, head: 15, nh: [212, 342, 0], fh: [214, 338, 0], hold: 3000, move: 1800, go: 'hipsUp' }),
  ], arrows: [{ from: 0, to: 1, j: 'hip', d: [[200, 296], [200, 278], [200, 262]] }, { from: 1, to: 0, d: [[200, 252], [200, 268], [200, 284]] }],
  pics: [{ f: 0 }, { f: 0, z: [180, 320, 190] }, { f: 1, g: 0, a: [{ d: [[200, 268], [200, 254], [200, 240]] }], feel: 1 }, { f: 0, g: 1, a: [1] }] },

  'one-leg-stand': { look: 'hijab', key: 1, set: [['plant', 50]], props: [['chair', 250]], feel: [['hipside', 'f']], frames: [
    S({ hip: [180, 203], nf: [175, 340, 0], ff: [183, 340, 0], nh: [246, 175, 24], fh: [252, 175, 24], hs: 'grip', hold: 700, move: 1100, go: 'lower' }),
    S({ hip: [182, 203], nf: [190, 306, 16], ff: [183, 340, 0], nh: [246, 175, 24], fh: [252, 175, 24], hs: 'grip', hold: 3000, move: 1100, go: 'footUp' }),
  ], arrows: [{ from: 0, to: 1, d: [[222, 334], [226, 318], [226, 300]] }, { from: 1, to: 0, d: [[226, 300], [226, 316], [222, 332]] }],
  pics: [{ f: 0 }, { f: 0, z: [206, 118, 170], a: [{ d: [[238, 88], [258, 88], [276, 88]] }] }, { f: 1, g: 0, a: [0] }, { f: 0, g: 1, a: [1] }] },

  'heel-to-toe': { look: 'green', key: 0, linear: true, scroll: 0.0289, set: [['skirting'], ['window', 40], ['track']], frames: gait({ step: 52, stance: 0.62, lift: 15, strike: -14, push: 30, ms: 2900, hipY: 204.6, bob: 1, lean: 0, arms: (p) => ({ r: [24 - 8 * Math.cos(2 * Math.PI * p), 80] }) }).map((f) => ({ ...f, fh: [240, 158, -60], fhs: 'flat' })),
  pics: [{ pose: S({ fh: [240, 158, -60], fhs: 'flat', nh: { r: [14, 84] } }) }, { pose: tandem, z: [196, 308, 130], a: [{ d: [[206, 300], [204, 312], [203, 326]], size: 0.9 }] }, { pose: tandem, a: [{ d: [[250, 86], [272, 86], [292, 86]] }] }, { f: 3, a: [{ d: [[228, 226], [252, 226], [274, 226]] }] }] },

  'side-leg-raise': { look: 'short', key: 1, set: [['plant', 356]], props: [['chair', 126, 1]], feel: [['hipside', 'r']], frames: [
    F({ lh: [130, 176, 150], rh: { r: [18, 83] }, lhs: 'grip', hold: 700, move: 1400, go: 'lower' }),
    F({ hip: [197, 203], torso: -1, lh: [130, 176, 150], rh: { r: [30, 79] }, lhs: 'grip', rf: [268, 326, -22], hold: 1400, move: 1500, go: 'legSide' }),
  ], arrows: [{ from: 0, to: 1, j: 'rf', o: [22, -6], cut: [0.2, 1] }, { from: 1, to: 0, j: 'rf', o: [22, -6], cut: [0, 0.8] }],
  pics: [{ f: 0 }, { f: 0, z: [200, 312, 130] }, { f: 1, g: 0, a: [0], feel: 1 }, { f: 0, g: 1, a: [1] }] },

  'tree': { look: 'green', key: 1, set: [['window', 270]], props: [['chair', 126, 1]], frames: [
    F({ lh: [130, 176, 150], rh: { r: [16, 84] }, lhs: 'grip', hold: 700, move: 1500, go: 'lower' }),
    F({ hip: [196, 203], lh: [130, 176, 150], rh: [204, 158, -112], lhs: 'grip', rhs: 'flat', rf: [202, 303, 98, 's'], lf: [192, 340], hold: 4000, move: 1500, go: 'kneeOut' }),
  ], arrows: [{ from: 0, to: 1, d: [[232, 300], [256, 288], [274, 268]] }],
  pics: [{ f: 0 }, { pose: F({ hip: [196, 203], lh: [130, 176, 150], rh: { r: [16, 84] }, lhs: 'grip', rf: [202, 303, 98, 's'], lf: [192, 340] }), a: [0], g: 0 }, { f: 1, a: [{ d: [[262, 204], [256, 180], [236, 162]] }] }, { f: 0, a: [{ d: [[262, 292], [256, 312], [240, 328]] }] }] },

  'march': { look: 'bun', key: 1, set: room, feel: [['thigh', 'n']], frames: [
    S({ nh: { r: [18, 80] }, fh: { r: [18, 80] }, hold: 60, move: 480, go: 'step' }),
    S({ hip: [191, 203], nf: [214, 280, 14], nh: { r: [-14, 74] }, fh: { r: [54, 38] }, hold: 160, move: 480, go: 'step' }),
    S({ nh: { r: [18, 80] }, fh: { r: [18, 80] }, hold: 60, move: 480, go: 'step' }),
    S({ hip: [191, 203], ff: [220, 280, 14], nh: { r: [54, 38] }, fh: { r: [-12, 74] }, hold: 160, move: 480, go: 'step' }),
  ], arrows: [],
  pics: [{ f: 0 }, { f: 1, a: [{ d: [[262, 318], [268, 292], [264, 262]] }] }, { f: 3, a: [{ d: [[232, 206], [252, 190], [262, 170]] }] }, { f: 1 }] },

  'thiruvathira': { look: 'bun', key: 1, set: [['palms']], frames: [
    F({ lh: { r: [18, 41], a: -64 }, rh: { r: [-18, 41], a: -116 }, hs: 'flat', hold: 200, move: 750, go: 'clap', at: 'clap' }),
    F({ hip: [218, 207], lf: [176, 340, 0], rf: [244, 340, 0], torso: 3, head: 5, lh: { r: [-72, -24] }, rh: { r: [71, -36] }, hs: 'open', leb: 1, reb: -1, hold: 200, move: 750, go: 'stepSide', at: 'stepSide' }),
    F({ hip: [212, 203], lf: [200, 340], rf: [224, 340], lh: { r: [18, 41], a: -64 }, rh: { r: [-18, 41], a: -116 }, hs: 'flat', hold: 200, move: 750, go: 'clap', at: 'clap' }),
    F({ hip: [182, 207], lf: [156, 340], rf: [224, 340], torso: -3, head: -5, lh: { r: [-71, -36] }, rh: { r: [72, -24] }, hs: 'open', leb: 1, reb: -1, hold: 200, move: 750, go: 'stepSide', at: 'stepSide' }),
  ].map(flipF),
  pics: [{ f: 0 }, { f: 1, a: [{ d: [[138, 330], [120, 330], [102, 330]] }, { d: [[132, 160], [108, 146], [94, 124]] }] }, { f: 2 }, { f: 3, a: [{ d: [[262, 330], [280, 330], [298, 330]] }, { d: [[268, 160], [292, 146], [306, 124]] }] }] },

  'walk': { look: 'hijab', key: 0, linear: true, scroll: 0.098, set: [['palms'], ['tufts']], opt: { shoes: '#E0637C' }, frames: gait({ step: 80, stance: 0.62, lift: 13, strike: -20, push: 44, ms: 1320, hipY: 207, bob: 2.4, lean: 4, arms: swingArm(34, 30, 62) }),
  pics: [{ pose: S({}) }, { f: 0, z: [206, 306, 150], a: [{ d: [[272, 322], [262, 338], [246, 341]], size: 0.8 }] }, { f: 0, a: [{ d: [[262, 212], [272, 190], [268, 166]] }] }, { f: 9 }] },

  'palm-stretch': { look: 'green', key: 2, set: [['window', 36], ['plant', 356]], frames: [
    F({ hold: 700, move: 1500, go: 'out' }),
    F({ lh: { r: [-86, -8] }, rh: { r: [86, -8] }, hs: 'open', hold: 0, move: 1500, go: 'in' }),
    F({ lh: { r: [15, -86] }, rh: { r: [-15, -86] }, hs: 'flat', hold: 2600, move: 1600, go: 'in', at: 'reach' }),
    F({ lh: { r: [-86, -8] }, rh: { r: [86, -8] }, hs: 'open', hold: 0, move: 1600, go: 'out' }),
  ], opt: { armsBehind: true }, arrows: [{ d: arc(200, 126, 112, 104, -18, -58), from: 0, to: 2 }, { d: arc(200, 126, 112, 104, 198, 238), from: 0, to: 2 }, { d: arc(200, 126, 112, 104, 18, 56), from: 2, to: 0 }, { d: arc(200, 126, 112, 104, 162, 124), from: 2, to: 0 }],
  pics: [{ f: 0 }, { f: 1, g: 0, a: [0, 1] }, { f: 2, a: [{ d: [[244, 64], [244, 44], [244, 24]] }] }, { f: 1, g: 2, a: [2, 3] }] },

  'seated-cat-cow': { look: 'hijab', key: 0, set: roomR, props: [['chair', 126]], feel: [['upback'], ['lowback']], frames: [
    SIT({ curve: 9, torso: 5, head: -12, nh: [222, 246, 14], fh: [230, 246, 14], hold: 900, move: 2100, go: 'in', at: 'in', glow: 0.1 }),
    SIT({ hip: [160, 254], curve: -17, torso: 9, head: 32, roll: 5, nh: [222, 246, 14], fh: [230, 246, 14], hold: 900, move: 2100, go: 'out', at: 'out', glow: 1 }),
  ], arrows: [{ from: 0, to: 1, d: [[172, 200], [152, 198], [130, 198]] }, { from: 1, to: 0, d: [[204, 206], [218, 194], [226, 176]] }],
  pics: [{ pose: SIT({ nh: [222, 246, 14], fh: [230, 246, 14] }) }, { f: 0, a: [1] }, { f: 1, a: [{ d: [[126, 204], [110, 204], [94, 204]] }], feel: 1 }, { f: 1, g: 0 }] },

  'calf-stretch': { look: 'bun', key: 1, set: [['window', 36], ['wall', 306]], feel: [['calf', 'f']], frames: [
    S({ hip: [186, 211], torso: 15, head: -10, nf: [236, 340, 0], ff: [140, 340, 0], nh: [301, 146, -86], fh: [303, 141, -86], hs: 'flat', hold: 700, move: 1500, go: 'back' }),
    S({ hip: [203, 219], torso: 20, head: -14, nf: [236, 340, 0], ff: [140, 340, 0], nh: [301, 146, -86], fh: [303, 141, -86], hs: 'flat', hold: 4000, move: 1400, go: 'bendKnee' }),
  ], arrows: [{ from: 0, to: 1, d: [[132, 214], [150, 218], [168, 222]] }],
  pics: [{ pose: S({ hip: [222, 203], torso: 2, nf: [219, 340, 0], ff: [227, 340, 0], nh: [301, 138, -86], fh: [303, 133, -86], hs: 'flat' }) }, { f: 0, a: [{ d: [[206, 366], [178, 366], [150, 366]], size: 0.9 }] }, { f: 1, g: 0, a: [0], feel: 1 }, { f: 1, feel: 1, z: [166, 300, 150] }] },

  'hamstring-stretch': { look: 'short', key: 1, guide: 1, set: roomR, props: [['chair', 112]], feel: [['ham', 'n']], frames: [
    SIT({ hip: [160, 254], nf: heel(268, -52), ff: [212, 340, 0], nh: [204, 254, 24], fh: [204, 243, 14], hold: 700, move: 1700, go: 'back' }),
    SIT({ hip: [160, 254], torso: 28, head: -12, nf: heel(268, -52), ff: [212, 340, 0], nh: [232, 272, 38], fh: [214, 243, 20], hold: 4000, move: 1600, go: 'lean' }),
  ], arrows: [{ from: 0, to: 1, j: 'head', o: [10, -42] }],
  pics: [{ pose: SIT({ hip: [160, 254], nf: [210, 340, 0], ff: [218, 340, 0], nh: [204, 244, 14], fh: [212, 243, 14] }) }, { f: 0, a: [{ d: [[238, 358], [258, 358], [276, 358]], size: 0.8 }] }, { f: 1, g: 0, a: [0], guide: 1 }, { f: 1, feel: 1 }] },

  'neck-tilt': { look: 'short', key: 1, set: [['plant', 330]], props: [['chairFront', 200]], opt: { seated: true }, feel: [['neck']], frames: [
    SITF({ hold: 700, move: 1200, go: 'centre', glow: 0 }), SITF({ head: -24, hold: 3000, move: 1200, go: 'tilt', glow: 1 }), SITF({ hold: 700, move: 1200, go: 'centre', glow: 0 }), SITF({ head: 24, hold: 3000, move: 1200, go: 'tilt', glow: 1 }),
  ], arrows: [{ d: arc(200, 172, 46, 66, 282, 226), from: 0, to: 1 }, { d: arc(200, 172, 46, 66, 226, 282), from: 1, to: 2 }, { d: arc(200, 172, 46, 66, 258, 314), from: 2, to: 3 }, { d: arc(200, 172, 46, 66, 314, 258), from: 3, to: 0 }],
  pics: [{ f: 0, z: [200, 186, 200], a: [{ d: [[150, 146], [150, 158], [150, 170]], size: 0.9 }, { d: [[250, 146], [250, 158], [250, 170]], size: 0.9 }] }, { f: 1, z: [200, 166, 160], a: [0] }, { f: 1, z: [200, 166, 160], feel: 1 }, { f: 0, g: 1, z: [200, 166, 160], a: [1] }] },

  'belly-breathing': { look: 'green', key: 1, set: roomR, props: [['chair', 126]], feel: [['belly']], frames: [
    SIT({ nh: [172, 226, 2], nhs: 'flat', belly: -0.25, glow: 0, hold: 400, move: 3400, go: 'out', at: 'out' }),
    SIT({ nh: [177, 224, 0], nhs: 'flat', belly: 1.35, curve: 1.5, shrug: 1, glow: 1, hold: 400, move: 4800, go: 'in', at: 'in' }),
  ], arrows: [{ from: 0, to: 1, d: [[204, 218], [218, 216], [232, 214]] }, { from: 1, to: 0, d: [[238, 214], [224, 216], [210, 218]] }],
  pics: [{ f: 0 }, { f: 1, z: [178, 200, 160], a: [{ d: [[200, 212], [212, 210], [226, 208]], size: 0.9 }], feel: 1 }, { f: 0, z: [178, 200, 160], a: [1] }, { f: 0 }] },

  'pelvic-floor': { look: 'bun', key: 1, set: roomR, props: [['chair', 126]], feel: [['pelvis']], frames: [
    SIT({ glow: 0, hold: 3000, move: 900, go: 'relax', at: 'relax' }), SIT({ glow: 1, hold: 3000, move: 1200, go: 'squeeze' }),
  ], arrows: [{ from: 0, to: 1, d: [[164, 262], [164, 250], [164, 236]], size: 0.8 }],
  pics: [{ f: 0 }, { f: 1, z: [176, 240, 160], feel: 1 }, { f: 1, z: [176, 240, 160], feel: 1, a: [0] }, { f: 0 }] },

  'heel-slide': { look: 'short', key: 1, floor: true, set: [['window', 250]], props: [['mat', 40, 330]], feel: [['belly']], frames: [
    LIE({ hold: 800, move: 1700, go: 'slideBack', glow: 0.4 }), LIE({ nf: heel(336, -68), hold: 700, move: 1900, go: 'slideOut', glow: 1 }),
  ], arrows: [{ from: 0, to: 1, d: [[296, 366], [318, 366], [340, 366]], size: 0.9 }, { from: 1, to: 0, d: [[336, 366], [314, 366], [292, 366]], size: 0.9 }],
  pics: [{ f: 0 }, { f: 0, z: [190, 306, 170], feel: 1 }, { f: 1, g: 0, a: [0] }, { f: 0, g: 1, a: [1] }] },

  'bird-dog': { look: 'green', key: 1, guide: 0, floor: true, set: [['window', 36]], props: [['mat', 70, 230]], feel: [['glute'], ['lowback']], frames: [
    S({ hip: [170, 272], torso: 82, head: -6, nf: [103, 341, 172], ff: [109, 341, 172], nh: [250, 344, 0], fh: [257, 344, 0], hs: 'flat', hold: 900, move: 1600, go: 'lower' }),
    S({ hip: [171, 271], torso: 83, head: -8, nf: [36, 256, 112], ff: [109, 341, 172], nh: [250, 344, 0], fh: [334, 252, -4], hs: 'flat', hold: 2600, move: 1600, go: 'stretch' }),
  ], arrows: [{ from: 0, to: 1, d: [[78, 322], [54, 306], [34, 284]] }, { from: 0, to: 1, d: [[284, 322], [308, 306], [326, 284]] }],
  pics: [{ f: 0 }, { f: 0, guide: 1, feel: 0 }, { f: 1, g: 0, a: [0, 1] }, { f: 1, feel: 1 }] },

  'seated-march': { look: 'green', key: 1, set: roomR, props: [['chair', 126]], feel: [['thigh', 'n']], frames: [
    SIT({ ...seat, hold: 200, move: 800, go: 'lower' }), SIT({ ...seat, nf: [230, 302, 10], hold: 300, move: 800, go: 'kneeUp' }), SIT({ ...seat, hold: 200, move: 800, go: 'lower' }), SIT({ ...seat, ff: [238, 302, 10], hold: 300, move: 800, go: 'kneeUp' }),
  ], arrows: [{ from: 0, to: 1, d: [[262, 288], [264, 270], [262, 248]] }, { from: 2, to: 3, d: [[266, 288], [268, 270], [266, 248]] }],
  pics: [{ f: 0 }, { f: 1, g: 0, a: [0] }, { f: 3, g: 0, a: [1] }, { f: 1, feel: 1 }] },

  'knee-extension': { look: 'hijab', key: 1, set: [['window', 268]], props: [['chair', 126]], feel: [['thigh', 'n']], frames: [
    SIT({ ...seat, nf: [226, 340, 0, 'f'], hold: 700, move: 1500, go: 'lower' }),
    SIT({ ...seat, nf: [300, 262, -100, 'f'], hold: 1700, move: 1700, go: 'straighten' }),
  ], arrows: [{ from: 0, to: 1, j: 'nf', o: [30, 16], cut: [0.15, 0.9] }, { from: 1, to: 0, j: 'nf', o: [30, 16], cut: [0.1, 0.85] }],
  pics: [{ f: 0 }, { f: 1, g: 0, a: [0] }, { f: 1, feel: 1, a: [{ d: [[322, 236], [308, 226], [292, 224]], size: 0.8 }] }, { f: 0, g: 1, a: [1] }] },

  'ankle-pumps': { look: 'bun', key: 1, set: roomR, props: [['chair', 126]], feel: [['calf', 'n']], frames: [
    SIT({ nf: heel(226, -26), ff: heel(234, -26), hold: 700, move: 1100, go: 'toesUp', at: 'toesUp', glow: 0.1 }),
    SIT({ nf: toe(226, 40), ff: toe(234, 40), hold: 700, move: 1100, go: 'heelsUp', at: 'heelsUp', glow: 1 }),
  ], arrows: [{ from: 1, to: 0, d: [[284, 340], [284, 326], [280, 312]] }, { from: 0, to: 1, d: [[198, 342], [196, 328], [198, 314]] }],
  pics: [{ pose: SIT({}) }, { f: 0, z: [236, 312, 124], a: [{ d: [[276, 338], [277, 326], [274, 314]], size: 1 }] }, { f: 1, z: [236, 312, 124], a: [{ d: [[204, 340], [202, 328], [204, 314]], size: 1 }], feel: 1 }, { f: 0, g: 1, z: [236, 312, 124] }] },

  // ----- back care -----
  'shoulder-rolls': { look: 'bun', key: 1, set: roomR, props: [['chair', 126]], linear: true, feel: [['shoulder', 'n']], frames: [
    SIT({ shrug: -1, roll: 8, hold: 60, move: 850, go: 'rollFwd', at: 'rollFwd' }), SIT({ shrug: 11, roll: 1, hold: 60, move: 850, go: 'shrugUp', at: 'shrugUp' }),
    SIT({ shrug: 5, roll: -9, curve: 3, hold: 60, move: 850, go: 'rollBack', at: 'rollBack' }), SIT({ shrug: -4, roll: -4, curve: 2, hold: 60, move: 850, go: 'rollDown', at: 'rollDown' }),
  ], arrows: [{ d: arc(166, 176, 30, 28, 30, -230), always: 1, size: 0.8 }],
  pics: [{ pose: SIT({}) }, { f: 1, z: [170, 170, 160], a: [{ d: [[134, 178], [134, 164], [134, 148]], size: 0.9 }] }, { f: 2, z: [170, 170, 160], a: [{ d: [[166, 142], [144, 148], [134, 172]], size: 0.9 }] }, { f: 0, z: [170, 170, 160], a: [0] }] },

  'shoulder-blades': { look: 'green', key: 1, set: roomR, props: [['chair', 126]], feel: [['upback']], frames: [
    SIT({ nh: { r: [84, 18] }, fh: { r: [86, 15] }, roll: 4, hold: 700, move: 1500, go: 'letGo' }),
    SIT({ nh: { r: [8, 42], a: -4 }, fh: { r: [14, 41], a: -4 }, roll: -7, curve: 5, hold: 3000, move: 1500, go: 'pullBack', at: 'squeezeHold' }),
  ], arrows: [{ from: 0, to: 1, d: [[214, 236], [190, 238], [168, 236]] }],
  pics: [{ f: 0 }, { f: 1, g: 0, a: [{ d: [[262, 216], [240, 216], [218, 216]] }] },
    { pose: F({ hip: [200, 254], back: true, squeeze: 1, lh: { r: [-20, 58], a: 86 }, rh: { r: [20, 58], a: 94 }, leb: -1, reb: 1, lf: [180, 340], rf: [220, 340] }), set: [], props: [], z: [200, 190, 150], a: [{ d: [[156, 194], [168, 194], [181, 194]], size: 0.9 }, { d: [[244, 194], [232, 194], [219, 194]], size: 0.9 }] }, { f: 0, g: 1 }] },

  'wall-slide': { look: 'hijab', key: 1, set: [['window', 36], ['wall', 306]], feel: [['shoulder', 'n'], ['upback']], frames: [
    S({ hip: [240, 203], nf: [237, 340, 0], ff: [245, 340, 0], nh: [301, 134, -88], fh: [303, 130, -88], hs: 'flat', hold: 700, move: 1700, go: 'slideDown' }),
    S({ hip: [242, 203], nf: [237, 340, 0], ff: [245, 340, 0], nh: [301, 62, -88], fh: [303, 58, -88], hs: 'flat', head: -6, hold: 2000, move: 1900, go: 'slideUp' }),
  ], arrows: [{ from: 0, to: 1, d: [[330, 126], [330, 92], [330, 58]] }, { from: 1, to: 0, d: [[330, 54], [330, 88], [330, 122]] }],
  pics: [{ f: 0 }, { f: 1, g: 0, a: [0] }, { f: 1, feel: 1 }, { f: 0, g: 1, a: [1] }] },

  'pelvic-tilt': { look: 'short', key: 1, floor: true, set: [['window', 250]], props: [['mat', 40, 300]], feel: [['belly']], frames: [
    LIE({ curve: 9, glow: 0, hold: 900, move: 1500, go: 'in', at: 'relax' }), LIE({ hip: [205, 326], curve: -3, glow: 1, hold: 2600, move: 1600, go: 'pressDown' }),
  ], arrows: [{ from: 0, to: 1, d: [[176, 268], [176, 282], [176, 298]] }],
  pics: [{ f: 0 }, { f: 0, z: [180, 316, 170] }, { f: 1, z: [180, 316, 170], feel: 1, a: [{ d: [[180, 276], [180, 288], [180, 302]], size: 0.9 }] }, { f: 1 }] },

  'knee-to-chest': { look: 'short', key: 1, floor: true, set: [['window', 250]], props: [['mat', 40, 300]], feel: [['lowback'], ['glute']], frames: [
    LIE({ hold: 800, move: 1700, go: 'lower' }), LIE({ nf: [229, 250, -112], nh: [180, 260, 20], fh: [187, 266, 20], hs: 'grip', nhs: 'grip', fhs: 'grip', hold: 4000, move: 1700, go: 'kneeIn' }),
  ], arrows: [{ from: 0, to: 1, d: [[262, 262], [242, 236], [212, 226]] }, { from: 1, to: 0, d: [[250, 236], [272, 256], [284, 288]] }],
  pics: [{ f: 0 }, { pose: LIE({ nf: [240, 262, -80] }), a: [0], g: 0 }, { f: 1, feel: 1 }, { f: 0, g: 1, a: [1] }] },

  'hip-hinge': { look: 'bun', key: 1, guide: 1, set: [['window', 268], ['plant', 340]], feel: [['glute'], ['ham', 'n']], frames: [
    S({ nh: [190, 190, 52], fh: [198, 190, 52], hs: 'flat', hold: 800, move: 1700, go: 'up' }),
    S({ hip: [158, 213], torso: 50, head: -14, nh: [168, 203, 80], fh: [176, 203, 80], hs: 'flat', hold: 1400, move: 1600, go: 'hipsBack' }),
  ], arrows: [{ from: 0, to: 1, d: [[154, 226], [136, 230], [116, 232]] }, { from: 1, to: 0, d: [[112, 200], [132, 192], [150, 180]] }],
  pics: [{ f: 0 }, { pose: S({ hip: [172, 208], torso: 25, head: -8, nh: [177, 196, 66], fh: [185, 196, 66], hs: 'flat' }), g: 0, a: [{ d: [[140, 224], [122, 226], [102, 226]] }] }, { f: 1, guide: 1, feel: 1 }, { f: 0, g: 1, a: [{ d: [[262, 150], [258, 116], [238, 86]] }] }] },

  'wall-plank': { look: 'green', key: 1, guide: 1, set: [['window', 36], ['wall', 306]], feel: [['belly'], ['glute']], frames: [
    S({ hip: [236, 206], torso: 11, head: -8, nf: [210, 340, 0], ff: [218, 340, 0], nh: [299, 104, -88], fh: [301, 101, -88], hs: 'flat', hold: 1000, move: 1400, go: 'stepIn', at: 'relax' }),
    S({ hip: [225, 210.5], torso: 19, head: -16, nf: toe(180, 9), ff: toe(188, 9), nh: [299, 107, -88], fh: [301, 104, -88], hs: 'flat', hold: 5000, move: 1400, go: 'stepBack' }),
  ], arrows: [{ from: 0, to: 1, d: [[204, 366], [184, 366], [162, 366]], size: 0.9 }],
  pics: [{ f: 0 }, { f: 1, g: 0, a: [0], guide: 1 }, { f: 1, feel: 1 }, { f: 0, a: [{ d: [[158, 366], [178, 366], [200, 366]], size: 0.9 }] }] },

  'chest-lift': { look: 'hijab', key: 1, floor: true, set: [['window', 36]], props: [['mat', 40, 310], ['pillow', 212]], feel: [['upback'], ['lowback']], frames: [
    S({ hip: [196, 324], torso: 90, head: 4, nf: [58, 340, 96], ff: [60, 340, 96], nh: { r: [-86, 5], a: 180 }, fh: { r: [-86, 2], a: 180 }, hs: 'flat', hold: 800, move: 1400, go: 'lower' }),
    S({ hip: [196, 324], torso: 80, curve: 4, head: 10, roll: -3, nf: [58, 340, 96], ff: [60, 340, 96], nh: { r: [-85, 12], a: 174 }, fh: { r: [-85, 9], a: 174 }, hs: 'flat', hold: 3000, move: 1500, go: 'chestUp' }),
  ], arrows: [{ from: 0, to: 1, d: [[326, 338], [330, 322], [328, 304]] }, { from: 1, to: 0, d: [[328, 298], [331, 314], [328, 330]] }],
  pics: [{ f: 0 }, { f: 0, z: [250, 306, 170], a: [{ d: [[268, 284], [250, 284], [230, 284]], size: 0.9 }] }, { f: 1, g: 0, a: [0], feel: 1 }, { f: 0, g: 1, a: [1] }] },

  // ----- Surya Namaskar: every pose lasts five seconds -----
  'chair-surya': { look: 'green', key: 1, set: [['sunrise']], props: [['chair', 126]], frames: (() => {
    const pray = SIT({ nh: { r: [27, 36], a: -76 }, fh: { r: [30, 35], a: -76 }, hs: 'flat' }), up = SIT({ torso: -3, head: 1, nh: { r: [-6, -87] }, fh: { r: [3, -87] }, hs: 'flat' });
    const lean = SIT({ torso: 34, head: -12, nh: [228, 254, 34], fh: [234, 252, 34], hs: 'flat' });
    return [pray, up, lean, SIT({ torso: 0, nf: [222, 292, 12], nh: [212, 252, 40], fh: [216, 256, 40], hs: 'grip' }), lean, SIT({ torso: 0, ff: [230, 292, 12], nh: [214, 252, 40], fh: [220, 252, 40], hs: 'grip' }), up, pray];
  })().map(slow),
  pics: [{ f: 0 }, { f: 1, a: [{ d: [[218, 150], [220, 120], [212, 88]] }] }, { f: 2, a: [{ d: [[196, 112], [226, 118], [248, 138]] }] }, { f: 3, a: [{ d: [[262, 282], [264, 262], [260, 238]] }] }, { f: 4, a: [{ d: [[196, 112], [226, 118], [248, 138]] }] }, { f: 5, a: [{ d: [[266, 282], [268, 262], [264, 238]] }] }, { f: 6, a: [{ d: [[218, 150], [220, 120], [212, 88]] }] }, { f: 7 }] },

  'surya-namaskar': { look: 'bun', key: 3, set: [['sunrise']], props: [['mat', 48, 300]], frames: (() => {
    const pray = S({ hip: [258, 203], nf: [255, 340, 0], ff: [263, 340, 0], nh: { r: [27, 36], a: -76 }, fh: { r: [30, 35], a: -76 }, hs: 'flat' });
    const up = { ...pray, torso: -4, head: 1, nh: { r: [-10, -87] }, fh: { r: [-1, -87] } };
    const fold = { ...pray, hip: [244, 209], torso: 146, head: 4, curve: -5, nh: { r: [4, 66], a: 62 }, fh: { r: [10, 65], a: 62 } };
    const h = { nh: [289, 344, 0], fh: [297, 344, 0], hs: 'flat' };
    const lunge = S({ ...h, hip: [204, 284], torso: 60, head: -44, nf: [98, 340, 172], ff: [266, 340, 0] });
    return [pray, up, fold, lunge,
      S({ ...h, hip: [214, 285.5], torso: 71, head: -10, nf: toe(64, 72), ff: toe(70, 72) }),
      S({ ...h, hip: [176, 274], torso: 124, head: -34, nf: toe(94, 76), ff: toe(100, 76), neb: 1, feb: 1 }),
      S({ ...h, hip: [214, 329], torso: 50, head: -18, curve: 9, nf: [76, 340, 174], ff: [78, 340, 174] }),
      S({ ...h, hip: [192, 212], torso: 141, head: 6, nf: toe(128, 16), ff: toe(134, 16) }),
      { ...lunge, nf: [266, 340, 0], ff: [98, 340, 172] }, fold, up, pray];
  })().map(slow) },
};
