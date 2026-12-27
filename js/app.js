import { t, lang, setLang, locale } from './i18n.js';
import { state, save, wipe, dayKey } from './store.js';
import { CATS, CONDS, NOTES, EXERCISES, ROUTINES, TIPS, byId } from './data/exercises.js';
import { MOVES } from './data/moves.js';
import { still, stepArt, animate, heroArt } from './figure.js';
import { todaySession, routineSession, minutes, blockedBy, conds, guide, spoken } from './plan.js';
import { runPlayer } from './player.js';
import { unlock, findVoice, say, hush, speaking } from './sound.js';
import { icon } from './icons.js';

const app = document.getElementById('app');
const nav = document.getElementById('nav');
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const go = (h) => { location.hash = h; };
const filter = { cat: 'all', sit: false, noFloor: false };
const draft = { goal: null, active: null, place: null, conds: null, warn: null };
let player = null, anim = null, install = null, afterQuiz = null, result = null;
const scrolls = {};

const feelNow = () => (state.feel.day === dayKey() ? state.feel.v : 'okay');
const setSize = () => { document.documentElement.style.fontSize = { 1: '112.5%', 2: '125%', 3: '143.75%' }[state.size]; };
const art = (ex, ratio = 1) => still(ex.move, ex.bg, undefined, { ratio });
const WIDE = 400 / 270, shape = (ex) => (ex.pos === 'floor' && !ex.flow ? 1.5 : 1); // someone lying down needs a wide picture
const label = (r) => r[lang][0];

// ---------- pieces ----------
const top = (title, { back, gear } = {}) => `<header class="top">${back ? `<button class="icon-btn" data-a="back" aria-label="${t('back')}">${icon('back')}</button>` : ''}<h1 tabindex="-1">${title}</h1>
  <button class="lang" data-a="lang" lang="${lang === 'ml' ? 'en' : 'ml'}">${lang === 'ml' ? 'English' : 'മലയാളം'}</button>${gear ? `<a class="icon-btn" href="#/settings" aria-label="${t('settings')}">${icon('settings')}</a>` : ''}</header>`;
const row = (ex) => `<li><a class="row" href="#/ex/${ex.id}"><span class="thumb" style="background:${ex.bg}">${art(ex)}</span><span class="row-t"><b>${ex[lang].name}</b><small>${t(ex.pos)}, ${t('l' + ex.level).toLowerCase()}</small>${blockedBy(ex) ? `<small class="warn">${t('notForYou')}</small>` : ''}</span></a></li>`;
const pick = (name, value, text, on, type = 'radio') => `<label class="pick"><input type="${type}" name="${name}" value="${value}" ${on ? 'checked' : ''}><span>${text}</span><i>${icon('tick')}</i></label>`;

