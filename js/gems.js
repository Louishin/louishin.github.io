// Real cut stones: each gem is a set of facet planes, and light is traced
// through them in the fragment shader (refraction, internal bounces, absorption).
import * as THREE from '../vendor/three.module.js';
import { ConvexGeometry } from '../vendor/jsm/geometries/ConvexGeometry.js';
import { G, V, C, TAU, NOISE, FOG_FRAG, shader, rng, merge } from './kit.js';

const MAXP = 48;
const facet = (th, az, d) => [Math.sin(th) * Math.cos(az), Math.cos(th), Math.sin(th) * Math.sin(az), d];
function through(th, az, r, y) { return facet(th, az, Math.sin(th) * r + Math.cos(th) * y); }
const D = Math.PI / 180;
function brilliant(n = 8, table = .4) {
  const p = [[0, 1, 0, table], [0, -1, 0, .8]];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, h = a + TAU / n / 2; p.push(through(36 * D, a, 1, .05), through(23 * D, h, .8, .27), through(139 * D, a, 1, -.05)); }
  for (let i = 0; i < n; i++) { const h = (i + .5) / n * TAU; p.push(facet(90 * D, h, .985), through(136.5 * D, h, .97, -.05)); }
  return p;
}
function step(w = 1, l = 1.35, cut = .3) {
  const p = [[0, 1, 0, .34], [0, -1, 0, .74]];
  const sides = []; for (const s of [0, 1, 2, 3]) sides.push([s * TAU / 4, s % 2 ? l : w]); for (const s of [0, 1, 2, 3]) sides.push([(s + .5) * TAU / 4, (w + l) / Math.SQRT2 - cut]);
  for (const [a, r] of sides) p.push(facet(90 * D, a, r), through(50 * D, a, r, .06), through(28 * D, a, r - .16, .22), through(128 * D, a, r, -.06), through(146 * D, a, r * .78, -.32));
  return p;
}
const squash = (planes, sx, sy, sz) => planes.map(([x, y, z, d]) => { const nx = x / sx, ny = y / sy, nz = z / sz, l = Math.hypot(nx, ny, nz); return [nx / l, ny / l, nz / l, d / l]; });
function hull(planes) {
  const pts = [], P = planes.map(p => ({ n: V(p[0], p[1], p[2]), d: p[3] })), c1 = V(), c2 = V(), c3 = V();
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) {
    c1.crossVectors(P[j].n, P[k].n); const det = P[i].n.dot(c1); if (Math.abs(det) < 1e-5) continue;
    c2.crossVectors(P[k].n, P[i].n); c3.crossVectors(P[i].n, P[j].n);
    const x = V().addScaledVector(c1, P[i].d).addScaledVector(c2, P[j].d).addScaledVector(c3, P[k].d).multiplyScalar(1 / det);
    if (x.length() < 4 && P.every(q => q.n.dot(x) <= q.d + 1e-4) && !pts.some(o => o.distanceToSquared(x) < 1e-5)) pts.push(x);
  }
  return new ConvexGeometry(pts);
}
const geoCache = {};
const CUTS = { brilliant: () => brilliant(8), oval: () => squash(brilliant(8), 1.28, .95, 1), cushion: () => squash(brilliant(6, .42), 1.12, 1, 1.05), step: () => step(), tall: () => squash(brilliant(8, .5), 1, 1.3, 1) };

