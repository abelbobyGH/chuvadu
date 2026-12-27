// How each exercise is drawn: poses, props, setting and character.
// Coordinates are on a 400 x 400 board with the floor at y = 350.
// n = near side, f = far side (side view); l / r = screen left / right (front view).
// Hands: [x, y, angle] is planted on something; { r: [dx, dy] } hangs from the shoulder.
const S = (o) => ({ view: 'side', hip: [190, 203], torso: 1, nf: [187, 340, 0], ff: [195, 340, 0], nh: { r: [5, 84] }, fh: { r: [12, 83] }, ...o });
const F = (o) => ({ view: 'front', hip: [200, 203], torso: 0, lf: [188, 340], rf: [212, 340], lh: { r: [-14, 82] }, rh: { r: [14, 82] }, ...o });
const SIT = (o) => S({ hip: [164, 254], torso: 1, nf: [222, 340, 0], ff: [230, 340, 0], nh: [214, 246, 15], fh: [224, 246, 15], ...o });
const LIE = (o) => S({ hip: [206, 328], torso: -90, nf: [284, 340, 0], ff: [292, 340, 0], nh: { r: [84, 12] }, fh: { r: [84, 8] }, ...o });
const SITF = (o) => F({ hip: [200, 256], lk: [178, 274], rk: [222, 274], lf: [176, 340], rf: [224, 340], lh: [180, 262, 80], rh: [220, 262, 80], ...o });
const hold = { nh: [250, 176, 20], fh: [256, 176, 20] };
const slow = (f) => ({ ...f, hold: 3300, move: 1700 });
const room = [['window', 40], ['plant', 356]];
const roomL = [['window', 270], ['plant', 44]];

