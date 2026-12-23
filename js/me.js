// Manik as a paper figure. The face is not invented: its 468 points were measured from six photographs,
// so every distance (eyes, nose, mouth, jaw) is the real one. Glasses, stubble, curls and shirt follow the photos too.
import * as THREE from '../vendor/three.module.js';
import { V, C, TAU, paper, merge, mesh, tinted, put, rng, damp, clamp, lerp, smooth, json, canvasTex } from './kit.js';

const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const LIDS = [ // upper edge, lower edge, then the two folds above
  [[246, 161, 160, 159, 158, 157, 173], [7, 163, 144, 145, 153, 154, 155], [247, 30, 29, 27, 28, 56, 190], [113, 225, 224, 223, 222, 221, 189]],
  [[466, 388, 387, 386, 385, 384, 398], [249, 390, 373, 374, 380, 381, 382], [467, 260, 259, 257, 258, 286, 414], [342, 445, 444, 443, 442, 441, 413]]];
const BROWS = [[[46, 53, 52, 65, 55], [70, 63, 105, 66, 107]], [[276, 283, 282, 295, 285], [300, 293, 334, 296, 336]]];
const UPPER = [185, 40, 39, 37, 0, 267, 269, 270, 409, 184, 74, 73, 72, 11, 302, 303, 304, 408, 183, 42, 41, 38, 12, 268, 271, 272, 407, 191, 80, 81, 82, 13, 312, 311, 310, 415];
const LOWER = [146, 91, 181, 84, 17, 314, 405, 321, 375, 77, 90, 180, 85, 16, 315, 404, 320, 307, 96, 89, 179, 86, 15, 316, 403, 319, 325, 95, 88, 178, 87, 14, 317, 402, 318, 324];
const CORNERS = [[61, 76, 62, 78], [291, 306, 292, 308]];
const SKIN = '#d29d78', HAIR = '#16110f', SHAPES = ['jaw', 'blink', 'wide', 'round', 'brow', 'smile'];

