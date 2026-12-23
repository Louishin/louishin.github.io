// Renderer, bloom, final grade, adaptive quality.
import * as THREE from '../vendor/three.module.js';
import { EffectComposer } from '../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from '../vendor/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from '../vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/jsm/postprocessing/OutputPass.js';
import { G, C, NOISE } from './kit.js';

const Grade = {
  uniforms: { tDiffuse: { value: null }, uTime: G.uTime, uSpeed: { value: 0 }, uFlash: { value: 0 }, uFlashCol: { value: C('#ff2b52') }, uIris: { value: 1 }, uIrisCol: { value: C('#12020a') }, uAsp: { value: 1.6 }, uGlass: { value: 0 }, uCalm: { value: 0 } },
  vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 vUv;uniform sampler2D tDiffuse;uniform float uTime,uSpeed,uFlash,uIris,uAsp,uGlass,uCalm;uniform vec3 uFlashCol,uIrisCol;${NOISE}
  void main(){
    vec2 c=vUv-.5;float r=length(c*vec2(uAsp,1.)/max(uAsp,1.)*1.6);vec2 uv=vUv;
    // kaleidoscope: the view folded on itself, as if seen through a cut stone
    if(uGlass>.001){vec2 q=c*vec2(uAsp,1.);float a=atan(q.y,q.x)+uTime*.05;float s=6.2831/8.;a=abs(mod(a,s)-s*.5);vec2 k=vec2(cos(a),sin(a))*length(q)/vec2(uAsp,1.)+.5;k=abs(fract(k*.5)*2.-1.);uv=mix(uv,k,smoothstep(0.,1.,uGlass)*step(length(q),2.));}
    float ab=(.0011+uSpeed*.006)*r*r;
    vec3 col=vec3(texture2D(tDiffuse,uv+c*ab).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-c*ab).b);
    if(uSpeed>.02){vec3 b=vec3(0.);for(int i=1;i<=5;i++){b+=texture2D(tDiffuse,uv-c*r*uSpeed*.028*float(i)).rgb;}col=mix(col,b/5.,uSpeed*smoothstep(.15,.9,r)*.8);}
    col*=1.-smoothstep(.55,1.5,r)*.42;
    float g=h21(gl_FragCoord.xy+fract(uTime)*91.)-.5;col+=g*.028*(1.-uCalm);
    col=mix(col,uFlashCol,uFlash*(.35+.65*smoothstep(1.2,.0,r)));
    // iris in the outline of a cut gem
    vec2 q=c*vec2(uAsp,1.);float a=atan(q.y,q.x),s=6.2831/8.;float d=length(q)*cos(mod(a,s)-s*.5);
    float ir=uIris*1.35;float m=smoothstep(ir,ir-.006,d);col=mix(uIrisCol,col,m);
    col+=vec3(1.,.55,.4)*(smoothstep(.02,.0,abs(d-ir))*step(.002,uIris)*step(uIris,.985));
    gl_FragColor=vec4(col,1.);}`
};

export function createEngine(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const small = Math.min(innerWidth, innerHeight) < 560, touch = matchMedia('(pointer:coarse)').matches;
  let tier = small || touch ? 1 : 2;                       // 0 light, 1 balanced, 2 full
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#3a0716', G.uFogDensity.value);
  const camera = new THREE.PerspectiveCamera(55, 1, .3, 2600);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: tier > 1 ? 4 : 0 });
  const composer = new EffectComposer(renderer, rt);
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .55, .7, .82), grade = new ShaderPass(Grade);
  // One runaway pixel would otherwise be smeared over the whole screen.
  const hp = bloom.materialHighPassFilter; hp.fragmentShader = hp.fragmentShader.replace(/(vec4 texel = texture2D\( tDiffuse, vUv \);)/, '$1 if(!(dot(texel.rgb,vec3(1.))<1e4))texel=vec4(0.,0.,0.,1.);texel.rgb=min(texel.rgb,vec3(9.));'); hp.needsUpdate = true;
  // ShaderPass clones uniforms, so tie the shared clock back in
  grade.uniforms.uTime = grade.material.uniforms.uTime = G.uTime;
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(grade);
  let scale = 1;
  const maxDpr = () => [1, 1.35, 1.75][tier];
  function resize() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, maxDpr()) * scale;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h);
    bloom.resolution.set(w * dpr / 2, h * dpr / 2);
    camera.aspect = w / h; camera.updateProjectionMatrix(); grade.uniforms.uAsp.value = w / h; G.uPix.value = h * dpr;
  }
  addEventListener('resize', resize); resize();
  // Governor: watch real frame time, give up pixels first, then extras.
  let acc = 0, n = 0, cool = 3;
  function govern(dt) {
    cool -= dt; acc += dt; n++; if (acc < 1.2) return; const ms = acc / n * 1000; acc = n = 0; if (cool > 0 || document.hidden) return;
    if (ms > 24 && scale > .62) { scale = Math.max(.6, scale - .14); resize(); cool = 2; }
    else if (ms > 30 && tier > 0) { tier--; renderer.shadowMap.autoUpdate = tier > 0; cool = 3; resize(); }
    else if (ms < 13 && scale < 1) { scale = Math.min(1, scale + .08); resize(); cool = 6; }
  }
  return { renderer, scene, camera, composer, bloom, grade: grade.uniforms, resize, govern, get tier() { return tier; }, set tier(v) { tier = v; resize(); }, render() { composer.render(); } };
}
