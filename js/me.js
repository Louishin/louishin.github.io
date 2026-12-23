// Manik in person. Head, curls and collar are Manik's own character picture, laid over a surface that has its real depth, with
// openings for the eyes and the mouth and shapes for everything that moves. The rest of the body is modelled to continue it.
import * as THREE from '../vendor/three.module.js';
import { V, clamp, json } from './kit.js';

// The site ends in a film curve that bends all colors. This is that curve backwards, so that the figure keeps the colors of its picture.
const inv = (...a) => new THREE.Matrix3().set(...a).invert();
const FILM = `uniform mat3 uIn,uOut;uniform vec3 uTint;uniform float uBack;
vec3 film(vec3 c){c*=uTint;if(uBack<.5)return c;vec3 y=clamp(uOut*c,0.,.985),a=1.-.983729*y,b=.0245786-.432951*y,d=.000090537+.238081*y;return uIn*((-b+sqrt(b*b+4.*a*d))/(2.*a))*(.6/1.05);}`;
const uniforms = () => ({ uIn: { value: inv(.59719, .35458, .04823, .076, .90834, .01566, .0284, .13383, .83777) }, uOut: { value: inv(1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602) }, uTint: { value: new THREE.Color(1, 1, 1) }, uBack: { value: 1 }, uShut: { value: 0 } });

// What the picture does not show is lit the way the picture is: soft from the front, gold from behind on the left.
const SOLID = {
  vertexShader: `#include <common>
#include <skinning_pars_vertex>
attribute vec4 tone;attribute float kind;varying vec3 vN,vP;varying vec4 vT;varying float vK;
void main(){vec3 objectNormal=normal.xyz,transformed=position;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vN=normalMatrix*objectNormal;vP=position;vT=tone;vK=kind;gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`,
  fragmentShader: `#include <common>
varying vec3 vN,vP;varying vec4 vT;varying float vK;${FILM}
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  float arm=step(3.5,vK),skin=max(1.-step(.5,vK),arm),knit=step(.5,vK)*(1.-step(1.5,vK)),jean=step(1.5,vK)*(1.-step(2.5,vK)),ao=vT.a*mix(1.,.12+.88*smoothstep(-.98,-1.42,vP.y),arm);
  vec3 n=normalize(vN),base=pow(vT.rgb,vec3(2.2));float px=fwidth(vP.x)+fwidth(vP.y)+fwidth(vP.z),fine=clamp(1.-px*9.,0.,1.);
  if(knit>.5){float g=n3(vP*46.)*.6+n3(vP*23.)*.4;base*=.84+(g-.5)*.55*fine;n=normalize(n+(vec3(n3(vP*46.),n3(vP*46.+7.),.5)-.5)*.35*fine);}
  if(jean>.5){float g=n3(vP*vec3(60.,26.,60.));base*=1.+(g-.5)*.5*fine;base*=.86+.3*n3(vP*2.3);}
  float f=dot(n,normalize(vec3(.22,.4,.89)))*.5+.5,l=smoothstep(.22,.98,f),e=1.-max(n.z,0.),occ=mix(.35,1.,ao);
  vec3 c=mix(base*mix(vec3(.34,.33,.4),vec3(.47,.3,.2),skin),base*mix(1.12,1.04,skin),l*mix(ao,1.,.25*skin));c*=mix(vec3(1.),occ*vec3(1.),.75);
  c+=skin*base*vec3(.32,.05,.0)*smoothstep(.0,.35,l)*smoothstep(.75,.3,l)*ao;
  float hi=pow(max(dot(n,normalize(vec3(.12,.46,.88))),0.),mix(9.,26.,skin));c+=hi*ao*(skin*vec3(.10,.075,.05)+step(2.5,vK)*(1.-arm)*vec3(.08)+jean*vec3(.012,.016,.028));
  float gold=smoothstep(.0,.95,dot(n,normalize(vec3(-.88,.42,-.05))))*pow(e,1.7),far=smoothstep(.2,1.,dot(n,normalize(vec3(.9,.38,-.1))))*pow(e,2.2);
  gold*=mix(pow(e,.8),1.,skin);c+=(gold*mix(vec3(1.,.52,.34)*.6,vec3(1.,.56,.2)*.95,skin)+far*vec3(.62,.3,.16)*mix(.2,.55,skin))*mix(ao,1.,.3*skin);
  c+=knit*(pow(e,3.)*vec3(.016,.012,.01)+smoothstep(.45,1.,dot(n,normalize(vec3(-.7,.7,.12))))*smoothstep(2.3,3.1,vP.y)*vec3(.034,.0145,.0085))*ao;
  gl_FragColor=vec4(film(c),1.);
  #include <colorspace_fragment>
}`
};

