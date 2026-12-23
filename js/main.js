// Flight, docking and the clock that everything else hangs from.
import * as THREE from '../vendor/three.module.js';
import { createEngine } from './engine.js';
import { createSky, VOID } from './sky.js';
import { createBird } from './bird.js';
import { GEMS } from './gems.js';
import { STONES, TOUR, byId } from './content.js';
import { G, V, C, TAU, clamp, lerp, damp, smooth, ease, easeOut, glow, word, mesh, paper, beside, reduced } from './kit.js';
import { createUI } from './ui.js';
import { createAudio } from './audio.js';
import { createWonders } from './wonders.js';
import { createSetting, createGates } from './setting.js';
import { createDeep, SEA, ABYSS } from './deep.js';
import { createGuide } from './guide.js';

const RING = 400, HEIGHT = { topaz: 18, emerald: -26, diamond: 30, pearl: -34, coral: 6, hessonite: 34, sapphire: -8, cat: 24, ruby: 0 };
const q = new URLSearchParams(location.search), STILL = q.has('still');
const S = { mode: 'boot', at: null, found: new Set(), t: 0, speed: 0, worlds: [] }; if (STILL || q.has('test')) window.__m = S;

const canvas = document.getElementById('gl'); let eng;
try { eng = createEngine(canvas); } catch (e) { // no WebGL: the page still has everything in words
  const none = () => { }, ui = createUI({ S, audio: createAudio(), goto: none, leave: none, start: none, next: none }); ui.fail(true); ui.resume(true); throw e;
}
const { scene, camera } = eng;
let lost = 0;
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = setTimeout(() => ui.note('The picture stopped', 'Your device paused the 3D view. Reloading the page brings it back.', () => location.reload(), 1e6, 'Reload'), 4000); });
canvas.addEventListener('webglcontextrestored', () => { clearTimeout(lost); ui.closeTop(); eng.resize(); });
const audio = createAudio(), sky = createSky(scene), bird = createBird(scene);
const ctx = { eng, scene, camera, audio, sky, bird, S, V };
const ui = createUI({ S, audio, goto, leave, start, next, api: ctx }); ctx.ui = ui; ctx.goto = goto; ctx.leave = leave;
S.ctx = ctx;

const worlds = {}, raycaster = new THREE.Raycaster();
function place(s) { if (s.dir === null) return V(0, 0, 0); const a = s.dir * Math.PI / 180; return V(Math.sin(a) * RING, HEIGHT[s.id], -Math.cos(a) * RING); }
const wait = ms => new Promise(r => setTimeout(r, ms));
// If one island cannot load, a plain one takes its place, so the story and links are still there.
async function island(s, group) {
  try {
    const url = `./worlds/${s.id}.js`, mod = await import(url).catch(() => wait(800).then(() => import(url + '?again')));
    return { palette: mod.palette, ...(await mod.create({ ...ctx, group, root: group })) };
  } catch (e) {
    console.error(`The ${s.id} island did not load.`, e); group.clear(); const c = GEMS[s.id].css; group.add(mesh(new THREE.CylinderGeometry(34, 20, 9, 9), paper(c)));
    return { palette: { bloom: .3 }, gemAt: V(0, 26, 0) };
  }
}
async function build() {
  let i = 0;
  for (const s of STONES) {
    const group = new THREE.Group(); group.position.copy(place(s)); scene.add(group);
    const w = { id: s.id, s, group, pos: group.position, r: 62, ...(await island(s, group)) };
    w.view = { target: V(0, 8, 0), r: 105, theta: .4, phi: 1.2, min: 45, max: 170, ...w.view };
    if (s.id !== 'ruby') {
      const gem = GEMS[s.id].make(4.6), p = w.gemAt || V(0, 48, 0); gem.position.copy(p).add(w.pos); scene.add(gem); const halo = glow(GEMS[s.id].css, 30, .5); halo.position.copy(gem.position); scene.add(halo); w.gem = gem; w.halo = halo; w.gemBase = p.clone(); w.pop = .05; group.scale.y = .05;
    }
    worlds[s.id] = w; S.worlds.push(w); ui.loaded(s.id, ++i / STONES.length); await wait();
  }
  ctx.worlds = worlds; ctx.f = f; ctx.chart = chart; ctx.tour = tour; ctx.wonders = createWonders(ctx); ctx.setting = createSetting(ctx); ctx.gates = createGates(ctx); ctx.deep = createDeep(ctx);
  ctx.guide = await createGuide(ctx).catch(e => { console.error('The guide could not come.', e); return null; }); document.body.classList.toggle('guided', !!ctx.guide); // the stories are all in words too
}