export const MOVES = {
  'sit-to-stand': { look: 'bun', key: 1, set: [['window', 268], ['plant', 352]], props: [['chair', 126]], frames: [
    SIT({ nh: { r: [62, 34] }, fh: { r: [66, 30] }, nf: [214, 340, 0], ff: [222, 340, 0] }),
    S({ hip: [186, 238], torso: 32, nf: [214, 340, 0], ff: [222, 340, 0], nh: { r: [68, 26] }, fh: { r: [72, 22] }, head: -14, hold: 150, move: 900 }),
    S({ hip: [212, 203], nf: [214, 340, 0], ff: [222, 340, 0], hold: 800 }),
    S({ hip: [186, 238], torso: 32, nf: [214, 340, 0], ff: [222, 340, 0], nh: { r: [68, 26] }, fh: { r: [72, 22] }, head: -14, hold: 0, move: 1000 }),
  ] },
  'wall-push-up': { look: 'short', key: 1, set: [['window', 52], ['wall', 306]], frames: [
    S({ hip: [198, 206], torso: 12, nf: [168, 340, 0], ff: [176, 340, 0], nh: [297, 144, -80], fh: [299, 138, -80] }),
    S({ hip: [221, 213], torso: 22, nf: [168, 340, 0], ff: [176, 340, 0], nh: [297, 144, -80], fh: [299, 138, -80], head: -8 }),
  ] },
  'heel-raise': { look: 'green', key: 1, set: roomL.slice(1), props: [['chair', 254]], frames: [
    S({ ...hold }),
    S({ ...hold, hip: [193, 190], nf: [194, 329, 40], ff: [202, 329, 40], hold: 900 }),
  ] },
  'bottle-curl': { look: 'hijab', key: 1, set: room, opt: { bottle: true }, frames: [
    S({ nh: { r: [6, 84] }, fh: { r: [16, 82] } }),
    S({ nh: { r: [26, 16] }, fh: { r: [36, 18] } }),
  ] },
  'back-leg-lift': { look: 'bun', key: 1, set: [['plant', 44]], props: [['chair', 254]], frames: [
    S({ ...hold }),
    S({ ...hold, torso: 7, hip: [188, 204], nf: [134, 324, 38] }),
  ] },
  'bridge': { look: 'short', key: 1, floor: true, set: [['window', 250]], props: [['mat', 40, 320]], frames: [
    LIE({}),
    LIE({ hip: [199, 292], torso: -115, head: 25, nh: [206, 341, 0], fh: [212, 341, 0], hold: 1000 }),
  ] },
  'one-leg-stand': { look: 'hijab', key: 1, set: [['plant', 44]], props: [['chair', 250]], frames: [
    S({ hip: [178, 203], nf: [175, 340, 0], ff: [183, 340, 0], nh: [244, 174, 20], fh: [250, 174, 20] }),
    S({ hip: [178, 203], nf: [172, 304, 22], ff: [183, 340, 0], nh: [244, 174, 20], fh: [250, 174, 20], hold: 1600 }),
  ] },
  'heel-to-toe': { look: 'green', key: 0, set: room, linear: true, frames: [
    S({ hip: [190, 206], nf: [208, 340, 0], ff: [170, 340, 0], nh: { r: [-26, 72] }, fh: { r: [44, 66] }, hold: 500, move: 700 }),
    S({ hip: [190, 204], nf: [189, 340, 0], ff: [190, 322, 14], nh: { r: [6, 78] }, fh: { r: [18, 78] }, hold: 0, move: 700 }),
    S({ hip: [190, 206], nf: [170, 340, 0], ff: [208, 340, 0], nh: { r: [38, 68] }, fh: { r: [-22, 74] }, hold: 500, move: 700 }),
    S({ hip: [190, 204], nf: [190, 322, 14], ff: [189, 340, 0], nh: { r: [6, 78] }, fh: { r: [18, 78] }, hold: 0, move: 700 }),
  ] },
  'side-leg-raise': { look: 'short', key: 1, set: [['plant', 356]], props: [['chair', 126, 1]], frames: [
    F({ lh: [130, 178, 150], rh: { r: [20, 78] } }),
    F({ lh: [130, 178, 150], rh: { r: [30, 74] }, rf: [272, 322, 0], hold: 800 }),
  ] },
  'tree': { look: 'green', key: 1, set: [['window', 270]], props: [['chair', 126, 1]], frames: [
    F({ lh: [130, 178, 150], rh: { r: [18, 80] } }),
    F({ lh: [130, 178, 150], rh: [210, 162, -100], rf: [204, 296, 1], lf: [196, 340], hold: 2200 }),
  ] },
  'march': { look: 'bun', key: 1, set: room, frames: [
    S({ nh: { r: [20, 74] }, fh: { r: [20, 74] }, hold: 60, move: 450 }),
    S({ nf: [212, 278, 8], nh: { r: [-12, 70] }, fh: { r: [48, 34] }, hold: 120, move: 450 }),
    S({ nh: { r: [20, 74] }, fh: { r: [20, 74] }, hold: 60, move: 450 }),
    S({ ff: [218, 278, 8], nh: { r: [46, 36] }, fh: { r: [-8, 70] }, hold: 120, move: 450 }),
  ] },
  'thiruvathira': { look: 'bun', key: 1, set: [['palms']], frames: [
    F({ lh: { r: [16, 42], a: -60 }, rh: { r: [-16, 42], a: -120 }, hold: 120, move: 600 }),
    F({ hip: [218, 207], lf: [172, 340], rf: [244, 340], torso: 4, head: 4, lh: { r: [-70, -22] }, rh: { r: [70, -34] }, leb: 1, reb: -1, hold: 120, move: 600 }),
    F({ hip: [212, 203], lf: [200, 340], rf: [224, 340], lh: { r: [16, 42], a: -60 }, rh: { r: [-16, 42], a: -120 }, hold: 120, move: 600 }),
    F({ hip: [182, 207], lf: [156, 340], rf: [228, 340], torso: -4, head: -4, lh: { r: [-70, -34] }, rh: { r: [70, -22] }, leb: 1, reb: -1, hold: 120, move: 600 }),
  ] },
  'walk': { look: 'hijab', key: 0, linear: true, set: [['palms']], opt: { shoes: '#E0637C' }, frames: [
    S({ hip: [190, 209], torso: 4, nf: [226, 338, -12], ff: [150, 331, 34], nh: { r: [-26, 68] }, fh: { r: [44, 48] }, hold: 0, move: 330 }),
    S({ hip: [190, 203], torso: 4, nf: [192, 340, 0], ff: [176, 312, 40], nh: { r: [8, 78] }, fh: { r: [14, 76] }, hold: 0, move: 330 }),
    S({ hip: [190, 209], torso: 4, nf: [150, 331, 34], ff: [226, 338, -12], nh: { r: [42, 50] }, fh: { r: [-22, 70] }, hold: 0, move: 330 }),
    S({ hip: [190, 203], torso: 4, nf: [176, 312, 40], ff: [192, 340, 0], nh: { r: [8, 78] }, fh: { r: [14, 76] }, hold: 0, move: 330 }),
  ] },
  'palm-stretch': { look: 'green', key: 2, set: [['window', 36], ['plant', 356]], frames: [
    F({ hold: 500, move: 800 }),
    F({ lh: { r: [-82, -12] }, rh: { r: [82, -12] }, hold: 0, move: 800 }),
    F({ lh: { r: [15, -86] }, rh: { r: [-15, -86] }, head: 0, hold: 1600, move: 800 }),
    F({ lh: { r: [-82, -12] }, rh: { r: [82, -12] }, hold: 0, move: 800 }),
  ], opt: { armsBehind: true } },
  'seated-cat-cow': { look: 'hijab', key: 0, set: [['window', 268], ['plant', 352]], props: [['chair', 126]], frames: [
    SIT({ curve: 9, torso: 4, head: -14, hold: 700, move: 1700 }),
    SIT({ curve: -13, torso: 12, head: 24, hold: 700, move: 1700 }),
  ] },
  'calf-stretch': { look: 'bun', key: 1, set: [['window', 52], ['wall', 306]], frames: [
    S({ hip: [186, 208], torso: 10, nf: [228, 340, 0], ff: [146, 340, 0], nh: [297, 150, -80], fh: [299, 144, -80] }),
    S({ hip: [204, 218], torso: 14, nf: [232, 340, 0], ff: [146, 340, 0], nh: [297, 150, -80], fh: [299, 144, -80], hold: 2200 }),
  ] },
  'hamstring-stretch': { look: 'short', key: 1, set: [['window', 268], ['plant', 356]], props: [['chair', 112]], frames: [
    SIT({ hip: [162, 254], nf: [274, 334, -35], ff: [206, 340, 0], nh: [212, 254, 25], fh: [206, 246, 25] }),
    SIT({ hip: [162, 254], torso: 26, head: -10, nf: [274, 334, -35], ff: [206, 340, 0], nh: [240, 276, 35], fh: [212, 248, 35], hold: 2200 }),
  ] },
  'neck-tilt': { look: 'short', key: 1, set: [['plant', 350]], props: [['chairFront', 200]], opt: { seated: true }, frames: [
    SITF({ hold: 400 }), SITF({ head: 19, hold: 1300 }), SITF({ hold: 400 }), SITF({ head: -19, hold: 1300 }),
  ] },
  'belly-breathing': { look: 'green', key: 1, set: [['window', 268], ['plant', 352]], props: [['chair', 126]], opt: { glowAt: 'belly' }, frames: [
    SIT({ nh: [188, 224, 150], fh: [182, 188, 160], belly: 0, glow: 0, hold: 300, move: 3600 }),
    SIT({ nh: [194, 222, 150], fh: [183, 187, 160], belly: 1, glow: 1, hold: 300, move: 4800 }),
  ] },
  'pelvic-floor': { look: 'bun', key: 1, set: [['window', 268], ['plant', 352]], props: [['chair', 126]], opt: { glowAt: 'pelvis' }, frames: [
    SIT({ glow: 0, hold: 2200, move: 900 }), SIT({ glow: 1, hold: 3000, move: 1300 }),
  ] },
  'heel-slide': { look: 'short', key: 1, floor: true, set: [['window', 250]], props: [['mat', 40, 330]], frames: [
    LIE({}), LIE({ nf: [336, 337, -60], hold: 500, move: 1600 }),
  ] },
  'bird-dog': { look: 'green', key: 1, floor: true, set: [['window', 36]], props: [['mat', 60, 260]], frames: [
    S({ hip: [170, 268], torso: 84, head: -14, nf: [104, 342, 172], ff: [110, 342, 172], nh: [251, 343, 5], fh: [258, 343, 5] }),
    S({ hip: [170, 266], torso: 84, head: -14, nf: [36, 262, 84], ff: [110, 342, 172], nh: [251, 343, 5], fh: [336, 248, 0], hold: 1400 }),
  ] },
  'seated-march': { look: 'green', key: 1, set: [['window', 268], ['plant', 352]], props: [['chair', 126]], frames: [
    SIT({ hold: 200, move: 700 }), SIT({ nf: [226, 304, 6], hold: 250, move: 700 }), SIT({ hold: 200, move: 700 }), SIT({ ff: [234, 304, 6], hold: 250, move: 700 }),
  ] },
  'knee-extension': { look: 'hijab', key: 1, set: [['window', 268]], props: [['chair', 126]], frames: [
    SIT({ nf: [222, 340, 0, 'f'], nh: [176, 262, 60], fh: [186, 262, 60] }),
    SIT({ nf: [300, 262, -92, 'f'], nh: [176, 262, 60], fh: [186, 262, 60], hold: 1100 }),
  ] },
  'ankle-pumps': { look: 'bun', key: 1, set: [['window', 268], ['plant', 352]], props: [['chair', 126]], frames: [
    SIT({ nf: [222, 338, -28], ff: [230, 338, -28], hold: 400, move: 700 }),
    SIT({ nf: [226, 328, 42], ff: [234, 328, 42], hold: 400, move: 700 }),
  ] },
  // ----- back care -----
  'shoulder-rolls': { look: 'bun', key: 1, set: [['window', 268], ['plant', 352]], props: [['chair', 126]], linear: true, frames: [
    SIT({ shrug: -2, roll: 5, hold: 100, move: 700 }), SIT({ shrug: 8, roll: 2, hold: 100, move: 700 }),
    SIT({ shrug: 4, roll: -7, hold: 100, move: 700 }), SIT({ shrug: -4, roll: -4, hold: 200, move: 700 }),
  ] },
  'shoulder-blades': { look: 'green', key: 1, set: [['window', 268], ['plant', 352]], props: [['chair', 126]], frames: [
    SIT({ nh: { r: [56, 34] }, fh: { r: [62, 32] }, curve: 0 }),
    SIT({ nh: { r: [17, 40], a: -8 }, fh: { r: [22, 38], a: -8 }, roll: -4, curve: 4, hold: 1500 }),
  ] },
  'wall-slide': { look: 'hijab', key: 1, set: [['window', 52], ['wall', 306]], frames: [
    S({ hip: [232, 203], nf: [229, 340, 0], ff: [237, 340, 0], nh: [296, 136, -85], fh: [299, 132, -85] }),
    S({ hip: [234, 203], nf: [229, 340, 0], ff: [237, 340, 0], nh: [294, 62, -80], fh: [297, 60, -80], head: -8, hold: 1200, move: 1500 }),
  ] },
  'pelvic-tilt': { look: 'short', key: 1, floor: true, set: [['window', 250]], props: [['mat', 40, 320]], opt: { glowAt: 'belly' }, frames: [
    LIE({ curve: 7, glow: 0, hold: 700 }), LIE({ hip: [205, 325], curve: -5, glow: 1, hold: 1800 }),
  ] },
  'knee-to-chest': { look: 'short', key: 1, floor: true, set: [['window', 250]], props: [['mat', 40, 320]], frames: [
    LIE({}), LIE({ nf: [234, 260, -92], nh: [178, 262, 40], fh: [184, 268, 40], hold: 2400, move: 1500 }),
  ] },
  // ----- Surya Namaskar: every pose lasts five seconds -----
  'chair-surya': { look: 'green', key: 1, set: [['sunrise']], props: [['chair', 126]], frames: [
    SIT({ nh: { r: [24, 36], a: -72 }, fh: { r: [27, 35], a: -72 } }),
    SIT({ torso: -3, head: 3, nh: { r: [-9, -85] }, fh: { r: [0, -86] } }),
    SIT({ torso: 52, head: -12, nh: { r: [14, 80] }, fh: { r: [20, 78] } }),
    SIT({ torso: 0, head: -6, nf: [212, 296, 6], nh: [214, 240, 60], fh: [218, 244, 60] }),
    SIT({ torso: 52, head: -12, nh: { r: [14, 80] }, fh: { r: [20, 78] } }),
    SIT({ torso: 0, head: -6, ff: [220, 296, 6], nh: [214, 240, 60], fh: [218, 244, 60] }),
    SIT({ torso: -3, head: 3, nh: { r: [-9, -85] }, fh: { r: [0, -86] } }),
    SIT({ nh: { r: [24, 36], a: -72 }, fh: { r: [27, 35], a: -72 } }),
  ].map(slow) },
  'surya-namaskar': { look: 'bun', key: 3, set: [['sunrise']], props: [['mat', 48, 300]], frames: (() => {
    const pray = S({ hip: [258, 203], nf: [255, 340, 0], ff: [263, 340, 0], nh: { r: [24, 36], a: -72 }, fh: { r: [27, 35], a: -72 } });
    const up = { ...pray, torso: -5, head: 4, nh: { r: [-13, -85] }, fh: { r: [-4, -86] } };
    const fold = { ...pray, hip: [246, 208], torso: 150, nh: { r: [6, 64], a: 75 }, fh: { r: [12, 62], a: 75 } };
    const h = { nh: [289, 342, 5], fh: [296, 342, 5] };
    const lunge = S({ ...h, hip: [200, 284], torso: 68, head: -48, nf: [90, 338, 168], ff: [262, 340, 0] });
    return [pray, up, fold, lunge,
      S({ ...h, hip: [213, 281], torso: 71, head: -8, nf: [84, 326, 75], ff: [90, 326, 75] }),
      S({ ...h, hip: [176, 280], torso: 122, head: -42, nf: [86, 334, 110], ff: [92, 334, 110], neb: 1, feb: 1 }),
      S({ ...h, hip: [216, 329], torso: 46, head: -18, curve: 6, nf: [82, 338, 172], ff: [88, 338, 172] }),
      S({ ...h, hip: [190, 208], torso: 143, nf: [134, 338, 14], ff: [140, 338, 14] }),
      { ...lunge, nf: [262, 340, 0], ff: [90, 338, 168] }, fold, up, pray];
  })().map(slow) },
};
