// The gold that holds the stones. Seen from high enough, the nine worlds are
// one piece of jewellery; each stone you visit makes its share of the gold grow.
import * as THREE from '../vendor/three.module.js';
import { V, C, G, TAU, shader, merge, mesh, paper, tinted, rng, damp, clamp, smooth, FOG_FRAG } from './kit.js';
import { STONES, TOUR } from './content.js';
import { GEMS } from './gems.js';

const RING = ['topaz', 'emerald', 'diamond', 'pearl', 'coral', 'hessonite', 'sapphire', 'cat'];
export const SKILLS = [
  ['Machine learning', ['emerald', 'diamond', 'hessonite'], 'PyTorch, scikit-learn, ViT and Swin transformers, GFlowNets'],
  ['LLMs and agents', ['topaz', 'pearl', 'sapphire'], 'Claude API pipelines, Claude Code, ElevenLabs'],
  ['Full stack', ['emerald', 'pearl', 'sapphire'], 'Next.js, Node.js, FastAPI, Flask'],
  ['3D graphics', ['topaz', 'pearl', 'coral'], 'Three.js, GLSL, Blender'],
  ['Physics', ['diamond', 'cat'], 'Monte Carlo, statistical physics, quantum annealing'],
  ['Prizes', ['hessonite', 'cat', 'pearl'], '1st of 240+ teams, 3rd at iQuHACK, 2nd at HackHealth'],
];

