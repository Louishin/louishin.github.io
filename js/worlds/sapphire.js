// JobOps: a morning's postings fall through three sieves. A few come out gold.
import * as THREE from '../../vendor/three.module.js';
import { V, C, G, TAU, shader, FOG_FRAG, NOISE, paper, cut, polyShape, svgish, merge, mesh, tinted, rng, damp, clamp, glow, word, easeOut, lerp } from '../kit.js';

export const palette = { haze: .7, bloom: 0.07, top: '#0c1b52', mid: '#2f58b8', low: '#dfe8f7', fog: '#5f7fc2', sun: '#fff4dc', key: 2.4, hemi: '#dce8ff', ground: '#1c2c66', stars: .3, band: .7 };
export async function create({ group, S, ui, audio }) {
  const N = 6500, r = rng(77), g = new THREE.InstancedBufferGeometry(), pg = new THREE.PlaneGeometry(1.5, 2, 1, 4); g.index = pg.index; g.attributes.position = pg.attributes.position; g.attributes.uv = pg.attributes.uv; g.instanceCount = N; const R = new Float32Array(N * 4), F = new Float32Array(N); for (let i = 0; i < N; i++) { R.set([r(), r(), r(), r()], i * 4); const q = r(); F[i] = q < .55 ? 1 : q < .88 ? 2 : q < .975 ? 3 : 4; } g.setAttribute('iR', new THREE.InstancedBufferAttribute(R, 4)); g.setAttribute('iF', new THREE.InstancedBufferAttribute(F, 1));
  const U = { uFlow: { value: 0 }, uGust: { value: 0 }, uKey: { value: V(70, 150, 95).normalize() } };
  // height y and radius of the funnel for a sheet at stage s
  const storm = new THREE.Mesh(g, shader({
    side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute vec4 iR;attribute float iF;uniform float uFlow,uTime,uGust;varying vec2 vU;varying vec3 vN;varying float vD,vG,vA,vF;
    mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
    void main(){float t=fract(iR.x+uFlow*(.75+iR.y*.5));                     // 0 cloud .. 1 desk
      float stop=iF>3.5?2.:iF>2.5?.74:iF>1.5?.53:.32;                        // which sieve throws it out
      float k=min(t,stop),o=max(0.,t-stop)/.24;                              // o: life after rejection
      float y=mix(62.,-14.,pow(k,1.05));float rad=mix(46.,2.6,smoothstep(0.,.86,k))*(.55+.6*iR.z)+uGust*8.*iR.w;
      float a=iR.w*6.283+k*13.+uTime*.12;vec3 p=vec3(cos(a)*rad,y,sin(a)*rad);
      vec3 dir=normalize(vec3(cos(a+.7),.12,sin(a+.7)));p+=dir*(o*34.+o*o*22.);p.y-=o*o*26.;
      p+=vec3(sin(uTime*1.1+iR.x*50.),sin(uTime*.8+iR.y*50.)*.6,cos(uTime+iR.z*50.))*(1.4+uGust*5.);
      vA=smoothstep(0.,.05,t)*(1.-smoothstep(.75,1.,o));vG=iF>3.5?smoothstep(.55,.8,t):0.;vF=iF;
      vec3 q=position*mix(.95,1.25,vG);q.z+=sin(q.y*1.6+uTime*4.+iR.x*30.)*.22;mat3 m=ry(a*1.3+iR.y*6.+uTime*(.6+iR.z))*rx(uTime*(1.+iR.w*1.6)+iR.x*20.);
      vec3 w=p+m*(q*vA);vN=m*vec3(0.,0.,1.);vU=uv;vec4 mv=modelViewMatrix*vec4(w,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec2 vU;varying vec3 vN;varying float vD,vG,vA,vF;uniform vec3 uKey;${NOISE}${FOG_FRAG}void main(){vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);vec3 c=mix(vec3(.96,.95,.92),vec3(1.,.7,.16),vG);
      float ln=step(.5,fract(vU.y*9.))*step(.12,vU.x)*step(vU.x,.5+.38*h21(vec2(floor(vU.y*9.),vF)))*step(vU.y,.76)*step(.1,vU.y);float hd=step(.82,vU.y)*step(vU.y,.91)*step(.12,vU.x)*step(vU.x,.6);c=mix(c,vec3(.13,.2,.45),max(ln*.5,hd*.85));
      c*=mix(vec3(.5,.58,.78),vec3(1.12),smoothstep(-.6,.8,dot(n,uKey)));c*=.9;c+=vec3(1.,.6,.12)*vG*.3;gl_FragColor=vec4(fogged(c,vD),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); storm.frustumCulled = false; group.add(storm);
  // three sieves
  const rings = [['Remove duplicates', 36, 33, '#ffffff'], ['Rank, with reasons', 20, 23, '#9fc0ff'], ['Tailor and fill', 4.5, 14, '#ffc62e']].map(([n, y, R, c], i) => { const o = new THREE.Group(); o.position.y = y; const teeth = []; const cnt = 20 + i * 4; for (let j = 0; j < cnt; j++) { const a = j / cnt * TAU; teeth.push(put2(cut(polyShape([[-1.3, 0], [1.3, 0], [.5, 5 - i], [-.5, 5 - i]]), .5), a, R)); } const m = mesh(merge([new THREE.TorusGeometry(R, .75, 5, 72).rotateX(Math.PI / 2), new THREE.TorusGeometry(R + 2.6, .4, 5, 72).rotateX(Math.PI / 2)].map(x => { x = x.toNonIndexed(); x.deleteAttribute('uv'); return x; }).concat(teeth)), paper(c, { side: THREE.DoubleSide, scale: .3 })); o.add(m); const w = word(n, { size: 4.4, color: '#fff' }); w.position.y = 5.4; o.add(w); group.add(o); return { o, m, w, R }; });
  function put2(g, a, R) { g.rotateX(-.5); g.translate(0, 0, 0); g.rotateY(-a + Math.PI / 2); g.translate(Math.cos(a) * R, 0, Math.sin(a) * R); const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }
  // the desk
  const desk = new THREE.Group(); desk.position.y = -21; group.add(desk); const dg = []; for (let i = 0; i < 5; i++) dg.push(tinted(new THREE.CylinderGeometry(24 - i * 1.2 + (i === 0 ? 3 : 0), 25 - i * 1.2, 1.6, 8).translate(0, -i * 1.7 + 1, 0), ['#f4e6d2', '#284aa8', '#1d3787', '#152866', '#0d1a47'][i])); desk.add(mesh(merge(dg), paper('#fff', { vc: 1, scale: .16 })));
  const pile = []; for (let i = 0; i < 16; i++) { const m = mesh(new THREE.BoxGeometry(6, .16, 8), paper(i % 3 ? '#ffd45e' : '#ffe9ad'), (r() - .5) * .7 - 4, 2 + i * .2, (r() - .5) * .7); m.rotation.y = (r() - .5) * .3; desk.add(m); pile.push(m); }
  const button = new THREE.Group(); button.position.set(8, 2, 3); desk.add(button); button.add(mesh(new THREE.CylinderGeometry(4.6, 5, 1.6, 8), paper('#152866'))); const cap = mesh(new THREE.CylinderGeometry(3.4, 3.7, 1.8, 8), paper('#d3123c', { emissive: '#d3123c', ei: .3 }), 0, 1.5, 0); button.add(cap); const lab = word('Submit', { size: 3, color: '#fff' }); lab.rotation.x = -Math.PI / 2; lab.position.set(0, 2.5, 0); button.add(lab);
  // the person: a paper hand that waits above the button
  const hand = new THREE.Group(), hs = svgish(s => { s.moveTo(-1.6, 8); s.lineTo(-1.8, 2.2); s.quadraticCurveTo(-3.4, 1.8, -3.1, .2); s.lineTo(-2.3, -.2); s.lineTo(-1.7, .9); s.lineTo(-1.2, .2); s.lineTo(-1, -4.6); s.quadraticCurveTo(-.4, -5.5, .2, -4.6); s.lineTo(.4, -.8); s.quadraticCurveTo(1.3, -1.6, 1.5, -.5); s.quadraticCurveTo(2.4, -1, 2.5, .1); s.quadraticCurveTo(3.2, .1, 3, 1.4); s.quadraticCurveTo(2.8, 2.6, 2, 3.2); s.lineTo(2, 8); }); hand.add(mesh(cut(hs, .9, 10), paper('#c98a5c')), mesh(cut(polyShape([[-2.4, 6], [2.7, 6], [3, 13], [-2.8, 13]]), 1.4), paper('#d9e4fb'))); hand.position.set(8, 13, 3); desk.add(hand);
  // sent applications leave as planes
  const pgm = new THREE.BufferGeometry(); pgm.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -2.4, -1.5, .3, 1.4, 0, 0, 1.4, 0, 0, -2.4, 0, 0, 1.4, 1.5, .3, 1.4, 0, 0, -2.4, 0, -.8, 1.4, 0, 0, 1.4], 3)); pgm.computeVertexNormals(); const planes = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(pgm, paper('#ffd45e', { side: THREE.DoubleSide, emissive: '#c77a00', ei: .4 })); m.scale.setScalar(1.8); m.visible = false; group.add(m); return { m, k: 1, a: 0 }; });
  let speed = .035, gust = 0, press = 0, pi = 0, sent = 0, say; const aim = V(), tmp = V();
  function submit() { press = 1; sent++; audio.hit(90, .5); setTimeout(() => audio.chime(sent), 180); for (let i = 0; i < 4; i++) { const p = planes[pi++ % 14]; p.k = -i * .12; p.a = r() * TAU; } if (say) say.textContent = 'You pressed it. JobOps never can.'; }
  return {
    r: 60, view: { target: V(0, 10, 0), r: 122, theta: .35, phi: 1.32, min: 34, max: 170, circle: 60, ch: 24, maxPhi: 1.6 }, gemAt: V(0, 72, 0), submit,
    tools(el) { el.innerHTML = '<span class="say">The machine does everything except the last step.</span><button id="gu">Run this morning’s scan</button><button id="su">Press submit</button>'; say = el.querySelector('.say'); el.querySelector('#gu').onclick = () => { gust = 1; speed = .5; audio.hit(50, .3); say.textContent = 'About 23,000 postings on a typical day.'; }; el.querySelector('#su').onclick = submit; }, leave() { say = null; },
    pointer(type, ray) { const h = ray.intersectObjects([button, hand], true)[0]; document.body.style.cursor = h ? 'pointer' : ''; if (type === 'tap' && h) { submit(); return true; } return false; },
    update(t, dt, near) {
      speed = damp(speed, .035, .55, dt); gust = damp(gust, 0, .8, dt); U.uGust.value = gust; U.uFlow.value += dt * speed; if (!near) return;
      rings.forEach((q, i) => { q.m.rotation.y = t * (i % 2 ? -.3 : .22) * (1 + speed * 6); q.o.rotation.x = Math.sin(t * .5 + i) * .05; q.o.rotation.z = Math.cos(t * .4 + i * 2) * .05; tmp.copy(S.camera.position).sub(group.position); const a = Math.atan2(tmp.z, tmp.x); q.w.position.set(Math.cos(a) * (q.R + 3), 6, Math.sin(a) * (q.R + 3)); q.w.lookAt(S.camera.position); });
      press = damp(press, 0, 3.4, dt); cap.position.y = 1.5 - clamp(press * 2) * .9; hand.position.y = 13 + Math.sin(t * 1.4) * .7 - Math.sin(clamp(press) * Math.PI) * 4.4 - clamp(press) * 1.6; hand.lookAt(S.camera.position.x, hand.getWorldPosition(tmp).y, S.camera.position.z);
      for (const p of planes) { if (p.k >= 1) { p.m.visible = false; continue; } p.k += dt * .26; if (p.k < 0) continue; p.m.visible = true; const e = p.k, R = 6 + e * e * 90; tmp.set(Math.cos(p.a + e * 2.2) * R - 2, -16 + easeOut(e) * 58, Math.sin(p.a + e * 2.2) * R); aim.copy(tmp).add(group.position).multiplyScalar(2).sub(p.m.getWorldPosition(V())); p.m.position.copy(tmp); p.m.lookAt(aim); p.m.rotateY(Math.PI); p.m.scale.setScalar(1.8 * Math.min(1, (1 - e) * 4)); }
    }
  };
}
