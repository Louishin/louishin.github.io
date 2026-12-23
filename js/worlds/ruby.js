// The centre: a ruby the size of a hill, over the campus where it started.
import * as THREE from '../../vendor/three.module.js';
import { GEMS } from '../gems.js';
import { ORBIT } from '../content.js';
import { VOID } from '../sky.js';
import { V, C, G, TAU, paper, cut, polyShape, merge, mesh, glow, word, rng, shader, damp, smooth, clamp, tinted, put, FOG_FRAG, NOISE, json } from '../kit.js';

// No colours of its own: the centre always wears the sky of the moment.
export const palette = { bloom: 0.36 };
export async function create({ group, S, ui, audio, camera, sky }) {
  const ruby = GEMS.ruby.make(27); ruby.position.y = 18; group.add(ruby);
  const halo = glow('#ff7aa8', 150, .2); halo.position.y = 18; group.add(halo);

  // ---- campus island, from OpenStreetMap footprints Manik extracted
  const data = await json('data/campus.json'), k = .056, isle = new THREE.Group(); isle.position.set(5, -33, 10); group.add(isle);
  const hull = data.hull.map(p => [p[0] * k, -p[1] * k]), strata = ['#7fa05a', '#d9b36c', '#f0975a', '#e0706a', '#9a5a94', '#4d4f9e', '#27356f'], g0 = [];
  strata.forEach((c, i) => { const s = 1.05 - Math.pow(i / 6, 1.7) * .78; const g = cut(polyShape(hull.map(p => [p[0] * s, p[1] * s])), i ? 2.4 : .8); g.rotateX(-Math.PI / 2); g.translate(i * .6, -i * 2.3 - (i ? .9 : 0), i * .5); g0.push(tinted(g, c)); });
  isle.add(mesh(merge(g0), paper('#fff', { vc: 1, scale: .16 })));
  const blds = [], roofs = ['#f6e3cf', '#efd0b0', '#f9efe2', '#e6b48e']; const r = rng(5);
  data.buildings.forEach((b, i) => { const pts = b.p.map(p => [p[0] * k, -p[1] * k]); if (pts.length < 3) return; const h = Math.max(.5, b.h * k * 1.9); const g = new THREE.ExtrudeGeometry(polyShape(pts), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(b.x * k, .3, b.z * k); blds.push(tinted(g, roofs[i % 4])); });
  isle.add(mesh(merge(blds), paper('#fff', { vc: 1, scale: .5 })));
  const trees = []; for (let i = 0; i < 190; i++) { const a = r() * TAU, q = 14 + r() * 24, x = Math.cos(a) * q - 6, z = Math.sin(a) * q * .9 - 5; if (!inside([x, -z], hull.map(p => [p[0] * .96, p[1] * .96])) || data.buildings.some(b => Math.hypot(b.x * k - x, b.z * k - z) < 2.2)) continue; trees.push(tinted(new THREE.ConeGeometry(.42 + r() * .3, 1.4 + r(), 5).translate(x, 1.1, z), ['#5f7f3c', '#88994a', '#e8a53f', '#e07a4a'][i % 4])); }
  isle.add(mesh(merge(trees), paper('#fff', { vc: 1, scale: .5 })));
  // harbour: paper rings of water that breathe
  const sea = []; for (let i = 0; i < 6; i++) { const R = 47 + i * 8, s = new THREE.Shape(), h = new THREE.Path(), n = 90; for (let j = 0; j <= n; j++) { const a = j / n * TAU, q = R + 8.5 + Math.abs(Math.sin(a * (9 + i))) * 2.6; j ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); const p = R - 2 + Math.sin(a * 5 + i) * 1.4; j ? h.lineTo(Math.cos(a) * p, Math.sin(a) * p) : h.moveTo(Math.cos(a) * p, Math.sin(a) * p); } s.holes.push(h); const g = cut(s, .5, 1); g.rotateX(-Math.PI / 2); const m = mesh(g, paper(['#1f6f7c', '#2b8891', '#49a3a0', '#86bfae', '#c9d9bd', '#f3e6cc'][i], { scale: .12 }), 0, -1.4 - i * .9, 0); isle.add(m); sea.push(m); }

  // ---- the years, as tablets in orbit
  const ring = new THREE.Group(); ring.position.y = -4; group.add(ring); const tabs = [];
  ORBIT.forEach((o, i) => {
    const a = i / ORBIT.length * TAU, t = new THREE.Group(), w = 7.4, h = 9.6, s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h * .2); s.bezierCurveTo(w / 2, h * .42, w * .12, h * .4, 0, h * .62); s.bezierCurveTo(-w * .12, h * .4, -w / 2, h * .42, -w / 2, h * .2); s.closePath();
    const back = mesh(cut(s, .5, 10), paper(i % 2 ? '#1f9aa0' : '#f2a127', { scale: .3 })), g2 = cut(s, .5, 10); g2.scale(.86, .86, 1); const front = mesh(g2, paper('#fbeedd', { scale: .3 }), 0, 0, .5), yr = word(o.y, { size: 4.4, color: '#10224a' }); yr.position.set(0, .3, 1); const y2 = yr.clone(); y2.rotation.y = Math.PI; y2.position.z = -.6; t.add(back, front, yr, y2); t.position.set(Math.cos(a) * 60, 0, Math.sin(a) * 60); t.rotation.y = -a + Math.PI / 2; t.userData.i = i; ring.add(t); tabs.push(t);
  });
  const hoop = mesh(new THREE.TorusGeometry(60, .16, 6, 160), paper('#ffc46b', { emissive: '#a35a00' }), 0, -6, 0); hoop.rotation.x = Math.PI / 2; ring.add(hoop);

  // ---- inside the stone: a portrait made of its dust
  const img = new Image(); img.src = 'data/portrait.png'; await img.decode().catch(() => { }); const cv = document.createElement('canvas'), W = cv.width = 112, H = cv.height = 128, cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0); const px = cx.getImageData(0, 0, W, H).data, N = W * H, home = new Float32Array(N * 3), lum = new Float32Array(N), rnd = new Float32Array(N * 3), mask = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = i % W, y = i / W | 0; lum[i] = px[i * 4] / 255; mask[i] = px[i * 4 + 1] / 255; home[i * 3] = (x - W / 2) * .15; home[i * 3 + 1] = (H / 2 - y) * .15; home[i * 3 + 2] = (lum[i] - .5) * 2.2; for (let j = 0; j < 3; j++) rnd[i * 3 + j] = r(); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(home, 3)); dg.setAttribute('lum', new THREE.BufferAttribute(lum, 1)); dg.setAttribute('mask', new THREE.BufferAttribute(mask, 1)); dg.setAttribute('rnd', new THREE.BufferAttribute(rnd, 3)); const uF = { value: 0 }, uM = { value: V(99, 99, 0) };
  const dust = new THREE.Points(dg, shader({
    transparent: true, depthWrite: false, uniforms: { uF, uM },
    vertexShader: `attribute float lum,mask;attribute vec3 rnd;uniform float uF,uTime,uPix;uniform vec3 uM;varying float vL,vA;void main(){float f=smoothstep(rnd.x*.45,rnd.x*.45+.55,uF);float a=rnd.y*6.283+uTime*(.15+rnd.z*.25),b=(rnd.z-.5)*2.6;vec3 sw=vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b))*(9.+rnd.x*8.);vec3 p=mix(sw,position,f);p.z+=sin(uTime*1.2+position.x*.6+position.y*.4)*.16*f;vec2 d=p.xy-uM.xy;float m=exp(-dot(d,d)*.28)*f;p.xy+=normalize(d+1e-3)*m*1.3;p.z+=m*2.;vL=lum;vA=f;float keep=mix(1.,step(.5,mask),f);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=keep*uPix*(.05+.155*mix(.45,smoothstep(.05,.8,lum),f))/-mv.z;}`,
    fragmentShader: `varying float vL,vA;void main(){vec2 q=gl_PointCoord-.5;if(max(abs(q.x)+abs(q.y)*.6,abs(q.y))>.46)discard;vec3 c=mix(vec3(.07,.07,.34),vec3(.82,.2,.52),smoothstep(.05,.35,vL));c=mix(c,vec3(1.,.62,.32),smoothstep(.35,.65,vL));c=mix(c,vec3(1.,.95,.85),smoothstep(.62,.95,vL));gl_FragColor=vec4(c*mix(1.2,.86,vA),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); dust.position.y = 18; dust.visible = false; group.add(dust);
  const uB = { value: 0 }, back = new THREE.Mesh(new THREE.PlaneGeometry(30, 32), shader({ transparent: true, depthWrite: false, uniforms: { uB }, vertexShader: `varying vec2 vU;void main(){vU=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec2 vU;uniform float uB;void main(){float d=length(vU*vec2(1.25,1.));gl_FragColor=vec4(.008,.014,.05,uB*smoothstep(.5,.2,d)*.93);}` })); back.position.set(0, 18, -2.4); back.renderOrder = -1; back.visible = false; group.add(back);

  // From afar the stone wears the colours of the sky. Visit it and it turns the rose of a real ruby.
  const ROSE = [C('#ff5aa6'), C('#ffa67c')], ca1 = C('#fff'), ca2 = C('#fff'); let own = 0;
  let inside_ = false, hov = -1; const cp = V(), look = V(), m4 = new THREE.Matrix4(); let ca = 0, tilt = { x: 0, y: 0 };
  const plane = new THREE.Plane(V(0, 0, 1), 0), hit = V();
  function go(v, tools) { inside_ = v; S.dim = v ? .35 : 1; dust.visible = v || dust.visible; ui.shut(v); S.cam.from.copy(camera.position); S.cam.fromQ.copy(camera.quaternion); S.cam.k = 0; S.cam.dur = 2.2; S.eng.grade.uFlash.value = .5; audio.chime(3); if (tools) paint(tools); }
  function paint(el) { el.innerHTML = `<button id="in" aria-pressed="${inside_}">${inside_ ? 'Come back out' : 'Go inside the ruby'}</button>${inside_ ? '' : '<span class="say">Tap a year on the ring to read it.</span>'}`; el.firstChild.onclick = () => go(!inside_, el); }
  return {
    r: 66, view: { target: V(0, 3, 0), r: 158, theta: .5, phi: 1.27, min: 80, max: 215, circle: 76, ch: 24, maxPhi: 1.8 }, ruby, dust, inside: v => go(v),
    tools: paint, leave() { inside_ = false; S.dim = 1; }, hideBird: () => inside_,
    camera(dt, cam) { if (!inside_) return null; tilt.x = damp(tilt.x, S.px || 0, 3, dt); tilt.y = damp(tilt.y, S.py || 0, 3, dt); const small = innerWidth < innerHeight; cam.pos.set(tilt.x * 4, 18 + tilt.y * 2.5, small ? 23 : 21).add(group.position); look.set(0, 18, 0); m4.lookAt(cam.pos, look, V(0, 1, 0)); cam.q.setFromRotationMatrix(m4); return { fov: small ? 74 : 60 }; },
    pointer(type, ray) {
      S.px = clamp(ray.ray.direction.x, -1, 1); S.py = 0;
      if (inside_) { plane.constant = 0; ray.ray.intersectPlane(plane, hit); if (hit) uM.value.set(hit.x, hit.y - 18, 0); return type === 'down'; }
      const h = ray.intersectObjects(tabs, true)[0]; let o = h?.object; while (o && o.userData.i === undefined) o = o.parent; hov = o ? o.userData.i : -1; document.body.style.cursor = o ? 'pointer' : ''; if (type === 'tap' && o) { const d = ORBIT[o.userData.i]; ui.note(d.t, d.d); audio.note(5 + o.userData.i, .3); return true; } return false;
    },
    update(t, dt, near, here) {
      own = damp(own, here ? .8 : 0, .9, dt); ruby.tint(ca1.copy(VOID.stone[0]).lerp(ROSE[0], own), ca2.copy(VOID.stone[1]).lerp(ROSE[1], own)); halo.material.color.copy(ca1); ruby.rotation.y = t * .09; ruby.position.y = 18 + Math.sin(t * .5) * .8; halo.position.y = ruby.position.y; halo.visible = !inside_; ring.rotation.y = -t * .035; ring.visible = isle.visible = S.mode !== 'intro' || true;
      tabs.forEach((x, i) => { x.position.y = Math.sin(t * .8 + i) * 1.1; const s = damp(x.scale.x, hov === i ? 1.25 : 1, 8, dt); x.scale.setScalar(s); }); sea.forEach((m, i) => { m.rotation.y = Math.sin(t * .16 + i) * .09 * (i % 2 ? 1 : -1); m.position.y = -1.4 - i * .9 + Math.sin(t * .7 + i * .9) * .3; }); isle.position.y = -33 + Math.sin(t * .35) * .5;
      uF.value = damp(uF.value, inside_ ? 1.02 : 0, inside_ ? .9 : 2.4, dt); uB.value = clamp(uF.value); back.visible = dust.visible; if (!inside_ && uF.value < .02) dust.visible = false;
    }
  };
}
function inside([x, y], poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; }