// ---- input ----------------------------------------------------------------
let soon = 0; const keys = {}, ptr = { x: 0, y: 0, down: false, sx: 0, sy: 0, moved: 0, over: true, touch: false, id: null };
// Sliders keep their arrow keys; everything else still works while one is in focus.
const typing = e => /textarea|select/i.test(e.target.tagName) || (e.target.tagName === 'INPUT' && (e.target.type !== 'range' || /^(arrow|page|home|end)/i.test(e.key)));
addEventListener('keydown', e => {
  if (typing(e) || document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey || !e.key) return; const k = e.key.toLowerCase();
  if (S.tour && !/^(tab|shift|audio.*)$/.test(k) && e.target.tagName !== 'BUTTON') { e.preventDefault(); return tour(false); } keys[k] = true; const w = worlds[S.at];
  if (S.mode === 'dock' && e.target.tagName !== 'BUTTON' && w?.key?.(k, true, e.repeat)) { e.preventDefault(); return; }
  if ([' ', 'arrowup', 'arrowdown'].includes(k) && e.target === document.body) e.preventDefault(); clearTimeout(soon);
  if (e.repeat || S.mode === 'boot' || S.mode === 'intro') return;
  if (k === 'escape') { if (!ui.closeTop()) S.mode === 'dock' ? leave() : S.mode === 'map' && chart(false); }
  if ((k === 'q' || k === 'e') && S.mode === 'fly' && !f.spin) roll(k === 'q' ? 1 : -1);
  if (/^[1-9]$/.test(k)) goto(TOUR[k - 1]);
  if (k === 'enter' && S.mode === 'fly' && S.near && document.activeElement === document.body) goto(S.near.id);
  // One-letter shortcuts wait a moment, so that typing a whole word never sets them off.
  const act = { v: () => chart(S.mode !== 'map'), n: next, m: () => ui.toggleSound(), r: () => ui.resume(true) }[k]; if (act) soon = setTimeout(act, 320);
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; worlds[S.at]?.key?.(k, false); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; letGo(); });
const ndc = e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = -(e.clientY / innerHeight * 2 - 1); };
function ray(e) { ndc(e); const off = camera.view; raycaster.setFromCamera({ x: ptr.x, y: ptr.y }, camera); return raycaster; }
const fingers = new Map(), spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }; let pinch = 0;
function letGo(e) { fingers.clear(); if (ptr.held && e !== undefined) worlds[S.at]?.pointer?.('up', ray(e), e); ptr.down = ptr.held = false; }
function zoom(k) { if (S.mode === 'dock') orb.r = clamp(orb.r * k, worlds[S.at].view.min, worlds[S.at].view.max * fit()); else if (S.mode === 'map') chartCam.z = clamp(chartCam.z * k, .45, 1.15); }
canvas.addEventListener('pointerdown', e => {
  if (e.button) return; // right and middle buttons belong to the browser
  if (S.tour) return tour(false); fingers.set(e.pointerId, e);
  if (fingers.size > 1) { if (fingers.size === 2) { pinch = spread(); if (ptr.held) worlds[S.at]?.pointer?.('up', ray(e), e); ptr.held = false; ptr.moved = 99; } return; }
  ptr.touch = e.pointerType !== 'mouse'; ptr.down = true; ptr.moved = 0; ptr.sx = ptr.lx = e.clientX; ptr.sy = ptr.ly = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch { } const w = worlds[S.at]; ptr.me = !!ctx.guide?.hit(e.clientX, e.clientY); ptr.held = !ptr.me && S.mode === 'dock' && w?.pointer?.('down', ray(e), e); ndc(e);
});
canvas.addEventListener('pointermove', e => {
  ptr.over = true; const w = worlds[S.at]; if (fingers.has(e.pointerId)) { if (e.pointerType === 'mouse' && !e.buttons) return up(e); fingers.set(e.pointerId, e); }
  if (fingers.size > 1) { const d = spread(); if (d > 20 && pinch > 20) zoom(clamp(pinch / d, .8, 1.25)); pinch = d; return; }
  ctx.guide?.pointer(e.clientX, e.clientY); if (!ptr.down && ctx.guide?.hit(e.clientX, e.clientY)) canvas.style.cursor = 'pointer';
  else if (S.mode === 'map') { if (ptr.down) { chartCam.vt -= (e.clientX - ptr.lx) * .004; chartCam.phi = clamp(chartCam.phi - (e.clientY - ptr.ly) * .003, .12, 1.15); ptr.moved += Math.abs(e.clientX - ptr.lx) + Math.abs(e.clientY - ptr.ly); } else canvas.style.cursor = pickWorld(ray(e)) ? 'pointer' : ''; }
  else if (S.mode === 'dock') {
    if (ptr.down && !ptr.held) { const dx = e.clientX - ptr.lx, dy = e.clientY - ptr.ly; orb.vt -= dx * .0062; orb.vp -= dy * .0045; ptr.moved += Math.abs(dx) + Math.abs(dy); }
    else { w?.pointer?.(ptr.held ? 'drag' : 'move', ray(e), e); canvas.style.cursor = document.body.style.cursor; document.body.style.cursor = ''; }
  } else if (ptr.down) ptr.moved += Math.abs(e.clientX - ptr.lx) + Math.abs(e.clientY - ptr.ly);
  else canvas.style.cursor = S.mode === 'fly' && !ctx.deep.under && pickWorld(ray(e)) ? 'pointer' : '';
  ptr.lx = e.clientX; ptr.ly = e.clientY; ndc(e);
});
const up = e => { if (!fingers.delete(e.pointerId)) return; const [rest] = fingers.values(); if (rest) { ptr.sx = ptr.lx = rest.clientX; ptr.sy = ptr.ly = rest.clientY; return; } if (!ptr.down) return; ptr.down = false; if (e.type !== 'pointerup') ptr.moved = 99; const w = worlds[S.at]; if (ptr.me && ptr.moved < 8) ctx.guide.poke(); else if (S.mode === 'dock') { if (ptr.held) w?.pointer?.('up', ray(e), e); else if (ptr.moved < 6) w?.pointer?.('tap', ray(e), e); } else if (S.mode === 'fly' && ptr.moved < 8) tapFly(ray(e)); else if (S.mode === 'map' && ptr.moved < 8) { const h = pickWorld(ray(e)); if (h) goto(h.id); } ptr.held = false; };
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, up); canvas.addEventListener('pointerleave', () => { if (!ptr.down) ptr.over = false; });
let wind = 0, windT = 0;
canvas.addEventListener('wheel', e => {
  e.preventDefault(); if (S.tour) return; // wheels report pixels, lines or pages; pinching a trackpad arrives as a tiny wheel with ctrl held
  const d = clamp(e.deltaY * [1, 32, 400][e.deltaMode] * (e.ctrlKey ? 5 : 1), -400, 400), now = performance.now(); if (now - windT > 600) wind = 0; windT = now;
  if (S.mode === 'dock') orb.vr += d * .0011; else if (S.mode === 'map') chartCam.z = clamp(chartCam.z * (1 + d * .0008), .45, 1.15); else if (S.mode === 'fly' && !S.auto) { wind = Math.max(0, wind + d); if (wind > 260) { wind = 0; next(); } }
}, { passive: false });
function pickWorld(r) { let best = null, bd = 1e9; for (const w of S.worlds) { const c = V().copy(w.pos).add(V(0, 12, 0)), d = r.ray.distanceToPoint(c); const dist = c.distanceTo(camera.position); if (d < w.r * 1.05 && dist < bd && r.ray.direction.dot(c.clone().sub(camera.position)) > 0) { bd = dist; best = w; } } return best; }
function tapFly(r) { if (ctx.wonders?.tap(r)) return; const w = pickWorld(r); if (w && !ctx.deep.under) goto(w.id); }