// ---------- screens ----------
const pages = {
  welcome() {
    return `<section class="welcome"><div class="hero">${heroArt(MOVES)}</div><div class="pad"><h1 tabindex="-1">${t('app')}</h1><p class="lead">${t('tagline')}</p>
      <fieldset class="langs"><legend><span lang="ml">ഭാഷ തിരഞ്ഞെടുക്കുക</span><br><span lang="en">Choose your language</span></legend>${['ml', 'en'].map((l) => `<label class="pick" lang="${l}"><input type="radio" name="wlang" value="${l}" ${lang === l ? 'checked' : ''}><span>${l === 'ml' ? 'മലയാളം' : 'English'}</span><i>${icon('tick')}</i></label>`).join('')}</fieldset>
      <button class="btn" data-a="begin">${t('begin')}</button><button class="btn text" data-a="look">${t('look')}</button></div></section>`;
  },
  quiz(n) {
    n = +n || 1;
    const d = draft;
    const opts = {
      1: () => ['strong', 'steady', 'loose', 'back', 'heart', 'core'].map((g) => pick('goal', g, t('g_' + g), d.goal === g)).join(''),
      2: () => [1, 2, 3].map((a) => pick('active', a, t('a' + a), d.active === a)).join(''),
      3: () => ['sit', 'stand', 'floor'].map((p) => pick('place', p, t('p_' + p), d.place === p)).join(''),
      4: () => Object.entries(CONDS).map(([k, c]) => pick('conds', k, c[lang], d.conds?.includes(k), 'checkbox')).join('') + pick('conds', 'none', t('none'), d.conds?.length === 0, 'checkbox'),
      5: () => `<ul class="plain">${[1, 2, 3, 4, 5, 6].map((i) => `<li>${t('w' + i)}</li>`).join('')}</ul>` + pick('warn', 'no', t('no'), d.warn === false) + pick('warn', 'yes', t('yes'), d.warn === true),
    };
    const ready = [d.goal, d.active, d.place, d.conds, d.warn][n - 1] !== null;
    return `${top(t('ofQ', { a: n, b: 5 }), { back: true })}<form class="pad quiz" data-n="${n}"><div class="q-bar" aria-hidden="true"><b style="transform:scaleX(${n / 5})"></b></div>
      <fieldset><legend>${t('q' + n)}</legend>${n === 4 ? `<p class="note">${t('q4n')}</p>` : ''}${opts[n]()}</fieldset>
      <div class="dock"><button class="btn" type="submit" ${ready ? '' : 'disabled'}>${t(n === 5 ? 'showPlan' : 'cont')}</button></div></form>`;
  },
  doctor() {
    return `${top(t('safety'), { back: true })}<section class="pad doctor"><h2>${t('docT')}</h2><p>${t('docB')}</p>${conds().includes('swell') ? `<section class="alert"><h2>${t('swellT')}</h2><p>${t('swellB')}</p><p>${t('swellNow')}</p></section>` : ''}<p>${t('stopIf')}</p><p>${t('backNow')}</p><a class="btn" href="#/exercises">${t('docLook')}</a><button class="btn quiet" data-a="doc-ok">${t('docOk')}</button></section>`;
  },
  today() {
    const h = new Date().getHours(), f = feelNow(), s = todaySession(f), cover = byId[s.cover];
    const doneToday = state.log.some((l) => l.d === dayKey());
    const tip = TIPS[Math.floor(Date.now() / 864e5) % TIPS.length][lang];
    return `${top(t(h < 12 ? 'morning' : h < 16 ? 'afternoon' : 'evening'), { gear: true })}<div class="pad">
      ${doneToday ? `<p class="done-note">${icon('tick')}${t('doneToday')}</p>` : ''}
      <fieldset class="feel"><legend>${t('howFeel')}</legend><div>${['tired', 'okay', 'good'].map((k) => `<label><input type="radio" name="feel" value="${k}" ${k === f ? 'checked' : ''}><span>${t(k)}</span></label>`).join('')}</div></fieldset>
      <section class="session" style="--bg:${cover.bg}"><div class="s-art">${art(cover, WIDE)}</div><div class="s-body"><h2>${t('yourSession')}</h2><p>${t('mins', { n: minutes(s.ids) })}, ${t('nEx', { n: s.ids.length })}</p>
      ${state.profile ? `<button class="btn big" data-a="play" data-id="today">${icon('play')}<span>${t('start')}</span></button>` : `<p>${t('quizCard')}</p><a class="btn big" href="#/quiz/1">${t('begin')}</a>`}</div></section>
      <ul class="rows">${s.ids.map((id) => row(byId[id])).join('')}</ul>
      <section class="tip"><h2>${t('tip')}</h2><p>${tip}</p></section></div>`;
  },
  exercises() {
    const list = EXERCISES.filter((e) => (filter.cat === 'all' || e.cat === filter.cat) && (!filter.sit || e.pos === 'sit') && (!filter.noFloor || e.pos !== 'floor'));
    return `${top(t('exercises'), { gear: true })}<div class="pad">
      <div class="chips" role="group">${['all', ...Object.keys(CATS)].map((c) => `<button data-a="cat" data-id="${c}" aria-pressed="${filter.cat === c}">${c === 'all' ? t('all') : CATS[c][lang]}</button>`).join('')}</div>
      <div class="toggles"><label><input type="checkbox" name="sit" ${filter.sit ? 'checked' : ''}><span>${t('sitting')}</span></label><label><input type="checkbox" name="noFloor" ${filter.noFloor ? 'checked' : ''}><span>${t('noFloor')}</span></label></div>
      ${list.length ? `<ul class="rows">${list.map(row).join('')}</ul>` : `<p class="empty">${t('noneMatch')}</p>`}</div>`;
  },
  ex(id) {
    const e = byId[id];
    if (!e) return pages.exercises();
    const x = e[lang], bad = blockedBy(e), mine = conds().filter((c) => e.care[c]);
    const others = Object.keys(e.care).concat(Object.keys(e.avoid)).filter((c) => !conds().includes(c) && (c !== 'swell' || e.cat === 'back'));
    return `${top(x.name, { back: true })}<article class="detail"><div class="stage"><svg style="background:${e.bg};aspect-ratio:${shape(e)}" role="img" aria-label="${esc(x.name)}"></svg><div class="stage-bar"><p class="doing" aria-hidden="true"></p><button class="stage-btn" data-a="anim"></button></div></div>
      <div class="pad">${e.move.feel ? `<p class="feel-it"><i></i>${t('feelIt', { x: [...new Set(e.move.feel.map(([r]) => t('f_' + r)))].join(', ') })}</p>` : ''}<p class="lead">${x.why}</p>
      <p class="facts"><span>${t(e.pos)}</span><span>${t('l' + e.level)}</span>${e.need ? `<span>${t(e.need)}</span>` : ''}${e.sides ? `<span>${t('bothSides')}</span>` : ''}</p>
      ${findVoice() ? `<button class="btn quiet listen" data-a="listen" data-id="${id}">${icon('sound')}<span>${t('listen')}</span></button>` : ''}
      ${bad ? `<section class="alert"><h2>${t('notForYou')}</h2><p>${NOTES[e.avoid[bad]][lang]}</p></section>` : ''}
      ${mine.length ? `<section class="alert soft"><h2>${t('forYou')}</h2>${mine.map((c) => `<p><b>${CONDS[c][lang]}:</b> ${NOTES[e.care[c]][lang]}</p>`).join('')}</section>` : ''}
      ${e.flow ? `<h2>${t('poses', { n: x.steps.length })}</h2><ol class="steps">${x.steps.map(([n, s], i) => `<li><span class="s-pic">${stepArt(e.move, e.bg, i, shape(e))}</span><div><b>${n}</b>${s}</div></li>`).join('')}</ol>` : `<h2>${t('steps')}</h2><ol class="steps">${x.steps.map((s, i) => `<li><span class="s-pic">${stepArt(e.move, e.bg, i, shape(e))}</span><div>${s}</div></li>`).join('')}</ol>`}
      <h2>${t('watch')}</h2><p id="watch">${x.watch}</p><h2>${t('easier')}</h2><p>${x.easier}</p><h2>${t('harder')}</h2><p>${x.harder}</p>
      <h2>${t('safety')}</h2>${others.map((c) => `<p><b>${CONDS[c][lang]}:</b> ${NOTES[e.avoid[c] || e.care[c]][lang]}</p>`).join('')}<p>${t('stopIf')}</p></div>
      ${bad ? '' : `<div class="dock"><button class="btn" data-a="play" data-id="ex:${id}">${icon('play')}<span>${t('tryIt')}</span></button></div>`}</article>`;
  },
  routines() {
    return `${top(t('routines'), { gear: true })}<div class="pad covers">${ROUTINES.map((r) => { const s = routineSession(r.id), c = byId[r.cover]; return `<a class="cover" href="#/routine/${r.id}" style="--bg:${c.bg}"><span class="c-art">${art(c, WIDE)}</span><span class="c-body"><b>${label(r)}</b><small>${t('mins', { n: minutes(s.ids) })}, ${t('nEx', { n: s.warm.length + s.main.length + s.cool.length })}</small></span></a>`; }).join('')}</div>`;
  },
  routine(id) {
    const s = routineSession(id);
    if (!s) return pages.routines();
    const r = s.routine, part = (h, l) => `<h2>${h}</h2><ul class="rows">${l.map((x) => row(byId[x])).join('')}</ul>`;
    const link = /^(localhost|127\.)/.test(location.hostname) ? '' : '\n' + location.href.split('#')[0] + '#/routine/' + id;
    const msg = `${t('shareText')}\n\n*${label(r)}* (${t('mins', { n: minutes(s.ids) })})\n${[...s.warm, ...s.main, ...s.cool].map((x) => '• ' + byId[x][lang].name).join('\n')}${link}`;
    return `${top(label(r), { back: true })}<div class="pad"><p class="lead">${r[lang][1]}</p><p class="facts"><span>${t('mins', { n: minutes(s.ids) })}</span></p>
      ${r.note ? `<p class="alert soft">${t(r.note)}</p>` : ''}${s.main.length ? '' : `<section class="alert"><h2>${t('notForYou')}</h2><p>${NOTES[byId[r.main[0]].avoid[blockedBy(byId[r.main[0]])]][lang]}</p></section>${r.instead ? `<a class="btn" href="#/routine/${r.instead}">${t('tryInstead', { x: label(ROUTINES.find((o) => o.id === r.instead)) })}</a>` : ''}`}
      ${s.main.length && s.out.length ? `<p class="alert soft">${t('left1', { x: s.out.map((x) => byId[x][lang].name).join(', ') })}</p>` : ''}
      ${r.care ? `<section class="alert"><h2>${t('backDocT')}</h2><ul>${[1, 2, 3, 4].map((n) => `<li>${t('backDoc' + n)}</li>`).join('')}</ul><p><b>${t('backNow')}</b></p></section><h2>${t('backHowT')}</h2><ul class="dots">${[1, 2, 3].map((n) => `<li>${t('backHow' + n)}</li>`).join('')}</ul>` : ''}
      ${s.main.length ? part(t('warmup'), s.warm) + part(r.rounds > 1 ? t('mainSet', { n: r.rounds }) : t('mainOne'), s.main) + part(t('cooldown'), s.cool) : ''}
      ${s.main.length ? `<a class="btn quiet" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${t('share')}</a></div>
      <div class="dock"><button class="btn" data-a="play" data-id="${id}">${icon('play')}<span>${t('startSession')}</span></button></div>` : '</div>'}`;
  },
  progress() {
    const now = new Date(), mon = new Date(now);
    mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    const days = [...Array(7)].map((_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; });
    const has = new Set(state.log.map((l) => l.d));
    const week = state.log.filter((l) => l.d >= dayKey(days[0]) && l.d <= dayKey(days[6]));
    const wd = new Set(week.map((l) => l.d)).size, wm = week.reduce((a, l) => a + l.m, 0);
    const first = new Date(now.getFullYear(), now.getMonth(), 1), len = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const fmt = (d, o) => new Intl.DateTimeFormat(locale(), o).format(d);
    const month = [...Array(len)].map((_, i) => new Date(now.getFullYear(), now.getMonth(), i + 1));
    const cell = (d, txt) => { const k = dayKey(d), on = has.has(k); return `<span class="day ${on ? 'on' : ''} ${k === dayKey() ? 'now' : ''}">${txt}${on ? `<span class="sr">${t('exercised')}</span>` : ''}</span>`; };
    const name = (l) => (l.id === 'today' ? t('yourSession') : l.id.startsWith('ex:') ? byId[l.id.slice(3)]?.[lang].name : ROUTINES.find((r) => r.id === l.id)?.[lang][0]) || '';
    return `${top(t('progress'), { gear: true })}<div class="pad"><section class="week"><h2>${t('thisWeek')}</h2><p class="big-line">${wd ? t('weekLine', { d: wd, m: wm }) : t('weekNone')}</p>
      <div class="days">${days.map((d) => `<div><small>${fmt(d, { weekday: lang === 'ml' ? 'narrow' : 'short' })}</small>${cell(d, d.getDate())}</div>`).join('')}</div></section>
      <section><h2>${fmt(now, { month: 'long', year: 'numeric' })}</h2><p>${t('monthT', { n: month.filter((d) => has.has(dayKey(d))).length })}</p><div class="month" style="--s:${((first.getDay() + 6) % 7) + 1}">${month.map((d) => cell(d, d.getDate())).join('')}</div></section>
      <section><h2>${t('recent')}</h2>${state.log.length ? `<ul class="log">${state.log.slice(-8).reverse().map((l) => `<li><span>${name(l)}<small>${fmt(new Date(l.d + 'T12:00'), { day: 'numeric', month: 'long' })}</small></span><b>${t('mins', { n: l.m })}</b></li>`).join('')}</ul>` : `<p>${t('noLog')}</p><a class="btn" href="#/today">${t('goToday')}</a>`}</section></div>`;
  },
  settings() {
    const ios = 'standalone' in navigator && !navigator.standalone;
    const seg = (name, list, cur) => `<div class="seg">${list.map(([v, x]) => `<label><input type="radio" name="${name}" value="${v}" ${String(cur) === String(v) ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div>`;
    return `${top(t('settings'), { back: true })}<div class="pad settings"><fieldset><legend>${t('language')}</legend>${seg('lang', [['ml', '<span lang="ml">മലയാളം</span>'], ['en', '<span lang="en">English</span>']], lang)}</fieldset>
      <fieldset><legend>${t('textSize')}</legend>${seg('size', [1, 2, 3].map((n) => [n, t('sz' + n)]), state.size)}</fieldset>
      <fieldset><legend>${t('voice')}</legend>${findVoice() ? seg('voice', ['full', 'name', 'off'].map((v) => [v, t('v_' + v)]), state.voice) : ''}<p class="note">${findVoice() ? t('vn_' + state.voice) : t(lang === 'ml' ? 'voiceNo' : 'voiceNoEn')}</p></fieldset>
      ${install ? `<button class="btn" data-a="install">${t('install')}</button>` : ios ? `<section><h2>${t('install')}</h2><p>${t('installIos')}</p></section>` : ''}
      <button class="btn quiet" data-a="redo">${t('redo')}</button><button class="btn quiet danger" data-a="erase">${t('erase')}</button><p class="note">${t('about')}</p>
      <dialog class="sheet" id="erase" aria-labelledby="eq"><h2 id="eq">${t('eraseQ')}</h2><p>${t('eraseN')}</p><button class="btn" data-a="erase-no">${t('cancel')}</button><button class="btn quiet danger" data-a="erase-yes">${t('eraseY')}</button></dialog></div>`;
  },
  done() {
    if (!result) return pages.today();
    return `<section class="finish"><div class="hero">${heroArt(MOVES)}</div><div class="pad"><h1 tabindex="-1">${t('wellDone')}</h1><p class="lead">${t('didMin', { n: result.m })}</p>
      <fieldset><legend>${t('howWas')}</legend>${['easy', 'right', 'hard'].map((k) => pick('was', k, t(k), result.was === k)).join('')}</fieldset><p class="note" role="status" id="adj">${result.was ? t({ easy: 'adjEasy', right: 'adjRight', hard: 'adjHard' }[result.was]) : ''}</p>
      <a class="btn" href="#/progress">${t('finish')}</a></div></section>`;
  },
};

// ---------- routing ----------
const TABS = ['today', 'exercises', 'routines', 'progress'];
function render(keep) {
  let [page, arg] = location.hash.replace(/^#\/?/, '').split('/');
  arg = arg && decodeURIComponent(arg);
  if (!state.lang && page !== 'welcome') page = 'welcome';
  if (!page) page = 'today';
  player?.destroy(); player = null; hush(); anim?.pause(); anim = null;
  const tab = { ex: 'exercises', routine: 'routines', settings: '' }[page] ?? page;
  const bare = ['welcome', 'quiz', 'play', 'done', 'doctor'].includes(page);
  nav.hidden = bare;
  document.body.dataset.page = page;
  nav.innerHTML = TABS.map((k) => `<a href="#/${k}" ${k === tab ? 'aria-current="page"' : ''}>${icon(k)}<span>${t(k)}</span></a>`).join('');
  const y = scrollY;
  if (page === 'play') {
    if (!state.profile || (state.profile.warn && !state.profile.docOk)) return go(state.profile ? '#/doctor' : '#/quiz/1');
    const s = arg === 'today' ? todaySession(feelNow()) : arg.startsWith('ex:') ? byId[arg.slice(3)] && { ids: [arg.slice(3)] } : routineSession(arg);
    if (s?.main?.length === 0) return location.replace('#/routine/' + arg);
    if (!s) return go('#/today');
    player = runPlayer(app, s.ids, ({ secs, silent }) => {
      const m = Math.round(secs / 60) || (secs >= 20 ? 1 : 0);
      if (m) save({ log: [...state.log, { d: dayKey(), m, id: arg }] });
      if (silent) return;
      player = null;
      if (!m) return location.replace('#/today');
      result = { m, was: null };
      location.replace('#/done');
    });
    document.title = `${t('yourSession')}, ${t('app')}`;
    scrollTo(0, 0);
    return;
  }
  app.innerHTML = (pages[page] || pages.today)(arg);
  document.title = page === 'today' || page === 'welcome' ? `${t('app')}: ${t('tagline')}` : `${app.querySelector('h1')?.textContent}, ${t('app')}`;
  if (page === 'ex' && byId[arg]) {
    const e = byId[arg];
    anim = animate(app.querySelector('.stage svg'), e.move, e.bg, { speed: e.flow ? 1.6 : 1, ratio: shape(e), onPhase: (w, n) => { app.querySelector('.doing').innerHTML = w ? `${t('m_' + w)}${n ? ` <b>${n}</b>` : ''}` : ''; } });
    if (!e.move.frames.some((f) => f.go)) app.querySelector('.stage-bar').classList.add('bare');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) anim.play();
    stageBtn();
  }
  if (keep) scrollTo(0, y);
  else { scrollTo(0, scrolls[location.hash] && TABS.includes(page) ? scrolls[location.hash] : 0); app.querySelector('h1')?.focus({ preventScroll: true }); }
  app.querySelector('.chips [aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
}
function stageBtn() {
  const b = app.querySelector('.stage-btn');
  if (b) b.innerHTML = `${icon(anim.playing ? 'pause' : 'play')}<span>${t(anim.playing ? 'pause' : 'play')}</span>`;
}
let current = location.hash;
addEventListener('scroll', () => { scrolls[current] = scrollY; }, { passive: true });
addEventListener('hashchange', () => { current = location.hash; render(); });

// ---------- actions ----------
const switchLang = (l) => { setLang(l); save({ lang: l }); render(true); };
const acts = {
  back: () => (history.length > 1 ? history.back() : go('#/today')),
  lang: () => switchLang(lang === 'ml' ? 'en' : 'ml'),
  begin: () => { save({ lang }); go('#/quiz/1'); },
  look: () => { save({ lang }); go('#/exercises'); },
  cat: (id) => { filter.cat = id; render(true); app.querySelector(`[data-a=cat][data-id=${id}]`)?.focus({ preventScroll: true }); },
  play: (id) => {
    unlock();
    if (!state.profile) { afterQuiz = id; return go('#/quiz/1'); }
    go(state.profile.warn && !state.profile.docOk ? '#/doctor' : '#/play/' + id);
  },
  listen: (id) => {
    if (speaking()) return hush();
    const e = byId[id], b = app.querySelector('.listen'), li = app.querySelectorAll('.steps li'), bad = blockedBy(e);
    const lines = [...(bad ? [{ kind: 'bad', head: t('notForYou'), text: NOTES[e.avoid[bad]][lang] }] : []), ...(e.flow ? e[lang].steps.map(([name, s], n) => ({ kind: 'step', n, text: `${name}. ${s}` })) : []), ...guide(e), { kind: 'stop', text: t('stopIf') }];
    const face = (on) => { b.innerHTML = `${icon(on ? 'pause' : 'sound')}<span>${t(on ? 'listenOff' : 'listen')}</span>`; };
    const mark = (el) => { app.querySelector('.said')?.classList.remove('said'); el?.classList.add('said'); };
    face(say(lines.map(spoken), {
      force: true,
      onLine: (k) => { const l = lines[k]; mark(l.kind === 'step' ? li[l.n] : l.kind === 'watch' ? app.querySelector('#watch') : null); },
      onDone: () => { if (b.isConnected) { face(false); mark(null); } },
    }));
  },
  anim: () => { anim.playing ? anim.pause() : anim.play(); stageBtn(); },
  'doc-ok': () => { save({ profile: { ...state.profile, docOk: true } }); location.replace('#/today'); },
  redo: () => { if (state.profile) Object.assign(draft, state.profile, { warn: null }); go('#/quiz/1'); },
  erase: () => document.getElementById('erase').showModal(),
  'erase-no': () => document.getElementById('erase').close(),
  'erase-yes': () => { const l = lang; wipe(); setLang(l); setSize(); Object.assign(draft, { goal: null, active: null, place: null, conds: null, warn: null }); go('#/welcome'); },
  install: async () => { install.prompt(); await install.userChoice; install = null; render(true); },
};
app.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) acts[b.dataset.a](b.dataset.id); });
app.addEventListener('change', (e) => {
  const { name, value, checked } = e.target;
  if (name === 'wlang') { setLang(value); render(true); app.querySelector(`[value=${value}]`).focus({ preventScroll: true }); }
  if (name === 'lang') switchLang(value);
  if (name === 'size') { save({ size: +value }); setSize(); }
  if (name === 'voice') { save({ voice: value }); render(true); app.querySelector(`[name=voice][value=${value}]`).focus({ preventScroll: true }); }
  if (name === 'feel') { save({ feel: { day: dayKey(), v: value } }); render(true); app.querySelector(`[name=feel][value=${value}]`).focus({ preventScroll: true }); }
  if (name === 'sit' || name === 'noFloor') { filter[name] = checked; render(true); app.querySelector(`[name=${name}]`).focus({ preventScroll: true }); }
  if (name === 'was') {
    const step = { easy: 1, right: 0, hard: -1 }, old = result.base ?? (result.base = state.pace);
    result.was = value;
    save({ pace: Math.max(-1, Math.min(2, old + step[value])) });
    document.getElementById('adj').textContent = t({ easy: 'adjEasy', right: 'adjRight', hard: 'adjHard' }[value]);
  }
  const f = e.target.closest('.quiz');
  if (!f) return;
  if (name === 'goal' || name === 'place') draft[name] = value;
  if (name === 'active') draft.active = +value;
  if (name === 'warn') draft.warn = value === 'yes';
  if (name === 'conds') {
    const boxes = [...f.querySelectorAll('[name=conds]')], none = boxes.find((b) => b.value === 'none');
    if (value === 'none' && checked) boxes.forEach((b) => { b.checked = b === none; });
    else if (checked) none.checked = false;
    const on = boxes.filter((b) => b.checked && b !== none).map((b) => b.value);
    draft.conds = on.length || none.checked ? on : null;
  }
  f.querySelector('[type=submit]').disabled = [draft.goal, draft.active, draft.place, draft.conds, draft.warn][f.dataset.n - 1] === null;
});
app.addEventListener('submit', (e) => {
  e.preventDefault();
  const n = +e.target.dataset.n;
  if (n < 5) return go('#/quiz/' + (n + 1));
  const miss = [draft.goal, draft.active, draft.place, draft.conds, draft.warn].findIndex((v) => v === null);
  if (miss >= 0) return go('#/quiz/' + (miss + 1));
  const { goal, active, place, conds: c } = draft, warn = draft.warn || c.includes('swell');
  save({ profile: { goal, active, place, conds: c, warn }, pace: 0 });
  const next = afterQuiz; afterQuiz = null;
  go(warn ? '#/doctor' : next && next !== 'today' ? (next.startsWith('ex:') ? '#/ex/' + next.slice(3) : '#/routine/' + next) : '#/today');
});
document.addEventListener('visibilitychange', () => { if (document.hidden && !player) hush(); });
// Phones load their voices a moment after the page, so redraw what depends on them.
let hadVoice = !!findVoice();
window.speechSynthesis?.addEventListener?.('voiceschanged', () => {
  if (!!findVoice() === hadVoice) return;
  hadVoice = !hadVoice;
  if (['ex', 'settings', 'today', 'routines', 'routine'].includes(document.body.dataset.page)) render(true);
});
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install = e; });

setLang(state.lang || (navigator.languages?.some((l) => l.startsWith('ml')) ? 'ml' : 'en'));
setSize();
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
