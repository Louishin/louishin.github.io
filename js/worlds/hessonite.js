// Equitable AI: thousands of tiles in six skin tones, learning where they belong.
import * as THREE from '../../vendor/three.module.js';
import { V, C, G, TAU, shader, FOG_FRAG, NOISE, paper, cut, svgish, merge, mesh, tinted, rng, damp, clamp, glow } from '../kit.js';

export const palette = { haze: .7, bloom: 0.18, top: '#2f5aa8', mid: '#f0986a', acc: '#ffc384', low: '#ffeac4', fog: '#cf9a86', sun: '#fff0d2', key: 2.7, hemi: '#ffe6cc', ground: '#6b4a56', stars: .3, band: .55 };
const TONES = ['#f7dcc4', '#eabf98', '#cf9566', '#a9693f', '#77432a', '#47271b'];
export async function create({ group, S, ui, audio }) {
  const N = 4500, CL = 16, r = rng(31), g = new THREE.InstancedBufferGeometry(), sq = new THREE.BoxGeometry(1, 1, .16); g.index = sq.index; g.attributes.position = sq.attributes.position; g.attributes.normal = sq.attributes.normal; g.instanceCount = N;
  const A = new Float32Array(N * 3), B = new Float32Array(N * 3), R = new Float32Array(N * 4), T = new Float32Array(N * 3), Q = new Float32Array(N), c = C('#fff');
  for (let i = 0; i < N; i++) {
    const k = i % CL, n = Math.floor(i / CL), a = r() * TAU, z = r() * 2 - 1, q = 26 + r() * 26, s = Math.sqrt(1 - z * z); A.set([Math.cos(a) * s * q, z * q * .62 + 10, Math.sin(a) * s * q], i * 3);
    // a petal: long leaf shape, tiles packed in rows
    const rows = 26, per = Math.ceil(N / CL / rows), row = Math.floor(n / per), col = n % per - (per - 1) / 2, u = (row + .5) / rows, w = Math.sin(Math.pow(u, .85) * Math.PI) * 6.2 + .5, pa = k / CL * TAU + (k % 2 ? 0 : 0), out = 12 + u * 34, side = col / per * 2 * w * .95, lift = (k % 2 ? 1 : -1) * 1.8 + Math.pow(u, 2.2) * 15 - 3 + side * side * .06; B.set([Math.cos(pa) * out - Math.sin(pa) * side, lift, Math.sin(pa) * out + Math.cos(pa) * side], i * 3);
    R.set([r(), r(), r(), k], i * 4); c.set(TONES[(n * 7 + k) % 6]); c.offsetHSL((r() - .5) * .02, 0, (r() - .5) * .05); T.set([c.r, c.g, c.b], i * 3); Q[i] = r() < .763 ? r() * .92 : 2; // the share that never settles
  }
  for (const [n, a, s] of [['iA', A, 3], ['iB', B, 3], ['iR', R, 4], ['iT', T, 3], ['iQ', Q, 1]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(a, s));
  const U = { uTrain: { value: 0 }, uPick: { value: -1 }, uPk: { value: 0 }, uKey: { value: V(70, 150, 95).normalize() } };
  const tiles = new THREE.Mesh(g, shader({
    uniforms: U, vertexShader: `attribute vec3 iA,iB,iT;attribute vec4 iR;attribute float iQ;uniform float uTrain,uTime,uPick,uPk;varying vec3 vN,vT;varying float vD,vS,vL;varying vec2 vU;
    mat3 rot(vec3 a){vec3 c=cos(a),s=sin(a);return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y);}
    void main(){float f=smoothstep(iQ-.12,iQ+.1,uTrain);float a=uTime*(.05+iR.x*.09)*(1.-f);vec3 p=iA;p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;p+=vec3(sin(uTime*.6+iR.y*30.),sin(uTime*.5+iR.z*40.),cos(uTime*.4+iR.x*50.))*2.;
     // those the model still gets wrong circle low, looking for a home
     vec3 q=iB;float sel=(abs(iR.w-uPick)<.5?1.:0.)*uPk;q.y+=sel*5.+sin(uTime*1.3+length(iB.xz)*.18)*.5*f;vec3 mid=vec3(sin(f*3.1416)*8.*(iR.x-.5),sin(f*3.1416)*11.,sin(f*3.1416)*8.*(iR.y-.5));p=mix(p,q,f)+mid;
     float pa=iR.w/16.*6.28318;vec3 ang=mix(vec3(uTime*(.3+iR.x),uTime*(.2+iR.y),iR.z*6.),vec3(-1.3+iR.x*.16,-pa+iR.y*.2+1.57,0.),f);mat3 m=rot(ang);
     float s=mix(1.0,1.36,f)*(1.+sel*.15);vec3 w=p+m*(position*s);vN=normalize(mat3(modelMatrix)*(m*normal));vT=iT;vS=f;vL=sel;vU=position.xy;vec4 mv=modelViewMatrix*vec4(w,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vN,vT;varying float vD,vS,vL;varying vec2 vU;uniform vec3 uKey;${NOISE}${FOG_FRAG}void main(){float d=dot(normalize(vN),uKey);vec3 c=vT*(.96+.1*vnoise(vec3(vU*14.,vT.r*90.)));c*=mix(vec3(.48,.36,.34),vec3(1.2,1.13,1.02),smoothstep(-.6,.9,d));float e=max(abs(vU.x),abs(vU.y));c=mix(c,vec3(1.,.95,.86),smoothstep(.41,.45,e)*.55);c+=vec3(1.,.62,.25)*vL*.32;gl_FragColor=vec4(fogged(c,vD),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); tiles.frustumCulled = false; group.add(tiles);
  // sixteen sepals of card under the tiles, plus the heart of the flower
  const leaf = svgish(s => { s.moveTo(9, 0); s.bezierCurveTo(20, 9, 36, 9, 49, 0); s.bezierCurveTo(36, -9, 20, -9, 9, 0); }), petals = []; for (let i = 0; i < CL; i++) { const h = new THREE.Group(), m = mesh(cut(leaf, .5, 10), paper(['#8c3a1c', '#a84c22', '#c4682e'][i % 3], { scale: .15 })); m.rotation.x = -Math.PI / 2; h.add(m); h.rotation.y = -i / CL * TAU; h.position.y = (i % 2 ? 1 : -1) * 1.8 - 6.5; m.rotation.y = -.24; group.add(h); petals.push(h); }
  const heart = []; for (let i = 0; i < 5; i++) heart.push(tinted(new THREE.CylinderGeometry(8.4 - i * 1.3, 9 - i * 1.3, 1.6, 20).translate(0, -3 + i * 1.6, 0), ['#6d2a14', '#a84c22', '#e08a3a', '#f6b95a', '#ffe3a3'][i])); group.add(mesh(merge(heart), paper('#fff', { vc: 1, scale: .2 })));
  // attention: threads from the heart to the class being looked at
  const TH = 40, SG = 24, lp = new Float32Array(TH * SG * 6), lu = new Float32Array(TH * SG * 2), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('u', new THREE.BufferAttribute(lu, 1)); const uL = { value: 0 }; const lines = new THREE.LineSegments(lg, shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uL }, vertexShader: `attribute float u;varying float vU;void main(){vU=u;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying float vU;uniform float uL,uTime;void main(){float p=pow(fract(fract(vU)-uTime*.7),4.);gl_FragColor=vec4(vec3(1.,.8,.45)*1.8,uL*(.16+p));}` })); lines.frustumCulled = false; group.add(lines);
  function wire(k) { let o = 0; for (let n = 0; n < TH; n++) { const i = (n * 7 % Math.floor(N / CL)) * CL + k, e = V(B[i * 3], B[i * 3 + 1] + 5, B[i * 3 + 2]), s = V(0, 5, 0), m = s.clone().lerp(e, .5).add(V(0, 13 + (n % 5) * 2, 0)); const f = u => s.clone().multiplyScalar((1 - u) * (1 - u)).addScaledVector(m, 2 * u * (1 - u)).addScaledVector(e, u * u); for (let j = 0; j < SG; j++) for (const u of [j / SG, (j + 1) / SG]) { const p = f(u); lp.set([p.x, p.y, p.z], o * 3); lu[o++] = u * .999 + n; } } lg.attributes.position.needsUpdate = lg.attributes.u.needsUpdate = true; }
  let target = .12, pick = -1, auto = 0, say; const pl = new THREE.Plane(V(0, 1, 0), 0), h = V();
  return {
    r: 60, view: { target: V(0, 5, 0), r: 118, theta: .6, phi: .92, min: 42, max: 165, circle: 64, ch: 24, maxPhi: 1.45 }, gemAt: V(0, 42, 0), train(v) { target = v; auto = 0; },
    enter() { target = .12; auto = 1; }, leave() { say = null; pick = -1; },
    tools(el) { el.innerHTML = '<span class="say"></span><label>Training <input type="range" id="tr" min="0" max="1" step="0.005"></label>'; say = el.querySelector('.say'); this.sl = el.querySelector('#tr'); this.sl.oninput = e => { auto = 0; target = +e.target.value; if (Math.random() < .3) audio.note(Math.round(target * 10), .12); }; },
    pointer(type, ray) { pl.constant = -group.position.y - 4; const q = ray.ray.intersectPlane(pl, h); if (!q) return false; const x = h.x - group.position.x, z = h.z - group.position.z, d = Math.hypot(x, z), k = d > 9 && d < 50 ? ((Math.round(Math.atan2(z, x) / TAU * CL) % CL) + CL) % CL : -1; if (k !== pick) { pick = k; if (k >= 0) { U.uPick.value = k; U.uPk.value = 0; uL.value = 0; wire(k); if (U.uTrain.value > .5) audio.note(k % 10, .16); } } return false; },
    update(t, dt, near, here) {
      if (auto && here) { target = Math.min(1, target + dt * .11); if (this.sl) this.sl.value = target; if (target >= 1) auto = 0; } if (!here && near) target = .55 + .45 * Math.sin(t * .3);
      U.uTrain.value = damp(U.uTrain.value, target * 1.06, 4, dt); const on = pick >= 0 && here ? 1 : 0; U.uPk.value = damp(U.uPk.value, on, 5, dt); uL.value = damp(uL.value, on * clamp(U.uTrain.value * 2 - .8), 5, dt); lines.visible = uL.value > .01;
      petals.forEach((p, i) => { p.scale.setScalar(.55 + .45 * clamp(U.uTrain.value * 1.4)); });
      if (say && (t * 4 | 0) !== this.k) { this.k = t * 4 | 0; const v = U.uTrain.value; say.textContent = v < .25 ? 'Untrained: every tone everywhere, no idea what belongs with what.' : v < .85 ? 'Learning: sixteen conditions begin to separate.' : 'Trained: every petal holds all six skin tones. The strays are what it still gets wrong.'; }
    }
  };
}