// ---- flight ---------------------------------------------------------------
const chartCam = { theta: 0, vt: 0, phi: .62, z: 1 };
const f = { spin: 0, spinDir: 1, yaw: 0, pitch: 0, roll: 0, speed: 0, vel: V(), turn: 0, climb: 0 };
const orb = { theta: 0, phi: 1.2, r: 100, vt: 0, vp: 0, vr: 0, idle: 0 }, cam = { from: V(), fromQ: new THREE.Quaternion(), k: 1, dur: 1.6, pos: V(), q: new THREE.Quaternion(), look: V(), fov: 55, shift: 0, sy: 0 };
const e1 = new THREE.Euler(0, 0, 0, 'YXZ'), v1 = V(), v2 = V(), v3 = V(), m4 = new THREE.Matrix4(), UP = V(0, 1, 0);
function blend(d = 1.8) { cam.from.copy(camera.position); cam.fromQ.copy(camera.quaternion); cam.k = 0; cam.dur = d; }
function facing(v) { f.yaw = Math.atan2(-v.x, -v.z); f.pitch = Math.asin(clamp(v.y / (v.length() || 1), -1, 1)); }

function start() {
  if (S.mode !== 'intro') return; ui.intro(false); const p = V(0, 30, 118); bird.root.position.copy(p); f.yaw = 0; f.pitch = .02; f.speed = 34; bird.clearTrail(); bird.root.visible = true; S.mode = 'fly'; S.flyT = S.t; blend(3.4); ui.hints(); ctx.wonders.began?.();
}
function next() { const i = TOUR.indexOf(S.at || S.last), order = [...TOUR.slice(i + 1), ...TOUR.slice(0, i + 1)]; goto(order.find(id => !S.found.has(id)) || order[0]); }
function goto(id) {
  if (!worlds[id] || (S.mode === 'dock' && S.at === id) || S.mode === 'boot' || S.auto?.id === id) return; canvas.style.cursor = '';
  if (S.mode === 'intro') start(); if (S.mode === 'dock') undock(); if (S.mode === 'map') { ui.map(false); ctx.setting.clear(); blend(2.6); }
  const w = worlds[id], a = bird.root.position.clone(), aim = w.pos.clone().add(w.view.target), dir = a.clone().sub(aim).setY(0); if (dir.lengthSq() < 1) dir.set(0, 0, 1); dir.normalize();
  const side = V(-dir.z, 0, dir.x), rr = w.view.circle ?? w.r * 1.12, end = aim.clone().addScaledVector(dir, rr).add(V(0, w.view.ch ?? 16, 0)), L = a.distanceTo(end);
  v1.set(0, 0, -1).applyQuaternion(bird.root.quaternion);
  const c1 = a.clone().addScaledVector(v1, clamp(L * .35, 12, 130)).add(V(0, 10, 0)), c2 = end.clone().addScaledVector(side, -clamp(L * .3, 10, 110)).add(V(0, 14, 0));
  // Route round the ruby when a straight path would go through it.
  const mid = a.clone().lerp(end, .5); if (id !== 'ruby' && Math.hypot(mid.x, mid.z) < 110 && a.length() > 60) { c1.add(side.clone().multiplyScalar(120)); c2.add(side.clone().multiplyScalar(90)); }
  // Neighbouring worlds are joined by a marigold gate, so go through it.
  const gate = S.last && a.distanceTo(worlds[S.last].pos) < 130 && ctx.gates.between(S.last, id); let curve = new THREE.CubicBezierCurve3(a, c1, c2, end);
  if (gate) { const g = gate.m.position, d = V(0, 0, 1).applyQuaternion(gate.m.quaternion); if (d.dot(w.pos.clone().sub(g)) < 0) d.negate(); d.y = 0; d.normalize(); const g0 = g.clone().addScaledVector(d, -26), g1 = g.clone().addScaledVector(d, 26), ab = g0.clone().sub(a), e2 = g1.clone().sub(end); curve = new THREE.CatmullRomCurve3([a, a.clone().addScaledVector(ab, .45).add(V(0, 8, 0)), g0, g, g1, end.clone().addScaledVector(e2, .4).add(V(0, 8, 0)), end], false, 'centripetal'); }
  S.auto = { id, curve, t: 0, dur: clamp(L / 78, 2.2, 6.8) * (reduced() ? .6 : 1), len: L }; S.auto.curve.arcLengthDivisions = 120;
  S.mode = 'fly'; ui.travel(id); audio.whoosh(S.auto.dur); ctx.guide?.travel(id);
}
function dock(id) {
  const w = worlds[id], first = !S.found.has(id), led = S.tour; S.auto = null; S.mode = 'dock'; if (id === 'ruby') S.tour = false; S.dockT = S.t; S.at = S.last = id; blend(2.2);
  v1.copy(bird.root.position).sub(w.pos).sub(w.view.target); S.circ = Math.atan2(v1.z, v1.x);
  orb.theta = w.view.theta; orb.phi = w.view.phi; orb.r = w.view.r * fit(); orb.vt = orb.vp = orb.vr = 0; orb.idle = 0;
  w.enter?.(); ui.dock(id); audio.scene(id); if (first) collect(id); ctx.guide?.arrive(id, led); mark();
}
function undock() { const w = worlds[S.at]; w?.leave?.(); ctx.guide?.hush(); ui.undock(); S.at = null; audio.scene(null); }
function leave() { if (S.mode !== 'dock') return; const w = worlds[S.at]; undock(); v1.copy(bird.root.position).sub(w.pos).setY(0).normalize(); facing(v1.setY(.05)); f.speed = 46; S.mode = 'fly'; blend(2); bird.root.visible = true; mark(); }
function collect(id) { S.found.add(id); bird.jewel(GEMS[id].css, S.found.size); ui.collect(id, S.found.size); audio.chime(S.found.size); sky.burst(.7); if (S.found.size === 9) setTimeout(() => ctx.wonders.ending(), 5200); }
// The hands-off version: the bird visits every world in turn while captions tell the story.
function tour(on) {
  if (on) { S.tour = true; if (S.mode === 'intro') start(); if (S.mode === 'map') chart(false); goto(TOUR[0]); setTimeout(() => S.tour && ui.say(matchMedia('(pointer:coarse)').matches ? 'Tap anywhere to stop and look around.' : 'Click or press any key to stop and look around.', 5000), 700); }
  else if (S.tour) { S.tour = false; if (S.mode === 'dock') ui.dock(S.at); else { S.auto = null; ui.travel(null); } }
}
function chart(on) {
  if (on === (S.mode === 'map') || S.mode === 'intro' || S.mode === 'boot') return;
  if (on) { S.tour = false; if (S.mode === 'dock') undock(); S.auto = null; ui.travel(null); ui.prompt(null); S.mode = 'map'; chartCam.z = 1; chartCam.vt = 0; blend(reduced() ? .6 : 3); ui.map(true); audio.chime(4); mark(); }
  else { ctx.setting.clear(); ui.map(false); S.mode = 'fly'; if (bird.root.position.y < SEA + 20) bird.root.position.y = 20; blend(2.4); mark(); }
}
// The browser's Back closes whatever is open before it leaves the site. One extra history entry stands for "something is open".
const alone = self === top, open = () => !!document.querySelector('dialog[open]') || S.mode === 'dock' || S.mode === 'map';
function mark() {
  try {
    const home = location.pathname + location.search, url = S.at ? '#' + slug(S.at) : home, now = open();
    if (history.state?.open !== undefined) history.replaceState({ open: +now }, '', url);
    else if (now && alone) { history.replaceState({ base: 1 }, '', home); history.pushState({ open: 1 }, '', url); }
    else history.replaceState(null, '', url);
  } catch { } // some embeds do not allow it, and nothing depends on it
}
addEventListener('popstate', e => {
  if (e.state?.open || S.mode === 'boot') return; const d = document.querySelector('dialog[open]');
  if (d) d.close(); else if (S.mode === 'dock') { S.tour = false; leave(); } else if (S.mode === 'map') chart(false); else { if (e.state?.base) history.back(); return; }
  if (open()) mark();
});
ctx.mark = mark; ctx.hush = () => clearTimeout(soon);
function roll(d) { f.spin = 1; f.spinDir = d; const v = V(0, 0, -1).applyQuaternion(bird.root.quaternion); ctx.gates.puff(bird.root.position, v); audio.note(6, .2); audio.note(9, .16); f.speed = Math.max(f.speed, 90); }
const slug = id => byId[id].short.toLowerCase().replace(/[^a-z]+/g, '-');
ctx.slug = slug;
const fit = () => innerWidth / innerHeight < .8 ? 1.42 : innerWidth / innerHeight < 1.2 ? 1.2 : 1;

