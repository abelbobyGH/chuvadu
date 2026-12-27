import { t, lang } from './i18n.js';
import { animate, frameAt } from './figure.js';
import { timeline } from './plan.js';
import { chime, speak, hush, unlock } from './sound.js';
import { icon } from './icons.js';

// The second side is drawn mirrored, so left and right change places in the text.
const SWAP = { right: 'left', left: 'right', 'വലത്തെ': 'ഇടത്തെ', 'ഇടത്തെ': 'വലത്തെ' };
const mirror = (s) => s.replace(/right|left|വലത്തെ|ഇടത്തെ/g, (w) => SWAP[w]);

// Runs one session. Time is measured from the clock, so a slow phone never
// stretches an exercise. onEnd receives the seconds spent and whether it finished.
export function runPlayer(root, ids, onEnd) {
  const steps = timeline(ids), count = ids.length;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = -1, left = 0, paused = false, last = performance.now(), spent = 0, anim, lock, over = false, beeped = 0;

  root.innerHTML = `<section class="player">
    <header><button class="icon-btn" data-p="close" aria-label="${t('close')}">${icon('close')}</button><p class="p-count"></p><span class="icon-btn" aria-hidden="true"></span></header>
    <div class="p-bar" aria-hidden="true">${ids.map(() => '<i><b></b></i>').join('')}</div>
    <div class="p-art"><svg viewBox="0 0 400 400" aria-hidden="true"></svg></div>
    <div class="p-info"><p class="p-state" aria-live="polite"></p><h1 tabindex="-1"></h1><p class="p-cue"></p></div>
    <p class="p-time" role="timer"><span></span></p>
    <div class="p-ctl"><button class="round" data-p="prev" aria-label="${t('prev')}">${icon('prev')}</button><button class="btn big" data-p="toggle"></button><button class="round" data-p="next" aria-label="${t('skip')}">${icon('next')}</button></div>
    <dialog class="sheet" aria-labelledby="sq"><h2 id="sq">${t('stopQ')}</h2><p>${t('stopNote')}</p><button class="btn" data-p="keep">${t('keep')}</button><button class="btn quiet" data-p="stop">${t('stop')}</button></dialog>
  </section>`;
  const $ = (s) => root.querySelector(s);
  const dlg = $('dialog'), svgBox = $('.p-art'), time = $('.p-time span'), bars = root.querySelectorAll('.p-bar i');

  const wake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not allowed right now */ } };
  const button = () => { $('[data-p=toggle]').innerHTML = `${icon(paused ? 'play' : 'pause')}<span>${t(paused ? 'play' : 'pause')}</span>`; };

  // In a flow such as Surya Namaskar the picture and the text follow the timer.
  const elapsed = () => { const s = steps[i]; return s.type === 'work' ? Math.min(s.secs * 1000 - 1, Math.max(0, (s.secs - left) * 1000 + (paused ? 0 : performance.now() - last))) : 0; };
  let pose = -1;
  function flowCue(s) {
    const f = s.type === 'work' ? frameAt(s.ex.move, elapsed()) : 0;
    if (f === pose) return;
    pose = f;
    const [name, text] = s.ex[lang].steps[f];
    $('.p-cue').innerHTML = `<b>${f + 1}. ${name}</b> ${s.side === 2 ? mirror(text) : text}`;
    if (calm) anim.snap(f);
    if (s.type === 'work') speak(name);
  }
  function show(n) {
    if (n >= steps.length) return finish(true);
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
    if (!s.ex.flow) $('.p-cue').textContent = s.type === 'work' ? tx.watch : tx.steps[0];
    bars.forEach((b, k) => { b.className = k < s.n ? 'done' : k === s.n ? 'now' : ''; b.firstChild.style.transform = ''; });
    const same = i && steps[i - 1]?.ex === s.ex && svgBox.dataset.ex === s.ex.id;
    if (!same) {
      anim?.pause();
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 400 400'); svg.setAttribute('aria-hidden', 'true');
      svgBox.replaceChildren(svg);
      svgBox.dataset.ex = s.ex.id;
      svgBox.style.background = s.ex.bg;
      anim = animate(svg, s.ex.move, s.ex.bg, s.ex.flow ? { clock: elapsed } : {});
    }
    svgBox.classList.toggle('flip', s.side === 2 || s.type === 'switch');
    if (!paused && !calm) anim.play();
    if (s.type === 'work') { chime([660, 880]); }
    else if (s.type === 'switch') speak(t('change'));
    else speak(`${t(s.type === 'ready' ? 'ready' : 'next')}. ${tx.name}`);
    draw();
  }
  function draw() {
    const n = Math.max(0, Math.ceil(left));
    if (time.textContent !== String(n)) time.textContent = n;
    if (steps[i].ex.flow) flowCue(steps[i]);
    const s = steps[i], mine = steps.filter((x) => x.n === s.n), before = mine.slice(0, mine.indexOf(s)).reduce((a, x) => a + x.secs, 0);
    bars[s.n].firstChild.style.transform = `scaleX(${Math.min(1, (before + s.secs - left) / mine.reduce((a, x) => a + x.secs, 0))})`;
    if (n <= 3 && n > 0 && n < beeped) { beeped = n; chime([520], 0.1); }
  }
  const pause = (v) => {
    if (over || paused === v) return;
    paused = v; button();
    if (v) { anim?.pause(); hush(); lock?.release?.(); } else { last = performance.now(); unlock(); wake(); if (!calm) anim?.play(); }
  };
  function tick() {
    const now = performance.now(), dt = (now - last) / 1000;
    last = now;
    if (paused || over) return;
    left -= dt;
    if (steps[i].type !== 'ready') spent += dt;
    if (left <= 0) show(i + 1); else draw();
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
