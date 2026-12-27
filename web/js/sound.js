import { lang } from './i18n.js';
import { state } from './store.js';
let ctx;
export function unlock() {
  try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch { /* no audio support */ }
}
export function chime(notes = [660], len = 0.18) {
  if (!ctx) return;
  notes.forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + i * len;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.22, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len * 1.6);
    o.connect(g).connect(ctx.destination);
    o.start(at); o.stop(at + len * 1.7);
  });
}
const synth = window.speechSynthesis;
export const findVoice = () => {
  const v = synth?.getVoices() || [];
  const is = (code) => v.find((x) => x.lang.replace('_', '-').toLowerCase().startsWith(code));
  return lang === 'ml' ? is('ml') : is('en-in') || is('en');
};
synth?.getVoices();

// Reads lines one after another. Short lines matter: some phones cut off long
// speech. onLine(k) runs as each line starts, onDone once at the end or when stopped.
let job = null;
export const speaking = () => !!job;
export const readsSteps = () => state.voice === 'full' && !!findVoice();
export function say(lines, { onLine, onDone, force } = {}) {
  hush();
  if (!synth || !lines.length || (state.voice === 'off' && !force) || !findVoice()) return false;
  job = { lines, k: 0, onLine, onDone };
  line();
  return true;
}
function line() {
  const me = job, k = me.k, text = me.lines[k], v = findVoice();
  const live = () => job === me && me.k === k && !me.held;
  const next = () => { if (!live()) return; clearTimeout(me.timer); if (++me.k < me.lines.length) line(); else hush(); };
  const u = me.u = new SpeechSynthesisUtterance(text);
  if (v) { u.voice = v; u.lang = v.lang; }
  u.rate = 0.9;
  u.onend = next;
  u.onerror = () => { if (live()) hush(); };
  me.onLine?.(k);
  synth.speak(u);
  // If the phone stays silent or never reports the end, move on by ourselves.
  clearTimeout(me.timer);
  me.timer = setTimeout(() => {
    if (!live()) return;
    if (!synth.speaking) return hush();
    me.timer = setTimeout(next, text.length * 200 + 2000);
  }, 4000);
}
export const speak = (text) => say([text]);
export function hush() {
  const old = job;
  job = null;
  clearTimeout(old?.timer);
  if (synth?.speaking || synth?.pending) synth.cancel();
  old?.onDone?.();
}
// Pausing starts the current line again on return, so no instruction is half heard.
export function holdVoice(on) {
  if (!job || !!job.held === on) return;
  job.held = on;
  if (on) { clearTimeout(job.timer); synth.cancel(); } else { job = { ...job }; line(); }
}