function fly(dt) {
  const b = bird.root;
  if (S.auto) {
    const A = S.auto; A.t = Math.min(1, A.t + dt / A.dur); const u = A.t < .5 ? 2 * A.t * A.t * (1.5 - A.t) * 1 : 0, k = ease2(A.t); A.curve.getPointAt(k, v1); f.vel.copy(v1).sub(b.position); const sp = f.vel.length() / Math.max(dt, 1e-3);
    if (f.vel.lengthSq() > 1e-6) { v2.copy(f.vel).normalize(); const y0 = f.yaw; const ty = Math.atan2(-v2.x, -v2.z); let dy = ((ty - y0 + Math.PI * 3) % TAU) - Math.PI; f.yaw += dy * Math.min(1, dt * 5); f.turn = damp(f.turn, clamp(dy * 3.2, -1, 1), 4, dt); f.pitch = damp(f.pitch, Math.asin(v2.y) * .8, 4, dt); f.climb = v2.y; }
    b.position.copy(v1); f.speed = damp(f.speed, sp, 6, dt); if (A.t >= 1) return dock(A.id);
    if (steering() > .5 && A.t < .8 && !S.tour) { S.auto = null; ui.travel(null); }
  } else {
    let tx = 0, ty = 0;
    if (ptr.down) { tx = clamp((ptr.lx - ptr.sx) / 90, -1, 1); ty = clamp(-(ptr.ly - ptr.sy) / 90, -1, 1); }
    if (keys.a || keys.arrowleft) tx = -1; if (keys.d || keys.arrowright) tx = 1; if (keys.arrowup) ty = .8; if (keys.arrowdown) ty = -.8;
    // Left alone, the bird drifts round the islands by itself.
    f.idle = tx || ty || ptr.down || keys.w || keys[' '] ? 0 : (f.idle || 0) + dt;
    if (f.idle > 2.5) { const p = b.position, a = Math.atan2(p.x, -p.z), R = Math.hypot(p.x, p.z), h = -(a + Math.PI / 2) + clamp((R - 235) / 90, -1, 1) * -1.1, d = ((h - f.yaw + Math.PI * 5) % TAU) - Math.PI; tx = clamp(-d * .8, -.45, .45); ty = clamp((26 - p.y) / 90, -.4, .4); }
    f.turn = damp(f.turn, tx, 3.2, dt); f.climb = damp(f.climb, ty, 3, dt);
    const rad = Math.hypot(b.position.x, b.position.z); if (rad > 640) { const home = Math.atan2(b.position.x, b.position.z); let d = ((home - f.yaw + Math.PI * 3) % TAU) - Math.PI; f.yaw += d * dt * smooth(640, 760, rad) * 1.6; }
    f.yaw -= f.turn * dt * 1.05; f.pitch = damp(f.pitch, f.climb * .75 + (b.position.y > 0 ? -.5 * smooth(110, 170, b.position.y) : .6 * smooth(262, 305, -b.position.y)), 2.6, dt);
    const go = ptr.down || keys.w || keys[' '], want = keys.s ? 9 : keys.shift ? 150 : go ? 88 : 24; f.speed = damp(f.speed, want, go ? 1.6 : 1.1, dt);
    v1.set(-Math.sin(f.yaw) * Math.cos(f.pitch), Math.sin(f.pitch), -Math.cos(f.yaw) * Math.cos(f.pitch)); b.position.addScaledVector(v1, f.speed * dt);
    // the central stone is solid
    const dr = b.position.length(); if (dr < 40 && b.position.y > -14) b.position.setLength(40);
  }
  f.roll = damp(f.roll, -f.turn * .95, 4, dt); f.spin = Math.max(0, f.spin - dt * 1.25); e1.set(f.pitch, f.yaw, f.roll + ease(f.spin) * TAU * f.spinDir); b.quaternion.setFromEuler(e1);
  bird.update(dt, { speed: f.speed, turn: f.turn, climb: f.climb });
  let near = null, nd = 1e9; for (const w of S.worlds) { const d = b.position.distanceTo(w.pos); if (d < nd) { nd = d; near = w; } } S.near = !S.auto && nd < (near.r * 2.1) ? near : null; ui.prompt(S.found.size || S.t - S.flyT > 3 ? S.near?.id : null); S.nearest = near;
  if (S.auto) S.near = null;
}
const steering = () => (keys.a || keys.d || keys.arrowleft || keys.arrowright || keys.arrowup || keys.arrowdown) ? 1 : 0;
const ease2 = t => { const a = .18; return t < a ? t * t / (2 * a * (1 - a)) * 1 : t > 1 - a ? 1 - (1 - t) * (1 - t) / (2 * a * (1 - a)) : (t - a / 2) / (1 - a); };

