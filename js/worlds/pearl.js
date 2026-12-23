// Hear Me Out: a sea of notation that answers to touch, and five rings a story passes through.
import * as THREE from '../../vendor/three.module.js';
import { V, C, G, TAU, shader, FOG_FRAG, NOISE, canvasTex, paper, mesh, damp, clamp, rng, glow, word, smooth } from '../kit.js';

export const palette = { bloom: 0.2, haze: .6, top: '#2c2350', mid: '#a7506f', low: '#ffc9a3', fog: '#8a4f6c', sun: '#ffe9dc', key: 2.2, hemi: '#ffd8d0', ground: '#3d2a5a', stars: 1, band: .45 };
// feeling -> music, the idea at the heart of the project
const MOODS = {
  Grief: { c: ['#1c2a5a', '#7fa3e0', '#e9f0ff'], amp: 2.6, freq: .8, bpm: 54, set: [0, 1, 2, 4], say: 'Grief: 54 beats a minute, low and wide.' },
  Anger: { c: ['#4a0a1a', '#ff4a2e', '#ffd98a'], amp: 5.4, freq: 1.9, bpm: 132, set: [0, 2, 3, 5, 3], say: 'Anger: 132 beats a minute, steep and close.' },
  Calm: { c: ['#12504f', '#69c2b0', '#fff1d6'], amp: 1.3, freq: .55, bpm: 66, set: [4, 2, 1, 0], say: 'Calm: 66 beats a minute, falling phrases.' },
  Hope: { c: ['#7a2a5a', '#ffb35c', '#fff6df'], amp: 3.4, freq: 1.1, bpm: 96, set: [0, 2, 4, 5, 7], say: 'Hope: 96 beats a minute, always climbing.' },
};
function atlas() {
  return canvasTex(512, 128, x => {
    x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = 'round'; const head = (a, b, f = 1) => { x.save(); x.translate(a, b); x.rotate(-.35); x.beginPath(); x.ellipse(0, 0, 17, 12, 0, 0, TAU); f ? x.fill() : (x.lineWidth = 6, x.stroke()); x.restore(); }, stem = (a, b, c) => { x.lineWidth = 6; x.beginPath(); x.moveTo(a, b); x.lineTo(a, c); x.stroke(); };
    head(52, 98); stem(67, 94, 22);
    head(172, 98); stem(187, 94, 22); x.beginPath(); x.moveTo(187, 22); x.bezierCurveTo(190, 44, 222, 50, 212, 82); x.bezierCurveTo(212, 62, 196, 56, 187, 52); x.fill();
    head(287, 100); head(343, 92); stem(301, 96, 28); stem(357, 88, 20); x.lineWidth = 15; x.beginPath(); x.moveTo(303, 30); x.lineTo(355, 22); x.stroke();
    x.lineWidth = 8; stem(434, 112, 30); stem(458, 104, 20); x.lineWidth = 12; x.beginPath(); x.moveTo(418, 54); x.lineTo(474, 40); x.moveTo(418, 90); x.lineTo(474, 76); x.stroke();
  }, false);
}
export async function create({ group, S, ui, audio }) {
  const RAD = 62, NR = 9000, r = rng(4), p = new Float32Array(NR * 3), k = new Float32Array(NR * 2);
  for (let i = 0; i < NR; i++) { const a = i * 2.39996, q = Math.sqrt((i + .5) / NR) * RAD; p[i * 3] = Math.cos(a) * q; p[i * 3 + 2] = Math.sin(a) * q; k[i * 2] = r(); k[i * 2 + 1] = Math.floor(r() * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 2));
  const rip = Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -99, 0)), U = { uAt: { value: atlas() }, uAmp: { value: 2.4 }, uFr: { value: .9 }, uPh: { value: 0 }, uA: { value: C('#4a2a5a') }, uB: { value: C('#ffb35c') }, uC: { value: C('#fff6df') }, uRip: { value: rip }, uHand: { value: V(0, 0, 999) } };
  const wave = `uniform vec4 uRip[10];uniform float uAmp,uFr,uPh,uTime;float sea(vec2 q){float l=length(q);float h=sin(q.x*.09*uFr+uPh)*cos(q.y*.07*uFr-uPh*.8)+.5*sin((q.x+q.y)*.16*uFr-uPh*1.4)+.28*sin(q.y*.31*uFr+uPh*2.);h*=uAmp;h-=exp(-l*l*.004)*3.5;for(int i=0;i<10;i++){float d=distance(q,uRip[i].xy),a=uTime-uRip[i].z;float f=d-a*17.;h+=uRip[i].w*3.6*exp(-f*f*.045)*exp(-a*.95)*step(0.,a);}return h;}`;
  const sea = new THREE.Points(g, shader({
    transparent: true, depthWrite: true, uniforms: U,
    vertexShader: `attribute vec2 k;uniform float uPix;uniform vec3 uHand;varying float vH,vD,vK,vA;varying vec2 vR;${wave}void main(){vec3 p=position;float h=sea(p.xz);p.y=h+k.x*1.6;vec2 d=p.xz-uHand.xz;float m=exp(-dot(d,d)*.02);p.y+=m*4.;vH=h/(uAmp*2.+2.)+m*.6;vK=k.y;float a=sin(uTime*.7+k.x*30.)*.35;vR=vec2(cos(a),sin(a));vec4 mv=modelViewMatrix*vec4(p,1.);vD=-mv.z;vA=smoothstep(${RAD}.,${RAD - 9}.,length(p.xz));gl_Position=projectionMatrix*mv;gl_PointSize=uPix*(1.9+k.x*1.5+m*1.6)*(1.+.35*clamp(vH,-1.,1.))/vD*1.35;}`,
    fragmentShader: `uniform sampler2D uAt;uniform vec3 uA,uB,uC;varying float vH,vD,vK,vA;varying vec2 vR;${FOG_FRAG}void main(){vec2 q=gl_PointCoord-.5;q=mat2(vR.x,-vR.y,vR.y,vR.x)*q*1.1+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;float a=texture2D(uAt,vec2((vK+q.x)*.25,1.-q.y)).r;if(a<.42||vA<.05)discard;vec3 c=mix(uA,uB,smoothstep(-.55,.35,vH));c=mix(c,uC,smoothstep(.25,1.05,vH));gl_FragColor=vec4(fogged(c*1.12,vD),vA);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); group.add(sea);
  // dark paper seabed so the notes read as a surface
  const bedM = shader({ uniforms: U, side: THREE.DoubleSide, vertexShader: `varying float vH,vD;${wave}void main(){vec3 p=position;float h=sea(p.xz);p.y=h-1.6;vH=h/(uAmp*2.+2.);vec4 m=modelViewMatrix*vec4(p,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`, fragmentShader: `uniform vec3 uA,uB;varying float vH,vD;${FOG_FRAG}void main(){float l=vH*6.;float f=fract(l);vec3 c=mix(uA*.55,mix(uA,uB,.4),smoothstep(-.7,.9,floor(l)/6.));c*=mix(.7,1.,smoothstep(0.,.3,f));gl_FragColor=vec4(fogged(c,vD),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }); const bg = new THREE.RingGeometry(.1, RAD - 1, 120, 60); bg.rotateX(-Math.PI / 2); group.add(new THREE.Mesh(bg, bedM));
  const rim = mesh(new THREE.TorusGeometry(RAD - .5, 1, 6, 120), paper('#f1dcd8')); rim.rotation.x = Math.PI / 2; rim.position.y = -2; group.add(rim);

  // five rings, one for each stage of the pipeline
  const names = ['Story', 'Feeling', 'Words', 'Melody', 'Voice'], rings = names.map((n, i) => { const a = (i - 2) * .52, R = 38, o = new THREE.Group(); o.position.set(Math.sin(a) * R, 17 + Math.cos(a * 1.6) * 7, -Math.cos(a) * R + 14); o.rotation.y = -a + Math.PI / 2; const c = ['#ffd6c9', '#ffb35c', '#ff7a6b', '#c86bb0', '#fff3e6'][i]; for (let j = 0; j < 3; j++) { const t = mesh(new THREE.TorusGeometry(6.4 - j * .75, .3, 4, 8 + i), paper(c, { emissive: c, ei: .25 })); t.position.z = (j - 1) * .9; t.userData.j = j; o.add(t); } const w = word(n, { size: 5.4, color: '#fff', glowing: true }); w.position.y = 9.8; w.rotation.y = -Math.PI / 2; o.add(w); group.add(o); return { o, w, hot: 0 }; });
  const curve = new THREE.CatmullRomCurve3([V(-66, 10, 20), ...rings.map(q => q.o.position.clone()), V(66, 12, 20)]);
  const TH = 260, tp = new Float32Array(TH * 3), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); const thread = new THREE.Points(tg, shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: U.uC }, vertexShader: `uniform float uPix;varying float v;void main(){v=float(gl_VertexID)/${TH}.;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=uPix*(.25+.95*pow(1.-v,2.))/-m.z;}`, fragmentShader: `varying float v;uniform vec3 uC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(uC,smoothstep(.5,.1,d)*(1.-v)*.8);}` })); thread.frustumCulled = false; group.add(thread);
  const lead = glow('#fff1dd', 9, .9); group.add(lead);

  let mood = 'Hope', cA = C(MOODS.Hope.c[0]), cB = C(MOODS.Hope.c[1]), cC = C(MOODS.Hope.c[2]), amp = 3.4, fr = 1.1, beat = 0, step = 0, s = 0, ri = 0; const pl = new THREE.Plane(V(0, 1, 0), 0), hit = V(), tmp = V(); let lastCell = '';
  const drop = (x, z, w) => { rip[ri].set(x, z, G.uTime.value, w); ri = (ri + 1) % 10; };
  function setMood(m, el) { mood = m; const M = MOODS[m]; cA.set(M.c[0]); cB.set(M.c[1]); cC.set(M.c[2]); amp = M.amp; fr = M.freq; step = 0; beat = 0; s = .02; drop(0, 0, 1.6); if (el) { el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.textContent === m)); el.querySelector('.say').textContent = M.say; } }
  return {
    r: 64, view: { target: V(0, 8, 0), r: 104, theta: 0, phi: 1.2, min: 40, max: 160, circle: 62, ch: 20, maxPhi: 1.45 }, gemAt: V(0, 46, 0), setMood,
    tools(el) { el.innerHTML = `<span class="say">${MOODS[mood].say}</span>` + Object.keys(MOODS).map(m => `<button aria-pressed="${m === mood}">${m}</button>`).join(''); el.querySelectorAll('button').forEach(b => b.onclick = () => { S.ctx.guide?.hush(); setMood(b.textContent, el); }); }, leave() { U.uHand.value.z = 999; },
    pointer(type, ray) { pl.constant = -group.position.y; const h = ray.ray.intersectPlane(pl, hit); if (!h) return false; const x = hit.x - group.position.x, z = hit.z - group.position.z, q = Math.hypot(x, z); if (q > RAD) { U.uHand.value.z = 999; return false; } U.uHand.value.set(x, 0, z); const cell = Math.floor(q / 6) + ':' + Math.floor(Math.atan2(z, x) * 4); if (cell !== lastCell) { lastCell = cell; drop(x, z, type === 'tap' ? 1.5 : .35); audio.note(Math.round(11 - q / 6), type === 'tap' ? .4 : .14, x / RAD); } if (type === 'tap') drop(x, z, 1.5); return type === 'tap'; },
    update(t, dt, near, here) {
      const k = 1 - Math.exp(-1.6 * dt); U.uA.value.lerp(cA, k); U.uB.value.lerp(cB, k); U.uC.value.lerp(cC, k); U.uAmp.value = damp(U.uAmp.value, amp, 1.6, dt); U.uFr.value = damp(U.uFr.value, fr, 1.2, dt); U.uPh.value += dt * MOODS[mood].bpm / 90;
      if (!near) return; s = (s + dt * MOODS[mood].bpm / 1500) % 1.12;
      for (let i = 0; i < TH; i++) { const u = clamp(s - i * .0011, 0, 1); curve.getPoint(u, tmp); const w = Math.min(1, u * 5); tp[i * 3] = tmp.x; tp[i * 3 + 1] = tmp.y + Math.sin(u * 160 + t * 6) * (1.5 * (1 - u) + .2) + Math.sin(u * 40 - t * 3) * u * 1.6; tp[i * 3 + 2] = tmp.z + Math.cos(u * 130 + t * 5) * (1 - u) * 1.4; } tg.attributes.position.needsUpdate = true; lead.position.set(tp[0], tp[1], tp[2]);
      rings.forEach((q, i) => { const d = tmp.set(tp[0], tp[1], tp[2]).distanceTo(q.o.position); if (d < 4 && q.hot < .3) { q.hot = 1; if (here) { audio.bell(audio.degree(i + 5), .1); drop(q.o.position.x, q.o.position.z, 1); } } q.hot = damp(q.hot, 0, .9, dt); q.o.children.forEach((c, j) => { if (j < 3) { c.rotation.z = t * (j - 1.2) * .3; c.scale.setScalar(1 + q.hot * .28 * (1 + j * .3)); } }); q.w.material.opacity = .72 + q.hot * .28; q.w.quaternion.copy(q.o.quaternion).invert().multiply(S.camera.quaternion); });
      beat -= dt; if (here && beat <= 0) { const M = MOODS[mood]; beat = 60 / M.bpm / (mood === 'Anger' ? 2 : 1); const n = M.set[step % M.set.length] + (step % 8 > 5 ? 2 : 0), a = step * .77, q = 14 + n * 5; step++; drop(Math.cos(a) * q, Math.sin(a) * q, .8); audio.note(n + 3, .24, Math.cos(a) * .6); if (step % 4 === 0) audio.note(n - 5, .22); }
    }
  };
}