function head(d) {
  const N = 468, K = 7, P = [], col = []; for (let i = 0; i < N; i++) { P.push(V(d.v[i * 3], d.v[i * 3 + 1], d.v[i * 3 + 2]).multiplyScalar(.001)); col.push(new THREE.Color().setRGB(d.c[i * 3] / 255, d.c[i * 3 + 1] / 255, d.c[i * 3 + 2] / 255, THREE.SRGBColorSpace)); }
  const T = []; for (let i = 0; i < d.t.length; i += 3) T.push([d.t[i], d.t[i + 1], d.t[i + 2]]);
  // the skull, wrapped on from the edge of the measured face
  const c0 = V(0, .42, -.22), R = V(1.33, 1.72, 1.62), skin = C(SKIN), dark = C(HAIR), at = (th, ph) => V(c0.x + R.x * Math.cos(th) * Math.sin(ph), c0.y + R.y * Math.sin(th) * Math.sin(ph), c0.z + R.z * Math.cos(ph));
  const shade = p => skin.clone().multiplyScalar(lerp(.8, 1, smooth(-1.5, .2, p.y))), pole = at(0, Math.PI), a1 = V(), a2 = V();
  for (let j = 1; j <= K; j++) OVAL.forEach(o => {
    const p = P[o], th = Math.atan2((p.y - c0.y) / R.y, p.x / R.x), ph0 = Math.acos(clamp((p.z - c0.z) / R.z, -1, 1)), t = j / (K + 1), ph = lerp(ph0, Math.PI, t), e = at(th, ph), q = p.clone().add(e).sub(at(th, ph0)).lerp(e, smooth(0, .7, t));
    a1.set(p.x * 1.02, lerp(p.y, -.62, .42), lerp(p.z, -.9, .72)); a2.copy(p).lerp(a1, t).lerp(a1.clone().lerp(pole, t), t); q.lerp(a2, smooth(.25, -.35, p.y)); P.push(q); col.push(shade(q)); });
  P.push(at(0, Math.PI)); col.push(dark.clone()); const ring = j => j ? i => N + (j - 1) * 36 + (i + 36) % 36 : i => OVAL[(i + 36) % 36];
  for (let j = 0; j < K; j++) for (let i = 0; i < 36; i++) { const a = ring(j), b = ring(j + 1); T.push([a(i), b(i), a(i + 1)], [a(i + 1), b(i), b(i + 1)]); } for (let i = 0; i < 36; i++) T.push([ring(K)(i), P.length - 1, ring(K)(i + 1)]);
  // how each point moves when the face does something
  const M = SHAPES.map(() => P.map(() => V())), hinge = V(0, .05, .1), low = new Set(LOWER), up = new Set(UPPER), cor = new Set(CORNERS.flat());
  P.forEach((p, i) => {
    let w = Math.max(smooth(-.45, -1.15, p.y), p.y < -.68 ? smooth(.95, .45, Math.abs(p.x)) : 0); if (low.has(i)) w = smooth(.72, .3, Math.abs(p.x)) * .75 + .25; if (up.has(i)) w = 0; if (cor.has(i)) w = .28; if (i >= N) { const j = (i - N) / 36 | 0; const o = P[OVAL[(i - N) % 36]]; w = j < K ? smooth(-.45, -1.15, o.y) * Math.pow(1 - (j + 1) / (K + 1), 1.5) : 0; }
    M[0][i].set(0, -(p.z - hinge.z), p.y - hinge.y).multiplyScalar(w * .17);
    CORNERS.forEach((c, s) => { const q = P[c[0]], k = Math.exp(-p.distanceToSquared(q) / .11), sg = s ? 1 : -1; M[2][i].add(V(sg * .13, .025, -.07).multiplyScalar(k)); M[3][i].add(V(-sg * .17, .0, .07).multiplyScalar(k)); M[5][i].add(V(sg * .06, .11, -.03).multiplyScalar(Math.exp(-p.distanceToSquared(q) / .2))); });
    if (up.has(i) || low.has(i)) M[3][i].z += .06 * smooth(.6, .1, Math.abs(p.x));
    for (const b of BROWS) { const q = P[b[1][2]]; M[4][i].y += .13 * Math.exp(-(Math.pow((p.x - q.x) / .5, 2) + Math.pow((p.y - q.y) / .3, 2))) * (i < N ? 1 : 0); }
  });
  for (const [u, l, f1, f2] of LIDS) u.forEach((a, i) => { const dv = P[l[i]].clone().sub(P[a]); dv.z += .035; M[1][a].copy(dv).multiplyScalar(.95); M[1][f1[i]].copy(dv).multiplyScalar(.5); M[1][f2[i]].copy(dv).multiplyScalar(.14); col[a].lerp(C('#1c100b'), .85); col[f1[i]].multiplyScalar(.93); col[l[i]].lerp(C('#5a3423'), .45); });
  // outward normals, then one round of curved subdivision that keeps every measured point exactly where it was
  const nrm = (P, T) => { const n = P.map(() => V()), a = V(), b = V(); for (const [i, j, k] of T) { a.subVectors(P[j], P[i]); b.subVectors(P[k], P[i]); a.cross(b); n[i].add(a); n[j].add(a); n[k].add(a); } return n.map(v => v.normalize()); };
  let n = nrm(P, T); if (n[4].z < 0) { for (let i = 0; i < d.t.length / 3; i++) T[i].reverse(); } { const e = V().subVectors(P[T[T.length - 1][1]], P[T[T.length - 1][0]]); const f = nrm(P, T.slice(d.t.length / 3)); if (f[P.length - 1].z > 0) for (let i = d.t.length / 3; i < T.length; i++) T[i].reverse(); } n = nrm(P, T);
  const mid = new Map(), split = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (mid.has(k)) return mid.get(k); const m = P[a].clone().add(P[b]).multiplyScalar(.5), qa = m.clone().addScaledVector(n[a], -m.clone().sub(P[a]).dot(n[a])), qb = m.clone().addScaledVector(n[b], -m.clone().sub(P[b]).dot(n[b])); const i = P.length; P.push(m.lerp(qa.add(qb).multiplyScalar(.5), .7)); n.push(n[a].clone().add(n[b]).normalize()); col.push(col[a].clone().lerp(col[b], .5)); M.forEach(q => q.push(q[a].clone().add(q[b]).multiplyScalar(.5))); mid.set(k, i); return i; };
  const T2 = []; for (const [a, b, c] of T) { const x = split(a, b), y = split(b, c), z = split(c, a); T2.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]); }
  { // hair and stubble are painted last, on the finer mesh
    const lip = new Set([...UPPER, ...LOWER, ...CORNERS.flat()]), st = C('#2c1f19'), bare = P.map((_, i) => lip.has(i) ? 0 : 1); mid.forEach((i, k) => { const [a, b] = k.split('_'); bare[i] = Math.min(bare[a], bare[b]) * .6 + (+bare[a] + +bare[b]) * .2; });
    P.forEach((p, i) => { col[i].lerp(st, beard(p) * .82 * bare[i]); if (Math.abs(p.x) > .5 || p.y > 1.2 || p.z < 0) col[i].lerp(dark, Math.min(1, hairy(p) * 1.12) * .96); });
  }
  n = nrm(P, T2); const flat = (a, f) => { const o = new Float32Array(a.length * 3); a.forEach((v, i) => { const q = f(v); o[i * 3] = q[0]; o[i * 3 + 1] = q[1]; o[i * 3 + 2] = q[2]; }); return new THREE.BufferAttribute(o, 3); }, xyz = v => [v.x, v.y, v.z];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', flat(P, xyz)); g.setAttribute('normal', flat(n, xyz)); g.setAttribute('color', flat(col, c => [c.r, c.g, c.b])); g.setIndex(T2.flat()); g.morphAttributes.position = M.map(m => flat(m, xyz)); g.morphTargetsRelative = true;
  return { g, P, n, M };
}
// A strip of paper laid over measured points, a little proud of the skin.
function brow({ P, n, M }, [lo, hi]) {
  const pos = [], nor = [], mv = SHAPES.map(() => []), idx = [], rows = 4, cols = 13, curve = l => new THREE.CatmullRomCurve3(l.map(i => P[i])), cl = curve(lo), ch = curve(hi), nm = P[hi[2]] && n[hi[2]];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const u = i / (cols - 1), v = j / (rows - 1), taper = Math.pow(Math.sin(Math.min(1, u * 1.15 + .1) * Math.PI * .5), .6) * (u > .9 ? 1 - (u - .9) * 3 : 1), a = cl.getPoint(u), b = ch.getPoint(u), m = a.clone().lerp(b, .5), p = m.clone().lerp(a.lerp(b, v), 1.02 * taper + .16); const q = Math.min(4, Math.round(u * 4)); p.addScaledVector(n[hi[q]], .045 + .075 * Math.sin(v * Math.PI)); pos.push(p.x, p.y, p.z); const nn = n[hi[q]].clone(); nn.y += (v - .5) * 1.4; nn.normalize(); nor.push(nn.x, nn.y, nn.z); M.forEach((w, k) => { const x = w[hi[q]]; mv[k].push(x.x, x.y, x.z); }); if (i < cols - 1 && j < rows - 1) { const s = i * rows + j; idx.push(s, s + rows, s + 1, s + 1, s + rows, s + rows + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.morphAttributes.position = mv.map(a => new THREE.Float32BufferAttribute(a, 3)); g.morphTargetsRelative = true; return g;
}
const eyeTex = () => canvasTex(256, 256, (x, w) => {
  const c = w / 2; x.fillStyle = '#f3ebe2'; x.fillRect(0, 0, w, w); let g = x.createRadialGradient(c, c, 40, c, c, 128); g.addColorStop(0, '#fff0'); g.addColorStop(1, '#b98d7a99'); x.fillStyle = g; x.fillRect(0, 0, w, w);
  const r = 49; x.fillStyle = '#1a0f0a'; x.beginPath(); x.arc(c, c, r, 0, 7); x.fill(); g = x.createRadialGradient(c, c + 16, 6, c, c, r - 4); g.addColorStop(0, '#8a5a36'); g.addColorStop(.6, '#5a3520'); g.addColorStop(1, '#2c1810'); x.fillStyle = g; x.beginPath(); x.arc(c, c, r - 4, 0, 7); x.fill(); x.fillStyle = '#0a0605'; x.beginPath(); x.arc(c, c, 23, 0, 7); x.fill();
});
class Coil extends THREE.Curve { constructor(r, h, turns) { super(); Object.assign(this, { r, h, turns }); } getPoint(t, o = V()) { const a = t * this.turns * TAU, r = this.r * (.55 + .45 * Math.sin(t * Math.PI)); return o.set(Math.cos(a) * r, (t - .5) * this.h, Math.sin(a) * r); } }

// Where the short hair at the sides starts: forward of this line is skin. 0 skin, 1 hair.
const EDGE = [[-.5, .05], [0, .09], [.35, .16], [.6, .34], [.8, .56], [1, .8], [1.25, 1.1], [9, 1.3]], NAPE = [[-9, -.95], [-1.1, -.9], [-.75, -.55], [-.4, -.3], [-.2, -.4], [9, -.42]];
const along = (t, x) => { let i = 1; while (i < t.length - 1 && t[i][0] < x) i++; const [a, b] = [t[i - 1], t[i]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const hairy = p => Math.max(smooth(1.24, 1.44, p.y), smooth(.09, -.09, p.z - along(EDGE, p.y)) * smooth(-.2, .24, p.y - along(NAPE, p.z)) * lerp(.8, 1, smooth(0, .7, p.y)));
// Stubble: moustache, the patch under the lip, chin, and a shadow along the jaw.
const beard = ({ x, y, z }) => { const a = Math.abs(x), g = (cx, cy, sx, sy) => Math.exp(-(((a - cx) / sx) ** 2 + ((y - cy) / sy) ** 2)); return Math.min(1, smooth(.7, .5, a) * Math.exp(-(((y + .46 + a * .15) / .105) ** 2)) * lerp(.62, 1, smooth(.03, .16, a)) + g(0, -1.07, .15, .1) * .9 + g(.62, -.78, .12, .22) * .4 + g(0, -1.42, .5, .2) * .55 + smooth(-.55, -1, y) * smooth(.45, .9, a) * .42 + smooth(.5, 0, z) * smooth(-.35, -.7, y) * smooth(-.6, 0, z) * .3); };

// Thin metal glasses with two bridges, as in the photos.
function glasses(eyeL, eyeR) {
  const g = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: '#d9c4a4', roughness: .32, metalness: .45, emissive: '#8a7350', emissiveIntensity: .28 }), tip = new THREE.MeshStandardMaterial({ color: '#17130f', roughness: .5 }), lens = new THREE.MeshBasicMaterial({ color: '#e6f3ff', transparent: true, opacity: .014, depthWrite: false }), glint = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .13, depthWrite: false });
  const front = (x, y) => V(x, y, 1.63 - .27 * Math.max(0, Math.abs(x) - .12) ** 1.6), wire = (pts, r = .027, closed = false, n = 40, m = metal) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', .42), n, r, 8, closed), m);
  const y0 = (eyeL.y + eyeR.y) / 2 - .01, rim = [[-.3, .37], [0, .4], [.29, .38], [.44, .22], [.455, -.02], [.33, -.29], [.14, -.41], [-.14, -.41], [-.34, -.27], [-.45, .0], [-.42, .23]];
  for (const s of [-1, 1]) {
    const cx = (s > 0 ? eyeL.x : eyeR.x) + .02 * s, P = rim.map(([x, y]) => front(cx + x * s, y0 + y)), curve = new THREE.CatmullRomCurve3(P, true, 'catmullrom', .42); g.add(wire(P, .029, true, 72));
    const ring = curve.getPoints(40), v = [], id = []; const mid = front(cx, y0); v.push(mid.x, mid.y, mid.z); ring.forEach((p, i) => { v.push(p.x, p.y, p.z); if (i) id.push(0, i, i + 1); }); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); lg.setIndex(id); lens.side = glint.side = THREE.DoubleSide; g.add(new THREE.Mesh(lg, lens));
    const q = [[-.2, .33], [-.08, .35], [-.3, .02], [-.38, .06]].map(([x, y]) => front(cx + x, y0 + y).add(V(0, 0, .012))), gg = new THREE.BufferGeometry().setFromPoints(q); gg.setIndex([0, 1, 2, 0, 2, 3]); g.add(new THREE.Mesh(gg, glint));
    g.add(wire([front(cx + .455 * s, y0 + .17), V(1.2 * s, y0 + .19, 1.22), V(1.27 * s, y0 + .17, 1.08)], .036, false, 12), wire([V(1.27 * s, y0 + .17, 1.1), V(1.36 * s, y0 + .04, .5), V(1.42 * s, y0 - .1, .02)], .028, false, 16), wire([V(1.42 * s, y0 - .1, .04), V(1.43 * s, y0 - .16, -.2), V(1.4 * s, y0 - .42, -.44)], .042, false, 14, tip));
  }
  const l = eyeL.x - .28, r = eyeR.x + .28; g.add(wire([front(r - .02, y0 + .375), front((l + r) / 2, y0 + .4).add(V(0, 0, .02)), front(l + .02, y0 + .375)], .027, false, 16), wire([front(eyeR.x + .44, y0 + .08), front((l + r) / 2, y0 + .17).add(V(0, 0, .03)), front(eyeL.x - .44, y0 + .08)], .027, false, 16));
  g.traverse(o => { if (o.isMesh) o.receiveShadow = false; if (o.material === lens || o.material === glint) { o.castShadow = false; o.renderOrder = 3; } }); return g;
}