export function cutGem(cutName, color, { ior = 1.76, absorb = 1.1, size = 1, fire = .02, inner = 0, second } = {}) {
  const planes = geoCache[cutName + 'p'] ??= CUTS[cutName](), geo = geoCache[cutName] ??= hull(planes);
  const arr = Array.from({ length: MAXP }, (_, i) => new THREE.Vector4(...(planes[i] || [0, 1, 0, 9])));
  const soak = (c, v) => v.set(-Math.log(Math.max(c.r, .004)), -Math.log(Math.max(c.g, .004)), -Math.log(Math.max(c.b, .004))).multiplyScalar(absorb);
  const col = C(color), col2 = C(second || color), ab = soak(col, V()), ab2 = soak(col2, V());
  const mat = shader({
    side: THREE.DoubleSide, defines: { NP: planes.length },
    uniforms: { uP: { value: arr }, uAb: { value: ab }, uAb2: { value: ab2 }, uIor: { value: ior }, uFire: { value: fire }, uGlow: { value: inner }, uCol: { value: col }, uCol2: { value: col2 }, uCam: { value: V() }, uRot: { value: new THREE.Matrix3() }, uSkyTop: G.uSkyTop, uSkyMid: G.uSkyMid, uSkyLow: G.uSkyLow, uSunDir: G.uSunDir, uSunCol: G.uSunCol },
    vertexShader: `varying vec3 vP;varying float vD;void main(){vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec3 vP;varying float vD;uniform vec4 uP[${MAXP}];uniform vec3 uAb,uAb2,uCam,uCol,uCol2,uSkyTop,uSkyMid,uSkyLow,uSunDir,uSunCol;uniform float uIor,uFire,uTime,uGlow;uniform mat3 uRot;${NOISE}${FOG_FRAG}
    vec3 env(vec3 d){d=normalize(uRot*d);float y=d.y;vec3 c=mix(uSkyLow,uSkyMid,smoothstep(-.6,.15,y));c=mix(c,uSkyTop,smoothstep(.1,.9,y))*.75;
      float a=atan(d.z,d.x);float soft=smoothstep(.55,.95,sin(a*3.+1.))*smoothstep(.1,.35,y)*smoothstep(.95,.5,y);c+=vec3(1.,.95,.88)*soft*2.6;
      float pin=pow(max(0.,sin(a*7.+y*5.)*sin(y*13.+1.)),14.);c+=vec3(1.,.96,.9)*pin*4.;
      c+=uSunCol*pow(max(0.,dot(d,uSunDir)),40.)*7.;return c;}
    void main(){
      vec3 rd=normalize(vP-uCam),p=vP,n=vec3(0.,1.,0.);float best=-9.;
      vec3 col=vec3(0.),thr=vec3(1.),r;float path=0.;
      if(gl_FrontFacing){for(int i=0;i<NP;i++){float s=dot(uP[i].xyz,p)-uP[i].w;if(s>best){best=s;n=uP[i].xyz;}}
        float f0=pow((uIor-1.)/(uIor+1.),2.);float F=f0+(1.-f0)*pow(1.-max(0.,dot(-rd,n)),5.);
        col+=env(reflect(rd,n))*F*1.15;thr*=1.-F;r=refract(rd,n,1./uIor);}
      else{p=uCam;r=rd;}
      for(int b=0;b<5;b++){
        float t=1e3;vec3 m=n;for(int i=0;i<NP;i++){float dn=dot(uP[i].xyz,r);if(dn>1e-4){float q=(uP[i].w-dot(uP[i].xyz,p))/dn;if(q>1e-4&&q<t){t=q;m=uP[i].xyz;}}}
        if(t>99.)break;vec3 ab=mix(uAb2,uAb,smoothstep(-.75,.7,p.y+r.y*t*.5));p+=r*t;path+=t;thr*=exp(-ab*t);
        vec3 o=refract(r,-m,uIor);
        if(dot(o,o)>.01){float f0=.09;float F=f0+(1.-f0)*pow(1.-max(0.,dot(o,m)),5.);
          vec3 e=uFire>.03?vec3(env(o+uFire*m).r,env(o).g,env(o-uFire*m).b):env(o);col+=thr*e*(1.-F);thr*=F;}
        r=reflect(r,m);
      }
      col+=thr*env(r)*.55;
      col+=mix(uCol2,uCol,smoothstep(-.9,.6,vP.y))*uGlow*(.35+.65*exp(-path*.35))*(.85+.15*sin(uTime*1.3+path*3.));
      gl_FragColor=vec4(fogged(col,vD),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const m = new THREE.Mesh(geo, mat); m.scale.setScalar(size);
  const inv = new THREE.Matrix4();
  m.onBeforeRender = (_, __, cam) => { inv.copy(m.matrixWorld).invert(); mat.uniforms.uCam.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv); mat.uniforms.uRot.value.setFromMatrix4(m.matrixWorld); const e = mat.uniforms.uRot.value.elements, s = 1 / Math.hypot(e[0], e[1], e[2]); mat.uniforms.uRot.value.multiplyScalar(s); mat.uniformsNeedUpdate = true; };
  m.tint = (a, b) => { col.copy(a); col2.copy(b); soak(a, ab); soak(b, ab2); };
  return m;
}
// Pearl and cat's eye are polished domes, where the sheen follows the viewer.
export function dome(kind, size = 1) {
  const geo = new THREE.SphereGeometry(1, 64, 40); if (kind === 'cat') geo.scale(1.15, .72, .95);
  const mat = shader({
    uniforms: { uSkyTop: G.uSkyTop, uSkyLow: G.uSkyLow, uSunCol: G.uSunCol, uKind: { value: kind === 'cat' ? 1 : 0 } },
    vertexShader: `varying vec3 vN,vV,vO;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);vO=normal;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec3 vN,vV,vO;varying float vD;uniform vec3 uSkyTop,uSkyLow,uSunCol;uniform float uKind,uTime;${NOISE}${FOG_FRAG}
    void main(){vec3 n=normalize(vN),v=normalize(vV);float f=1.-max(0.,dot(n,v));vec3 l=normalize(vec3(.4,.9,.35));float d=dot(n,l)*.5+.5;vec3 c;
     if(uKind<.5){vec3 ir=.5+.5*cos(6.283*(vec3(.0,.33,.62)+f*1.15+fbm(vO*2.4)*.5));c=mix(vec3(.93,.87,.86),ir,.16+.22*f)*(.35+.75*d);c+=pow(max(0.,dot(reflect(-l,n),v)),42.)*.9;c+=uSkyLow*f*f*.35;}
     else{vec3 h=normalize(l+v);float bx=dot(h,normalize(vec3(vN.x*.15,0.,1.)))*9.+sin(uTime*.6)*.6;float band=exp(-bx*bx);float silk=.7+.3*vnoise(vec3(vO.x*4.,vO.y*60.,vO.z*3.));c=mix(vec3(.17,.13,.02),vec3(.62,.55,.16),d)*silk;c+=vec3(1.,.97,.72)*band*silk*1.7;c+=pow(max(0.,dot(reflect(-l,n),v)),80.)*1.4;c+=uSkyTop*f*f*.6;}
     gl_FragColor=vec4(fogged(c,vD),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
  });
  const m = new THREE.Mesh(geo, mat); m.scale.setScalar(size); return m;
}
export function coral(size = 1) {
  const r = rng(12), geos = [];
  const grow = (p, d, rad, depth) => {
    const q = p.clone().addScaledVector(d, .34 + r() * .16), mid = p.clone().lerp(q, .5).add(V(r() - .5, r() - .5, r() - .5).multiplyScalar(.09));
    geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p, mid, q]), 6, rad, 7)); geos.push(new THREE.SphereGeometry(rad * 1.08, 8, 6).translate(q.x, q.y, q.z));
    if (depth > 0) for (let i = 0; i < 2 + (r() > .6 ? 1 : 0); i++) grow(q, d.clone().add(V(r() - .5, r() * .5, r() - .5).multiplyScalar(1.6)).normalize(), rad * .76, depth - 1);
  };
  grow(V(0, -.85, 0), V(0, 1, 0), .13, 4);
  const m = new THREE.Mesh(merge(geos), new THREE.MeshPhysicalMaterial({ color: '#e2371f', roughness: .28, clearcoat: 1, clearcoatRoughness: .2, emissive: '#7a0d05', emissiveIntensity: .5 })); m.scale.setScalar(size); return m;
}
export const GEMS = {
  ruby: { name: 'Ruby', hi: 'माणिक', planet: 'Sun', css: '#d6336c', make: s => cutGem('tall', '#ff4b86', { size: s, absorb: .62, ior: 1.77, inner: .26, second: '#ffa23a' }) },
  diamond: { name: 'Diamond', hi: 'हीरा', planet: 'Venus', css: '#eaf3f6', make: s => cutGem('brilliant', '#f4fbff', { size: s, ior: 2.3, absorb: .2, fire: .07 }) },
  pearl: { name: 'Pearl', hi: 'मोती', planet: 'Moon', css: '#f1dcd8', make: s => dome('pearl', s * .85) },
  coral: { name: 'Red coral', hi: 'मूंगा', planet: 'Mars', css: '#f0472c', make: s => coral(s) },
  hessonite: { name: 'Hessonite', hi: 'गोमेद', planet: 'Rahu', css: '#d9772b', make: s => cutGem('cushion', '#f08a2c', { size: s, absorb: .5, ior: 1.74, inner: .05 }) },
  sapphire: { name: 'Blue sapphire', hi: 'नीलम', planet: 'Saturn', css: '#2f5fe0', make: s => cutGem('step', '#2a5cff', { size: s * .8, absorb: .55, inner: .06 }) },
  cat: { name: 'Cat’s eye', hi: 'लहसुनिया', planet: 'Ketu', css: '#b9ac3c', make: s => dome('cat', s * .95) },
  topaz: { name: 'Yellow sapphire', hi: 'पुखराज', planet: 'Jupiter', css: '#ffc62e', make: s => cutGem('oval', '#ffc929', { size: s * .9, absorb: .5, inner: .05 }) },
  emerald: { name: 'Emerald', hi: 'पन्ना', planet: 'Mercury', css: '#12a066', make: s => cutGem('step', '#19c97a', { size: s * .8, absorb: .7, ior: 1.6, inner: .05 }) },
};
