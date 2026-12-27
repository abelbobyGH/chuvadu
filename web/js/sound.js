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
export function speak(text) {
  if (!state.voice || !synth) return;
  const v = findVoice();
  if (!v) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v; u.lang = v.lang; u.rate = 0.9;
  synth.speak(u);
}
export const hush = () => synth?.cancel();