function perch(dt) { // while docked, the bird circles the world
  const w = worlds[S.at], b = bird.root; if (w.hideBird?.()) { b.visible = false; bird.clearTrail(); return; } b.visible = true;
  const rr = w.view.circle ?? w.r * 1.12; S.circ += dt * .22; v1.copy(w.pos).add(w.view.target).add(V(Math.cos(S.circ) * rr, (w.view.ch ?? 16) + Math.sin(S.circ * 2 + S.t * .3) * 3, Math.sin(S.circ) * rr));
  v2.copy(v1).sub(b.position); b.position.lerp(v1, 1 - Math.exp(-3 * dt)); const ty = Math.atan2(Math.sin(S.circ), -Math.cos(S.circ)); let d = ((ty - f.yaw + Math.PI * 3) % TAU) - Math.PI; f.yaw += d * Math.min(1, dt * 3); f.roll = damp(f.roll, -.35, 2, dt); f.pitch = damp(f.pitch, 0, 2, dt); e1.set(f.pitch, f.yaw, f.roll); b.quaternion.setFromEuler(e1); bird.update(dt, { speed: 20, turn: .3, calm: true });
}

function moveCamera(dt) {
  let fov = 55, sx = 0, sy = 0; const W = innerWidth, H = innerHeight, wide = beside();
  if (S.mode === 'dock') {
    const w = worlds[S.at], o = w.camera?.(dt, cam);
    if (!o) {
      const k = Math.exp(-7 * dt), e = 1 - k; orb.idle += dt; if (ptr.down) orb.idle = 0; if (S.tour) { orb.theta += .11 * dt; orb.r = damp(orb.r, w.view.r * fit() * .86, .3, dt); } else if (orb.idle > 3 && !reduced()) orb.theta += .035 * dt * smooth(3, 6, orb.idle); orb.theta += orb.vt * e; orb.phi = clamp(orb.phi + orb.vp * e, .25, w.view.maxPhi ?? 1.62); orb.r = clamp(orb.r * (1 + orb.vr * e), w.view.min, w.view.max * fit()); orb.vt *= k; orb.vp *= k; orb.vr *= k;
      v1.copy(w.pos).add(w.view.target); cam.pos.setFromSphericalCoords(orb.r, orb.phi, orb.theta).add(v1); m4.lookAt(cam.pos, v1, UP); cam.q.setFromRotationMatrix(m4); fov = 42;
    } else fov = o.fov ?? 50;
    if (ui.panelOpen()) wide ? sx = (H <= 520 ? Math.min(400, W * .44) : Math.min(430, W * .36)) / 2 : sy = H * .22;
  } else if (S.mode === 'intro' || S.mode === 'boot') {
    const a = S.t * .06 + .35, R = wide ? 96 : 196; cam.pos.set(Math.sin(a) * R, (wide ? 6 : 26) + Math.sin(S.t * .2) * 4, Math.cos(a) * R); m4.lookAt(cam.pos, V(0, wide ? 5 : 16, 0), UP); cam.q.setFromRotationMatrix(m4); fov = 50; if (wide) sx = -W * .17; else sy = H * .32; // upright phones: the stone sits above the words
  } else if (S.mode === 'map') {
    chartCam.vt *= Math.exp(-5 * dt); chartCam.theta += chartCam.vt * (1 - Math.exp(-5 * dt)) + (ptr.down || reduced() ? 0 : dt * .022); const asp = W / H, D = (asp < 1 ? 1160 / Math.pow(asp, .62) : 1260) * chartCam.z; fov = asp < 1 ? 58 : 44; sy = asp < 1 ? H * .1 : H * .045; if (wide) sx = 90;
    cam.pos.setFromSphericalCoords(D, chartCam.phi, chartCam.theta); m4.lookAt(cam.pos, V(0, -10, 0), UP); cam.q.setFromRotationMatrix(m4);
  } else {
    const b = bird.root, back = 9.5 + f.speed * .035 + (S.auto ? 3 : 0); v1.set(0, 0, -1).applyQuaternion(b.quaternion); v2.copy(v1).setY(v1.y * .55).normalize();
    cam.pos.copy(b.position).addScaledVector(v2, -back).add(V(0, 3.4, 0)); v3.copy(b.position).addScaledVector(v2, 16).add(V(0, 1.2, 0)); m4.lookAt(cam.pos, v3, UP); cam.q.setFromRotationMatrix(m4); cam.q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), f.roll * .22)); fov = 58 + smooth(40, 150, f.speed) * 20;
  }
  if (cam.k < 1) { cam.k = Math.min(1, cam.k + dt / cam.dur); const k = ease(cam.k); camera.position.lerpVectors(cam.from, cam.pos, k); camera.quaternion.slerpQuaternions(cam.fromQ, cam.q, k); }
  else if (S.mode === 'fly') { const k = 1 - Math.exp(-7 * dt); camera.position.lerp(cam.pos, S.auto ? 1 - Math.exp(-9 * dt) : k); camera.quaternion.slerp(cam.q, k); }
  else { camera.position.copy(cam.pos); camera.quaternion.copy(cam.q); }
  cam.fov = damp(cam.fov, fov, 2.4, dt); cam.shift = damp(cam.shift, sx, 3, dt); cam.sy = damp(cam.sy, sy, 3, dt); if (S.snap) { cam.fov = fov; cam.shift = sx; cam.sy = sy; }
  camera.fov = cam.fov; camera.setViewOffset(W, H, Math.round(cam.shift), Math.round(cam.sy), W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}

