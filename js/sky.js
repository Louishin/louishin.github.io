// The sky is stacked sheets of torn paper, lit from behind. Its colours are
// mixed from whichever worlds are close, so travelling changes the weather.
import * as THREE from '../vendor/three.module.js';
import { G, C, V, shader, NOISE, rng, damp, smooth } from './kit.js';

// Four skies, one after another. The visitor's own clock picks where it starts, and
// then the light keeps moving, so nobody ever sees the same colours twice.
//   top, mid, acc, low: the sheets of paper from the highest to the horizon
//   stone: the two colours that run through the ruby      ui: ink behind the words, and the accent
const DAY = [
  { at: 6, lamps: .9, top: '#2b63b5', mid: '#8f9fe6', acc: '#ff9db4', low: '#ffdc9a', fog: '#a98fc9', sun: '#ffe2bd', hemi: '#ffdbe4', ground: '#40508f', stars: .3, key: 2.4, band: .45, stone: ['#ff9ad8', '#8cc4ff'], ui: ['#14265c', '#ffd2a6'] },
  { at: 12, lamps: .5, top: '#0f62b4', mid: '#2fb0cf', acc: '#96e2cf', low: '#fff0bf', fog: '#78c6d4', sun: '#fff2d2', hemi: '#dcfaff', ground: '#23718a', stars: .05, key: 2.75, band: .4, stone: ['#ff6aa6', '#a58aff'], ui: ['#0a2f57', '#ffe08c'] },
  { at: 18, lamps: 1.15, top: '#1c3385', mid: '#b2589f', acc: '#ff8468', low: '#ffcb62', fog: '#9a5c9c', sun: '#ffd59a', hemi: '#ffc6b6', ground: '#3b3182', stars: .55, key: 2.4, band: .5, stone: ['#ff86dc', '#8f97ff'], ui: ['#1a1f58', '#ffc873'] },
  { at: 23, lamps: 1.5, top: '#061238', mid: '#143f86', acc: '#1f97a3', low: '#96e8b4', fog: '#174072', sun: '#d6e8ff', hemi: '#a3c9ff', ground: '#14225a', stars: 1.7, key: 1.75, band: .55, stone: ['#c07bff', '#ff6f9f'], ui: ['#08183b', '#a8f0cf'] },
].map(p => { for (const k of ['top', 'mid', 'acc', 'low', 'fog', 'sun', 'hemi', 'ground']) p[k] = C(p[k]); p.stone = p.stone.map(C); p.ui = p.ui.map(C); return p; });
const COLS = ['top', 'mid', 'acc', 'low', 'fog', 'sun', 'hemi', 'ground'], NUMS = ['key', 'stars', 'band', 'bloom', 'haze', 'lamps', 'lift'];
// What the open sky looks like right now. Worlds without a colour of their own borrow these.
export const VOID = { lift: 1, bloom: .42, haze: 1, lamps: 1, key: 2, stars: 1, band: .5, stone: [C('#fff'), C('#fff')], ui: [C('#fff'), C('#fff')] }; for (const k of COLS) VOID[k] = C('#fff');
function startAt(h) { let i = DAY.length - 1; while (i >= 0 && DAY[i].at > h) i--; if (i < 0) i = DAY.length - 1; const a = DAY[i].at, b = DAY[(i + 1) % DAY.length].at, span = (b - a + 24) % 24; return i + (h - a + 24) % 24 / span * .3; }
function mix(phase) {
  const n = DAY.length, i = Math.floor(phase) % n, a = DAY[i], b = DAY[(i + 1) % n], f = smooth(.3, 1, phase - Math.floor(phase));
  for (const k of COLS) VOID[k].copy(a[k]).lerp(b[k], f); for (const k of ['stars', 'key', 'band', 'lamps']) VOID[k] = a[k] + (b[k] - a[k]) * f;
  for (const j of [0, 1]) { VOID.stone[j].copy(a.stone[j]).lerp(b.stone[j], f); VOID.ui[j].copy(a.ui[j]).lerp(b.ui[j], f); }
}
export function createSky(scene) {
  const q = new URLSearchParams(location.search).get('hour'), now = new Date(); let phase = startAt(q === null || isNaN(+q) ? now.getHours() + now.getMinutes() / 60 : ((+q % 24) + 24) % 24); mix(phase);
  const u = { uLift: { value: 0 }, uStars: { value: 1 }, uBand: { value: .5 }, uBloomSky: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1900, 48, 32), shader({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { ...u, uSkyTop: G.uSkyTop, uSkyMid: G.uSkyMid, uSkyAcc: G.uSkyAcc, uSkyLow: G.uSkyLow, uSunDir: G.uSunDir, uSunCol: G.uSunCol },
    vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vP;uniform vec3 uSkyTop,uSkyMid,uSkyAcc,uSkyLow,uSunDir,uSunCol,uFogColor;uniform float uTime,uStars,uBand,uBloomSky,uLift;${NOISE}
    vec3 ramp(float h){h=mix(h,(h-.3)/.68,uLift);vec3 c=mix(uSkyLow,uSkyAcc,smoothstep(.02,.27,h));c=mix(c,uSkyMid,smoothstep(.24,.5,h));return mix(c,uSkyTop,smoothstep(.46,.95,h));}
    void main(){vec3 d=normalize(vP);
      float n=fbm(vec3(d.x*1.6,d.y*2.6,d.z*1.6)+vec3(uTime*.004,0.,uTime*.006));
      float h=d.y*.62+.5+(n-.47)*1.05;           // height, pushed around by folds
      float L=9.;float lv=clamp(h,0.,.999)*L;float i=floor(lv),f=fract(lv);
      float w=max(fwidth(lv),1e-4);
      vec3 c=ramp((i+.5)/L);
      float sh=smoothstep(.0,.42,f);              // shadow the sheet above drops on this one
      c*=mix(.52,1.,mix(1.,sh,uBand+.35));
      c+=c*.5*smoothstep(1.-w*2.5,1.,f)*smoothstep(.5,.1,w); // lit torn edge
      c*=.94+.12*vnoise(d*260.);                  // pulp
      float s=max(0.,dot(d,uSunDir));c+=uSunCol*(pow(s,9.)*.22+pow(s,120.)*.5)*(1.-.6*uLift);
      // pinholes with light behind them
      vec3 g=d*150.;vec3 id=floor(g);float r=h31(id);vec3 o=fract(g)-.5;float st=smoothstep(.16,.02,length(o))*step(.988,r);
      c+=vec3(1.,.9,.75)*st*uStars*smoothstep(.42,.9,h)*(1.6+sin(uTime*(1.+r*2.)+r*90.));
      c+=uSunCol*uBloomSky*pow(max(0.,1.-abs(d.y-.1)),3.)*.35;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  dome.renderOrder = -100; dome.frustumCulled = false; scene.add(dome);

  // Dust that wraps round the camera: the cue for speed.
  const N = 1400, r = rng(3), p = new Float32Array(N * 3), k = new Float32Array(N); for (let i = 0; i < N; i++) { p[i * 3] = r(); p[i * 3 + 1] = r(); p[i * 3 + 2] = r(); k[i] = r(); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(p, 3)); dg.setAttribute('k', new THREE.BufferAttribute(k, 1));
  const dust = new THREE.Points(dg, shader({
    transparent: true, depthWrite: false, uniforms: { uCam: { value: V() }, uSunCol: G.uSunCol, uBox: { value: 150 } },
    vertexShader: `attribute float k;uniform vec3 uCam;uniform float uTime,uBox,uPix;varying float vA,vK;void main(){vec3 w=position*uBox+vec3(sin(uTime*.3+k*40.),uTime*(.6+k)*-.5,cos(uTime*.23+k*70.))*1.2;w=mod(w-uCam,uBox)-uBox*.5+uCam;vec4 m=viewMatrix*vec4(w,1.);float d=length(w-uCam);vA=smoothstep(uBox*.5,uBox*.3,d)*smoothstep(1.5,6.,d);vK=k;gl_Position=projectionMatrix*m;gl_PointSize=uPix*(.05+.14*k*k)/-m.z*1.6;}`,
    fragmentShader: `varying float vA,vK;uniform vec3 uSunCol;uniform float uTime;void main(){vec2 q=gl_PointCoord-.5;float a=uTime*(vK-.5)*3.+vK*9.;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;float d=max(abs(q.x)*1.5,abs(q.y));if(d>.42)discard;gl_FragColor=vec4(uSunCol*(.55+vK*.6),vA*.75);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); dust.frustumCulled = false; scene.add(dust);

  const key = new THREE.DirectionalLight('#fff', 2); key.castShadow = true; key.shadow.mapSize.set(1536, 1536); const sc = key.shadow.camera; sc.left = sc.bottom = -78; sc.right = sc.top = 78; sc.near = 20; sc.far = 420; key.shadow.bias = -.0006; key.shadow.normalBias = .35;
  const hemi = new THREE.HemisphereLight('#fff', '#224', 1.1); scene.add(key, key.target, hemi);

  const cur = {}; for (const k of COLS) cur[k] = VOID[k].clone(); for (const k of NUMS) cur[k] = VOID[k];
  const tgt = C('#000'), tmp = C('#000'); const cache = new Map(); const col = c => { if (c.isColor) return c; if (!cache.has(c)) cache.set(c, C(c)); return cache.get(c); };
  // A palette without an accent gets the halfway colour, which is what it always looked like.
  const accent = p => p.acc || (p.acc = C(p.mid).lerp(C(p.low), .5));
  let burst = 0;
  return {
    cur, dome, dust, key, hemi, u, burst(v) { burst = v; },
    get phase() { return phase; }, set phase(v) { phase = v; mix(v); },
    update(dt, cam, worlds, snap, focus, extra, pace = 1) {
      phase = (phase + dt * pace / 46) % DAY.length; mix(phase);
      let sum = .1; const ws = [[VOID, .1]]; if (extra) { ws.push(extra); sum += extra[1]; } for (const w of worlds) { const d = cam.position.distanceTo(w.pos), a = Math.exp(-Math.pow(d / 175, 2)); if (a > .01) { ws.push([w.palette, a]); sum += a; } }
      for (const k in cur) if (cur[k].isColor) { tgt.setRGB(0, 0, 0); for (const [p, a] of ws) { tmp.copy(col(k === 'acc' && p.mid ? accent(p) : p[k] || VOID[k])); tgt.r += tmp.r * a / sum; tgt.g += tmp.g * a / sum; tgt.b += tmp.b * a / sum; } cur[k].lerp(tgt, snap ? 1 : 1 - Math.exp(-2.2 * dt)); } else { let v = 0; for (const [p, a] of ws) v += (p[k] ?? (k === 'lift' && p.mid ? 0 : VOID[k])) * a / sum; cur[k] = snap ? v : damp(cur[k], v, 2.2, dt); }
      G.uSkyTop.value.copy(cur.top); G.uSkyMid.value.copy(cur.mid); G.uSkyAcc.value.copy(cur.acc); G.uSkyLow.value.copy(cur.low); G.uFogColor.value.copy(cur.fog); scene.fog.color.copy(cur.fog); G.uFogDensity.value = scene.fog.density = .0019 * cur.haze; G.uSunCol.value.copy(cur.sun);
      u.uStars.value = cur.stars; u.uLift.value = cur.lift; u.uBand.value = cur.band; burst = damp(burst, 0, .5, dt); u.uBloomSky.value = burst;
      key.color.copy(cur.sun); key.intensity = cur.key; hemi.color.copy(cur.hemi); hemi.groundColor.copy(cur.ground);
      dome.position.copy(cam.position); dust.material.uniforms.uCam.value.copy(cam.position);
      key.target.position.copy(focus); key.position.copy(focus).add(V(70, 150, 95));
    }
  };
}
