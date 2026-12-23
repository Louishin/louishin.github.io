// All sound is synthesised here: a tanpura drone, a soft pad, wind, bells and plucked notes.
import { clamp, damp } from './kit.js';
const SA = 146.83; // D
export function createAudio() {
  let ac = null, master, duckG, voiceG, spoke = null, turn = 0, wet, wind, windG, droneG, on = false, timer = 0, beat = 0, root = SA, scale = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3], here = null, mel = 4, quiet = 1, sleep = 0; const pad = [], clips = new Map();
  const MOOD = { topaz: [1, [1, 9 / 8, 5 / 4, 45 / 32, 3 / 2, 5 / 3, 15 / 8]], emerald: [9 / 8, [1, 9 / 8, 4 / 3, 3 / 2, 16 / 9]], diamond: [3 / 4, [1, 9 / 8, 5 / 4, 3 / 2, 15 / 8]], pearl: [1, [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]], coral: [2 / 3, [1, 6 / 5, 4 / 3, 3 / 2, 9 / 5]], hessonite: [5 / 6, [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]], sapphire: [3 / 4, [1, 9 / 8, 6 / 5, 3 / 2, 8 / 5]], cat: [2 / 3, [1, 16 / 15, 5 / 4, 3 / 2, 8 / 5]], ruby: [1, [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]] };
  // Notes asked for while the browser holds the sound back would all land at once later, so they are dropped.
  const live = () => on && ac?.state === 'running';
  function init() {
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0; duckG = ac.createGain();
    const lim = ac.createDynamicsCompressor(), low = ac.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 38; lim.threshold.value = -16; lim.ratio.value = 8; voiceG = ac.createGain(); voiceG.gain.value = 0; voiceG.connect(ac.destination); master.connect(duckG).connect(low).connect(lim).connect(ac.destination);
    const len = Math.floor(ac.sampleRate * 3.2), ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); } const conv = ac.createConvolver(); conv.buffer = ir; wet = ac.createGain(); wet.gain.value = .5; wet.connect(conv).connect(master);
    const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0); let l = 0; for (let i = 0; i < nd.length; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; nd[i] = l * 5; } const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true; wind = ac.createBiquadFilter(); wind.type = 'bandpass'; wind.Q.value = .7; windG = ac.createGain(); windG.gain.value = 0; ns.connect(wind).connect(windG).connect(master); ns.start();
    droneG = ac.createGain(); droneG.gain.value = 1; droneG.connect(master); droneG.connect(wet);
    // a warm bed under the strings that slides to the key of whichever project is near
    const pf = ac.createBiquadFilter(), pg = ac.createGain(); pf.type = 'lowpass'; pf.frequency.value = 420; pf.Q.value = .3; pg.gain.setValueAtTime(0, ac.currentTime); pg.gain.linearRampToValueAtTime(1, ac.currentTime + 7); pf.connect(pg); pg.connect(master); pg.connect(wet);
    [[1, .013, -2], [1, .013, 3], [1.5, .01, -2], [2, .008, 3]].forEach(([k, v, cents], i) => { const o = ac.createOscillator(), g = ac.createGain(), w = ac.createOscillator(), wg = ac.createGain(); o.type = 'triangle'; o.frequency.value = root * k; o.detune.value = cents; g.gain.value = v; w.frequency.value = .05 + i * .023; wg.gain.value = v * .45; w.connect(wg).connect(g.gain); o.connect(g).connect(pf); o.start(); w.start(); pad.push([o, k]); });
  }
  function level(secs) { // nothing plays while the page is in the background
    if (!ac) return; const t = ac.currentTime, play = on && !document.hidden; clearTimeout(sleep); if (play && ac.state !== 'running') ac.resume()?.catch?.(() => { });
    for (const [g, full] of [[master.gain, .9], [voiceG.gain, .85]]) { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(play ? full : 0, t + (g === voiceG.gain ? Math.min(secs, .3) : secs)); } if (!play) sleep = setTimeout(() => ac.suspend?.()?.catch?.(() => { }), secs * 1000 + 250);
  }
  document.addEventListener('visibilitychange', () => level(document.hidden ? .25 : 1));
  // phones can take the sound away for a call; the next touch brings it back
  addEventListener('pointerdown', () => { if (on && ac && ac.state !== 'running' && !document.hidden) level(.6); }, true);
  // Karplus-Strong string; `buzz` adds the tanpura's bridge shimmer
  const strings = new Map();
  function string(freq, buzz, secs) {
    const key = freq.toFixed(1) + buzz; let hit = strings.get(key); if (hit) return hit;
    const sr = Math.min(48000, ac.sampleRate), n = Math.max(2, Math.round(sr / freq + .5)), len = Math.floor(sr * secs), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0), r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = (Math.random() * 2 - 1) * (.5 + .5 * Math.sin(i / n * Math.PI));
    let p = 0, y = 0; for (let i = 0; i < len; i++) { const a = r[p], c = r[(p + 1) % n]; y = (a + c) * .5 * (buzz ? .9992 : .996); if (buzz && y > .22) y = .22 + (y - .22) * .4; r[p] = y; p = (p + 1) % n; d[i] = a * Math.min(1, i / 60) * Math.min(1, (len - i) / 4000); }
    // a string can only be a whole number of samples long, which is slightly off pitch, so play it back at the exact rate
    hit = { b, rate: freq * (n - .5) / sr }; strings.set(key, hit); if (strings.size > 28) strings.delete(strings.keys().next().value); return hit;
  }
  function pluck(freq, vol = .3, buzz = false, when = 0, pan = 0) { if (!live()) return; const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner?.(), k = string(freq, buzz, buzz ? 5 : 2.4); s.buffer = k.b; s.playbackRate.value = k.rate; g.gain.value = vol; s.connect(g); let o = g; if (p) { p.pan.value = clamp(pan, -1, 1); g.connect(p); o = p; } o.connect(buzz ? droneG : master); o.connect(wet); s.start(ac.currentTime + when); }
  function bell(freq, vol = .16, when = 0) { if (!live()) return; [1, 2.76, 5.4].forEach((m, i) => { if (freq * m > 15000) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when; o.frequency.value = freq * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol / (1 + i * 1.8), t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + 2.6 / (1 + i)); o.connect(g); g.connect(master); g.connect(wet); o.start(t); o.stop(t + 3); }); }
  // Manik's voice: one recording per line, fetched when it is needed, with a path of its own past the echo and the music's volume.
  function clip(name) {
    let p = clips.get(name); if (p) return p;
    p = fetch(`voice/${name}.mp3`).then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)));
    clips.set(name, p); p.catch(() => clips.delete(name)); if (clips.size > 3) clips.delete(clips.keys().next().value); return p;
  }
  function unspeak() { turn++; if (!spoke) return; const { s, g } = spoke, t = ac.currentTime; spoke = null; g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + .12); try { s.stop(t + .14); } catch { } }
  async function speak(name, from) { // `from` says how far the story has got by the time the recording is here
    unspeak(); const mine = turn, b = await clip(name), at = from(); if (mine !== turn || !on || at < 0 || at > b.duration - .2) return;
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + .02; s.buffer = b; s.connect(g).connect(voiceG); s.start(t, at); spoke = { s, g, t0: t - at };
  }
  const degree = i => { const n = scale.length, o = Math.floor(i / n); return root * scale[((i % n) + n) % n] * Math.pow(2, o); };
  const api = {
    get on() { return on; }, get state() { return ac?.state; }, speak, unspeak, spoken: () => spoke ? Math.max(0, ac.currentTime - spoke.t0) : null, fetchVoice(name) { if (live()) clip(name).catch(() => { }); }, pluck, bell, degree,
    toggle(v) {
      const want = v ?? !on; if (want && !ac) try { init(); } catch (e) { ac = null; console.warn('This browser has no sound to give.', e); return false; }
      on = want; level(on ? 1.2 : .3); return on;
    },
    // the flourish as the bird takes off
    welcome() { const go = () => { if (!live()) return; level(.08); api.hit(55, .4); [0, 2, 4, 5, 7, 9].forEach((d, i) => { pluck(degree(d), .2, false, .12 + i * .13, (i - 2.5) * .22); if (i > 2) bell(degree(d + 5), .05, .2 + i * .13); }); }; ac && (ac.state === 'running' ? go() : ac.resume()?.then(go, () => { })); },
    scene(id) { here = id; const m = MOOD[id] || [1, MOOD.ruby[1]]; root = SA * m[0]; scale = m[1]; if (ac) for (const [o, k] of pad) o.frequency.setTargetAtTime(root * k, ac.currentTime, .9); },
    note(i, vol = .25, pan = 0) { pluck(degree(i), vol, false, 0, pan); },
    chime(n) { [0, 2, 4, 7].forEach((d, i) => bell(degree(d + 5) * (n > 5 ? 1.5 : 1), .085, i * .09)); },
    whoosh() { },
    fold() { for (let i = 0; i < 5; i++) bell(2400 + Math.random() * 1800, .02, i * .14); },
    hit(f = 70, vol = .5) { if (!live()) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.setValueAtTime(f * 2.2, t); o.frequency.exponentialRampToValueAtTime(f, t + .12); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(g); g.connect(master); g.connect(wet); o.start(t); o.stop(t + .8); },
    update(dt, speed, mode, room) { // room: how much of the music is left while someone reads or speaks
      if (!live() || document.hidden) return; quiet = damp(quiet, room, 2.5, dt); duckG.gain.value = quiet;
      wind.frequency.value = 260 + speed * 6; windG.gain.value = damp(windG.gain.value, mode === 'fly' ? clamp(speed / 150) * .2 : .012, 3, dt);
      timer -= dt; if (timer < 0) { timer = 1.05; const seq = [3 / 4, 1, 1, 1 / 2]; pluck(root * seq[beat % 4], .2, true, 0, (beat % 4 - 1.5) * .25); if (here !== 'pearl' && beat % 4 === 2 && Math.random() < .75) { mel = clamp(mel + Math.round(Math.random() * 4 - 2), 2, 11); pluck(degree(mel), .13, false, Math.random() * .4, Math.random() - .5); if (Math.random() < .4) pluck(degree(mel + 1), .09, false, .55, Math.random() - .5); } beat++; }
    }
  };
  return api;
}