const focus = V(), CHART = { bloom: .5, haze: .13, top: '#06133a', mid: '#0b2a5e', acc: '#124a78', low: '#1c7388', fog: '#0a234f', sun: '#ffe2b4', key: 2.6, hemi: '#cfe2ff', ground: '#1a3a70', stars: .7, band: .9 };
S.step = dt => {
  S.t += dt; G.uTime.value = S.t; S.speed = f.speed;
  if (S.mode === 'fly') fly(dt); else if (S.mode === 'dock') perch(dt); else if (S.mode === 'map') bird.update(dt, { speed: 0, calm: true });
  if (S.tour && S.mode === 'dock' && !ui.reading() && (ctx.guide ? ctx.guide.done(S.t - S.dockT) : S.t - S.dockT > 7)) goto(TOUR[TOUR.indexOf(S.at) + 1]);
  moveCamera(dt);
  let best = null, bd = 1e9; for (const w of S.worlds) {
    const d = camera.position.distanceTo(w.pos); if (d < bd) { bd = d; best = w; } const on = d < 1020 || S.mode === 'map'; w.group.visible = on; const near = d < 250;
    if (on) w.update?.(S.t, dt, near, S.at === w.id, d);
    if (w.gem) { // each world lies folded flat until you come close, then stands up like a page of a pop-up book
      if (!w.up && (d < 300 || S.mode === 'map' || S.at === w.id)) { w.up = true; w.popV = 0; if (S.mode === 'fly' && d < 320) audio.fold(); }
      if (w.up && (w.pop !== 1 || w.popV)) { if (S.snap || reduced()) { w.pop = 1; w.popV = 0; } else { const h = Math.min(dt, .034); w.popV += ((1 - w.pop) * 15 - w.popV * 3.6) * h; w.pop += w.popV * h; if (Math.abs(1 - w.pop) < .001 && Math.abs(w.popV) < .004) { w.pop = 1; w.popV = 0; } } w.group.scale.y = Math.max(.05, w.pop); }
      w.gem.visible = w.halo.visible = on; const got = S.found.has(w.id); w.gem.rotation.y = S.t * .5; w.gem.position.y = w.pos.y + w.gemBase.y + Math.sin(S.t * .9 + w.pos.x) * 1.2; w.halo.position.copy(w.gem.position); w.halo.material.opacity = damp(w.halo.material.opacity, got ? .22 : .5 + Math.sin(S.t * 2) * .1, 2, dt); }
  }
  focus.copy(best && bd < 280 ? best.pos : bird.root.position); G.uSunDir.value.copy(V(0, 30, 0).sub(camera.position)).normalize();
  if (S.mode === 'intro' || S.at === 'ruby' || (best?.id === 'ruby' && bd < 160)) G.uSunDir.value.set(.35, .45, -.8).normalize(); if (S.mode === 'map') G.uSunDir.value.set(.2, 1, .1).normalize();
  sky.update(dt, camera, S.worlds, S.snap, focus, S.mode === 'map' ? [CHART, 60] : ctx.deep?.under ? [ABYSS, 14] : S.mode === 'intro' ? [VOID, 5] : null, S.mode === 'intro' ? 3 : 1); if (ctx.deep) ctx.deep.lamps.value = sky.cur.lamps; ctx.wonders?.update(S.t, dt); ctx.setting?.update(S.t, dt); ctx.gates?.update(S.t, dt); ctx.deep?.update(S.t, dt);
  eng.bloom.strength = sky.cur.bloom * (S.dim ?? 1); document.body.classList.toggle('light', sky.cur.fog.r + sky.cur.fog.g + sky.cur.fog.b > 1.15);
  const g = eng.grade; g.uSpeed.value = damp(g.uSpeed.value, S.mode === 'fly' && !reduced() ? smooth(55, 150, f.speed) * .85 : 0, 3, dt); g.uFlash.value = damp(g.uFlash.value, 0, 2.2, dt); g.uIris.value = damp(g.uIris.value, S.iris ?? 1, 2.6, dt); g.uGlass.value = damp(g.uGlass.value, S.glass ?? 0, 3, dt);
  ctx.guide?.update(dt); audio.update(dt, f.speed, S.mode, ctx.guide?.talking ? .42 : ui.reading() ? .4 : 1); ui.update(dt, camera, worlds); if ((paintT -= dt) < 0) { paintT = .2; ui.paint(VOID.ui); }
};
let paintT = 0;
S.goto = goto; S.chart = chart; S.chartCam = chartCam; S.roll = roll; S.dock = dock; S.eng = eng; S.camera = camera; S.f = f; S.orb = orb; S.cam = cam; S.start = start; S.leave = leave; S.w = worlds; S.bird = bird;
S.jump = (id, o = {}) => { if (S.mode === 'dock') undock(); ui.intro(false); const w = worlds[id]; bird.root.position.copy(w.pos).add(w.view.target).add(V(w.r, 16, 0)); dock(id); Object.assign(orb, o); cam.k = 1; S.snap = true; S.step(.016); S.snap = false; };

