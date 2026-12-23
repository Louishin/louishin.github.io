// The sky is stacked sheets of torn paper, lit from behind. Its colours are
// mixed from whichever worlds are close, so travelling changes the weather.
import * as THREE from '../vendor/three.module.js';
import { G, C, V, shader, NOISE, rng, damp } from './kit.js';

export const VOID = { top: '#1d0410', mid: '#6d0d2a', low: '#e98a4e', fog: '#4a0c1f', sun: '#ffd2a0', key: 2.1, hemi: '#ff9e86', ground: '#3b0a1c', stars: .8, band: .5, bloom: .45, haze: 1 };
// The void keeps the visitor's own hours.
const HOURS = {
  night: { top: '#0a0420', mid: '#430b3c', low: '#c04a3e', fog: '#2c0826', stars: 1.7, key: 1.75, hemi: '#e08a9e' }, dawn: { top: '#33103f', mid: '#b32b58', low: '#ffc48c', fog: '#6a1c3c', stars: .6 },
  day: { top: '#6e0c2c', mid: '#cc3148', low: '#ffd29a', fog: '#862a3a', stars: .15, key: 2.6, sun: '#ffeccc' }, dusk: {},
};
export function createSky(scene) {
  const H = +(new URLSearchParams(location.search).get('hour') ?? new Date().getHours()), part = H < 5 || H >= 20 ? 'night' : H < 9 ? 'dawn' : H < 17 ? 'day' : 'dusk'; Object.assign(VOID, HOURS[part]);
  const hour = { part, lamps: { night: 1.5, dawn: .9, day: .6, dusk: 1.15 }[part], tint: HOURS[part] };
  const u = { uStars: { value: 1 }, uBand: { value: .5 }, uBloomSky: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1900, 48, 32), shader({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { ...u, uSkyTop: G.uSkyTop, uSkyMid: G.uSkyMid, uSkyLow: G.uSkyLow, uSunDir: G.uSunDir, uSunCol: G.uSunCol },
    vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vP;uniform vec3 uSkyTop,uSkyMid,uSkyLow,uSunDir,uSunCol,uFogColor;uniform float uTime,uStars,uBand,uBloomSky;${NOISE}
    vec3 ramp(float h){vec3 c=mix(uSkyLow,uSkyMid,smoothstep(0.,.45,h));return mix(c,uSkyTop,smoothstep(.4,1.,h));}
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
      float s=max(0.,dot(d,uSunDir));c+=uSunCol*(pow(s,9.)*.22+pow(s,120.)*.5);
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
  const hemi = new THREE.HemisphereLight('#fff', '#400', 1.1); scene.add(key, key.target, hemi);

  const cur = {}; for (const k of ['top', 'mid', 'low', 'fog', 'sun', 'hemi', 'ground']) cur[k] = C(VOID[k]); for (const k of ['key', 'stars', 'band', 'bloom', 'haze']) cur[k] = VOID[k];
  const tgt = C('#000'), tmp = C('#000'); const cache = new Map(); const col = c => { if (!cache.has(c)) cache.set(c, C(c)); return cache.get(c); };
  let burst = 0;
  return {
    hour, cur, dome, dust, key, hemi, u, burst(v) { burst = v; },
    update(dt, cam, worlds, snap, focus, extra) {
      let sum = .1; const ws = [[VOID, .1]]; if (extra) { ws.push(extra); sum += extra[1]; } for (const w of worlds) { const d = cam.position.distanceTo(w.pos), a = Math.exp(-Math.pow(d / 175, 2)); if (a > .01) { ws.push([w.palette, a]); sum += a; } }
      for (const k in cur) if (cur[k].isColor) { tgt.setRGB(0, 0, 0); for (const [p, a] of ws) { tmp.copy(col(p[k] || VOID[k])); tgt.r += tmp.r * a / sum; tgt.g += tmp.g * a / sum; tgt.b += tmp.b * a / sum; } cur[k].lerp(tgt, snap ? 1 : 1 - Math.exp(-2.2 * dt)); } else { let v = 0; for (const [p, a] of ws) v += (p[k] ?? VOID[k]) * a / sum; cur[k] = snap ? v : damp(cur[k], v, 2.2, dt); }
      G.uSkyTop.value.copy(cur.top); G.uSkyMid.value.copy(cur.mid); G.uSkyLow.value.copy(cur.low); G.uFogColor.value.copy(cur.fog); scene.fog.color.copy(cur.fog); G.uFogDensity.value = scene.fog.density = .0019 * cur.haze; G.uSunCol.value.copy(cur.sun);
      u.uStars.value = cur.stars; u.uBand.value = cur.band; burst = damp(burst, 0, .5, dt); u.uBloomSky.value = burst;
      key.color.copy(cur.sun); key.intensity = cur.key; hemi.color.copy(cur.hemi); hemi.groundColor.copy(cur.ground);
      dome.position.copy(cam.position); dust.material.uniforms.uCam.value.copy(cam.position);
      key.target.position.copy(focus); key.position.copy(focus).add(V(70, 150, 95));
    }
  };
}
