// The header of every page: the sound switch and the music, which goes on from the same second when you open another page.
import * as snd from './sound.js';
import * as music from './music.js';
export { music };
export const voice = { say: () => {} };
const $ = (id) => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// one switch for everything you hear, one slider for the music. A browser lets a page play only after the visitor has clicked, tapped or pressed a key, so the first of these starts it, unless they turned the sound off last time
const vol = $('volume');
export const keep = { get: (k) => { try { return localStorage.getItem('evenfar-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('evenfar-' + k, v); } catch {} } };
function sound(on, chosen) { if (on !== snd.soundOn()) snd.toggle(); music.play(snd.context(), on, () => { vol.disabled = true; voice.say('The music did not load. The rest works without it.'); }); $('sound').textContent = on ? 'Sound is on' : 'Sound is off'; $('audio').toggleAttribute('data-quiet', !on); if (chosen) keep.set('sound', on ? 'on' : 'off'); }
const setVolume = (v) => { vol.value = v; vol.style.setProperty('--v', v + '%'); vol.setAttribute('aria-valuetext', v + ' percent'); music.volume(v / 100); };
setVolume(keep.get('music') === null ? 70 : clamp(+keep.get('music') || 0, 0, 100)); $('audio').setAttribute('data-quiet', '');
$('sound').onclick = () => sound(!snd.soundOn(), true);
vol.addEventListener('input', () => { setVolume(+vol.value); keep.set('music', vol.value); if (!snd.soundOn()) sound(true, true); });
['wheel', 'pointerdown'].forEach((n) => $('audio').addEventListener(n, (e) => e.stopPropagation(), { passive: true })); $('audio').addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
const first = (e) => { if (e.type === 'keydown' && ['Escape', 'Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; ['click', 'keydown'].forEach((n) => removeEventListener(n, first, true)); if (!$('audio').contains(e.target) && keep.get('sound') !== 'off') sound(true); };
['click', 'keydown'].forEach((n) => addEventListener(n, first, true));
// it was playing on the page you came from, so it plays here too, if the browser agrees
const was = music.memory(); if (was?.on && keep.get('sound') !== 'off') { sound(true); const ctx = snd.context(); setTimeout(() => { if (ctx.state !== 'running') { sound(false); ['click', 'keydown'].forEach((n) => addEventListener(n, first, true)); } else ['click', 'keydown'].forEach((n) => removeEventListener(n, first, true)); }, 500); }
