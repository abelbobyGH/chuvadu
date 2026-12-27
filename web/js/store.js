// Everything the user enters stays in this browser. Nothing is sent anywhere.
const KEY = 'chuvadu.v1';
const fresh = () => ({ lang: null, size: 1, voice: 'full', pace: 0, profile: null, feel: {}, log: [] });
export let state = fresh();
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode or damaged data: start fresh */ }
// Before the voice could read the steps, this setting was only on or off.
if (typeof state.voice === 'boolean') state.voice = state.voice ? 'full' : 'off';
export function save(patch = {}) {
  Object.assign(state, patch);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable: keep working for this visit */ }
}
export function wipe() {
  try { localStorage.removeItem(KEY); } catch { /* nothing stored */ }
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, fresh());
}
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