Promise.race([document.fonts.load("40px 'Rozha One'", 'Manikमाणिक').then(() => document.fonts.ready).catch(() => { }), wait(5000)]).then(build).then(() => {
  bird.root.visible = false; S.mode = 'intro'; S.iris = 1; ui.ready(); S.ready = true;
  const h = location.hash.slice(1), w = STONES.find(s => slug(s.id) === h); if (w && !STILL) ui.want(w.id);
}).catch(e => { console.error(e); ui.fail(); });
let last = performance.now(), bootNext = 0, idle = 0; // while the worlds are being built, drawing yields to building
if (!STILL) eng.renderer.setAnimationLoop(now => { const dt = Math.min(.05, (now - last) / 1000), real = (now - last) / 1000; last = now; if (document.hidden) return; if (ui.reading() && !ctx.guide?.talking && ++idle % 3) { last -= dt * 1000; return; } if (S.mode === 'boot') { if (now < bootNext) return; bootNext = now + 60 + real * 2500; } S.step(dt); eng.render(); if (S.mode !== 'boot' && !ui.reading()) eng.govern(real); });
addEventListener('hashchange', () => { const w = STONES.find(s => slug(s.id) === location.hash.slice(1)); if (S.mode === 'intro') ui.want(w?.id); else if (w && w.id !== S.at) goto(w.id); });
