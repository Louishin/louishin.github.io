// PuranPaper: the churning of the ocean of milk, as a pop-up book you can work.
import * as THREE from '../../vendor/three.module.js';
import { V, C, TAU, paper, cut, svgish, polyShape, merge, mesh, tinted, rng, damp, clamp, smooth, easeOut, glow, lerp } from '../kit.js';

export const palette = { bloom: 0.34, top: '#171a5c', mid: '#5b2f8f', low: '#ffb648', fog: '#7a4a86', sun: '#ffe0a0', key: 2.7, hemi: '#ffd9a8', ground: '#2b2a72', stars: 1.2, band: .7 };
// a ring of paper standing on edge, its top cut into waves
function band(R, h, n, amp, kind, seg = 240) {
  const p = [], id = []; for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, u = (i / seg * n) % 1; const w = kind === 'wave' ? amp * (Math.pow(Math.abs(Math.sin(u * Math.PI)), .6) + .25 * Math.sin(a * 5)) : kind === 'cloud' ? amp * (.55 + .45 * Math.abs(Math.sin(u * TAU))) * (0.75 + .5 * Math.sin(a * 3 + R)) : amp; const x = Math.cos(a), z = Math.sin(a); p.push(x * R, -12, z * R, x * (R - 1.1), h + w, z * (R - 1.1)); if (i < seg) { const k = i * 2; id.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
}
const S2 = f => svgish(f);
const TREASURE = {
  moon: ['Chandra, the Moon', '#fff3cf', s => { s.absarc(0, 0, 3, .75, TAU - .75, false); s.absarc(1.7, 0, 2.2, -1.95, 1.95, true); }],
  conch: ['The conch', '#ffe3d6', s => { s.moveTo(0, -3.4); s.bezierCurveTo(1.6, -2, 3, 0, 2.3, 1.5); s.bezierCurveTo(1.9, 2.8, .4, 3, -.2, 2.5); s.bezierCurveTo(-.4, 3.1, -1.2, 3, -1.2, 2.3); s.bezierCurveTo(-2.6, 1.8, -2.2, -.6, 0, -3.4); }],
  lotus: ['The lotus of Lakshmi', '#ff6f91', s => { s.moveTo(0, -1.8); for (const [x, y, k] of [[3.6, -.4, 1], [2.9, 1.8, .8], [0, 3.4, 0]]) { s.quadraticCurveTo(x * .9 + k, y - 1.3, x, y); s.quadraticCurveTo(x * .55, y - .5, x * .42, y - 1.25 - k * .2); } for (const [x, y] of [[-2.9, 1.8], [-3.6, -.4]]) { s.quadraticCurveTo(x * .55, y - .7, x, y); s.quadraticCurveTo(x * .9, y - 1.2, x * .5, y - 1.4); } s.lineTo(0, -1.8); }],
  horse: ['Uchchaihshravas, the white horse', '#fdf6ea', s => { s.moveTo(-3.2, -3); s.lineTo(-2.5, -3); s.lineTo(-2.2, -.9); s.lineTo(.6, -.7); s.lineTo(1.6, -2.7); s.lineTo(2.3, -2.6); s.lineTo(1.7, -.2); s.quadraticCurveTo(2.3, .9, 2.4, 1.8); s.lineTo(3.7, 1.5); s.lineTo(3.9, 2.1); s.lineTo(2.5, 3.2); s.lineTo(2.2, 3.8); s.lineTo(1.8, 3.2); s.quadraticCurveTo(.6, 2.5, .2, 1.1); s.lineTo(-2, 1); s.quadraticCurveTo(-3.6, 1.6, -4.3, -.6); s.quadraticCurveTo(-3.2, .4, -2.9, -.4); }],
  elephant: ['Airavata, the white elephant', '#f4ecff', s => { s.moveTo(-3, -2.8); s.lineTo(-1.8, -2.8); s.lineTo(-1.7, -1); s.lineTo(.3, -1); s.lineTo(.4, -2.8); s.lineTo(1.6, -2.8); s.lineTo(1.7, -.4); s.quadraticCurveTo(2.6, -.6, 3, -2); s.quadraticCurveTo(3.3, -3.1, 4.2, -2.7); s.lineTo(4, -2.2); s.quadraticCurveTo(3.7, -2.2, 3.7, -1.4); s.quadraticCurveTo(3.8, 1.2, 2.7, 2.2); s.quadraticCurveTo(1.4, 3.1, .3, 2); s.quadraticCurveTo(-3, 2.4, -3.4, 0); s.lineTo(-3.8, -1.4); s.lineTo(-3.3, -.8); }],
  tree: ['Kalpavriksha, the wishing tree', '#7fc46a', s => { s.moveTo(-.9, -3.4); s.lineTo(.9, -3.4); s.quadraticCurveTo(.3, -1.6, .6, -.6); s.bezierCurveTo(3.2, -1.6, 4.2, 1, 2.6, 1.6); s.bezierCurveTo(3, 3.4, 1, 3.9, .2, 3.1); s.bezierCurveTo(-1, 4.1, -3.2, 3.2, -2.6, 1.6); s.bezierCurveTo(-4.3, 1, -3.1, -1.7, -.6, -.6); s.quadraticCurveTo(-.3, -1.6, -.9, -3.4); }],
  jewel: ['Kaustubha, the ruby', '#ff1f4b', s => { s.moveTo(-1.8, 2.4); s.lineTo(1.8, 2.4); s.lineTo(3.1, .7); s.lineTo(0, -3); s.lineTo(-3.1, .7); }],
  nectar: ['Amrita, the nectar of immortality', '#ffc42e', s => { s.moveTo(-1.3, -3); s.lineTo(1.3, -3); s.lineTo(1, -2.3); s.bezierCurveTo(3.4, -1.6, 3.2, 1, 1.1, 1.5); s.lineTo(1.7, 2.3); s.lineTo(.5, 2.3); s.lineTo(0, 3.7); s.lineTo(-.5, 2.3); s.lineTo(-1.7, 2.3); s.lineTo(-1.1, 1.5); s.bezierCurveTo(-3.2, 1, -3.4, -1.6, -1, -2.3); }],
};
// shadow-puppet figure hauling on the serpent
const puller = S2(s => { s.moveTo(-1.5, -4); s.lineTo(-.5, -4); s.lineTo(-.2, -1.9); s.lineTo(.8, -3.9); s.lineTo(1.8, -4); s.lineTo(1.1, -1); s.quadraticCurveTo(1.3, .1, .8, .9); s.lineTo(3, 1.05); s.lineTo(4.3, 1.5); s.lineTo(4.2, 2); s.lineTo(2.9, 1.7); s.lineTo(.7, 1.9); s.quadraticCurveTo(1.15, 2.4, 1, 3.1); s.lineTo(1.35, 3.6); s.lineTo(.7, 3.65); s.lineTo(.35, 4.9); s.lineTo(-.15, 5.2); s.lineTo(-.45, 3.7); s.quadraticCurveTo(-.9, 3.1, -.4, 2.3); s.quadraticCurveTo(-1.5, 2.1, -1.5, .4); s.lineTo(-1.9, -1.4); s.lineTo(-1.2, -1.6); });

export async function create({ group, ui, audio, S }) {
  const r = rng(21), root = new THREE.Group(); group.add(root);
  // ocean
  const sea = [], cols = ['#fff4dd', '#d7ead9', '#9fd0cb', '#5fb0bb', '#35889f', '#225f86', '#1c3f73', '#1a2a63'];
  cols.forEach((c, i) => { const m = mesh(band(17 + i * 5.6, -3.5 - i * 1.25, 16 + i * 5, 2.4 + (i % 2) * .6, 'wave'), paper(c, { side: THREE.DoubleSide, flat: false, scale: .13, emissive: c, ei: .3 }), 0, 0, 0); root.add(m); sea.push(m); });
  // clouds hem the stage
  const clouds = []; ['#f7a76c', '#e5738a', '#8c4aa0', '#4a358c'].forEach((c, i) => { const m = mesh(band(64 + i * 5, -13 + i * 3.2, 14 + i * 3, 7, 'cloud'), paper(c, { side: THREE.DoubleSide, flat: false, scale: .1, emissive: c, ei: .22 })); root.add(m); clouds.push(m); });

  // Mount Mandara: stacked contour sheets on the tortoise's back
  const spin = new THREE.Group(); root.add(spin); const ml = ['#6c2a3c', '#8f3a3d', '#b85a3c', '#d9803f', '#eba94c', '#f6cb72', '#fbe3a8', '#fff5dc'], mg = []; let y = -2;
  for (let i = 0; i < 15; i++) { const R = 11.2 * Math.pow(1 - i / 16.5, .82), n = 26, pts = []; for (let j = 0; j < n; j++) { const a = j / n * TAU; const q = R * (1 + .16 * Math.sin(a * 3 + i * .35) + .1 * Math.sin(a * 7 - i * .5)); pts.push([Math.cos(a) * q, Math.sin(a) * q]); } const g = cut(polyShape(pts), 1.75); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); mg.push(tinted(g, ml[Math.min(7, i / 15 * 8 | 0)])); y += 2.05; }
  for (let i = 0; i < 46; i++) { const a = r() * TAU, k = 1 + (r() * 9 | 0), R = 11.2 * Math.pow(1 - k / 16.5, .82) * .97; const g = new THREE.ConeGeometry(.5, 2, 4).translate(Math.cos(a) * R, -2 + k * 2.05 + 1.6, Math.sin(a) * R); mg.push(tinted(g, r() > .5 ? '#3f7a52' : '#75a04f')); }
  const temple = [[2.6, 1], [2, 1], [1.7, 1.6], [1.25, 1.5], [.8, 1.4], [.3, 1.6]]; let ty = y - 1.2; for (const [w, h] of temple) { mg.push(tinted(new THREE.CylinderGeometry(w * .82, w, h, 8).translate(0, ty + h / 2, 0), '#ffd25e')); ty += h; }
  spin.add(mesh(merge(mg), paper('#fff', { vc: 1, scale: .2 })));
  const flag = mesh(cut(polyShape([[0, 0], [3.2, -.8], [0, -1.7]]), .1), paper('#e0243f', { side: THREE.DoubleSide }), 0, ty + 2.6, 0); spin.add(mesh(new THREE.CylinderGeometry(.08, .08, 3), paper('#fff4dd'), 0, ty + 1.2, 0), flag);

  // Kurma, the tortoise who holds the mountain up
  const kurma = new THREE.Group(); kurma.position.y = -7; root.add(kurma); const sh = []; for (let i = 0; i < 5; i++) sh.push(tinted(new THREE.CylinderGeometry(14 - i * 1.9 - 1, 14.6 - i * 1.7, 1.5, 12).translate(0, i * 1.3, 0), ['#2f6b4f', '#44855a', '#6aa466', '#98bf73', '#cfd98a'][i])); kurma.add(mesh(merge(sh), paper('#fff', { vc: 1, scale: .2 })));
  const flip = []; for (const [a, l] of [[.6, 1], [2.5, 1], [3.8, 1], [5.6, 1]]) { const f = mesh(cut(S2(s => { s.moveTo(0, -1.6); s.quadraticCurveTo(5, -3, 8, 0); s.quadraticCurveTo(5, 1.6, 0, 1.6); }), .8), paper('#44855a'), Math.cos(a) * 12, 0, Math.sin(a) * 12); f.rotation.set(-Math.PI / 2, 0, -a); kurma.add(f); flip.push(f); }

  // Vasuki: one long body wound round the mountain and out to the pullers
  const path = t => { // t 0..1
    const A = .24, Bq = .76; if (t < A) { const k = t / A; return V(lerp(-46, -9.6, k), 9 + Math.sin(k * 9) * 1.1 * (1 - k), 8.6); } if (t > Bq) { const k = (t - Bq) / (1 - Bq); return V(lerp(9.6, 46, k), 12 + Math.sin(k * 9) * 1.1 * k, 8.6 * (1 - k * .0)); }
    const k = (t - A) / (Bq - A), a = Math.PI * .73 - k * (TAU * 2 + Math.PI * .46), R = 11.6 - k * 2.4; return V(Math.cos(a) * R, 9 + k * 3 + Math.sin(k * 3.14) * .5, Math.sin(a) * R * 1.02);
  };
  const N = 200, snakeGeo = new THREE.CylinderGeometry(1.15, 1.15, .7, 9), snake = new THREE.InstancedMesh(snakeGeo, paper('#fff', { scale: .5, grain: .15 }), N); snake.castShadow = snake.receiveShadow = true; snake.frustumCulled = false; root.add(snake); const sc = [C('#1fa07a'), C('#f2c23c'), C('#127a68'), C('#e8472f')];
  const mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = V(0, 1, 0), a1 = V(), a2 = V(), one = V(1, 1, 1); for (let i = 0; i < N; i++) snake.setColorAt(i, sc[i % 6 < 3 ? 0 : i % 6 === 3 ? 1 : i % 6 === 4 ? 2 : 1]);
  // the serpent's five hoods
  const hood = new THREE.Group(); root.add(hood); for (let i = -2; i <= 2; i++) { const h = new THREE.Group(); h.add(mesh(cut(S2(s => { s.moveTo(-.7, -2); s.bezierCurveTo(-2.6, 0, -2.2, 3.4, 0, 4.6); s.bezierCurveTo(2.2, 3.4, 2.6, 0, .7, -2); }), .5), paper('#1fa07a')), mesh(cut(S2(s => { s.moveTo(-.4, -1.2); s.bezierCurveTo(-1.4, 0, -1.2, 2.4, 0, 3.3); s.bezierCurveTo(1.2, 2.4, 1.4, 0, .4, -1.2); }), .5), paper('#f2c23c'), 0, 0, .3), mesh(new THREE.OctahedronGeometry(.5), paper('#e8243f', { emissive: '#a00', ei: .8 }), 0, 3, .8)); h.rotation.z = -i * .42; h.position.set(i * 1.3, -Math.abs(i) * .5, -Math.abs(i) * .4); hood.add(h); }
  // devas on one side, asuras on the other
  const folk = []; for (const side of [-1, 1]) for (let i = 0; i < 6; i++) { const g = new THREE.Group(), c = side < 0 ? ['#ffd25e', '#ffefc2'][i % 2] : ['#d93a3a', '#7a2a6c'][i % 2]; const b = mesh(cut(puller, .6), paper(c)); b.scale.x = -side; const sash = mesh(cut(polyShape([[-1.4, -.6], [1.2, -.2], [1, .4], [-1.5, 0]]), .9), paper(side < 0 ? '#c4143a' : '#f2a127')); g.add(b, sash); g.position.set(side * (20 + i * 4.6), 0, 8.6 + (i % 2 ? 1.5 : -1.5)); root.add(g); folk.push({ g, side, i }); }
  // each side stands on a cloud raft
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const m = mesh(band(1, 0, 1, 0, 'x', 3)); m.visible = false; const raft = mesh(cut(S2(q => { q.moveTo(-15, 0); for (let i = 0; i < 6; i++) q.absarc(-12.5 + i * 5, 0, 2.5, Math.PI, 0, true); q.lineTo(15, -3); q.lineTo(-15, -3); }), 1.6), paper(['#fff4dd', '#ffd9b0', '#f7a76c'][j], { scale: .14 }), s * 32, -1.2 - j * .9, 8.6 + (j - 1) * 3.4); root.add(raft); }

  // what came up
  const T = Object.entries(TREASURE).map(([k, [name, col, f]], i) => { const g = new THREE.Group(), m = mesh(cut(S2(f), .45, 14), paper(col, { emissive: col, ei: .25 })); const rim = mesh(cut(S2(f), .3, 14), paper('#8c2a4a'), .18, -.18, 0); rim.scale.setScalar(1.07); g.add(m, rim); g.scale.setScalar(.001); root.add(g); return { g, name, i, on: 0, k: 0 }; });
  const sun = glow('#ffcf6a', 120, .3); sun.position.y = 26; root.add(sun);
  const spray = []; for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(.35 + r() * .5, 6), paper(['#fff4dd', '#9fd0cb', '#ffd25e'][i % 3], { side: THREE.DoubleSide })); m.visible = false; root.add(m); spray.push({ m, v: V(), l: 0 }); }

  let churn = 0, vel = 0, power = 0, idx = 0, off = 0, auto = 5;
  function pull() { vel += 2.6; power = 1; const t = T[idx % T.length]; idx++; T.forEach(o => { if (idx > T.length && o === t) o.k = 0; }); t.on = 1; t.k = 0; t.a = idx * 2.4; ui.say(t.name, 2600); audio.hit(62, .5); for (let i = 0; i < 6; i++) audio.note(4 + i * 2 % 9, .12, 0); [0, 2, 4, 6].forEach((d, i) => setTimeout(() => audio.note(5 + d, .22), 120 * i)); for (const s of spray) { s.l = 1 + r(); s.m.visible = true; const a = r() * TAU; s.m.position.set(Math.cos(a) * 13, -2, Math.sin(a) * 13); s.v.set(Math.cos(a) * (4 + r() * 8), 13 + r() * 14, Math.sin(a) * (4 + r() * 8)); } }
  return {
    r: 62, view: { target: V(0, 8, 0), r: 98, theta: .12, phi: 1.22, min: 46, max: 165, circle: 66, ch: 18, maxPhi: 1.5 }, gemAt: V(0, 50, 0), pull,
    tools(el) { el.innerHTML = '<button>Pull the serpent</button>'; el.firstChild.onclick = pull; }, pointer(type, ray) { if (type === 'tap') { pull(); return true; } },
    enter() { auto = 3; },
    update(t, dt, near, here) {
      if (here && (auto -= dt) < 0 && idx < 3) { pull(); auto = 6; }
      power = damp(power, 0, .7, dt); vel = damp(vel, 0, 1.1, dt); const amp = .35 + power * .9; churn = Math.sin(t * (.9) + off) * amp + (off += vel * dt * .4, 0); spin.rotation.y = damp(spin.rotation.y, churn, 5, dt); flag.rotation.y = Math.sin(t * 3) * .4;
      const slide = -spin.rotation.y * .028;
      for (let i = 0; i < N; i++) { const u = clamp((i + .5) / N + slide * smooth(0, .1, i / N) * smooth(1, .9, i / N), .001, .998); a1.copy(path(u)); a2.copy(path(Math.min(1, u + .004))).sub(a1).normalize(); qt.setFromUnitVectors(up, a2); const s = i < 8 ? .35 + i * .08 : 1; one.set(s, 1.32, s); mt.compose(a1, qt, one); snake.setMatrixAt(i, mt); } snake.instanceMatrix.needsUpdate = true;
      const he = path(.998); hood.position.set(he.x + 1 + slide * 60, he.y + 1.6 + Math.sin(t * 1.4) * .4, he.z); hood.rotation.y = .5 + Math.sin(t * .6) * .2;
      folk.forEach(({ g, side, i }) => { const p = spin.rotation.y * side; g.position.y = 6.1 + (side > 0 ? 2.2 : -.4) + Math.sin(t * 2 + i) * .12; g.rotation.z = side * (.1 + p * .2); g.position.x = side * (20 + i * 4.6) + spin.rotation.y * 1.6; });
      sea.forEach((m, i) => { m.rotation.y += dt * (i % 2 ? 1 : -1) * (.035 + .02 * i * .3 + power * .25 / (1 + i * .3)); m.position.y = Math.sin(t * 1.1 + i * .8) * (.35 + power * 1.1); }); clouds.forEach((m, i) => { m.rotation.y += dt * (i % 2 ? .012 : -.016); m.position.y = Math.sin(t * .4 + i) * .5; });
      kurma.position.y = -7 + Math.sin(t * .8) * .4; flip.forEach((f, i) => f.rotation.x = -Math.PI / 2 + Math.sin(t * 1.3 + i * 1.7) * .22);
      for (const o of T) { if (!o.on) continue; o.k = Math.min(1, o.k + dt / 2.6); const e = easeOut(o.k), a = o.a + t * .16 + (1 - e) * 5, R = 5 + 17 * e; o.g.position.set(Math.cos(a) * R, lerp(-6, 25 + (o.i % 3) * 5.4, e) + Math.sin(t + o.i) * .8, Math.sin(a) * R); o.g.rotation.y = -a + Math.PI / 2 + Math.sin(t * .8 + o.i) * .4; o.g.scale.setScalar(Math.max(.001, e * 1.12)); }
      for (const s of spray) if (s.l > 0) { s.l -= dt * .8; s.v.y -= 26 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 5; s.m.rotation.y += dt * 4; if (s.m.position.y < -9 || s.l <= 0) { s.m.visible = false; s.l = 0; } }
    }
  };
}
