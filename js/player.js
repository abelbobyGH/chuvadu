import { t, lang } from './i18n.js';
import { animate, stepArt, frameAt, cycle } from './figure.js';
import { timeline, guide, spoken, LEAD } from './plan.js';
import { chime, say, speak, hush, holdVoice, speaking, readsSteps, unlock } from './sound.js';
import { icon } from './icons.js';

// The second side is drawn mirrored, so left and right change places in the text.
const SWAP = { right: 'left', left: 'right', 'വലത്തെ': 'ഇടത്തെ', 'ഇടത്തെ': 'വലത്തെ' };
const mirror = (s) => s.replace(/right|left|വലത്തെ|ഇടത്തെ/g, (w) => SWAP[w]);

// Exercises with a steady beat get a short tip now and then, since stopping for every
// word would break the rhythm. Numbers are the exercise's own steps.
const TIPS = { walk: [1, 2, 3], march: [1, 2, 3], 'seated-march': [1, 2, 3], 'heel-to-toe': [0, 1, 2], thiruvathira: ['s_clap', 's_small'], 'shoulder-rolls': ['s_roll', 3] };
const TIP_EVERY = 10, SETTLE = 0.6; // seconds between tips, and before the first words

// Runs one session. Time is measured from the clock, so a slow phone never
// stretches an exercise. onEnd receives the seconds spent and whether it finished.
export function runPlayer(root, ids, onEnd) {
  const steps = timeline(ids), count = ids.length;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = -1, left = 0, paused = false, last = performance.now(), spent = 0, anim, lock, over = false, beeped = 0, held = false;
  // Talking her through: '' silent, 'soon' after the chime, 'on' with every movement, 'tips' now and then.
  let coach = '', now = [], since = 0, tip = 0, tipAt = 0;

  root.innerHTML = `<section class="player">
    <header><button class="icon-btn" data-p="close" aria-label="${t('close')}">${icon('close')}</button><p class="p-count"></p><span class="icon-btn" aria-hidden="true"></span></header>
    <div class="p-bar" aria-hidden="true">${ids.map(() => '<i><b></b></i>').join('')}</div>
    <div class="p-stage"><div class="p-art"></div><div class="p-step" hidden></div><p class="doing" aria-hidden="true"></p></div>
    <div class="p-info"><p class="p-state" aria-live="polite"></p><h1 tabindex="-1"></h1><p class="p-cue"></p></div>
    <p class="p-time" role="timer"><span></span></p>
    <div class="p-ctl"><button class="round" data-p="prev" aria-label="${t('prev')}">${icon('prev')}</button><button class="btn big" data-p="toggle"></button><button class="round" data-p="next" aria-label="${t('skip')}">${icon('next')}</button></div>
    <dialog class="sheet" aria-labelledby="sq"><h2 id="sq">${t('stopQ')}</h2><p>${t('stopNote')}</p><button class="btn" data-p="keep">${t('keep')}</button><button class="btn quiet" data-p="stop">${t('stop')}</button></dialog>
  </section>`;
  const $ = (s) => root.querySelector(s);
  const dlg = $('dialog'), svgBox = $('.p-art'), stepBox = $('.p-step'), doing = $('.doing'), time = $('.p-time span'), bars = root.querySelectorAll('.p-bar i');

  const wake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not allowed right now */ } };
  const button = () => { $('[data-p=toggle]').innerHTML = `${icon(paused ? 'play' : 'pause')}<span>${t(paused ? 'play' : 'pause')}</span>`; };

  // Say the movement as it starts, then count the hold down: "Hold, two, one".
  function onPhase(w, n) {
    const fresh = w !== now[0];
    now = [w, n];
    doing.innerHTML = w ? `${t('m_' + w)}${n ? ` <b>${n}</b>` : ''}` : '';
    if (coach === 'on' && repDone(steps[i])) return; // tick() moves on, so start no new words
    if (coach === 'on' && w) { since = performance.now(); speak(t(fresh || !n ? 'm_' + w : 'c_' + n)); }
  }
  // The picture stays with the voice, but never for long if the phone's voice gets stuck.
  const wait = () => coach === 'on' && speaking() && performance.now() - since < 5000;
  // With reduced motion the picture is still, except for changing poses as she is guided.
  const moves = () => !calm || (!!coach && !TIPS[steps[i].ex.id]);
  function startCoach(s) {
    coach = s.type !== 'work' || s.ex.flow || !readsSteps() ? '' : 'soon';
    if (!coach) return;
    tip = 0; tipAt = SETTLE;
    if (TIPS[s.ex.id]) return;
    anim.restart(); // begin with the first movement, so voice and picture agree
    if (!calm) svgBox.animate([{ opacity: 0.35 }, { opacity: 1 }], 350);
  }
  function talk(s) {
    const gone = s.secs - left, tips = TIPS[s.ex.id];
    if (coach === 'soon' && gone >= SETTLE) { coach = tips ? 'tips' : 'on'; if (!tips) { const [w, n] = now; now = []; onPhase(w, n); } }
    if (coach === 'tips' && gone >= tipAt && left > 4 && !speaking()) {
      const x = tips[tip++ % tips.length];
      speak(typeof x === 'number' ? s.ex[lang].steps[x] : t(x));
      tipAt = gone + TIP_EVERY;
    }
  }
  // Guided exercises end with a finished repetition, never with a leg in the air.
  let reps = 0, ended = false;
  function repDone(s) {
    const c = cycle(s.ex.move), r = Math.floor(anim.at / c);
    if (left < -15 || (r > reps && left < c * 0.0006)) ended = true;
    reps = r;
    return ended;
  }

  // In a flow such as Surya Namaskar the picture and the text follow the timer.
  const elapsed = () => { const s = steps[i]; return s.type === 'work' ? Math.min(s.secs * 1000 - 1, Math.max(0, (s.secs - left) * 1000 + (paused || held ? 0 : performance.now() - last))) : 0; };
  let pose = -1;
  function flowCue(s) {
    const f = s.type === 'work' ? frameAt(s.ex.move, elapsed()) : 0;
    if (f === pose || (f === 0 && pose > 0 && left < 1)) return; // the last move leads out, not into pose 1
    pose = f;
    const [name, raw] = s.ex[lang].steps[f], text = s.side === 2 ? mirror(raw) : raw;
    $('.p-cue').innerHTML = `<b>${f + 1}. ${name}</b> ${text}`;
    if (calm) anim.snap(f);
    // Read each pose in full the first time round, then only its name.
    const first = holdEnd(s.ex.move) < cycle(s.ex.move);
    if (s.type === 'work') say(readsSteps() && first ? [name, text] : [name]);
  }
  // When the current pose stops being held, in ms from the start of the flow.
  function holdEnd(m) {
    const now = (steps[i].secs - left) * 1000, c = cycle(m), round = Math.floor(now / c) + (pose === 0 && now % c > c / 2 ? 1 : 0);
    return round * c + m.frames.slice(0, pose).reduce((a, x) => a + (x.hold ?? 600) + (x.move ?? 1100), 0) + (m.frames[pose].hold ?? 600);
  }
  // While a step is read aloud, show the picture of that step.
  function picture(s, n) {
    stepBox.hidden = n < 0; svgBox.hidden = n >= 0;
    if (n >= 0) { stepBox.style.background = s.ex.bg; stepBox.innerHTML = stepArt(s.ex.move, s.ex.bg, n, s.ex.pos === 'floor' ? 1.5 : 1); }
    doing.hidden = n >= 0;
  }
  // Read the steps and what to avoid. The timer waits for this in tick().
  function instruct(s) {
    const tx = s.ex[lang], lines = guide(s.ex), box = root.firstElementChild;
    const first = steps.findIndex((x) => x.ex === s.ex) === i;
    const hello = `${t(s.type === 'ready' ? 'ready' : 'next')}. ${tx.name}`;
    if (!first || !readsSteps()) return speak(hello);
    const on = say([hello, ...lines.map(spoken)], {
      onLine: (k) => {
        const l = lines[Math.max(0, k - 1)];
        picture(s, k && l.kind === 'step' ? l.n : -1);
        $('.p-cue').innerHTML = l.head ? `<b>${l.head}</b> ${l.text}` : `<b>${l.n + 1}.</b> ${l.text}`;
      },
      onDone: () => { box.classList.remove('talk'); picture(s, -1); if (!over && !s.ex.flow) $('.p-cue').textContent = tx.steps[0]; },
    });
    box.classList.toggle('talk', on);
  }
  function show(n) {
    if (n >= steps.length) return finish(true);
    hush();
    i = Math.max(0, n);
    const s = steps[i], tx = s.ex[lang];
    left = s.secs; beeped = 99;
    root.firstElementChild.dataset.type = s.type;
    root.firstElementChild.classList.toggle('flow', !!s.ex.flow);
    $('.p-count').textContent = t('of', { a: s.n + 1, b: count });
    $('.p-state').textContent = s.type === 'work' ? (s.side ? t('side' + s.side) : t('yourSession')) : s.type === 'ready' ? t('ready') : s.type === 'switch' ? t('change') : `${t('rest')}. ${t('next')}:`;
    $('.p-state').hidden = s.type === 'work' && !s.side;
    $('h1').textContent = tx.name;
    pose = -1;
    picture(s, -1);
    if (!s.ex.flow) $('.p-cue').innerHTML = s.type === 'work' ? `<b>${t('watch')}:</b> ${tx.watch}` : tx.steps[0];
    bars.forEach((b, k) => { b.className = k < s.n ? 'done' : k === s.n ? 'now' : ''; b.firstChild.style.transform = ''; });
    const same = i && steps[i - 1]?.ex === s.ex && svgBox.dataset.ex === s.ex.id;
    if (!same) {
      anim?.pause();
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('aria-hidden', 'true');
      doing.textContent = '';
      svgBox.replaceChildren(svg);
      svgBox.dataset.ex = s.ex.id;
      svgBox.style.background = s.ex.bg;
      now = [];
      anim = animate(svg, s.ex.move, s.ex.bg, s.ex.flow ? { clock: elapsed } : { ratio: s.ex.pos === 'floor' ? 1.5 : 1, onPhase, wait, calm });
    }
    svgBox.classList.toggle('flip', s.side === 2 || s.type === 'switch');
    reps = 0; ended = false; startCoach(s);
    if (!moves()) anim.pause(); else if (!paused) anim.play();
    if (s.type === 'work') { chime([660, 880]); }
    else if (s.type === 'switch') speak(t('change'));
    else instruct(s);
    draw();
    if (paused) holdVoice(true); // skipping while paused stays silent until Play
  }
  function draw() {
    const n = Math.max(0, Math.ceil(left));
    if (time.textContent !== String(n)) time.textContent = n;
    if (steps[i].ex.flow && !root.firstElementChild.classList.contains('talk')) flowCue(steps[i]);
    const s = steps[i], mine = steps.filter((x) => x.n === s.n), before = mine.slice(0, mine.indexOf(s)).reduce((a, x) => a + x.secs, 0);
    bars[s.n].firstChild.style.transform = `scaleX(${Math.min(1, (before + s.secs - left) / mine.reduce((a, x) => a + x.secs, 0))})`;
    if (n <= 3 && n > 0 && n < beeped) { beeped = n; chime([520], 0.1); }
  }
  const pause = (v) => {
    if (over || paused === v) return;
    paused = v; button();
    holdVoice(v);
    if (v) { anim?.pause(); lock?.release?.(); } else { last = performance.now(); unlock(); wake(); since = performance.now(); if (moves()) anim?.play(); }
  };
  function tick() {
    const now = performance.now(), dt = (now - last) / 1000;
    last = now;
    if (paused || over) return;
    const s = steps[i], was = left;
    left -= dt;
    held = false;
    if (speaking() && s.type === 'work' && s.ex.flow && pose >= 0) {
      const end = s.secs - holdEnd(s.ex.move) / 1000;
      if (left < end && end > 0) { left = Math.min(was, end); held = true; }
    } else if (root.firstElementChild.classList.contains('talk') && left < LEAD) { left = LEAD; held = true; }
    if (s.type !== 'ready' && !(held && s.type === 'rest')) spent += dt;
    talk(s);
    if (coach === 'on' ? repDone(s) && !wait() : left <= 0) show(i + 1); else draw();
  }
  const timer = setInterval(tick, 100);
  const hidden = () => { if (document.hidden) pause(true); };
  document.addEventListener('visibilitychange', hidden);

  function cleanup() {
    over = true; clearInterval(timer); document.removeEventListener('visibilitychange', hidden);
    anim?.pause(); hush(); lock?.release?.();
  }
  function finish(done) {
    if (over) return;
    cleanup();
    if (done) chime([523, 659, 784, 1047], 0.16);
    onEnd({ secs: Math.round(spent), done });
  }
  root.firstElementChild.addEventListener('click', (e) => {
    const a = e.target.closest('[data-p]')?.dataset.p;
    if (a === 'toggle') pause(!paused);
    if (a === 'close') { pause(true); dlg.showModal(); }
    if (a === 'keep') { dlg.close(); pause(false); }
    if (a === 'stop') { dlg.close(); finish(false); }
    if (a === 'next') { let k = i + 1; while (k < steps.length && steps[k].n === steps[i].n && steps[i].type === 'work') k++; show(k); }
    if (a === 'prev') { let k = steps.findIndex((s) => s.n === steps[i].n); if (steps[i].type !== 'work' && k > 0) k = steps.findIndex((s) => s.n === steps[i].n - 1); show(k); }
  });
  dlg.addEventListener('cancel', () => pause(false));
  button(); wake(); show(0); $('h1').focus();
  return { destroy: () => { if (!over) { cleanup(); if (spent >= 30) onEnd({ secs: Math.round(spent), done: false, silent: true }); } } };
}
