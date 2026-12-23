// The visitor's vehicle: a hamsa folded from one sheet, ivory above, marigold below.
import * as THREE from '../vendor/three.module.js';
import { V, C, G, paper, shader, clamp, damp, TAU } from './kit.js';

const tri = list => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(list.flat(2)), 3)); g.computeVertexNormals(); return g; };
export function createBird(scene) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); scene.add(root);
  const top = paper('#fbf0df', { side: THREE.FrontSide, grain: .3, scale: .8, emissive: '#5a3024', ei: .22 }), under = paper('#f2a127', { side: THREE.BackSide, grain: .3, scale: .8, emissive: '#7a3000', ei: .3 }), red = paper('#ff7350', { side: THREE.DoubleSide, scale: .8, emissive: '#7a2400', ei: .4 });
  const both = (g, p) => { for (const m of [top, under]) { const x = new THREE.Mesh(g, m); x.castShadow = true; p.add(x); } };
  // hull and neck
  const n = [0, .12, -1.5], b = [0, .34, .1], k = [0, -.5, .0], t = [0, .05, 1.5], L = [-.42, .02, -.1], R = [.42, .02, -.1];
  both(tri([[n, L, b], [n, b, R], [b, L, t], [b, t, R], [n, k, L], [n, R, k], [k, t, L], [k, R, t]]), body);
  const neck = new THREE.Group(); neck.position.set(0, .12, -1.35); body.add(neck);
  const h = [0, .95, -1.05];
  both(tri([[[-.17, 0, .1], h, [0, .2, .35]], [[0, .2, .35], h, [.17, 0, .1]], [[-.17, 0, .1], [0, -.12, -.1], h], [[.17, 0, .1], h, [0, -.12, -.1]]]), neck);
  const head = new THREE.Mesh(tri([[h, [-.13, .8, -1.22], [0, .72, -1.85]], [h, [0, .72, -1.85], [.13, .8, -1.22]], [[-.13, .8, -1.22], [.13, .8, -1.22], [0, .72, -1.85]], [h, [0, 1.35, -.72], [-.05, .95, -.95]]]), red); neck.add(head);
  // tail, a pleated fan
  const tail = new THREE.Group(); tail.position.set(0, .05, 1.3); body.add(tail); const ft = []; for (let i = -3; i < 3; i++) { const a = i * .17, c = a + .17, l = 2.1 - Math.abs(i + .5) * .16; ft.push([[0, 0, 0], [Math.sin(a) * l, .1 + (i % 2 ? .16 : 0), Math.cos(a) * l], [Math.sin(c) * l, .1 + (i % 2 ? 0 : .16), Math.cos(c) * l]]); } both(tri(ft), tail);
  // wings: two panels each, hinged
  const wings = [-1, 1].map(s => {
    const a = new THREE.Group(), o = new THREE.Group(); a.position.set(.18 * s, .2, -.1); body.add(a);
    const f = v => v.map(p => p.map(q => [q[0] * s, q[1], q[2]])), flip = v => s < 0 ? v.map(([x, y, z]) => [x, z, y]) : v;
    both(tri(flip(f([[[0, 0, .8], [1.7, .1, .62], [0, 0, -.75]], [[1.7, .1, .62], [1.7, .22, -.75], [0, 0, -.75]]]))), a);
    o.position.set(1.7 * s, .1, 0); a.add(o);
    both(tri(flip(f([[[0, 0, .62], [1.5, .02, .72], [0, .12, -.75]], [[1.5, .02, .72], [2.7, 0, .35], [0, .12, -.75]]]))), o);
    const tip = new THREE.Object3D(); tip.position.set(2.6 * s, 0, .35); o.add(tip); return { a, o, tip, s };
  });
  root.scale.setScalar(1.15);

  // ribbons of light from the wing tips
  const LEN = 46, ribbons = wings.map(w => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(LEN * 6), e = new Float32Array(LEN * 2), id = []; for (let i = 0; i < LEN; i++) { e[i * 2] = e[i * 2 + 1] = i / (LEN - 1); if (i < LEN - 1) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); g.setIndex(id);
    const m = new THREE.Mesh(g, shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uC: { value: C('#ffc36b') }, uA: { value: 1 } }, vertexShader: `attribute float e;varying float v;void main(){v=e;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying float v;uniform vec3 uC;uniform float uA;void main(){gl_FragColor=vec4(uC*1.5,pow(1.-v,2.)*uA*.6);}` }));
    m.frustumCulled = false; scene.add(m); return { m, pts: [], w };
  });
  const q = V(), up = V(); let phase = 0, flap = 1, fold = 0;
  return {
    root, body, neck, ribbons, wings, pos: root.position, quat: root.quaternion,
    set fold(v) { fold = v; }, trailColor(c) { ribbons.forEach(r => r.m.material.uniforms.uC.value.set(c)); },
    jewel(css, n) { // every stone you collect is set into the tail
      const a = (n - 5) * .118, j = new THREE.Mesh(new THREE.OctahedronGeometry(.13, 0), new THREE.MeshStandardMaterial({ color: css, emissive: css, emissiveIntensity: .8, roughness: .3, flatShading: true })); j.position.set(Math.sin(a) * 2.02, .24, Math.cos(a) * 2.02); j.scale.set(1, .7, 1.5); j.rotation.y = a; tail.add(j); this.trailColor(css);
    },
    clearTrail() { ribbons.forEach(r => r.pts.length = 0); },
    update(dt, { speed = 0, turn = 0, climb = 0, calm = false } = {}) {
      // glide when fast and level, work when slow or climbing
      flap = damp(flap, calm ? .22 : clamp(.35 + climb * 1.2 + (speed < 26 ? .35 : 0) - (speed > 90 ? .3 : 0), .08, 1.2), 3, dt);
      phase += dt * (3.2 + flap * 6.5); const s = Math.sin(phase), s2 = Math.sin(phase - .9), sweep = clamp(speed / 170) * .75;
      for (const w of wings) { const f = (s * .62 * flap + .16) * (1 - fold) + fold * 1.45; w.a.rotation.z = f * w.s; w.o.rotation.z = ((s2 * .75 * flap - .1) * (1 - fold) - fold * 2.6) * w.s; w.a.rotation.y = -(sweep * .7) * w.s; w.o.rotation.y = -sweep * .8 * w.s; }
      body.position.y = -s * .16 * flap; neck.rotation.set(-.12 + Math.sin(phase * .5) * .05 - climb * .3, -turn * .5, 0); tail.rotation.set(climb * .35 + s2 * .06 * flap, turn * .3, 0);
      root.updateMatrixWorld(true);
      up.set(0, 1, 0).applyQuaternion(root.quaternion);
      for (const r of ribbons) {
        r.w.tip.getWorldPosition(q); const h = r.pts[0]; if (!h || h.distanceToSquared(q) > .5) { r.pts.unshift(q.clone()); if (r.pts.length > LEN) r.pts.pop(); } else h.copy(q);
        const a = r.m.geometry.attributes.position; for (let i = 0; i < LEN; i++) { const p = r.pts[Math.min(i, r.pts.length - 1)], w = .055 * (1 - i / LEN); a.setXYZ(i * 2, p.x + up.x * w, p.y + up.y * w, p.z + up.z * w); a.setXYZ(i * 2 + 1, p.x - up.x * w, p.y - up.y * w, p.z - up.z * w); } a.needsUpdate = true;
        r.m.material.uniforms.uA.value = clamp((speed - 14) / 60) * (1 - fold);
      }
    }
  };
}
