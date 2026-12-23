// Manik in person: rides the bird, then sits in front at every stop and tells the story of the project out loud.
// The figure is drawn on a sheet of its own, laid over the world, so it is never lost behind a tower.
import * as THREE from '../vendor/three.module.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { createMe } from './me.js';
import { V, C, TAU, clamp, lerp, damp, smooth, ease, json, merge, mesh, paper, tinted, put, beside, reduced } from './kit.js';

const TALL = 9, FAR = 30; // the figure is nine units high and is looked at from thirty away
// Where a hand goes, which way its palm looks, how far the fingers close: written for the arm on the right of the picture; the
// other arm mirrors it.
const POSE = {
  knee: { t: [2.35, 1.22, 1.62], n: [-.1, -1, .25], curl: .35, flex: .15 },
  open: { t: [2, 1.88, 1.85], n: [-.2, 1, .12], curl: .24, flex: -.05 },
  low: { t: [2, 1.6, 2.05], n: [-.3, .95, .1], curl: .28 },
  heart: { t: [.75, 2.2, 1.45], n: [0, 0, -1], curl: .2, pole: [1, -.7, .1] },
  one: { t: [2.35, 3.3, 1.7], n: [-.1, 0, 1], curl: 1.7, point: 1, pole: [1, -.8, -.2] },
  point: { t: [3.75, 2.75, 1.5], n: [0, -.6, .8], curl: 1.7, point: 1, pole: [.4, -1, -.3] },
  wave: { t: [2.95, 4.15, 1], n: [0, 0, 1], curl: .08, pole: [1, -.8, -.1] },
  cheer: { t: [3.15, 4.35, .5], n: [0, 0, 1], curl: .12, pole: [1, -.6, -.1] },
};
// What the hands do while each line is spoken: [left, right] per caption, then round again.
const ACTS = {
  welcome: [['knee', 'wave'], ['open', 'open'], ['knee', 'one'], ['open', 'open']], hello: [['knee', 'wave']],
  ruby: [['heart', 'knee'], ['heart', 'open'], ['open', 'open'], ['open', 'low'], ['knee', 'point'], ['open', 'open'], ['low', 'open']],
  end: [['open', 'open'], ['heart', 'open'], ['knee', 'wave']],
}, TALK = [['knee', 'point'], ['open', 'open'], ['knee', 'open'], ['open', 'low'], ['knee', 'one'], ['open', 'open']];

