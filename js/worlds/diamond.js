// The Ising model on its true shape. Every tile is a spin, updated live by Metropolis.
import * as THREE from '../../vendor/three.module.js';
import { V, C, G, TAU, shader, FOG_FRAG, NOISE, damp, clamp, paper, mesh, rng, cut, polyShape, glow } from '../kit.js';

export const palette = { bloom: 0.05, haze: .5, top: '#6f8f9f', mid: '#a9bfc6', low: '#efe6da', fog: '#a3b7be', sun: '#fff8ea', key: 2.6, hemi: '#ffffff', ground: '#93a1a8', stars: 0, band: .35 };
const NU = 132, NV = 52, N = NU * NV, TC = 2.269185;
export async function create({ group, S, audio }) {
  const R = 33, rr = 13.5, tilt = new THREE.Group(); group.add(tilt); tilt.rotation.x = .5;
  const spin = new Int8Array(N), cur = new Float32Array(N); for (let i = 0; i < N; i++) { spin[i] = Math.random() < .5 ? 1 : -1; cur[i] = spin[i] > 0 ? 0 : 1; }
  const box = new THREE.BoxGeometry(1, .34, 1), g = new THREE.InstancedBufferGeometry(); g.index = box.index; g.attributes.position = box.attributes.position; g.attributes.normal = box.attributes.normal; g.instanceCount = N;
  const uv = new Float32Array(N * 2), rnd = new Float32Array(N); for (let i = 0; i < N; i++) { uv[i * 2] = (i % NU) / NU * TAU; uv[i * 2 + 1] = (i / NU | 0) / NV * TAU; rnd[i] = Math.random(); } g.setAttribute('uv2', new THREE.InstancedBufferAttribute(uv, 2)); const fa = new THREE.InstancedBufferAttribute(cur, 1); fa.setUsage(THREE.DynamicDrawUsage); g.setAttribute('flip', fa); g.setAttribute('rnd', new THREE.InstancedBufferAttribute(rnd, 1));
  const U = { uHeat: { value: 0 }, uPt: { value: V(0, 0, 0) }, uPk: { value: 0 }, uKey: { value: V(70, 150, 95).normalize() }, uUnroll: { value: 0 } };
  const m = new THREE.Mesh(g, shader({
    uniforms: U, vertexShader: `attribute vec2 uv2;attribute float flip,rnd;uniform float uHeat,uTime,uPk,uUnroll;uniform vec3 uPt;varying vec3 vN,vL;varying float vS,vD,vF,vR;
    void main(){float u=uv2.x,v=uv2.y;vec3 c=vec3(cos(u),0.,sin(u));vec3 n=c*cos(v)+vec3(0.,sin(v),0.);vec3 tu=vec3(-sin(u),0.,cos(u)),tv=normalize(cross(tu,n));
     vec3 base=c*${R}.+n*${rr};
     // unrolled: the same lattice laid flat, edges to edges
     vec3 fb=vec3((u/6.2832-.5)*92.,0.,(v/6.2832-.5)*37.);float w=uUnroll;base=mix(base,fb,w);n=normalize(mix(n,vec3(0.,1.,0.),w));tu=normalize(mix(tu,vec3(1.,0.,0.),w));tv=normalize(cross(tu,n));tu=cross(n,tv);
     float a=flip*3.14159;float lift=sin(a)*1.1;vec3 p=position;float su=mix(${(TAU / NU).toFixed(5)}*(${R}.+${rr}*cos(v))*.93,.65,w),sv=mix(${(TAU * rr / NV).toFixed(4)}*.93,.66,w);
     p*=vec3(su,1.,sv);vec3 q=vec3(p.x,p.y*cos(a)-p.z*sin(a),p.y*sin(a)+p.z*cos(a));vec3 nn=vec3(normal.x,normal.y*cos(a)-normal.z*sin(a),normal.y*sin(a)+normal.z*cos(a));
     float jit=uHeat*sin(uTime*(9.+rnd*8.)+rnd*60.)*.28;float d=distance(base,uPt);lift+=exp(-d*d*.02)*uPk*2.2+jit;
     vec3 wp=base+tu*q.x+n*(q.y+lift)+tv*q.z;vN=normalize(mat3(modelMatrix)*(tu*nn.x+n*nn.y+tv*nn.z));vS=normal.y;vF=flip;vR=rnd;vL=position;
     vec4 mv=modelViewMatrix*vec4(wp,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vN,vL;varying float vS,vD,vF,vR;uniform vec3 uKey;uniform float uHeat;${NOISE}${FOG_FRAG}
    void main(){vec3 up=vec3(.985,.955,.91),dn=vec3(.055,.04,.055);vec3 c=vS>.5?up:vS<-.5?dn:vec3(.72,.03,.10);
     float e=max(abs(vL.x),abs(vL.z))*2.;if(abs(vS)>.5){c=mix(c,vS>.5?vec3(.82,.74,.68):vec3(.35,.04,.09),smoothstep(.86,.95,e)*.8);} c*=.93+.14*vR;
     float d=dot(normalize(vN),uKey);c*=mix(vec3(.42,.48,.56),vec3(1.12,1.07,1.),smoothstep(-.5,.95,d));
     gl_FragColor=vec4(fogged(c,vD),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }` })); m.frustumCulled = false; tilt.add(m);
  // crystal shards hanging about, cut paper too
  const r = rng(8), sh = []; for (let i = 0; i < 34; i++) { const a = r() * TAU, q = 52 + r() * 24, s = mesh(new THREE.OctahedronGeometry(1 + r() * 2.2), paper(['#ffffff', '#d3123c', '#1a1216', '#bfcdd2'][i % 4]), Math.cos(a) * q, (r() - .5) * 56, Math.sin(a) * q); s.scale.y = 1.8; s.userData = { a, q, v: .02 + r() * .05 }; group.add(s); sh.push(s); }

  let T = 2.27, target = 2.27, acc = 0, M = 0, E = 0, painting = 0, flat = false; const table = {}; const o = V(), dir = V(), inv = new THREE.Matrix4();
  function sweep(n) { const p4 = Math.exp(-4 / T), p8 = Math.exp(-8 / T); for (let k = 0; k < n; k++) { const i = Math.random() * N | 0, x = i % NU, y = i / NU | 0, s = spin[i], h = spin[y * NU + (x + 1) % NU] + spin[y * NU + (x + NU - 1) % NU] + spin[((y + 1) % NV) * NU + x] + spin[((y + NV - 1) % NV) * NU + x], d = s * h; if (d <= 0 || Math.random() < (d === 2 ? p4 : p8)) spin[i] = -s; } }
  function measure() { let m = 0, e = 0; for (let y = 0; y < NV; y++) for (let x = 0; x < NU; x++) { const s = spin[y * NU + x]; m += s; e -= s * (spin[y * NU + (x + 1) % NU] + spin[((y + 1) % NV) * NU + x]); } M = Math.abs(m) / N; E = e / N; }
  function pick(ray) { // march the ray against the torus
    inv.copy(tilt.matrixWorld).invert(); o.copy(ray.ray.origin).applyMatrix4(inv); dir.copy(ray.ray.direction).transformDirection(inv); for (let i = 0; i < 90; i++) { const d = flat ? Math.max(Math.abs(o.y) - .5, Math.abs(o.x) - 46, Math.abs(o.z) - 18.5) : Math.hypot(Math.hypot(o.x, o.z) - R, o.y) - rr; if (d < .25) return flat ? [((o.x / 92 + .5) * TAU), ((o.z / 37 + .5) * TAU)] : [Math.atan2(o.z, o.x), Math.atan2(o.y, Math.hypot(o.x, o.z) - R)]; if (d > 300) break; o.addScaledVector(dir, Math.max(.2, d)); } return null; }
  function paint([u, v], s) { const cx = Math.round(((u / TAU) % 1 + 1) % 1 * NU), cy = Math.round(((v / TAU) % 1 + 1) % 1 * NV); for (let j = -5; j <= 5; j++) for (let i = -7; i <= 7; i++) if (i * i / 49 + j * j / 25 < 1.1) spin[((cy + j + NV) % NV) * NU + (cx + i + NU) % NU] = s; }
  let out, lab;
  for (let i = 0; i < 90; i++) sweep(N); for (let i = 0; i < N; i++) cur[i] = spin[i] > 0 ? 0 : 1; let ink = -1;
  return {
    r: 60, view: { target: V(0, 0, 0), r: 122, theta: .5, phi: 1.12, min: 40, max: 180, circle: 62, ch: 10, maxPhi: 2.2 }, gemAt: V(0, 42, 0), setT(v) { target = v; },
    tools(el) { el.innerHTML = `<label>Cold <input type="range" id="temp" min="1.2" max="3.8" step="0.01" value="${target}" aria-label="Temperature"> Hot</label><output id="tv"></output><button id="unroll" aria-pressed="${flat}">${flat ? 'Roll it up' : 'Unroll it'}</button><span class="say" id="tsay"></span>`; const i = el.querySelector('#temp'); out = el.querySelector('#tv'); lab = el.querySelector('#tsay'); i.oninput = () => { target = +i.value; if (Math.abs(target - 2.27) < .035) target = TC; audio.note(Math.round((target - 1.2) * 5), .12); }; el.querySelector('#unroll').onclick = e => { flat = !flat; e.target.textContent = flat ? 'Roll it up' : 'Unroll it'; e.target.setAttribute('aria-pressed', flat); audio.chime(2); }; },
    leave() { out = lab = null; flat = false; },
    pointer(type, ray) { const h = pick(ray); if (h) { U.uPt.value.copy(o); U.uPk.value = Math.max(U.uPk.value, .6); } if (type === 'tap' && h) { paint(h, ink); ink = -ink; U.uPk.value = 1.4; audio.note(6 + (h[0] * 2 | 0), .3); return true; } document.body.style.cursor = h ? 'cell' : ''; return false; },
    update(t, dt, near, here) {
      T = damp(T, target, 3, dt); U.uHeat.value = clamp((T - 2.4) / 1.6); U.uPk.value = damp(U.uPk.value, 0, 1.6, dt); U.uUnroll.value = damp(U.uUnroll.value, flat ? 1 : 0, 2.4, dt); tilt.rotation.y = t * .05 * (1 - U.uUnroll.value); tilt.rotation.x = .5 - U.uUnroll.value * .12; tilt.rotation.z = Math.sin(t * .23) * .08;
      acc += dt; if (near ? acc > .03 : acc > .3) { sweep(near ? N * .55 | 0 : N * .3 | 0); acc = 0; }
      if (near || acc === 0) { const k = 1 - Math.exp(-9 * dt * (near ? 1 : 6)); for (let i = 0; i < N; i++) { const g = spin[i] > 0 ? 0 : 1; if (cur[i] !== g) { cur[i] += (g - cur[i]) * k; if (Math.abs(g - cur[i]) < .01) cur[i] = g; } } fa.needsUpdate = true; }
      for (const s of sh) { const d = s.userData; d.a += dt * d.v; s.position.x = Math.cos(d.a) * d.q; s.position.z = Math.sin(d.a) * d.q; s.rotation.y += dt * .3; }
      if (here && out && (t * 5 | 0) !== table.k) { table.k = t * 5 | 0; measure(); out.textContent = `T = ${T.toFixed(2)}`; lab.textContent = T < 2.15 ? `Order. The spins agree: ${(M * 100).toFixed(0)}% aligned.` : T > 2.42 ? `Noise. Heat wins: ${(M * 100).toFixed(0)}% aligned.` : `The edge between them, with islands of every size. ${(M * 100).toFixed(0)}% aligned.`; }
    }
  };
}
