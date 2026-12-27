import { EXERCISES, byId, ROUTINES } from './data/exercises.js';
import { state } from './store.js';

const GOALS = { strong: ['strength'], steady: ['balance', 'strength'], loose: ['stretch', 'yoga', 'chair'], back: ['back'], heart: ['cardio'], core: ['core', 'strength'] };
export const conds = () => state.profile?.conds || [];
export const blockedBy = (ex) => conds().find((c) => ex.avoid[c]);
const REST = 12, SWITCH = 6, READY = 8;
const workSecs = () => 30 + (state.profile && state.profile.active > 1 ? 10 : 0) + state.pace * 10;

// Seeded shuffle, so today's session stays the same all day and changes tomorrow.
function shuffle(list, seed) {
  const a = list.slice();
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function todaySession(feel = 'okay', date = new Date()) {
  const p = state.profile || { goal: 'strong', active: 1, place: 'stand', conds: [] };
  const seed = date.getFullYear() * 372 + date.getMonth() * 31 + date.getDate();
  // Lying flat can cause breathlessness when there is swelling, so keep it out.
  const swell = p.conds.includes('swell');
  const maxLevel = feel === 'tired' || swell ? 1 : p.active;
  const place = (feel === 'tired' || swell) && p.place === 'floor' ? 'stand' : p.place;
  const ok = (e) => !e.flow && !blockedBy(e) && e.level <= maxLevel && (e.pos === 'sit' || (e.pos === 'stand' && place !== 'sit') || (e.pos === 'floor' && place === 'floor'));
  const warm = [place === 'sit' || swell ? 'seated-march' : feel === 'tired' ? 'belly-breathing' : 'march'];
  const cool = [place === 'sit' ? 'hamstring-stretch' : 'calf-stretch', ...(feel === 'tired' ? [] : ['belly-breathing'])];
  const used = new Set([...warm, ...cool]);
  const pool = shuffle(EXERCISES.filter((e) => ok(e) && !used.has(e.id)), seed);
  const total = { tired: 3, okay: 5, good: 7 }[feel];
  const cats = GOALS[p.goal];
  const mine = pool.filter((e) => cats.includes(e.cat)).slice(0, Math.ceil(total * 0.6));
  const rest = pool.filter((e) => !mine.includes(e));
  const main = [...mine, ...rest].slice(0, total);
  const order = { stand: 0, sit: 1, floor: 2 };
  main.sort((a, b) => order[a.pos] - order[b.pos]);
  return { id: 'today', cover: mine[0]?.id || main[0].id, ids: [...warm, ...main.map((e) => e.id), ...cool] };
}

export function routineSession(id) {
  const r = ROUTINES.find((x) => x.id === id);
  if (!r) return null;
  const fit = (l) => l.filter((x) => !blockedBy(byId[x]));
  const main = fit(r.main);
  return { id, routine: r, cover: r.cover, warm: fit(r.warm), main, cool: fit(r.cool), out: [...r.warm, ...r.main, ...r.cool].filter((x) => blockedBy(byId[x])), ids: [...fit(r.warm), ...Array(r.rounds).fill(main).flat(), ...fit(r.cool)] };
}

export function timeline(ids) {
  const w = workSecs(), out = [];
  ids.forEach((id, i) => {
    const ex = byId[id];
    out.push({ type: i ? 'rest' : 'ready', secs: i ? REST : READY, ex, n: i });
    if (ex.sides) {
      const half = ex.secs ?? Math.max(20, Math.round((w * 0.7) / 5) * 5);
      out.push({ type: 'work', secs: half, ex, n: i, side: 1 }, { type: 'switch', secs: SWITCH, ex, n: i }, { type: 'work', secs: half, ex, n: i, side: 2 });
    } else out.push({ type: 'work', secs: ex.secs ?? w, ex, n: i });
  });
  return out;
}
export const minutes = (ids) => Math.max(1, Math.round(timeline(ids).reduce((a, s) => a + s.secs, 0) / 60));
