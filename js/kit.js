// Shared helpers: globals, noise, paper, light, small geometry tools.
import * as THREE from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = t => 1 - Math.pow(1 - t, 3);
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C = c => new THREE.Color(c);

// One set of uniforms every custom shader shares.
export const G = {
  uTime: { value: 0 },
  uFogColor: { value: C('#174072') },
  uFogDensity: { value: .0019 },
  uSkyTop: { value: C('#0f2f6e') },
  uSkyMid: { value: C('#5f86cf') },
  uSkyAcc: { value: C('#ff9db4') },
  uSkyLow: { value: C('#ffdc9a') },
  uSunDir: { value: V(0, .4, -1).normalize() },
  uSunCol: { value: C('#ffd9a0') },
  uPix: { value: 1 },
};

export const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 hsv(float h,float s,float v){vec3 k=abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.)-1.;return v*mix(vec3(1.),clamp(k,0.,1.),s);}
`;
export const FOG_FRAG = /* glsl */`
uniform vec3 uFogColor; uniform float uFogDensity;
vec3 fogged(vec3 c,float d){float f=1.-exp(-uFogDensity*uFogDensity*d*d);return mix(c,uFogColor,f);}
float fogAmt(float d){return 1.-exp(-uFogDensity*uFogDensity*d*d);}
`;
export const shader = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { uTime: G.uTime, uFogColor: G.uFogColor, uFogDensity: G.uFogDensity, uPix: G.uPix, ...o.uniforms } });

// ---- textures ------------------------------------------------------------
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let _grain, _glow;
export function grainTex() {
  if (_grain) return _grain;
  const n = 256, r = rng(7), d = new Uint8Array(n * n * 4), f = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) f[i] = r();
  // long fibres, so paper reads as pressed pulp instead of static
  for (let k = 0; k < 900; k++) { let x = r() * n, y = r() * n, a = r() * TAU; const v = r() > .5 ? .5 : -.45; for (let s = 0; s < 26; s++) { a += (r() - .5) * .35; x += Math.cos(a); y += Math.sin(a); f[((y + n) % n | 0) * n + ((x + n) % n | 0)] += v; } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += f[((y + j + n) % n) * n + ((x + i + n) % n)];
    const v = clamp(s / 9 * .9 + .07) * 255; const o = (y * n + x) * 4; d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
  }
  _grain = new THREE.DataTexture(d, n, n); _grain.wrapS = _grain.wrapT = THREE.RepeatWrapping; _grain.magFilter = THREE.LinearFilter; _grain.minFilter = THREE.LinearMipmapLinearFilter; _grain.generateMipmaps = true; _grain.needsUpdate = true;
  return _grain;
}
export function glowTex() {
  return _glow ??= canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
}
export function glow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(size); return s;
}
// Lettering that lives in the world.
export function word(text, { size = 8, color = '#fff', font = "'Rozha One'", weight = 400, glowing = false } = {}) {
  const px = 120, c = document.createElement('canvas'), x = c.getContext('2d'), f = `${weight} ${px}px ${font}, serif`;
  x.font = f; const w = Math.ceil(x.measureText(text).width) + 40; c.width = w; c.height = 190;
  x.font = f; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(text, 20, 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size * w / 190, size), new THREE.MeshBasicMaterial({ map: t, color, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: !glowing }));
  return m;
}

// ---- paper ---------------------------------------------------------------
// Matte card stock: triplanar fibre grain, soft light wrapping through the sheet.
const paperCache = new Map();
export function paper(color, o = {}) {
  const key = color + JSON.stringify(o); if (paperCache.has(key)) return paperCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, flatShading: o.flat ?? true, side: o.side ?? THREE.FrontSide, emissive: o.emissive ?? '#000', emissiveIntensity: o.ei ?? 1, vertexColors: !!o.vc });
  dressPaper(m, o.grain ?? .22, o.scale ?? .22); paperCache.set(key, m); return m;
}
export function dressPaper(m, amt = .22, scale = .22) {
  m.onBeforeCompile = s => {
    s.uniforms.uGrain = { value: grainTex() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPp=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPp;uniform sampler2D uGrain;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      {vec3 q=vPp*${scale.toFixed(3)};vec3 dn=abs(normalize(cross(dFdx(vPp),dFdy(vPp))));
      float gr=texture2D(uGrain,q.yz).r*dn.x+texture2D(uGrain,q.xz).r*dn.y+texture2D(uGrain,q.xy).r*dn.z;
      diffuseColor.rgb*=1.+(gr-.5)*${(amt * 2).toFixed(3)};}`);
  };
  m.customProgramCacheKey = () => 'paper' + amt + scale; return m;
}
// Flat shape cut from a sheet, with real thickness so it catches an edge light.
export function cut(shape, depth = .5, curve = 8) { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: curve }); g.translate(0, 0, -depth / 2); return g; }
export function polyShape(pts) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); return s; }
export function svgish(fn) { const s = new THREE.Shape(); fn(s); return s; }
export function tinted(geo, color) { const g = geo.index ? geo.toNonIndexed() : geo; const n = g.attributes.position.count, a = new Float32Array(n * 3), c = C(color); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; }
export const merge = list => mergeGeometries(list, false);
export function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
export function put(geo, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : s); return geo.applyMatrix4(m); }
export async function json(url) { for (let i = 0; ; i++) try { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return await r.json(); } catch (e) { if (i > 1) throw e; await new Promise(r => setTimeout(r, 600 * (i + 1))); } }
// The layout the stylesheet uses: story beside the picture, or under it on an upright phone.
export const beside = () => innerWidth > 860 || (innerWidth > 560 && innerHeight <= 520);
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
