// iQuHACK: a marble and a quantum state are dropped on the same landscape.
// The state is a real imaginary-time Schrödinger solve on a small grid.
import * as THREE from '../../vendor/three.module.js';
import { V, C, G, TAU, shader, FOG_FRAG, NOISE, paper, mesh, merge, tinted, cut, polyShape, rng, damp, clamp, glow, word, lerp } from '../kit.js';

export const palette = { haze: .7, bloom: 0.2, top: '#0f1c14', mid: '#4a5a26', low: '#f4e6a0', fog: '#5b6433', sun: '#fff6cf', key: 2.3, hemi: '#f2eebd', ground: '#26301a', stars: 1, band: .7 };
const M = 72, SIZE = 88;
export async function create({ group, S, ui, audio }) {
  const wells = [[-.52, -.3, .2, 1.0], [.42, .5, .2, .86], [.55, -.42, .16, .72], [-.2, .55, .17, .78], [-.05, -.02, .13, .5], [.08, -.62, .13, .62], [-.68, .3, .13, .55]];
  const pot = (x, z) => { let v = .62 + .32 * (x * x + z * z) + .06 * Math.sin(x * 9) * Math.cos(z * 8); for (const [a, b, s, d] of wells) v -= d * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (2 * s * s)); return v; };
  const H = v => v * 17, pal = ['#16261b', '#27432a', '#456a35', '#6f8f3e', '#a3ad4c', '#d3c968', '#eee0a0', '#fff7df'].map(C);
  // terrain in stacked sheets
  const res = 230, g = new THREE.PlaneGeometry(SIZE, SIZE, res, res); g.rotateX(-Math.PI / 2); const p = g.attributes.position, L = new Float32Array(p.count), lev = 17; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / SIZE * 2, z = p.getZ(i) / SIZE * 2; const v = pot(x, z), l = (v + .45) * lev / 1.6; L[i] = l; const f = l - Math.floor(l), q = Math.floor(l) + clamp((f - .8) / .2); p.setY(i, H(q * 1.6 / lev - .45)); } g.setAttribute('lv', new THREE.BufferAttribute(L, 1));
  const psi = new Float32Array(M * M), nxt = new Float32Array(M * M), Vg = new Float32Array(M * M), td = new Uint8Array(M * M * 4), tex = new THREE.DataTexture(td, M, M); tex.magFilter = tex.minFilter = THREE.LinearFilter;
  let vmin = 9, gi = 0; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const v = pot((i / (M - 1)) * 2 - 1, (j / (M - 1)) * 2 - 1); Vg[j * M + i] = v; if (v < vmin) { vmin = v; gi = j * M + i; } }
  const U = { uPsi: { value: tex }, uPal: { value: pal }, uKey: { value: V(70, 150, 95).normalize() } };
  const land = new THREE.Mesh(g, shader({ uniforms: U, side: THREE.DoubleSide, vertexShader: `attribute float lv;varying float vL,vD;varying vec2 vU;void main(){vL=lv;vU=position.xz/${SIZE}.+.5;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying float vL,vD;varying vec2 vU;uniform sampler2D uPsi;uniform vec3 uPal[8];uniform float uTime;${NOISE}${FOG_FRAG}void main(){float i=floor(vL),f=fract(vL);float k=clamp(i/${lev}.,0.,1.)*7.;int a=int(k);vec3 c=uPal[7];for(int q=0;q<7;q++)if(q==a)c=mix(uPal[q],uPal[q+1],fract(k));
    float w=fwidth(vL);c*=mix(.62,1.,smoothstep(.8,.45,f));c*=.92+.16*vnoise(vec3(vU*420.,i));c+=vec3(1.,.95,.7)*smoothstep(1.-w*2.,1.,f)*.35*smoothstep(.6,.1,w);if(f>.8)c*=.7;
    float s=texture2D(uPsi,vU).r;float line=.5+.5*sin(s*22.-uTime*3.);c=mix(c,vec3(1.,.32,.38),smoothstep(.03,.5,s)*.55);c+=vec3(1.,.4,.25)*s*(.5+.4*line)*.7;gl_FragColor=vec4(fogged(c,vD),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); group.add(land);
  const sk = []; for (let i = 0; i < 6; i++) sk.push(tinted(new THREE.BoxGeometry(SIZE + 5 - i * 7, 1.8, SIZE + 5 - i * 7).translate(0, -9.5 - i * 2.2, 0), ['#f4e6a0', '#a3ad4c', '#6f8f3e', '#456a35', '#27432a', '#16261b'][i])); group.add(mesh(merge(sk), paper('#fff', { vc: 1, scale: .12 })));
  const flag = new THREE.Group(); { const x = (gi % M) / (M - 1) * SIZE - SIZE / 2, z = (gi / M | 0) / (M - 1) * SIZE - SIZE / 2; flag.position.set(x, H(vmin), z); flag.add(mesh(new THREE.CylinderGeometry(.18, .18, 15), paper('#fff7df'), 0, 7, 0), mesh(cut(polyShape([[0, 0], [6, -1.8], [0, -3.8]]), .15), paper('#ff6a4a', { side: THREE.DoubleSide }), 0, 14.4, 0)); group.add(flag); }
  // the cloud: dots placed by |psi|^2
  const PN = 2600, pp = new Float32Array(PN * 3), goal = new Float32Array(PN * 3), pk = new Float32Array(PN); for (let i = 0; i < PN; i++) pk[i] = Math.random(); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('k', new THREE.BufferAttribute(pk, 1)); const cloud = new THREE.Points(pg, shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float k;uniform float uPix,uTime;varying float vK;void main(){vec3 p=position+vec3(sin(uTime*2.+k*50.),sin(uTime*1.6+k*80.)*1.3,cos(uTime*1.8+k*60.))*.5;vK=k;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=uPix*(.35+.7*k*k)/-m.z;}`, fragmentShader: `varying float vK;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.,.3,.35),vec3(1.,.8,.5),vK),smoothstep(.5,.05,d)*.24);}` })); cloud.frustumCulled = false; group.add(cloud);
  const ball = mesh(new THREE.IcosahedronGeometry(1.7, 1), paper('#f7f3ea', { scale: .6 })), bs = { x: .1, z: .1, vx: 0, vz: 0 }; group.add(ball); const bt = word('Classical', { size: 3.6, color: '#fff' }), qt = word('Quantum', { size: 3.6, color: '#ffd0b8' }); group.add(bt, qt);
  let D = .02, run = 0, acc = 0, out, state = '', wait = 0, qx = 0, qz = 0;
  function drop(x, z) { bs.x = x; bs.z = z; bs.vx = bs.vz = 0; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const a = i / (M - 1) * 2 - 1 - x, b = j / (M - 1) * 2 - 1 - z; psi[j * M + i] = Math.exp(-(a * a + b * b) / .012) + 1e-7; } D = 1; run = 1; qx = x; qz = z; for (let i = 0; i < PN; i++) goal.set([x, 0, z], i * 3); audio.hit(80, .35); audio.bell(audio.degree(8), .1); wait = 0; }
  // split step: diffuse (tunnelling), then weigh by the potential, then normalise
  function solve(n) { for (let s = 0; s < n; s++) { const a = .06 + .17 * D; for (let j = 1; j < M - 1; j++) for (let i = 1; i < M - 1; i++) { const k = j * M + i; nxt[k] = (psi[k] + a * (psi[k - 1] + psi[k + 1] + psi[k - M] + psi[k + M] - 4 * psi[k])) * Math.exp(-.2 * (Vg[k] - vmin)); } let m = 0; for (let k = 0; k < M * M; k++) { if (nxt[k] > m) m = nxt[k]; } m = 1 / (m || 1); for (let k = 0; k < M * M; k++) psi[k] = nxt[k] * m; } }
  function show() { let tot = 0, ax = 0, az = 0; for (let k = 0; k < M * M; k++) { const w = psi[k] * psi[k]; tot += w; ax += w * (k % M); az += w * (k / M | 0); const c = clamp(w) * 255; td[k * 4] = td[k * 4 + 1] = td[k * 4 + 2] = c; td[k * 4 + 3] = 255; } tex.needsUpdate = true; qx = ax / tot / (M - 1) * 2 - 1; qz = az / tot / (M - 1) * 2 - 1;
    let c = 0, k = 0; const st = tot / PN, off = Math.random() * st; for (let i = 0; i < PN; i++) { const w = off + i * st; while (k < M * M - 1 && c + psi[k] * psi[k] < w) { c += psi[k] * psi[k]; k++; } goal[i * 3] = ((k % M) + Math.random()) / (M - 1) * 2 - 1; goal[i * 3 + 2] = ((k / M | 0) + Math.random()) / (M - 1) * 2 - 1; } }
  const pl = new THREE.Plane(V(0, 1, 0), 0), h = V(); drop(.42, .1);
  return {
    r: 60, view: { target: V(0, -2, 0), r: 118, theta: .65, phi: .95, min: 44, max: 165, circle: 62, ch: 24, maxPhi: 1.45 }, gemAt: V(0, 44, 0), drop,
    enter() { drop(.5, .1); }, leave() { out = null; },
    tools(el) { el.innerHTML = '<span class="say"></span><button>Drop both again</button>'; out = el.firstChild; el.lastChild.onclick = () => { const a = Math.random() * TAU; drop(Math.cos(a) * .55, Math.sin(a) * .55); }; },
    pointer(type, ray) { pl.constant = -group.position.y; if (!ray.ray.intersectPlane(pl, h)) return false; const x = (h.x - group.position.x) / SIZE * 2, z = (h.z - group.position.z) / SIZE * 2, on = Math.max(Math.abs(x), Math.abs(z)) < .95; document.body.style.cursor = on ? 'crosshair' : ''; if (type === 'tap' && on) { drop(x, z); return true; } return false; },
    update(t, dt, near, here) {
      flag.children[1].rotation.y = Math.sin(t * 2) * .35; if (!near) return;
      for (let k = 0; k < 4; k++) { const e = .004, d = dt / 4, gx = (pot(bs.x + e, bs.z) - pot(bs.x - e, bs.z)) / (2 * e), gz = (pot(bs.x, bs.z + e) - pot(bs.x, bs.z - e)) / (2 * e); bs.vx = (bs.vx - gx * d * .5) * Math.exp(-1.1 * d); bs.vz = (bs.vz - gz * d * .5) * Math.exp(-1.1 * d); bs.x = clamp(bs.x + bs.vx * d, -.97, .97); bs.z = clamp(bs.z + bs.vz * d, -.97, .97); }
      const hs = SIZE / 2; ball.position.set(bs.x * hs, H(pot(bs.x, bs.z)) + 2.1, bs.z * hs); ball.rotation.z -= bs.vx * dt * 20; ball.rotation.x += bs.vz * dt * 20;
      acc += dt; if (acc > .04) { acc = 0; D = damp(D, 0, .22, .04); solve(5); show(); } wait += dt;
      const k = 1 - Math.exp(-4.5 * dt); for (let i = 0; i < PN; i++) { const gx = goal[i * 3], gz = goal[i * 3 + 2]; pp[i * 3] += (gx * hs - pp[i * 3]) * k; pp[i * 3 + 2] += (gz * hs - pp[i * 3 + 2]) * k; const y = H(pot(pp[i * 3] / hs, pp[i * 3 + 2] / hs)) + 1 + pk[i] * 4; pp[i * 3 + 1] += (y - pp[i * 3 + 1]) * k; } pg.attributes.position.needsUpdate = true;
      bt.position.copy(ball.position).add(V(0, 5, 0)); qt.position.set(qx * hs, H(pot(qx, qz)) + 11, qz * hs); bt.quaternion.copy(S.camera.quaternion); qt.quaternion.copy(S.camera.quaternion);
      if (here && out) { const cv = pot(bs.x, bs.z) - vmin, qd = Math.hypot(qx - ((gi % M) / (M - 1) * 2 - 1), qz - ((gi / M | 0) / (M - 1) * 2 - 1)); const s = wait < 2.5 ? 'Tap anywhere on the land to drop them there.' : qd < .16 ? (cv < .06 ? 'Both found the deepest valley. Try a drop further away.' : 'The marble is stuck. The quantum state found the flag.') : 'The state is leaking through the walls…'; if (s !== state) { state = s; out.textContent = s; } }
    }
  };
}
