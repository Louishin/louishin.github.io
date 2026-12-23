// The ocean the whole setting floats on, and what lives under it.
import * as THREE from '../vendor/three.module.js';
import { V, C, G, TAU, shader, paper, cut, svgish, merge, mesh, tinted, word, glow, rng, damp, clamp, smooth, NOISE, FOG_FRAG } from './kit.js';
import { RESUME } from './content.js';

export const SEA = -128;
export const ABYSS = { top: '#1d5f7a', mid: '#0f2f5c', low: '#120a34', fog: '#143a63', sun: '#9fe6e0', key: 1.5, hemi: '#7fd8e0', ground: '#1a0f45', stars: .15, band: .75, bloom: .5, haze: 2.1 };
export function createDeep(ctx) {
  const { scene, S, camera, bird, ui, audio, eng } = ctx, r = rng(41);
  // --- surface: torn sheets again, laid flat, with lamps set on the water
  const uDip = { value: 0 }, uAt = { value: V() }, uRip = { value: 9 };
  const g = new THREE.PlaneGeometry(2600, 2600, 120, 120).rotateX(-Math.PI / 2);
  const surf = new THREE.Mesh(g, shader({
    side: THREE.DoubleSide, uniforms: { uDip, uAt, uRip, uSkyMid: G.uSkyMid, uSkyLow: G.uSkyLow, uSkyTop: G.uSkyTop, uSunCol: G.uSunCol, uLift: ctx.sky.u.uLift, uC: { value: V() } },
    vertexShader: `uniform float uTime,uRip;uniform vec3 uC,uAt;varying vec3 vW;varying float vD,vH;${NOISE}
    void main(){vec3 w=position;w.xz+=floor(uC.xz/21.6667)*21.6667;float h=vnoise(vec3(w.xz*.012,uTime*.12))*13.+vnoise(vec3(w.xz*.034+9.,uTime*.25))*5.;float d=length(w.xz-uAt.xz);h+=sin(d*.35-uRip*14.)*7.*exp(-uRip*1.3)*smoothstep(uRip*70.+10.,uRip*30.,d);vH=h;w.y=${SEA.toFixed(1)}+h-9.;vW=w;vec4 m=viewMatrix*vec4(w,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec3 vW;varying float vD,vH;uniform float uTime,uDip,uLift;uniform vec3 uSkyMid,uSkyLow,uSkyTop,uSunCol;${NOISE}${FOG_FRAG}
    void main(){float n=vnoise(vec3(vW.xz*.012,uTime*.12))*.72+vnoise(vec3(vW.xz*.034+9.,uTime*.25))*.28;float L=8.,lv=n*L,i=floor(lv),f=fract(lv),w=max(fwidth(lv),1e-4);float k=(i+.5)/L;
      vec3 deep=mix(vec3(.02,.05,.13),uSkyTop*.5,.35),mid=mix(vec3(.03,.24,.32),uSkyMid,mix(.2,.4,uLift)),hi=mix(vec3(.55,.8,.75),uSkyLow,mix(.36,.5,uLift));
      vec3 c=mix(deep,mid,smoothstep(.15,.5,k));c=mix(c,hi,smoothstep(.55,.86,k));c*=mix(.62,1.,smoothstep(0.,.4,f));c+=hi*.55*smoothstep(1.-w*2.,1.,f)*smoothstep(.6,.1,w);
      c*=.92+.16*vnoise(vec3(vW.xz*1.7,0.));
      if(!gl_FrontFacing)c=mix(vec3(.05,.28,.38),vec3(.5,.95,.9),pow(k,1.8))*1.1;
      gl_FragColor=vec4(fogged(c,vD*.82),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); surf.frustumCulled = false; scene.add(surf);
  const LN = 130, lg = new THREE.BufferGeometry(), lp = new Float32Array(LN * 3), lk = new Float32Array(LN); for (let i = 0; i < LN; i++) { const a = r() * TAU, q = 110 + Math.pow(r(), .7) * 560; lp[i * 3] = Math.cos(a) * q; lp[i * 3 + 2] = Math.sin(a) * q; lk[i] = r(); } lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('k', new THREE.BufferAttribute(lk, 1)); const uN = { value: 1 };
  const lamps = new THREE.Points(lg, shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uN }, vertexShader: `attribute float k;uniform float uTime,uPix,uN;varying float vA;${NOISE}void main(){vec3 w=position+vec3(sin(uTime*.05+k*40.),0.,cos(uTime*.04+k*70.))*16.;float h=vnoise(vec3(w.xz*.012,uTime*.12))*13.+vnoise(vec3(w.xz*.034+9.,uTime*.25))*5.;w.y=${SEA.toFixed(1)}+h-6.5;vec4 m=viewMatrix*vec4(w,1.);vA=(.75+.25*sin(uTime*(5.+k*4.)+k*60.))*uN*smoothstep(900.,300.,-m.z);gl_Position=projectionMatrix*m;gl_PointSize=max(1.5,uPix*9./-m.z);}`, fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float c=exp(-d*d*28.)*1.6+exp(-d*d*4.)*.32;gl_FragColor=vec4(vec3(1.,.55,.18)*c*vA,1.);
  #include <colorspace_fragment>
  }` })); lamps.frustumCulled = false; scene.add(lamps);

  // --- below, built the first time somebody dives
  let under = null, shoals = [], hoods = [], eyes = [], said = false, met = false, dipT = -99, prevY = 0;
  function build() {
    under = new THREE.Group(); scene.add(under);
    const FC = [['#ffcf4d', '#c8480f'], ['#ff9d86', '#a83a6c'], ['#8ee0c0', '#0c6a5c'], ['#c9b6ff', '#4a2f9e']];
    RESUME.skills.forEach(([name, list], s) => {
      const a = s / 4 * TAU + .5, c = V(Math.cos(a) * 165, SEA - 62 - (s % 2) * 16, Math.sin(a) * 165), items = [name, ...list.split(', ')];
      items.forEach((t, i) => {
        const big = !i, h = big ? 7 : 4.2, w = word(t, { size: h, color: big ? '#fff' : '#0c1c40' }), L = w.geometry.parameters.width, fish = new THREE.Group(), H = h * .62;
        const body = cut(svgish(p => { const x = L / 2 + h * .35; p.moveTo(x + h * .9, 0); p.quadraticCurveTo(x, H * 1.25, 0, H * 1.15); p.quadraticCurveTo(-x * .8, H, -x, H * .22); p.lineTo(-x - h * 1.1, H * 1.1); p.lineTo(-x - h * .7, 0); p.lineTo(-x - h * 1.1, -H * 1.1); p.lineTo(-x, -H * .22); p.quadraticCurveTo(-x * .8, -H, 0, -H * 1.15); p.quadraticCurveTo(x, -H * 1.25, x + h * .9, 0); }), .5, 8);
        const m = mesh(body, paper(FC[s][big ? 1 : 0], { scale: .2, emissive: FC[s][big ? 1 : 0], ei: .35 })); m.castShadow = false; const eye = mesh(new THREE.CylinderGeometry(h * .09, h * .09, .8, 10).rotateX(Math.PI / 2), paper('#0c1c40'), L / 2 + h * .42, h * .12, 0); w.position.z = .32; const w2 = w.clone(); w2.rotation.y = Math.PI; w2.position.z = -.32; fish.add(m, eye, w, w2); under.add(fish);
        shoals.push({ g: fish, c, R: big ? 26 : 34 + (i % 3) * 15, y: ((i * 7) % 5 - 2) * 8, a: i / items.length * TAU, v: (.09 + (i % 3) * .02) * (s % 2 ? 1 : -1), off: V(), k: i });
      });
    });
    // Shesha, asleep at the bottom of everything
    const coil = [], cc = ['#0f7c86', '#17a08f', '#0c5a78', '#3fc2a0']; for (let i = 0; i < 6; i++) { const R = 62 - i * 6.5, n = 54; for (let j = 0; j < n; j++) { const a = j / n * TAU + i * .3; const s = new THREE.CylinderGeometry(8.6 - i * .5, 8.6 - i * .5, R * TAU / n * 1.12, 7).rotateZ(Math.PI / 2).rotateY(-a + Math.PI / 2).translate(Math.cos(a) * R, i * 10.5, Math.sin(a) * R); coil.push(tinted(s, cc[(j + i) % 2 + (j % 6 === 0 ? 2 : 0)])); } }
    const she = new THREE.Group(); she.position.set(0, SEA - 205, 0); under.add(she); she.add(mesh(merge(coil), paper('#fff', { vc: 1, scale: .1 })));
    for (let i = -3; i <= 3; i++) { const h = new THREE.Group(), s = 1 - Math.abs(i) * .09; h.add(mesh(cut(svgish(p => { p.moveTo(-3, -26); p.bezierCurveTo(-4, -8, -15, -4, -13, 10); p.bezierCurveTo(-12, 20, -5, 24, 0, 25); p.bezierCurveTo(5, 24, 12, 20, 13, 10); p.bezierCurveTo(15, -4, 4, -8, 3, -26); }), 1.6), paper(i % 2 ? '#17a08f' : '#0f7c86', { side: THREE.DoubleSide, scale: .1, emissive: '#063a44', ei: .6 })), mesh(cut(svgish(p => { p.moveTo(0, -14); p.bezierCurveTo(-3, -4, -9, 0, -8, 9); p.bezierCurveTo(-7, 16, 7, 16, 8, 9); p.bezierCurveTo(9, 0, 3, -4, 0, -14); }), .6), paper('#ffd062', { scale: .15, emissive: '#7a4300', ei: .5 }), 0, 0, 1.4)); const gem = mesh(new THREE.OctahedronGeometry(2.2, 0), paper('#ff7aa0', { emissive: '#ff4b86', ei: 1.1 }), 0, 19, 1.6); h.add(gem); for (const q of [-1, 1]) { const e = mesh(new THREE.CylinderGeometry(1.7, 1.7, .5, 14).rotateX(Math.PI / 2), paper('#fff6df', { emissive: '#ffb347', ei: .7 }), q * 4, 11, 2); h.add(e); eyes.push(e); } h.scale.setScalar(s * 1.45); h.position.set(i * 17, 78 - Math.abs(i) * 6, 22 - Math.abs(i) * 5); h.rotation.y = -i * .16; h.rotation.z = -i * .13; she.add(h); hoods.push({ h, i, z: h.rotation.z }); }
    she.add(put2(glow('#2ff0d0', 260, .22), 0, 70, -20)); under.she = she;
    // the ruby's light, falling
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(26, 70, 210, 28, 1, true), shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 vU;varying float vE;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vE=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)))*smoothstep(30.,90.,-m.z);gl_Position=projectionMatrix*m;}`, fragmentShader: `varying vec2 vU;varying float vE;uniform float uTime;${NOISE}void main(){float s=vE*vE*vnoise(vec3(vU.x*26.,uTime*.25,1.))*vnoise(vec3(vU.x*9.,uTime*.12,5.));gl_FragColor=vec4(vec3(1.,.16,.28)*s*vU.y*.75,1.);
    #include <colorspace_fragment>
    }` })); shaft.position.y = SEA - 105; under.add(shaft);
  }
  const put2 = (o, x, y, z) => (o.position.set(x, y, z), o), v = V(), a1 = V();
  return {
    lamps: uN, build, surf, get shoals() { return shoals; }, get under() { return S.mode !== 'map' && camera.position.y < SEA; },
    update(t, dt) {
      const map = S.mode === 'map', b = bird.root.position; surf.visible = lamps.visible = !map; surf.material.uniforms.uC.value.copy(camera.position); uRip.value += dt;
      if (S.mode === 'fly') { const s = Math.sign(b.y - SEA) || 1; if (prevY && s !== prevY) { uAt.value.copy(b); uRip.value = 0; eng.grade.uFlash.value = .35; eng.grade.uFlashCol.value.set(s < 0 ? '#2fd0d8' : '#ffb070'); setTimeout(() => eng.grade.uFlashCol.value.set('#ffd29a'), 900); audio.hit(s < 0 ? 46 : 80, .6); if (s < 0) { if (!under) build(); dipT = t; if (!said) { said = true; ui.say('Under the ocean, the skills swim in shoals. Keep going down.', 6500); } } } prevY = s; } else prevY = 0;
      if (!under) return; under.visible = !map && camera.position.y < SEA + 12; if (!under.visible) return;
      for (const f of shoals) { const a = f.a + t * f.v, sg = Math.sign(f.v); v.set(f.c.x + Math.cos(a) * f.R, f.c.y + f.y + Math.sin(t * .6 + f.k) * 2, f.c.z + Math.sin(a) * f.R); a1.copy(v).add(f.off).sub(b); const d = a1.length(); if (d < 26) f.off.addScaledVector(a1.multiplyScalar(1 / d), (26 - d) * dt * 3.2); f.off.multiplyScalar(Math.exp(-.7 * dt)); f.g.position.copy(v).add(f.off); f.g.rotation.y = -a - Math.PI / 2 * sg + Math.sin(t * 3 + f.k) * .09 + (sg > 0 ? 0 : 0); }
      const sp = under.she.position, dd = b.distanceTo(v.copy(sp).add(a1.set(0, 70, 0))), wake = smooth(165, 100, dd); for (const e of eyes) e.scale.y = damp(e.scale.y, Math.max(.08, wake), 3, dt); hoods.forEach(h => { h.h.rotation.z = h.z + Math.sin(t * .7 + h.i) * .05; h.h.position.y = 78 - Math.abs(h.i) * 6 + Math.sin(t * .8 + h.i * .7) * 2 + wake * 6; }); under.she.rotation.y = damp(under.she.rotation.y, Math.atan2(b.x, b.z), .8, dt);
      if (!met && wake > .75 && S.mode === 'fly') { met = true; audio.chime(8); ui.note('Shesha', 'The serpent the whole world rests on. His name means “what remains”. This is as deep as the site goes, and you came all the way.', '', 9000); }
    }
  };
}