export function createSetting(ctx) {
  const { scene, S, ui, worlds, audio } = ctx, root = new THREE.Group(); scene.add(root);
  const goldMat = () => {
    const uG = { value: 0 }; const m = shader({
      side: THREE.DoubleSide, uniforms: { uG, uSunCol: G.uSunCol },
      vertexShader: `attribute vec3 u;uniform float uG;varying vec2 vU;varying vec3 vW,vN;varying float vD;void main(){vU=u.xy;vec4 w=modelMatrix*vec4(position-normal*u.z*.78*smoothstep(-.02,.03,u.x-uG),1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec2 vU;varying vec3 vW,vN;varying float vD;uniform float uG,uTime;uniform vec3 uSunCol;${FOG_FRAG}
      void main(){float d=uG-vU.x;vec3 c;
        if(d<0.){if(vU.y>.5||fract(vU.x*46.)>.3)discard;c=vec3(.42,.12,.1);}
        else{vec3 n=normalize(vN),v=normalize(cameraPosition-vW);vec3 h=reflect(-v,n);float k=.5+.5*dot(n,normalize(vec3(.4,.8,.45)));
          c=mix(vec3(.3,.09,.02),vec3(.98,.6,.16),k*k);
          c+=vec3(1.,.8,.42)*pow(max(0.,sin(h.x*5.+h.y*7.+vW.x*.012+uTime*.35)),10.)*.9;
          c+=vec3(1.,.55,.2)*exp(-d*24.)*3.*(1.-step(1.12,uG));}
        gl_FragColor=vec4(fogged(c,vD),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); return m;
  };
  // a tube that knows how far along the vine it grows
  const tube = (pts, rad, u0, u1, curl, seg = 60, sides = 6) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, rad, sides), n = g.attributes.position.count, a = new Float32Array(n * 3), per = sides + 1; for (let i = 0; i < n; i++) { a[i * 3] = u0 + (u1 - u0) * (i / per | 0) / seg; a[i * 3 + 1] = curl; a[i * 3 + 2] = rad; } g.setAttribute('u', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  const vine = (a, b, wob, curls, rad) => {
    const d = b.clone().sub(a), L = d.length(), side = V(-d.z, 0, d.x).normalize(), at = k => a.clone().addScaledVector(d, k).addScaledVector(side, Math.sin(k * Math.PI * wob) * 9), P = []; for (let i = 0; i <= 30; i++) P.push(at(i / 30));
    const out = [tube(P, rad, 0, 1, 0, 90)];
    for (let i = 0; i < curls; i++) { const k = (i + .5) / curls, s = i % 2 ? 1 : -1, p = at(k), dir = d.clone().normalize(), R = 17 - 5 * Math.abs(k - .5), q = []; for (let j = 0; j <= 26; j++) { const t = j / 26, an = t * TAU * 1.45, r = R * (1 - t * .86); q.push(p.clone().addScaledVector(dir, Math.sin(an) * r).addScaledVector(side, s * (R - Math.cos(an) * r)).add(V(0, Math.sin(t * Math.PI) * 5, 0))); } out.push(tube(q, rad * .5, k, Math.min(1, k + .2), 1, 44, 5)); }
    return merge(out);
  };
  const parts = {};
  for (const [i, id] of RING.entries()) {
    const p = worlds[id].pos, o = p.clone().setY(0).normalize(), R = (worlds[id].r || 62) + 26;
    const spoke = new THREE.Mesh(vine(o.clone().multiplyScalar(400 - R).setY(p.y - 30), o.clone().multiplyScalar(88).setY(-42), 3, 7, 2.6), goldMat());
    const hoop = []; { const q = []; for (let j = 0; j <= 48; j++) { const a = j / 48 * TAU, w = 1 + .055 * Math.abs(Math.sin(a * 8)); q.push(p.clone().add(V(Math.cos(a) * R * w, -30 - Math.abs(Math.cos(a * 8)) * 2, Math.sin(a) * R * w))); } hoop.push(tube(q, 2.4, 0, 1, 0, 220)); }
    const bezel = new THREE.Mesh(merge(hoop), goldMat());
    const nx = RING[(i + 1) % 8], n = worlds[nx], a0 = worlds[id].s.dir * Math.PI / 180, a1 = a0 + Math.PI / 4, k0 = R / 400 + .03, k1 = ((n.r || 62) + 26) / 400 + .03, q = []; for (let j = 0; j <= 16; j++) { const t = j / 16, a = a0 + k0 + (a1 - k1 - a0 - k0) * t, y = p.y + (n.pos.y - p.y) * t - 30 - Math.sin(t * Math.PI) * 7; q.push(V(Math.sin(a) * 400, y, -Math.cos(a) * 400)); }
    const arc = new THREE.Mesh(tube(q, 2.4, 0, 1, 0, 60), goldMat()); root.add(spoke, bezel, arc); parts[id] = { spoke, bezel, arc, nx };
  }
  // light that runs between worlds sharing a skill
  const arcs = []; for (let i = 0; i < 3; i++) { const uA = { value: 0 }, uC = { value: C('#fff') }, m = new THREE.Mesh(new THREE.BufferGeometry(), shader({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uA, uC }, vertexShader: `attribute vec3 u;varying float vU;void main(){vU=u.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying float vU;uniform float uA,uTime;uniform vec3 uC;void main(){float p=pow(.5+.5*sin(vU*18.-uTime*4.),6.);gl_FragColor=vec4(uC*(.55+p*2.2),uA*step(vU,uA*1.05));}` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; root.add(m); arcs.push({ m, uA, uC, on: 0 }); }

  let pick = -1;
  const api = {
    parts, get pick() { return pick; }, lit: id => pick < 0 || SKILLS[pick][1].includes(id),
    choose(i, el) {
      pick = pick === i ? -1 : i; const ids = pick < 0 ? [] : SKILLS[pick][1];
      arcs.forEach((a, j) => { const from = worlds[ids[j]], to = worlds[ids[(j + 1) % ids.length]]; a.uA.value = 0; a.on = from && !(ids.length === 2 && j) ? 1 : 0; a.m.visible = !!a.on; if (!a.on) return; const p = from.pos.clone().add(V(0, 30, 0)), q = to.pos.clone().add(V(0, 30, 0)), mid = p.clone().lerp(q, .5).add(V(0, 110, 0)); a.m.geometry.dispose(); a.m.geometry = tube([p, p.clone().lerp(mid, .5).add(V(0, 28, 0)), mid, q.clone().lerp(mid, .5).add(V(0, 28, 0)), q], 1.7, 0, 1, 0, 60); a.uC.value.set('#ffd38a'); });
      if (pick >= 0) ids.forEach((id, j) => audio.note(4 + pick + j * 2, .28)); if (el) api.tools(el);
    },
    tools(el) {
      el.innerHTML = SKILLS.map((s, i) => `<button data-i="${i}" aria-pressed="${i === pick}">${s[0]}</button>`).join('') + `<span class="say">${pick < 0 ? 'Pick a skill to see where I used it, or pick a project to go there.' : SKILLS[pick][2]}</span>`;
      el.querySelectorAll('button').forEach(b => b.onclick = () => { api.choose(+b.dataset.i, el); el.querySelector(`[data-i="${b.dataset.i}"]`).focus(); });
    },
    clear() { pick = -1; arcs.forEach(a => { a.on = 0; a.m.visible = false; }); },
    update(t, dt) {
      const cp = ctx.camera.position;
      for (const id in parts) { const p = parts[id], got = S.found.has(id) && !(S.mode === 'dock' && S.at === id && S.t - S.dockT < 1.2), both = got && S.found.has(p.nx); for (const [m, v, k] of [[p.spoke, got, .42], [p.bezel, got, .8], [p.arc, both, .7]]) { const u = m.material.uniforms.uG; if (v && u.value < 1.3) u.value = S.snap ? 1.3 : Math.min(1.3, u.value + dt * k); if (!v) u.value = 0; m.visible = S.mode === 'map' || v || cp.distanceTo(worlds[id].pos) < 520; } if (S.mode === 'dock' && S.at === id) p.arc.visible = p.spoke.visible = got; }
      for (const a of arcs) if (a.on) a.uA.value = Math.min(1, a.uA.value + dt * 1.3);
    }
  };
  return api;
}

// Marigold gates on the way between neighbours. Fly through one and it throws you forward.
export function createGates(ctx) {
  const { scene, S, worlds, audio, ui, f, bird } = ctx, r = rng(77), parts = [], R = 17;
  const bead = (x, y, z, s, c) => { const g = new THREE.IcosahedronGeometry(s, 0); g.rotateX(r() * 3); g.rotateY(r() * 3); g.translate(x, y, z); parts.push(tinted(g, c)); };
  const N = 40, col = ['#ff9d1c', '#ffc22e', '#f4661c', '#ffd75e']; for (let i = 0; i < N; i++) { const a = i / N * TAU; for (const k of [-1, 1]) bead(Math.cos(a) * (R + k * .5), Math.sin(a) * (R + k * .5), k * .9, 1.7 + r() * .35, col[(i + (k > 0 ? 1 : 0)) % 4]); }
  for (let i = -4; i <= 4; i++) { const x = i * 3.5, y = Math.sqrt(R * R - x * x), n = 3 + (Math.abs(i) % 2) * 2; for (let j = 0; j < n; j++) bead(x, y - 2.2 - j * 1.5, 0, .72, j % 2 ? '#fff3d6' : '#d3123c'); const l = new THREE.ConeGeometry(.9, 3.4, 4).scale(1, 1, .25).rotateX(Math.PI).translate(x, y - 2.8 - n * 1.5, 0); parts.push(tinted(l, '#4f9a4c')); }
  const geo = merge(parts), mat = paper('#fff', { vc: 1, scale: .3, emissive: '#5a1c00', ei: .5 });
  const gates = RINGPAIRS(worlds).map(([a, b, ang]) => { const m = mesh(geo, mat); m.position.set(Math.sin(ang) * 400, (worlds[a].pos.y + worlds[b].pos.y) / 2, -Math.cos(ang) * 400); m.rotation.y = -ang + Math.PI / 2; m.castShadow = false; scene.add(m); return { m, a, b, prev: 0, kick: 0 }; });
  // petals thrown by a gate
  const PN = 220, pg = new THREE.BufferGeometry(), pr = new Float32Array(PN * 4); for (let i = 0; i < PN * 4; i++) pr[i] = r(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PN * 3), 3)); pg.setAttribute('k', new THREE.BufferAttribute(pr, 4)); const uT = { value: 9 }, uO = { value: V() }, uDir = { value: V() };
  const puff = new THREE.Points(pg, shader({ transparent: true, depthWrite: false, uniforms: { uT, uO, uDir }, vertexShader: `attribute vec4 k;uniform float uT,uTime,uPix;uniform vec3 uO,uDir;varying float vK,vA,vR;void main(){float t=uT*(.6+k.w*.6);float a=k.x*6.283;vec3 s=normalize(cross(uDir,vec3(0.,1.,0.)));vec3 p=uO+(s*cos(a)+vec3(0.,1.,0.)*sin(a))*(4.+12.*k.y+t*9.*k.z)+uDir*(1.-exp(-t*1.6))*70.*k.w;p.y-=t*t*2.2;vK=k.y;vA=smoothstep(4.,2.4,uT);vR=k.z*6.+uTime*4.*(k.x-.5);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(90.,uPix*(.9+k.z)/-m.z);}`, fragmentShader: `varying float vK,vA,vR;void main(){vec2 q=gl_PointCoord-.5;float c=cos(vR),s=sin(vR);q=mat2(c,-s,s,c)*q;if(length(q*vec2(1.8,1.))>.42)discard;gl_FragColor=vec4(mix(vec3(1.,.5,.06),vec3(1.,.8,.2),vK)*(.8+q.y),vA);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` })); puff.frustumCulled = false; puff.visible = false; scene.add(puff);
  const lp = V(), seen = new Set(); let lap0 = 0, best = 0;
  return {
    gates, between: (a, b) => gates.find(g => (g.a === a && g.b === b) || (g.a === b && g.b === a)), puff(o, d) { uO.value.copy(o); uDir.value.copy(d); uT.value = 0; puff.visible = true; },
    update(t, dt) {
      uT.value += dt; if (uT.value > 4) puff.visible = false; const b = bird.root.position;
      for (const g of gates) {
        g.kick = damp(g.kick, 0, 3, dt); g.m.scale.setScalar(1 + g.kick * .25); g.m.rotation.z = Math.sin(t * .4 + g.m.position.x) * .1; g.m.visible = ctx.camera.position.distanceTo(g.m.position) < 700;
        lp.copy(b).sub(g.m.position).applyAxisAngle(V(0, 1, 0), -g.m.rotation.y); const was = g.prev; g.prev = lp.z;
        if (S.mode === 'fly' && was * lp.z < 0 && Math.abs(was - lp.z) < 30 && Math.hypot(lp.x, lp.y) < R) {
          g.kick = 1; const d = V(0, 0, -1).applyQuaternion(bird.root.quaternion); this.puff(b, d); audio.chime(4); audio.hit(90, .3); if (!S.auto) f.speed = Math.max(f.speed, 165); if (!seen.size) lap0 = t; seen.add(g);
          if (seen.size === 8) { const s = t - lap0; best = best ? Math.min(best, s) : s; ui.note('All eight gates', `Once round the setting in ${s.toFixed(1)} seconds.${best < s ? ` Your best is ${best.toFixed(1)}.` : ''} The clock starts again at your next gate.`, ''); seen.clear(); }
          else if (seen.size === 1 && !S.auto) ui.say('A marigold gate. There are eight, and somebody is timing you.', 5000);
        }
      }
    }
  };
}
const RINGPAIRS = () => RING.map((a, i) => [a, RING[(i + 1) % 8], (i * 45 + 22.5) * Math.PI / 180]);