// Whatever never moves on its own becomes one mesh per material, so that a phone has little to draw.
function pack(o, still = [], keep = []) {
  const by = new Map(), take = (from, M) => [...from.children].forEach(x => {
    x.updateMatrix(); const W = M ? M.clone().multiply(x.matrix) : x.matrix; if (still.includes(x)) { take(x, W); return o.remove(x); }
    if (!x.isMesh || x.isInstancedMesh || x.geometry.morphAttributes.position || keep.includes(x)) return; const g = x.geometry.clone().applyMatrix4(W); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'color' && x.material.vertexColors)) g.deleteAttribute(k);
    const key = x.material.uuid + x.castShadow; if (!by.has(key)) by.set(key, []); by.get(key).push([x, g.index ? g.toNonIndexed() : g]);
  });
  take(o); for (const l of by.values()) { const a = l[0][0], m = mesh(merge(l.map(e => e[1])), a.material); m.castShadow = a.castShadow; m.receiveShadow = a.receiveShadow; m.renderOrder = a.renderOrder; l.forEach(e => e[0].removeFromParent()); o.add(m); }
}

export async function createMe() {
  const d = await json('data/face.json'), H = head(d), r = rng(23), root = new THREE.Group(), body = new THREE.Group(), neck = new THREE.Group(), hd = new THREE.Group(); root.add(body); body.add(neck); neck.add(hd);
  const soft = (c, o = {}) => paper(c, { flat: false, grain: .12, scale: .55, ...o });
  const skinM = soft('#fff', { vc: 1, emissive: '#6e4630', ei: .3 }), dress = skinM.onBeforeCompile; skinM.onBeforeCompile = s => { dress(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor.rgb;'); }; // hair and stubble must not glow
  const face = mesh(H.g, skinM); face.receiveShadow = false; face.morphTargetInfluences = SHAPES.map(() => 0); hd.add(face);
  const browM = soft('#1a120f'), brows = BROWS.map(b => { const m = mesh(brow(H, b), browM); m.material.side = THREE.DoubleSide; m.morphTargetInfluences = SHAPES.map(() => 0); hd.add(m); return m; });
  // eyes
  const tex = eyeTex(), eg = new THREE.SphereGeometry(.3, 32, 24), ep = eg.attributes.position, eu = eg.attributes.uv; for (let i = 0; i < ep.count; i++) eu.setXY(i, ep.getZ(i) > 0 ? ep.getX(i) / .6 + .5 : .02, ep.getZ(i) > 0 ? ep.getY(i) / .6 + .5 : .02);
  const eyeM = new THREE.MeshStandardMaterial({ map: tex, roughness: .35, emissive: '#fff', emissiveMap: tex, emissiveIntensity: .18 }), eyes = [468, 473].map(i => { const m = new THREE.Mesh(eg, eyeM); m.position.set(d.v[i * 3] / 1000, d.v[i * 3 + 1] / 1000, d.v[i * 3 + 2] / 1000 - .292); hd.add(m); const s = new THREE.Mesh(new THREE.CircleGeometry(.03, 14), new THREE.MeshBasicMaterial({ color: '#fff' })); s.position.copy(m.position).add(V(.04, .05, .304)); hd.add(s); m.userData.s = s; return m; });
  // mouth
  const dark = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16).scale(.66, .34, .42), new THREE.MeshBasicMaterial({ color: '#2b0d12' })); dark.position.set(.03, -.8, .98); hd.add(dark);
  const teeth = mesh(new THREE.CylinderGeometry(.5, .47, .13, 24, 1, true, -1.15, 2.3), soft('#fbf6ec', { side: THREE.DoubleSide, grain: .02 }), .03, -.725, .99); hd.add(teeth);
  const tongue = mesh(new THREE.SphereGeometry(1, 16, 10).scale(.26, .07, .24), soft('#c0656a'), .03, -.9, 1.14); hd.add(tongue);
  const specs = glasses(eyes[1].position, eyes[0].position), still = [specs]; hd.add(specs); { const m = new THREE.Mesh(new THREE.SphereGeometry(.021, 8, 6), soft('#6b4230')); m.position.set(.439, -1.16, 1.388); hd.add(m); }
  // ears
  for (const s of [-1, 1]) { const e = new THREE.Group(), c = '#c98f6c'; e.position.set(1.3 * s, -.2, -.12); e.rotation.set(-.12, s * .5, s * -.06); e.add(mesh(new THREE.SphereGeometry(1, 18, 14).scale(.09, .46, .27).translate(.02 * s, 0, -.12), soft(c)), mesh(new THREE.TorusGeometry(.27, .062, 8, 28, 4.9).rotateZ(-1.1).scale(.9, 1.55, 1).rotateY(Math.PI / 2 * s).translate(.07 * s, .03, -.13), soft(c)), mesh(new THREE.SphereGeometry(1, 12, 10).scale(.05, .2, .1).translate(.075 * s, -.02, -.05), soft('#a56f50'))); hd.add(e); still.push(e); }
  // hair: a dark cap, and real curls on top of it
  const hairM = soft('#fff', { vc: 1, grain: .3, scale: 1.2 }), cap = [], blob = (x, y, z, a, b, c) => cap.push(tinted(put(new THREE.IcosahedronGeometry(1, 3), x, y, z, 0, 0, 0, V(a, b, c)), HAIR)); blob(0, 1.78, -.22, 1.38, .92, 1.55); blob(0, 1.0, -.72, 1.4, 1.35, 1.2); hd.add(mesh(merge(cap), hairM));
  const cg = [new THREE.TubeGeometry(new Coil(.2, .2, 1.3), 12, .046, 4), new THREE.TubeGeometry(new Coil(.15, .34, 1.8), 15, .042, 4)], curls = cg.map(() => []); const put1 = (p, s) => curls[r() * 2 | 0].push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * TAU, r() * TAU, r() * TAU)), V(s, s, s)));
  for (let i = 0; i < 330; i++) { const y = 1 - (i + .5) / 330 * 1.02, q = Math.sqrt(1 - y * y), a = i * 2.39996; const p = V(Math.cos(a) * q * 1.4, y * 1.0 + 1.78, Math.sin(a) * q * 1.56 - .22); if (p.y < 1.72 && p.z > 1) continue; p.y += .1 * Math.sin(p.x * 3.1 + 1) + .07 * Math.sin(p.z * 4.3); put1(p.add(V(r() - .5, r() - .5, r() - .5).multiplyScalar(.24)), .75 + r() * .7); }
  for (let i = 0; i < 44; i++) { const u = i / 43 * 2 - 1; put1(V(u * 1.14, 1.52 + Math.abs(u) * -.1 + (r() - .5) * .26 + (u < -.2 ? -.1 : .06), 1.33 - u * u * .5 + r() * .1), .55 + r() * .5); }
  for (let i = 0; i < 150; i++) { const s = i % 2 ? 1 : -1, y = .72 + r() * 1.0, z = along(EDGE, y) - .06 - r() * r() * 2.1; if (z < -1.5) continue; const w = Math.sqrt(Math.max(0, 1 - ((z + .24) / 1.62) ** 2)), k = clamp((y - .62) / .8); put1(V(s * (1.3 + .1 * k) * w, y, z), .3 + .5 * k + r() * .14); }
  const curlM = new THREE.MeshStandardMaterial({ roughness: .52 }), hc = C('#fff'); curls.forEach((l, k) => { const m = new THREE.InstancedMesh(cg[k], curlM, l.length); l.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, hc.set(['#1b1614', '#241e1d', '#120f0e', '#2f2724'][r() * 4 | 0])); }); hd.add(m); });
  // ---- body, sitting cross-legged. The seat is y = 0.
  neck.position.set(0, 4.55, -.3); hd.position.set(0, 1.55, .3);
  const loft = (rows, seg = 28, a0 = 0, a1 = TAU) => { const p = [], id = []; rows.forEach(([y, rx, rz, cz = 0, k = 2.4], j) => { for (let i = 0; i <= seg; i++) { const a = lerp(a0, a1, i / seg), c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), k) + Math.pow(Math.abs(s), k), -1 / k); p.push(c * q * rx, y, s * q * rz + cz); if (j && i < seg) { const b = j * (seg + 1) + i, o = b - seg - 1; id.push(o, b, o + 1, o + 1, b, b + 1); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g; };
  const shirt = soft('#2b2b36', { grain: .3, scale: .9 }), shirt2 = soft('#3b3b49', { grain: .2, side: THREE.DoubleSide }), stud = soft('#5a5a6c'), skin2 = soft('#c98f6c', { emissive: '#5a2a18', ei: .16 }), sleeve = soft('#2b2b36', { grain: .3, scale: .9, side: THREE.DoubleSide }), jean = soft('#3a5596', { grain: .35, scale: .9 }), shoe = soft('#ffb347'), sole = soft('#fff6e6'), torso = new THREE.Group(); body.add(torso); torso.add(neck);
  const T = [[.05, 1.2, .95, 0], [.5, 1.32, 1.02, 0], [1.3, 1.34, 1.02, 0], [2.2, 1.5, 1.08, 0], [3, 1.74, 1.08, -.02], [3.5, 1.78, 1.02, -.05], [3.85, 1.58, .92, -.1], [4.12, 1.2, .84, -.14], [4.32, 1.0, .82, -.16]], chest = (x, y) => { let i = 1; while (i < T.length - 1 && T[i][0] < y) i++; const a = T[i - 1], b = T[i], k = clamp((y - a[0]) / (b[0] - a[0])), rx = lerp(a[1], b[1], k), rz = lerp(a[2], b[2], k); return lerp(a[3], b[3], k) + rz * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / rx, 2.4)), 1 / 2.4); };
  torso.add(mesh(loft(T), shirt));
  neck.add(mesh(loft([[-.75, .98, .84, .12, 2], [-.2, .9, .82, .1, 2], [.45, .95, .8, .2, 2], [.95, 1.0, .8, .36, 2]]), skin2));
  { // open collar, placket and buttons
    const v = new THREE.PlaneGeometry(1, 1, 10, 14), vp = v.attributes.position; for (let i = 0; i < vp.count; i++) { const k = vp.getY(i) + .5, y = lerp(3.06, 4.66, k), x = vp.getX(i) * 2 * lerp(.02, .8, k); vp.setXYZ(i, x, y, chest(x, y) + .035 + smooth(4.2, 4.6, y) * .05); } v.computeVertexNormals(); torso.add(mesh(v, skin2));
    for (const s of [-1, 1]) { const f = new THREE.Shape(); f.moveTo(-.3 * s, -.98); f.lineTo(.36 * s, .62); f.lineTo(.86 * s, .5); f.lineTo(1.12 * s, -.02); f.lineTo(.74 * s, -.08); f.lineTo(.78 * s, -.3); f.closePath(); const c = mesh(new THREE.ExtrudeGeometry(f, { depth: .06, bevelEnabled: false }), shirt2, .3 * s, 4.0, .84); c.rotation.set(-.42, s * .24, 0); torso.add(c); }
    torso.add(mesh(loft([[4.0, 1.14, .96, -.12], [4.5, 1.05, .94, -.12]], 24, Math.PI * .8, Math.PI * 2.2), shirt2));
    const pl = mesh(new THREE.BoxGeometry(.26, 2.95, .05), shirt2, 0, 1.6, 1.09); pl.rotation.x = .012; torso.add(pl); for (let i = 0; i < 4; i++) torso.add(mesh(new THREE.CylinderGeometry(.065, .065, .05, 12).rotateX(Math.PI / 2), stud, 0, 2.86 - i * .74, 1.14)); const pk = mesh(new THREE.BoxGeometry(.62, .7, .05), shirt2, .82, 2.72, 1.0); pk.rotation.y = .28; torso.add(pk);
  }
  // legs
  const cap2 = (a, b, r1, r2, m) => { const L = a.distanceTo(b), g = new THREE.CapsuleGeometry(r1, L, 8, 18); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = clamp(p.getY(i) / L + .5), f = lerp(1, r2 / r1, k); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } g.computeVertexNormals(); const x = mesh(g, m); x.position.copy(a).add(b).multiplyScalar(.5); x.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return x; };
  const feet = []; for (const s of [-1, 1]) { const hip = V(.62 * s, .62, .1), knee = V(2.15 * s, .62, 1.35), foot = V(-.55 * s, s > 0 ? .42 : .78, 2.05); body.add(cap2(hip, knee, .7, .56, jean), cap2(knee, foot, .53, .4, jean)); const f = new THREE.Group(); f.position.copy(foot).add(V(-.62 * s, -.05, .12)); f.rotation.set(0, s * -1.35, s * .25); f.add(mesh(new THREE.SphereGeometry(1, 18, 12).scale(.36, .32, .66), shoe), mesh(new THREE.SphereGeometry(1, 18, 8).scale(.39, .13, .7), sole, 0, -.2, 0)); body.add(f); feet.push(f); }
  // arms: two bones each, bent to wherever the hand has to be
  const A = 1.72, B = 1.55, Y0 = V(0, -1, 0), arms = [-1, 1].map(s => {
    const up = new THREE.Group(), fore = new THREE.Group(), hand = new THREE.Group(), palm = new THREE.Group(); up.position.set(1.52 * s, 3.36, -.08); torso.add(up, fore, hand);
    up.add(cap2(V(0, 0, 0), V(0, -A, 0), .42, .36, skin2), mesh(new THREE.SphereGeometry(.53, 22, 14, 0, TAU, 0, Math.PI * .5), sleeve), mesh(new THREE.CylinderGeometry(.53, .57, 1.14, 22, 1, true), sleeve, 0, -.53, 0), mesh(new THREE.TorusGeometry(.555, .03, 6, 26).rotateX(Math.PI / 2), shirt2, 0, -1.09, 0)); fore.add(cap2(V(0, 0, 0), V(0, -B + .12, 0), .36, .25, skin2)); hand.add(palm);
    palm.add(mesh(new THREE.SphereGeometry(1, 16, 12).scale(.3, .4, .17), skin2, 0, -.38, 0)); const fg = []; for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set(-.21 + i * .14, -.66, 0); f.rotation.z = (i - 1.5) * .09; const l = [.26, .34, .32, .22][i]; f.add(mesh(new THREE.CapsuleGeometry(.085, l, 5, 10).translate(0, -l / 2, 0), skin2)); palm.add(f); fg.push(f); } const th = mesh(new THREE.CapsuleGeometry(.095, .28, 5, 10).translate(0, -.16, 0), skin2, .24 * -s, -.3, .04); th.rotation.z = -s * .85; palm.add(th); fg.push(th);
    return { s, up, fore, hand, palm, fg, t: V(1.9 * s, .95, 1.55), pole: V(s, -.6, -.5), roll: 0, flex: 0, curl: .3, point: 0 };
  });
  const e = V(), dir = V(), pp = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  function bend(a) { // place shoulder, elbow, wrist
    const S = a.up.position; dir.subVectors(a.t, S); const L = clamp(dir.length(), .6, A + B - .02); dir.normalize(); const c = (A * A + L * L - B * B) / (2 * A * L), k = Math.sqrt(Math.max(0, 1 - c * c)); pp.copy(a.pole).addScaledVector(dir, -a.pole.dot(dir)).normalize(); e.copy(S).addScaledVector(dir, A * c).addScaledVector(pp, A * k); a.up.quaternion.setFromUnitVectors(Y0, dir.clone().multiplyScalar(A * c).addScaledVector(pp, A * k).normalize()); a.fore.position.copy(e); const w = S.clone().addScaledVector(dir, L); q1.setFromUnitVectors(Y0, w.clone().sub(e).normalize()); a.fore.quaternion.copy(q1); a.hand.position.copy(w); a.hand.quaternion.copy(q1); a.palm.rotation.set(a.flex, a.roll, 0); a.fg.forEach((f, i) => f.rotation.x = (i < 4 ? 1 : .5) * -a.curl * (i === (a.s > 0 ? 0 : 3) ? 1 - a.point : 1));
  }
  arms.forEach(bend);
  const plain = o => { o.castShadow = false; return o; }; [...brows, teeth, tongue].forEach(plain); arms.forEach(a => a.fg.forEach(f => f.traverse(plain)));
  pack(hd, still, [teeth, tongue, dark, ...eyes, ...eyes.map(e => e.userData.s)]); pack(torso); pack(body, feet); arms.forEach(a => pack(a.up));
  return { root, body, torso, neck, hd, face, brows, eyes, arms, bend, tongue, teeth, set(k, v) { const i = SHAPES.indexOf(k); face.morphTargetInfluences[i] = v; brows.forEach(b => b.morphTargetInfluences[i] = v); if (k === 'jaw') { tongue.position.y = -.9 - v * .16; } if (k === 'blink') eyes.forEach(e => e.userData.s.visible = v < .55); } };
}