export async function createGuide(ctx) {
  const { S, audio, bird, camera, sky, eng } = ctx, $ = s => document.querySelector(s);
  const [me, lines] = await Promise.all([createMe(), json('voice/lines.json')]);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, FAR - 10, FAR + 14); cam.position.set(0, TALL / 2, FAR);
  const key = new THREE.DirectionalLight('#ffecd0', 2.4), hemi = new THREE.HemisphereLight('#ffe6ea', '#4a5a98', 1.15); key.position.set(5, 9, 10); scene.add(key, hemi, me.root); // for the cloud: the figure brings its own light
  const pass = new RenderPass(scene, cam); pass.clear = false; pass.clearDepth = true; pass.enabled = false; eng.composer.insertPass(pass, 2); // after the glow, which would wash over the face

  // a paper cloud to sit on when there is no bird underneath
  const puff = (x, y, z, a, b, c) => tinted(put(new THREE.IcosahedronGeometry(1, 3), x, y, z, 0, 0, 0, V(a, b, c)), '#fff');
  const cg = merge([puff(0, -.66, .3, 3.2, .66, 2.3), puff(-2.5, -.66, .6, 1.5, .66, 1.45), puff(2.6, -.62, .5, 1.4, .62, 1.4), puff(1.1, -.9, 1.7, 1.7, .56, 1.15), puff(-1.2, -.84, 1.8, 1.55, .54, 1.15)]), cp = cg.attributes.position, cc = cg.attributes.color;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i) / 3.1, z = (cp.getZ(i) - 1) / 2.1, k = 1 - .62 * smooth(1.15, .35, Math.hypot(x, z)) * smooth(-.75, -.1, cp.getY(i)); cc.setXYZ(i, cc.getX(i) * k * .97, cc.getY(i) * k, cc.getZ(i) * Math.min(1, k * 1.06)); } // the shadow of the figure
  const cloud = mesh(cg, paper('#fff8ee', { vc: 1, flat: false, grain: .16, scale: .5, emissive: '#5a6aa0', ei: .16 })); me.root.add(cloud);

  const box = $('#talk'), text = box.querySelector('p'), skip = box.querySelector('button'), help = $('#help'), tools = $('#tools'), panel = $('#panel');
  const now = { x: 0, y: 0, h: 0, turn: 0 }, ridden = { x: 0, y: 0, h: 0, ok: false }, qRide = new THREE.Quaternion(), qSit = new THREE.Quaternion(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = V(), v = V();
  const shown = { x: 0, y: 0, h: 0 }, told = new Set(), ptr = { x: 0, y: 0, t: -9 };
  let sit = 1, vis = 0, placed = false, talk = null, due = null, act = null, quiet = false, skips = 0, was = audio.on, done = -9, blink = 2, lid = 0, beat = 0, look = 0, nod = 0, dart = 0, seal = 0, bw = 0, bh = 0, over = '', next = false;

  // ---- where the figure belongs right now ----------------------------------
  // on an upright phone the opening leaves whatever room is above the words
  const hello = document.querySelector('#intro .hello'), phoneIntro = (W, H) => { const t = hello.getBoundingClientRect().top, h = Math.min(H * .2, t + 6); return h < 84 ? null : { x: W * .77, y: Math.min(H * .315, t + 20), h, turn: -.25 }; };
  function anchor() {
    const W = innerWidth, H = innerHeight, wide = beside(), low = H <= 520;
    if (S.mode === 'boot' || S.mode === 'map' || (S.mode === 'dock' && ctx.worlds[S.at].hideBird?.())) return null;
    if (S.mode === 'intro') return low && wide ? { x: W * .9, y: H * .37, h: H * .33, turn: -.3 } : wide ? { x: W * .83, y: H * .9, h: Math.min(H * .53, W * .3), turn: -.3 } : phoneIntro(W, H);
    if (help.open) { const gap = (W - Math.min(640, W)) / 2; if (gap > 210 && !low) { const h = Math.min(H * .44, gap * 1.35); return { x: gap * .52, y: H * .8, h, turn: .3 }; } }
    if (S.mode !== 'dock') return 'ride';
    if (S.tour) return wide ? { x: W * .86, y: H * (low ? .84 : .76), h: Math.min(H * .5, W * .28), turn: -.4 } : { x: W * .24, y: Math.min(H * .54, H - 240), h: H * .24, turn: .3 };
    if (wide && !low) { const h = clamp(H * .43, 200, 480); return { x: Math.max(h * .35 + 14, W * .115), y: H - 138 - h * .14, h, turn: .35 }; }
    // phones: above whatever controls this project has
    const r = !tools.hidden && tools.offsetHeight ? tools.getBoundingClientRect() : null, open = !panel.hidden && !panel.classList.contains('shut');
    if (wide) { const y = r && r.left < H * .36 ? r.top - 12 : H - 74, h = Math.min(H * .47, (y - 56) / .98); return { x: h * .36 + 10, y, h, turn: .35, side: 1 }; }
    const h = Math.min(H * .2, 190) * (talk ? 1 : .82); return { x: h * .36 + 6, y: (r ? r.top : H * (open ? .53 : .8)) - h * .1 - 6, h, turn: .35, side: 1 };
  }
  function onBird() {
    const b = bird.body, W = innerWidth, H = innerHeight; p.set(0, .4, .3).applyMatrix4(b.matrixWorld); v.copy(p).applyMatrix4(camera.matrixWorldInverse); ridden.ok = v.z < -1.5 && bird.root.visible; if (!ridden.ok) return;
    ridden.h = TALL * .29 * H / (2 * Math.tan(camera.fov * Math.PI / 360) * -v.z); v.copy(p).project(camera); ridden.x = (v.x * .5 + .5) * W; ridden.y = (-v.y * .5 + .5) * H; ridden.ok = Math.abs(v.x) < 1.6 && Math.abs(v.y) < 1.6;
    b.getWorldQuaternion(q); qRide.copy(camera.quaternion).invert().multiply(q).multiply(q.setFromEuler(e.set(0, .35 + Math.sin(S.t * .23) * .3, 0)));
  }

  // ---- speech ---------------------------------------------------------------
  function say(id, from = 0) {
    const L = lines[id]; if (!L) return; hush(); if (S.mode === 'dock' && id !== 'end') ctx.ui.closeTop(); told.add(id); done = 1e9; const T = talk = { id, L, t: from, i: -1, wait: 0, last: -1, still: 0 }; voice(T); ctx.ui.hearing(true);
  }
  function voice(T) { // give the recording a moment to arrive; the captions never wait for long
    if (!audio.on) return; T.wait = 2.5; audio.speak(T.L.f || T.id, () => talk === T ? T.t : -1).then(() => T.wait = 0, () => T.wait = 0);
  }
  function hush() { if (talk || due) done = S.t; due = null; if (!talk) return; talk = null; audio.unspeak(); box.classList.remove('show'); ctx.ui.hearing(false); }
  function note(t, secs = 4) { hush(); talk = { id: 'note', L: { t: secs, c: [[0, t]], j: '', w: '' }, t: 0, i: -1, wait: 0, mute: true }; }
  skip.onclick = () => { const id = talk?.id; hush(); if (S.tour) next = true; if (S.tour || id === 'note') return; if (++skips === 2 && !quiet) { quiet = true; note('All right, I’ll let you read. Tap me any time you want to hear more.', 5); } };

  function speaking(dt) {
    if (audio.on !== was) { was = audio.on; if (talk && !talk.mute) was ? voice(talk) : audio.unspeak(); }
    if (due && S.t >= due.at) { const d = due; due = null; d.ok() ? say(d.id, d.from) : done = S.t; }
    if (!talk) return 0; const T = talk, L = T.L;
    if (T.wait > 0) T.wait -= dt;
    else {
      const at = T.mute ? null : audio.spoken(); if (at === null) T.t += dt; else { T.still = at === T.last ? T.still + dt : 0; T.last = at; T.t = Math.max(T.t, at); if (T.still > 1.2) audio.unspeak(); } // a phone call can stop the sound; the story goes on
    }
    let i = 0; while (i < L.c.length - 1 && T.t >= L.c[i + 1][0]) i++;
    if (i !== T.i) { T.i = i; text.textContent = L.c[i][1].replace(/\b(\w)-(?=\w)/g, '$1-\u2060'); // D-Wave stays on one line
      skip.textContent = S.tour ? 'Next' : T.id === 'note' ? 'OK' : 'Skip'; bw = 0; if (!T.mute) act = null; }
    if (T.t >= L.t + .15) { hush(); return 0; }
    const f = T.t * 25, a = Math.floor(f), d = (s, k) => +(s[k] ?? 0) / 9; return T.mute || T.wait > 0 ? 0 : lerp(d(L.j, a), d(L.j, a + 1), f - a);
  }
  const lips = () => { if (!talk || talk.mute) return .5; const k = Math.floor(talk.t * 25); return +(talk.L.w[k] ?? 5) / 9; };

  // ---- body language --------------------------------------------------------
  function moves(dt, open) {
    const calm = reduced(), t = S.t, idle = !talk; beat = damp(beat, open, 7, dt);
    if (!talk?.mute && talk) { const list = ACTS[talk.id] || TALK, n = talk.L.c.length, k = talk.i; act = !ACTS[talk.id] && k === n - 1 ? ['knee', 'point'] : list[k % list.length]; }
    else if (act?.until < t || (act && !act.until)) act = null;
    if (!act && idle && S.mode === 'intro' && t % 11 < 2.2 && t > 1) act = Object.assign(['knee', 'wave'], { until: t + 1.6 });
    const flip = now.x > innerWidth / 2 && sit > .5 ? -1 : 1, plan = calm && !talk ? ['knee', 'knee'] : act || ['knee', 'knee'], want = flip < 0 ? [plan[1], plan[0]] : plan; // on the right of the picture everything is mirrored, so that a pointing hand finds the project
    me.arms.forEach((a, i) => {
      const P = POSE[want[i]], s = a.s, k = 1 - Math.exp(-(want[i] === 'point' ? 6 : 7.5) * dt), wag = want[i] === 'wave' ? Math.sin(t * 9) * .5 : want[i] === 'cheer' ? Math.sin(t * 13 + i) * .22 : 0, lift = want[i] === 'knee' ? 0 : calm ? 0 : beat * .42 + Math.sin(t * 2.1 + i * 2) * .07, pl = P.pole || [1, -.6, -.5];
      a.t.lerp(v.set((P.t[0] + wag) * s, P.t[1] + lift, P.t[2] + (want[i] === 'point' ? beat * .2 : 0)), k); a.pole.lerp(v.set(pl[0] * s, pl[1], pl[2]), k); a.n.lerp(v.set(P.n[0] * s, P.n[1], P.n[2]), k); a.curl = lerp(a.curl, P.curl, k); a.point = lerp(a.point, P.point || 0, k); a.flex = lerp(a.flex, P.flex || 0, k); me.bend(a);
    });
    // the head looks at you, at the project it is pointing to, or after your pointer
    const pointing = plan[1] === 'point' && talk && talk.t - talk.L.c[talk.i][0] < 1.3, free = idle && t - ptr.t < 4 && sit > .5, W = innerWidth, H = innerHeight;
    // The picture only knows its own side of the head, so the head never turns far from the viewer; the eyes do the rest.
    const face = now.turn * sit, aim = pointing ? .62 * flip : free ? clamp((ptr.x - shown.x) / W * 1.5, -.55, .55) : 0, yaw = clamp(-face * .75 + aim + (aim ? 0 : Math.sin(t * .37) * .09 + Math.sin(t * .83) * .05), Math.max(-.36 - face, -.45), Math.min(.36 - face, .45)), dip = free ? clamp((ptr.y - (shown.y - shown.h * .68)) / H * .9, -.2, .24) : 0, tip = dip + .02 + Math.sin(t * .51) * .03 + beat * .07;
    look = damp(look, yaw, pointing || free ? 5 : 3, dt); nod = damp(nod, tip, 6, dt); me.neck.rotation.set(nod * .4, look * .4, Math.sin(t * .6) * .015 + beat * .015); me.hd.rotation.set(nod * .6, look * .6, Math.sin(t * .43) * .025);
    dart = damp(dart, clamp((aim - face - look) * .24, -.1, .1), 14, dt); me.eyes.forEach(x => x.look(dart + (calm || t % 5.3 > .5 ? 0 : .02), clamp((nod - dip) * .2, -.04, .04)));
    me.torso.rotation.set(beat * .025, look * .1, Math.sin(t * .7) * .012); me.torso.scale.setScalar(1 + Math.sin(t * 1.7) * .006); me.root.position.y = calm ? 0 : Math.sin(t * 1.15) * .1 * sit;
    if ((blink -= dt) < 0) { lid = 1; blink = 1.6 + (Math.sin(t * 77.7) * .5 + .5) * 3.6; } lid = Math.max(0, lid - dt * 6.5); me.set('blink', Math.sin(Math.min(1, lid) * Math.PI) ** .7);
    // the picture smiles with its lips apart, so between two sounds they have to be brought together
    const w = lips(), telling = talk && !talk.mute && talk.wait <= 0; seal = damp(seal, telling ? clamp(1 - open * 2.6) * .92 : 0, telling ? 26 : 6, dt);
    me.set('jaw', open * .9); me.set('shut', seal); me.set('wide', open * clamp((w - .5) * 2) * .8); me.set('round', Math.min(1, open * 1.5) * clamp((.5 - w) * 2) * .95); me.set('smile', damp(me.face.morphTargetInfluences[5], plan[1] === 'wave' || plan[1] === 'cheer' ? .55 : telling ? .12 : .05, 4, dt)); me.set('brow', damp(me.face.morphTargetInfluences[4], plan[1] === 'one' || pointing ? .75 : beat * .5, 5, dt));
  }

  function bubble() {
    const on = !!talk && talk.i >= 0 && pass.enabled && !(help.open && sit < .85); if (on !== box.classList.contains('show')) box.classList.toggle('show', on); if (!on) return;
    if (!bw) { bw = box.offsetWidth; bh = box.offsetHeight; } const W = innerWidth, H = innerHeight, top = shown.y - shown.h * .97, A = anchor(), side = (A && A.side) || top - bh - 16 < 66, left = side && shown.x > W / 2, edge = help.open && A && A !== 'ride' ? (W - Math.min(640, W)) / 2 - 4 : W;
    const x = clamp(left ? shown.x - shown.h * .27 - bw : side ? shown.x + shown.h * .27 : shown.x - Math.min(70, bw * .28), 10, Math.max(10, edge - bw - 10)), y = side ? clamp(top + shown.h * .04, 60, H - bh - 10) : top - bh - 14;
    box.classList.toggle('side', !!side); box.classList.toggle('left', left); box.style.setProperty('--tip', `${clamp(shown.x - x, 26, bw - 26).toFixed(0)}px`); box.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }

  const api = {
    say, hush, me, lines, told, get talking() { return !!talk && !talk.mute; }, get quiet() { return quiet; },
    // the guided tour moves on once the story here has been told
    done: (secs = 9) => !talk && !due && (next || (secs > 7 && S.t - done > 1.1)),
    greet(brief) { due = { id: brief ? 'hello' : 'welcome', at: S.t + 1.15, ok: () => S.mode === 'fly' }; },
    travel(id) { if (talk && talk.id !== 'hello') hush(); else if (due?.id === 'welcome') due.id = 'hello'; if (id && audio.on && !quiet && (S.tour || !told.has(id))) audio.fetchVoice(id); },
    later(id, secs, ok) { if (audio.on && !quiet) due = { id, at: S.t + secs, ok }; },
    arrive(id, led) { next = false; act = Object.assign(['knee', 'wave'], { until: S.t + 1.3 }); if (led || (audio.on && !quiet && !told.has(id))) { done = 1e9; due = { id, at: S.t + 1.35, ok: () => S.at === id }; } },
    cheer() { if (!talk && S.mode === 'dock') act = Object.assign(['cheer', 'cheer'], { until: S.t + 1.5 }); },
    hit(x, y) { return pass.enabled && sit > .7 && Math.abs(x - shown.x) < shown.h * .31 && y < shown.y + shown.h * .12 && y > shown.y - shown.h; },
    poke() {
      if (S.mode === 'intro') return note('Hi, I’m Manik. Press the button and I’ll show you around.', 5); if (talk) return; quiet = false; skips = 0; if (S.mode === 'dock') say(S.at);
    },
    toggle() { if (talk) return hush(); if (!audio.on) ctx.ui.toggleSound(true); quiet = false; skips = 0; say(S.at); },
    pointer(x, y) { ptr.x = x; ptr.y = y; ptr.t = S.t; },
    update(dt) {
      const A = anchor(), W = innerWidth, H = innerHeight, busy = help.open; onBird();
      if (busy !== (over === 'help')) { over = busy ? 'help' : ''; (busy ? help : document.body).append(box); bw = 0; document.body.classList.toggle('with-me', busy && A && A !== 'ride'); }
      const reading = S.mode === 'dock' && ctx.ui.reading();
      if (reading && S.tour) { // the tour waits while someone reads the résumé or writes, then picks up the same sentence
        if (talk?.id === S.at) { const { id, L, i } = talk; hush(); done = 1e9; due = { id, from: L.c[Math.max(0, i)][0], ok: () => S.at === id }; } if (due) due.at = S.t + .9;
      } else if ((A === null || reading) && talk && talk.id !== 'end') hush();
      const seated = A && A !== 'ride'; if (seated) { const k = placed && vis > .02 ? 1 - Math.exp(-4.5 * dt) : 1; for (const n of ['x', 'y', 'h', 'turn']) now[n] = lerp(now[n], A[n], k); placed = true; }
      const go = seated ? 1 : ridden.ok || !A ? 0 : sit; sit = S.snap ? go : clamp(sit + Math.sign(go - sit) * dt / (reduced() ? .3 : 1.05), Math.min(sit, go), Math.max(sit, go)); if (A) vis = S.snap ? 1 : Math.min(1, vis + dt * 1.6); else vis = S.snap ? 0 : Math.max(0, vis - dt * 3);
      const k = ease(sit), hop = reduced() ? 0 : Math.sin(Math.PI * k), pop = vis >= 1 ? 1 : 1 + 2.2 * (vis - 1) ** 3 + 1.2 * (vis - 1) ** 2; // a small overshoot as it appears
      if (!placed) { now.x = ridden.x; now.y = ridden.y; now.h = ridden.h; }
      shown.x = lerp(ridden.x, now.x, k); shown.y = lerp(ridden.y, now.y, k) - hop * H * .1; shown.h = Math.max(0, lerp(ridden.h, now.h, k) * pop); pass.enabled = shown.h > 4 && (ridden.ok || k > .02); if (!pass.enabled) { speaking(dt); bubble(); return; }
      cloud.scale.setScalar(Math.max(.001, smooth(.35, 1, k))); cloud.visible = k > .35;
      qSit.setFromEuler(e.set(.05, now.turn + (reduced() ? 0 : (1 - k) * -TAU * .0), 0)); me.root.quaternion.slerpQuaternions(qRide, qSit, k);
      cam.aspect = W / H; cam.fov = 2 * Math.atan(H / shown.h * TALL / 2 / FAR) * 180 / Math.PI; cam.setViewOffset(W, H, W / 2 - shown.x, H / 2 - (shown.y - shown.h / 2), W, H); cam.updateMatrixWorld();
      // the cloud takes the light of the sky, the figure a breath of it
      const c = sky.cur; key.color.copy(c.sun).lerp(v1.set('#fff3e2'), .55); hemi.color.copy(c.hemi).lerp(v1.set('#fff'), .45); hemi.groundColor.copy(c.ground).lerp(v1.set('#6a78b8'), .5); v1.copy(c.hemi).lerp(c.sun, .5); v1.multiplyScalar(1 / Math.max(v1.r, v1.g, v1.b, .01)); me.U.uTint.value.set(1, 1, 1).lerp(v1, .14);
      moves(dt, speaking(dt)); bubble();
    }
  };
  const v1 = C('#fff');
  return api;
}