export async function createMe() {
  const m = await json('data/me.json'), load = f => new THREE.TextureLoader().loadAsync('data/' + f).catch(() => { throw Error('data/' + f); });
  const [bin, map, edge] = await Promise.all([fetch('data/me.bin').then(r => { if (!r.ok) throw Error('me.bin ' + r.status); return r.arrayBuffer(); }), load('me.webp'), load('me-edge.png')]);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = edge.anisotropy = 8;
  const U = uniforms(), short = ([o, n, s]) => Float32Array.from(new Int16Array(bin, o, n), v => v * s), at = (a, n) => new THREE.BufferAttribute(a, n);
  const geo = name => { const p = m.parts[name], g = new THREE.BufferGeometry(); g.setAttribute('position', at(short(p.position), 3)); g.setIndex(at(new Uint16Array(bin.slice(p.index[0], p.index[0] + p.index[1] * 2)), 1)); return g; };

  // ---- the parts that wear the picture --------------------------------------
  const drawn = name => { const g = geo(name); g.setAttribute('uv', at(short(m.parts[name].uv), 2)); g.computeVertexNormals(); return g; };
  const paint = (o = {}, lid = false) => {
    const x = new THREE.MeshBasicMaterial({ map, ...o }); x.customProgramCacheKey = () => 'me' + lid;
    x.onBeforeCompile = s => { // the light is already in the picture; turning only makes it a little stronger or weaker
      Object.assign(s.uniforms, U); const v = (a, b) => s.vertexShader = s.vertexShader.replace(a, a + '\n' + b), f = (a, b) => s.fragmentShader = s.fragmentShader.replace(a, a + '\n' + b);
      v('#include <common>', 'varying float vL;' + (lid ? 'attribute float lid;varying float vLid;' : '')); v('#include <begin_vertex>', 'vec3 L=normalize(vec3(.35,.4,.85));vL=dot(normalize(normalMatrix*normal),L)-dot(normal,L);' + (lid ? 'vLid=lid;' : ''));
      f('#include <common>', 'varying float vL;' + (lid ? 'varying float vLid;uniform float uShut;' : '') + FILM); f('#include <map_fragment>', (lid ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.118,.036)*(.62+.5*vLid),smoothstep(0.,.7,vLid)*uShut*.85);' : '') + 'diffuseColor.rgb*=(1.+.42*min(vL,.9))*(gl_FrontFacing?1.:.6);'); s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', 'gl_FragColor.rgb=film(gl_FragColor.rgb);\n#include <colorspace_fragment>');
    }; return x;
  };
  const root = new THREE.Group(), torso = new THREE.Group(), neck = new THREE.Group(), hd = new THREE.Group(), inner = new THREE.Group(), pivot = V(...m.pivot), base = V(pivot.x, pivot.y - .55, pivot.z - .25);
  root.add(torso); torso.add(neck); neck.add(hd); hd.add(inner); neck.position.copy(base); hd.position.copy(pivot).sub(base); inner.position.copy(pivot).negate();
  // each shape is stored as the points that move and how far
  const fg = drawn('head'), n = fg.attributes.position.count; fg.morphAttributes.position = m.moves.map(([a, b, c, s]) => { const who = new Uint16Array(bin, a, c), by = new Int16Array(bin, b, c * 3), o = new Float32Array(n * 3); who.forEach((v, i) => { for (let k = 0; k < 3; k++) o[v * 3 + k] = by[i * 3 + k] * s; }); return at(o, 3); }); fg.morphTargetsRelative = true; fg.setAttribute('lid', at(short(m.parts.head.lid), 1));
  const face = new THREE.Mesh(fg, paint({ alphaMap: edge, transparent: true, alphaTest: .02, side: THREE.DoubleSide, forceSinglePass: true }, true)); face.renderOrder = 6; face.morphTargetInfluences = m.shapes.map(() => 0);
  const grey = (g, a, k) => { const c = new Float32Array(a.length * k).fill(1); a.forEach((v, i) => k === 4 ? c[i * 4 + 3] = v : c.fill(v, i * 3, i * 3 + 3)); g.setAttribute('color', at(c, k)); return g; };
  const back = new THREE.Mesh(grey(drawn('back'), short(m.parts.back.shade), 3), paint({ vertexColors: true, side: THREE.DoubleSide })), mouth = new THREE.Mesh(drawn('mouth'), paint()), tongue = new THREE.Mesh(drawn('tongue'), paint({ alphaMap: edge, transparent: true })); tongue.renderOrder = 2; inner.add(face, back, mouth, tongue);
  const shirt = new THREE.Mesh(grey(drawn('shirt'), short(m.parts.shirt.fade), 4), paint({ alphaMap: edge, transparent: true, vertexColors: true, alphaTest: .02, side: THREE.DoubleSide, forceSinglePass: true })); shirt.renderOrder = 1; torso.add(shirt, new THREE.Mesh(drawn('throat'), paint()));
  // eyes: the white follows the opening, the iris slides over it
  const S = m.sheet, part = (g, k) => { const [x, y, w, h] = S.at[k], u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (x + u.getX(i) * w) / S.w, 1 - (y + (1 - u.getY(i)) * h) / S.h); return g; };
  const eyes = m.eyes.map((e, i) => {
    const o = new THREE.Group(), [tx, ty] = e.tilt, R = e.r * 2.3, bulge = (x, y) => tx * x + ty * y - .025 + (Math.sqrt(Math.max(.01, R * R - x * x - y * y)) - R) * .55; o.position.set(...e.at); inner.add(o);
    const w = part(new THREE.PlaneGeometry(e.box[0] * 2, e.box[1] * 2, 14, 8), 'white' + i), p = w.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, bulge(p.getX(k), p.getY(k))); w.computeVertexNormals(); o.add(new THREE.Mesh(w, paint()));
    const g = part(new THREE.PlaneGeometry(e.r * 2, e.r * 2, 6, 6), 'iris' + i), q = g.attributes.position, at0 = q.array.slice(), iris = new THREE.Mesh(g, paint({ alphaMap: edge, transparent: true })), px = e.r / 28.2; iris.renderOrder = 3; o.add(iris);
    const shine = [[7.7, 7.2, 3.8, .95], [-7.3, 3, 1.3, .8]].map(([x, y, r, a]) => { const s = new THREE.Mesh(new THREE.CircleGeometry(r * px, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 2.2), transparent: true, opacity: a })); s.renderOrder = 4; o.add(s); return [s, x * px, y * px]; });
    const look = (gx, gy) => { for (let k = 0; k < q.count; k++) { const x = at0[k * 3] + gx, y = at0[k * 3 + 1] + gy; q.setXYZ(k, x, y, bulge(x, y) + .006); } q.needsUpdate = true; for (const [s, sx, sy] of shine) { const x = sx + gx * .75, y = sy + gy * .75; s.position.set(x, y, bulge(x, y) + .012); } }; look(0, 0); return { look, o };
  });

  // ---- the modelled parts ---------------------------------------------------
  const B = m.body, solidM = new THREE.ShaderMaterial({ ...SOLID, uniforms: U });
  const solid = (name, flip = 1) => { const p = m.parts[name], g = geo(name), nk = new Int8Array(bin, p.normal[0], p.normal[1]), c = nk.length / 4, no = new Float32Array(c * 3), kd = new Float32Array(c); for (let i = 0; i < c; i++) { for (let k = 0; k < 3; k++) no[i * 3 + k] = nk[i * 4 + k] / 127; kd[i] = Math.round(nk[i * 4 + 3] / 31); } g.setAttribute('normal', at(no, 3)); g.setAttribute('kind', at(kd, 1)); g.setAttribute('tone', new THREE.BufferAttribute(new Uint8Array(bin, p.tone[0], p.tone[1]), 4, true)); if (flip < 0) { g.scale(-1, 1, 1); const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } } return g; };
  torso.add(new THREE.Mesh(solid('torso'), solidM)); const legs = new THREE.Mesh(solid('legs'), solidM); root.add(legs);
  const frame = new THREE.Group(); frame.position.set(...B.at); frame.rotation.y = B.turn; torso.add(frame);
  const A = B.upper, F = B.fore, down = V(0, -1, 0), LEAN = [-.17, -.055, .06, .2];
  const arms = [-1, 1].map((s, k) => {
    const g = solid('arm', s), p = m.parts.arm; g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bin, p.bone[0], p.bone[1]), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(bin, p.weight[0], p.weight[1]), 4, true));
    const bones = B.bones.map(() => new THREE.Bone()), rest = B.bones.map(b => V(b.at[0] * s, b.at[1], b.at[2])); B.bones.forEach((b, i) => { const par = b.p < 0 ? null : bones[b.p]; bones[i].position.copy(rest[i]); if (par) bones[i].position.sub(rest[b.p]); (par || frame).add(bones[i]); });
    const x = new THREE.SkinnedMesh(g, solidM); x.frustumCulled = false; frame.add(x); x.bind(new THREE.Skeleton(bones, rest.map(v => new THREE.Matrix4().makeTranslation(-v.x, -v.y, -v.z))), new THREE.Matrix4()); bones[0].add(new THREE.Mesh(solid('sleeve', s), solidM));
    const [up, fore, mid, hand, ...fg] = bones; return { s, up, fore, mid, hand, fg: [0, 1, 2, 3].map(i => fg.slice(i * 3, i * 3 + 3)), th: fg.slice(12), S: V(...B.shoulders[k]), t: V(2.2 * s, 1, 1.75), pole: V(s, -.5, -.4), n: V(0, -1, .2), flex: 0, curl: .3, point: 0 };
  });
  const e = V(), dir = V(), pp = V(), w = V(), f = V(), z = V(), d = V(), q = new THREE.Quaternion();
  function bend(a) { // shoulder, elbow and wrist from where the hand has to be, then the palm towards where it should face
    dir.subVectors(a.t, a.S); const L = clamp(dir.length(), .7, A + F - .03); dir.normalize(); const c = (A * A + L * L - F * F) / (2 * A * L), k = Math.sqrt(Math.max(0, 1 - c * c)); pp.copy(a.pole).addScaledVector(dir, -a.pole.dot(dir)).normalize();
    e.copy(dir).multiplyScalar(A * c).addScaledVector(pp, A * k); w.copy(dir).multiplyScalar(L); a.up.position.copy(a.S); f.copy(e).normalize(); a.up.quaternion.setFromUnitVectors(down, f); e.add(a.S); w.add(a.S); a.fore.position.copy(e); d.subVectors(w, e).normalize(); a.fore.quaternion.setFromUnitVectors(f, d).multiply(a.up.quaternion);
    z.set(0, 0, 1).applyQuaternion(a.fore.quaternion); f.copy(a.n).addScaledVector(d, -a.n.dot(d)).normalize(); const roll = Math.atan2(pp.crossVectors(z, f).dot(d), z.dot(f));
    a.mid.quaternion.setFromAxisAngle(down, roll * .5); a.hand.position.copy(w); a.hand.quaternion.copy(q.setFromAxisAngle(d, roll)).multiply(a.fore.quaternion).multiply(q.setFromAxisAngle(pp.set(1, 0, 0), a.flex));
    a.fg.forEach((j, i) => { const c = -a.curl * (i ? 1 : 1 - a.point), close = clamp(-c * .5 + .25, 0, .8); j[0].rotation.set(c * .8, 0, -LEAN[i] * a.s * close); j[1].rotation.x = c * 1.05; j[2].rotation.x = c * .7; }); a.th[0].rotation.set(0, a.curl * .55 * a.s, 0); a.th[1].rotation.set(-a.curl * .3, a.curl * .35 * a.s, 0);
  }
  arms.forEach(bend);
  return { root, torso, neck, hd, face, eyes, arms, bend, U, legs, shirt, set(k, v) {
    face.morphTargetInfluences[m.shapes.indexOf(k)] = v; if (k === 'blink') U.uShut.value = v; if (k === 'jaw') tongue.position.y = -v * .095; if (k === 'round') { mouth.scale.x = 1 - .24 * v; mouth.position.set(.126 * .24 * v, 0, -.2 * v); } } };
}
