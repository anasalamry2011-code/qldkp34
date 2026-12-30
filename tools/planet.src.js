/* The 3D planet (Three.js). Built into ../planet.js with:
   npm i three@0.188.0 esbuild && npx esbuild tools/planet.src.js --bundle --minify --target=es2019 --outfile=planet.js
   One renderer is shared by every page: mount() moves the canvas, unmount() pauses it. */
import * as T from 'three';
import { master, score } from './intro-sound.js';
const D = Math.PI / 180, BI = window.BIOMES;
const vec = (la, lo) => new T.Vector3(Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D), Math.cos(la * D) * Math.cos(lo * D));
/* patches of land: biome, lat, lon, radius in degrees */
const SEED = [['taiga', 54, -4, 19], ['temperate', 37, -18, 14], ['shrub', 36, 16, 13], ['desert', 17, 6, 17], ['savanna', -5, -6, 14], ['rain', -16, 20, 14], ['reef', -12, 62, 11],
  ['taiga', 56, 125, 18], ['grass', 38, 122, 16], ['desert', 24, 148, 12], ['season', 12, 132, 15], ['rain', -9, 146, 11], ['savanna', -27, 138, 13],
  ['taiga', 56, -108, 16], ['temperate', 41, -98, 14], ['grass', 26, -112, 12], ['rain', 2, -100, 13], ['savanna', -18, -104, 12], ['reef', 14, -72, 7]].map(s => ({ b: s[0], v: vec(s[1], s[2]), r: s[3] * D }));
const noise = v => Math.sin(v.x * 7.1 + 1.3) * Math.sin(v.y * 6.3 + 4.1) * Math.sin(v.z * 7.7 + 2.2) + .5 * Math.sin(v.x * 15 + v.y * 11) * Math.sin(v.z * 17 - v.y * 9);
function at(v) {
  const la = Math.asin(T.MathUtils.clamp(v.y, -1, 1)) / D, n = noise(v);
  if (la > 80 + n * 4) return 'ice';
  if (la > 65 + n * 5) return 'tundra';
  if (la < -60 + n * 5) return 'polar';
  let best = 'ocean', bd = 1;
  for (const s of SEED) { const d = v.angleTo(s.v) / s.r + n * .16; if (d < bd) { bd = d; best = s.b; } }
  return best;
}
const COL = { ocean: ['#1b78c8', '#2286d6'], reef: ['#35c9c4', '#4fdccb'], ice: ['#ffffff', '#e9f5fb'], polar: ['#ffffff', '#dff0f8'], tundra: ['#a9b99a', '#c9d3bf'], taiga: ['#3d8a5b', '#357c50'], temperate: ['#7fae48', '#94b84c'], shrub: ['#a7ab56', '#b9b566'], grass: ['#9ad34e', '#aedb5c'], desert: ['#f0c46a', '#e8b455'], savanna: ['#dcb84a', '#cfae3f'], season: ['#79a945', '#88b24a'], rain: ['#239a52', '#2ba85b'] };
const H = { ocean: 0, reef: .004, ice: .05, polar: .05, tundra: .028, taiga: .034, temperate: .032, shrub: .03, grass: .026, desert: .026, savanna: .026, season: .032, rain: .034 };
/* life spreading over a bare planet (used by the opening): GROW.g is how far it has reached from GROW.d, in radians; 9 = everywhere */
const GROW = { g: { value: 9 }, d: { value: new T.Vector3(0, 0, 1) } };
function growing(m, land) {
  m.onBeforeCompile = s => {
    s.uniforms.uG = GROW.g; s.uniforms.uD = GROW.d; const V = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uG;uniform vec3 uD;varying float vA;');
    if (land) {
      s.vertexShader = V.replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=acos(clamp(dot(normalize(position),uD),-1.,1.));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uG;varying float vA;').replace('#include <color_fragment>', '#include <color_fragment>\nif(uG<8.){float g=smoothstep(0.,.4,uG-vA);float l=dot(diffuseColor.rgb,vec3(.3,.5,.2));diffuseColor.rgb=mix(vec3(.2,.21,.27)*(.55+l),diffuseColor.rgb,g)+vec3(.55,1.,.45)*g*(1.-g)*2.2;}');
    } else s.vertexShader = V.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nif(uG<8.){float g=smoothstep(.05,.6,uG-acos(clamp(dot(normalize(instanceMatrix[3].xyz),uD),-1.,1.)));transformed*=g*(1.+.5*sin(g*3.1416));}\n#endif');
  };
  m.customProgramCacheKey = () => 'grow' + (land ? 1 : 0); return m;
}
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function globe() {
  const g = new T.IcosahedronGeometry(1, 30), p = g.attributes.position, c = new Float32Array(p.count * 3), v = new T.Vector3(), m = new T.Vector3(), k = new T.Color();
  for (let i = 0; i < p.count; i += 3) {
    m.set(0, 0, 0);
    for (let j = 0; j < 3; j++) m.add(v.fromBufferAttribute(p, i + j));
    const b = at(m.normalize()), q = COL[b]; k.set(q[0]).lerp(new T.Color(q[1]), R()); for (let j = 0; j < 3; j++) k.toArray(c, (i + j) * 3);
  }
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const h = H[at(v)]; v.multiplyScalar(1 + (h ? h + noise(v) * .007 : 0)); p.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals();
  return new T.Mesh(g, growing(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 1));
}
/* joins coloured parts [geometry, colour, x, y, z, sx, sy, sz, rz] into one geometry standing on y = 0 */
function join(parts) {
  const P = [], N = [], C = [], k = new T.Color(), o = new T.Object3D();
  for (const [g0, col, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rz = 0] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, 0, rz); o.updateMatrix(); g.applyMatrix4(o.matrix); g.computeVertexNormals();
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); k.set(col); for (let i = 0; i < g.attributes.position.count; i++) C.push(k.r, k.g, k.b);
  }
  const g = new T.BufferGeometry(); [['position', P], ['normal', N], ['color', C]].forEach(a => g.setAttribute(a[0], new T.Float32BufferAttribute(a[1], 3))); return g;
}
const cone = new T.ConeGeometry(1, 1, 6), cyl = new T.CylinderGeometry(1, 1, 1, 6), ball = new T.IcosahedronGeometry(1, 0), W = '#7a4b2a';
const trunk = (h, c = W) => [cyl, c, 0, h / 2, 0, .1, h, .1];
const KIT = {
  pine: [trunk(.5), [cone, '#1d6b46', 0, .75, 0, .5, .8], [cone, '#268056', 0, 1.2, 0, .36, .7]],
  snowpine: [trunk(.5), [cone, '#1d6b46', 0, .75, 0, .5, .8], [cone, '#f4fbff', 0, 1.2, 0, .36, .7]],
  tree: [trunk(.6), [ball, '#5fa83a', 0, 1, 0, .5], [ball, '#6fb945', .25, .8, .1, .32]],
  autumn: [trunk(.6), [ball, '#e8782a', 0, 1, 0, .5], [ball, '#f4a235', .25, .8, .1, .32]],
  acacia: [trunk(.95, '#8a5a34'), [ball, '#7e9a34', 0, 1.02, 0, .72, .17, .72], [ball, '#93ad3f', .15, 1.16, 0, .42, .13, .42]],
  jungle: [trunk(1.1), [ball, '#0f7d40', 0, 1.25, 0, .55, .42, .55], [ball, '#1b9a50', .28, 1, .1, .36], [ball, '#149047', -.25, .95, -.1, .34]],
  dry: [trunk(.8), [ball, '#b9a53b', 0, 1.05, 0, .48], [ball, '#7ba63c', .24, .85, .1, .34]],
  cactus: [[cyl, '#3f8f4f', 0, .5, 0, .15, 1, .15], [cyl, '#3f8f4f', .26, .5, 0, .1, .12, .1, 1.57], [cyl, '#3f8f4f', .32, .7, 0, .09, .4, .09], [cyl, '#3f8f4f', -.26, .62, 0, .09, .4, .09], [cyl, '#3f8f4f', -.2, .45, 0, .09, .12, .09, 1.57]],
  bush: [[ball, '#6f8a35', 0, .2, 0, .36, .28, .36], [ball, '#87a044', .25, .16, .1, .22]],
  tuft: [[cone, '#7cc043', 0, .22, 0, .07, .5], [cone, '#93d153', .12, .17, .05, .06, .38, .06, -.3], [cone, '#6fb339', -.12, .17, 0, .06, .38, .06, .3]],
  straw: [[cone, '#c79d2e', 0, .22, 0, .07, .5], [cone, '#e0ba4a', .12, .17, .05, .06, .38, .06, -.3]],
  peak: [[cone, '#7d8a86', 0, .75, 0, .85, 1.6], [cone, '#ffffff', 0, 1.29, 0, .31, .56]],
  rock: [[ball, '#a08a68', 0, .1, 0, .28, .2, .24]],
  berg: [[ball, '#eaf8ff', 0, .2, 0, .5, .5, .4], [ball, '#cfeaf7', .35, .1, .1, .26, .3, .26]],
  coral: [[cyl, '#ff5f87', 0, .3, 0, .09, .6, .09], [cyl, '#ff7d9c', .18, .4, 0, .07, .42, .07, -.6], [cyl, '#ff7d9c', -.18, .36, 0, .07, .4, .07, .6], [ball, '#ffb14a', .4, .14, .1, .2], [ball, '#b06cf0', -.36, .12, -.1, .17]]
};
const PLANT = { taiga: [['pine', .8, 1], ['snowpine', .13, 1], ['peak', .05, 1.5]], tundra: [['bush', .16, .55], ['rock', .1, .8], ['berg', .06, .7]], temperate: [['autumn', .45, .95], ['tree', .35, .95]], shrub: [['bush', .75, .9], ['tree', .08, .7]], grass: [['tuft', .9, 1]], desert: [['cactus', .16, .8], ['rock', .1, 1], ['peak', 0, 1]], savanna: [['acacia', .2, 1.15], ['straw', .55, 1]], season: [['dry', .55, .95], ['jungle', .3, .8]], rain: [['jungle', 1, 1.05]], reef: [['coral', .8, .8]], ocean: [], polar: [['berg', .22, 1.1]], ice: [['berg', .15, 1]] };
function plants() {
  const L = {}, up = new T.Vector3(0, 1, 0), o = new T.Object3D(), q = new T.Quaternion(), n = 2600, grp = new T.Group();
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996323, v = new T.Vector3(Math.cos(a) * r + (R() - .5) * .03, y + (R() - .5) * .03, Math.sin(a) * r + (R() - .5) * .03).normalize();
    const b = at(v); let x = R();
    if (BI.some(z => z.id === b && vec(...z.at).angleTo(v) < .05)) continue;
    for (const [t, p, s] of PLANT[b]) { if (x < p) { (L[t] = L[t] || []).push([v, s * (.8 + R() * .45), b]); break; } x -= p; }
  }
  const mat = growing(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  for (const t in L) {
    const m = new T.InstancedMesh(join(KIT[t]), mat, L[t].length);
    L[t].forEach(([v, s, b], i) => { o.position.copy(v).multiplyScalar(1 + H[b] - .004); o.quaternion.setFromUnitVectors(up, v).multiply(q.setFromAxisAngle(up, R() * 6.28)); o.scale.setScalar(s * .058); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    grp.add(m);
  }
  return grp;
}
function clouds() {
  const g = join([[ball, '#fff', 0, 0, 0, .5, .3, .4], [ball, '#fff', .45, -.04, .05, .36, .22, .3], [ball, '#fff', -.45, -.05, 0, .34, .2, .28], [ball, '#fff', .1, .16, 0, .32, .24, .3]]), grp = new T.Group(), mat = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .9, flatShading: true });
  const up = new T.Vector3(0, 1, 0);
  for (let i = 0; i < 13; i++) { const m = new T.Mesh(g, mat), v = vec(-48 + R() * 96, i * 28 + R() * 14); m.position.copy(v).multiplyScalar(1.2 + R() * .05); m.quaternion.setFromUnitVectors(up, v); m.rotateY(R() * 6); m.scale.setScalar(.1 + R() * .07); grp.add(m); }
  return grp;
}
function animal(b) {
  const e = document.createElement('canvas'), c = document.createElement('canvas'); e.width = e.height = c.width = c.height = 160; const f = c.getContext('2d'), g = e.getContext('2d'); g.font = '112px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.e, 80, 86);
  /* white sticker outline keeps the animal readable on any ground */
  const m = document.createElement('canvas'); m.width = m.height = 160; const h = m.getContext('2d'); h.drawImage(e, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#fff'; h.fillRect(0, 0, 160, 160);
  for (let a = 0; a < 6.28; a += .4) f.drawImage(m, Math.cos(a) * 6, Math.sin(a) * 6); f.drawImage(e, 0, 0);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, alphaTest: .3 })); s.center.set(.5, 0); s.scale.setScalar(.17); s.position.copy(vec(...b.at)).multiplyScalar(1 + H[b.id] + .075); return s;
}
const glow = () => new T.Mesh(new T.SphereGeometry(1.2, 48, 32), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { a: { value: .75 } },
  vertexShader: 'varying vec3 n;varying vec3 e;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader: 'uniform float a;varying vec3 n;varying vec3 e;void main(){float f=pow(clamp(-dot(n,e)*1.75,0.,1.),2.6);gl_FragColor=vec4(.36,.78,1.,1.)*f*a;}' }));

let X = null;
function make() {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60), hold = new T.Group(), ball3 = new T.Group(), cl = clouds();
  const land = globe(), an = BI.map(animal); ball3.rotation.order = 'XYZ'; ball3.add(land, plants(), cl, ...an); hold.add(glow(), ball3); scene.add(hold);
  scene.add(new T.HemisphereLight('#dff3ff', '#4a6a80', 1.9)); const sun = new T.DirectionalLight('#fff3d6', 2.5); sun.position.set(-3, 3.2, 5); scene.add(sun);
  const sp = []; for (let i = 0; i < 420; i++) { const v = new T.Vector3(R() - .5, R() - .5, -R() * .5 - .1).normalize().multiplyScalar(24); sp.push(v.x, v.y, v.z); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); scene.add(new T.Points(sg, new T.PointsMaterial({ color: '#fff', size: 1.7, sizeAttenuation: false, transparent: true, opacity: .75 })));
  r.domElement.className = 'p3c'; r.domElement.setAttribute('aria-hidden', 'true');
  return { r, scene, cam, hold, ball: ball3, cl, land, an, yaw: .2, pitch: .3, dist: 5, x: 0, y: 0, vy: 0 };
}
let stop = null;
/* opts: hero, still, pins, layout(w, h) -> {x, y, d}, onPick(id), onFrame(list of screen positions) */
function mount(el, o = {}) {
  unmount(); try { X = X || make(); } catch (e) { return null; }
  const c = X.r.domElement, ac = new AbortController(), S = { signal: ac.signal }; el.prepend(c);
  let w = 1, h = 1, raf = 0, last = 0, seen = true, goal = null, drag = null, idle = 0, slow = 0, frames = 0, still = !!o.still, first = true, dpr = Math.min(devicePixelRatio || 1, 2); X.vy = 0; if (!o.hero) { X.yaw = .05; X.pitch = .35; }
  let L = { x: 0, y: 0, d: 5 };
  const size = () => { w = el.clientWidth || 1; h = el.clientHeight || 1; X.r.setPixelRatio(dpr); X.r.setSize(w, h, false); X.cam.aspect = w / h; X.cam.updateProjectionMatrix(); L = o.layout ? o.layout(w, h) : L; kick(); };
  const P = new T.Vector3(), project = () => o.onFrame && o.onFrame(BI.map(b => { P.copy(vec(...b.at)).multiplyScalar(1.05); X.ball.localToWorld(P); const f = P.clone().sub(X.hold.position).normalize().dot(X.cam.position.clone().sub(P).normalize()); P.project(X.cam); return { id: b.id, x: (P.x + 1) / 2 * w, y: (1 - P.y) / 2 * h, on: f > .22 }; }));
  const frame = t => {
    raf = 0; const dt = Math.min(.05, (t - last) / 1000 || .016); if (last && !still && t - last < 400) { frames++; slow += t - last; if (frames === 30) { if (slow / 30 > 48) { if (dpr > 1) { dpr = 1; size(); } else still = true; } frames = slow = 0; } } last = t;
    const k = still || first ? 1 : 1 - Math.exp(-dt * 5), z = goal ? o.zoom(w, h) : L; first = false;
    if (goal) { X.yaw += (goal.yaw - X.yaw) * k; X.pitch += (goal.pitch - X.pitch) * k; }
    else if (!drag) { X.yaw += X.vy * dt; X.vy *= Math.exp(-dt * 2.5); if (!still && t > idle) X.yaw += dt * .13; if (o.hero) X.pitch += (.3 - X.pitch) * k; }
    X.dist += (z.d - X.dist) * k; X.x += (z.x - X.x) * k; X.y += (z.y - X.y) * k;
    X.ball.rotation.set(X.pitch, X.yaw, 0); X.hold.position.set(X.x, X.y, 0); X.cam.position.set(0, 0, X.dist); if (!still) X.cl.rotation.y += dt * .025;
    const near = goal ? goal.id : ''; X.an.forEach((s, i) => { const q = BI[i].id === near ? .23 : .17, b = still ? 0 : Math.abs(Math.sin(t / 420 + i)) * .012; s.scale.setScalar(s.scale.x + (q - s.scale.x) * k); s.center.y = -b * 3; });
    X.scene.updateMatrixWorld(); X.r.render(X.scene, X.cam); project(); if (!still) kick();
  };
  const kick = () => { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(frame); };
  const ray = new T.Raycaster(), hit = e => { const b = c.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), X.cam); const i = ray.intersectObject(X.land)[0]; if (!i) return null; const v = X.ball.worldToLocal(i.point.clone()).normalize(), n = BI.find(z => vec(...z.at).angleTo(v) < .1), a = n ? n.id : at(v); return a === 'ice' ? 'tundra' : a; };
  c.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }; try { c.setPointerCapture(e.pointerId); } catch (_) {} }, S);
  c.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, s = 3.2 / Math.min(w, h * 1.4); if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 7) { drag.m = 1; if (goal) { goal = null; o.onFree && o.onFree(); } } if (drag.m) { X.yaw += dx * s; X.vy = dx * s * 30; if (!o.hero) X.pitch = T.MathUtils.clamp(X.pitch + dy * s, -1.35, 1.35); } drag.x = e.clientX; drag.y = e.clientY; kick(); }, S);
  const up = e => { if (!drag) return; const d = drag; drag = null; idle = performance.now() + 2500; if (still) X.vy = 0; if (!d.m && e.type === 'pointerup' && performance.now() - d.t < 600 && o.onPick) { const id = hit(e); if (id || o.hero) o.onPick(id); } kick(); };
  c.addEventListener('pointerup', up, S); c.addEventListener('pointercancel', up, S);
  c.style.touchAction = o.hero ? 'pan-y' : 'none'; document.addEventListener('visibilitychange', () => { last = 0; kick(); }, S);
  const io = new IntersectionObserver(a => { seen = a[a.length - 1].isIntersecting; last = 0; kick(); }), ro = new ResizeObserver(size); io.observe(el); ro.observe(el); size();
  stop = () => { cancelAnimationFrame(raf); raf = 1; ac.abort(); io.disconnect(); ro.disconnect(); c.remove(); };
  return { focus(id) { const b = BI.find(z => z.id === id); const y = -b.at[1] * D; goal = { id, pitch: b.at[0] * D * .92, yaw: y + Math.round((X.yaw - y) / (2 * Math.PI)) * 2 * Math.PI }; last = 0; kick(); }, free() { goal = null; idle = performance.now() + 1500; kick(); } };
}
function unmount() { if (stop) { stop(); stop = null; } }
/* The opening: fly through space to a bare planet, life spreads over it, leaves burst out, then dive into the site.
   el gets the classes on (first picture ready), name (show the title) and out (fade away), quiet (sound off or not allowed yet).
   Browsers allow sound only after a touch, so it starts by itself where allowed and otherwise waits for tap(). opts: ctx, sound, onSound(on) */
function intro(el, done, opts = {}) {
  let ac = null, sc = null, mg = null, want = opts.sound !== false; const played = new Set();
  const live = () => !!ac && ac.state === 'running' && want, show = () => el.classList.toggle('quiet', !live());
  const wake = () => { try { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; ac = opts.ctx || new A(); ac.onstatechange = show; mg = master(ac); sc = score(ac, mg); } const p = ac.resume(); if (p) p.then(show, () => {}); } catch (e) { ac = null; } show(); };
  const hear = t => { if (live()) for (const e of sc.events) if (t >= e.t && !played.has(e)) { played.add(e); const l = t - e.t; if (e.long || l < .2) e.play(ac.currentTime + .01, l); } };
  const level = v => mg && mg.gain.setTargetAtTime(v, ac.currentTime, .05);
  const sound = on => { want = on; if (on) { wake(); level(.8); } else { level(0); show(); } opts.onSound && opts.onSound(on); };
  const vis = () => { if (ac && !dead) document.hidden ? ac.suspend() : want && ac.resume(); };
  unmount(); X = X || make();
  const c = X.r.domElement, cl01 = T.MathUtils.clamp, ease = (t, a, b) => { const k = cl01((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, out = (t, a, b) => 1 - Math.pow(1 - cl01((t - a) / (b - a), 0, 1), 4);
  let raf = 0, t0 = 0, dead = false, leave = 0, d = 5, y = 0, prev = 0, clock = 0; const extra = new T.Group(); X.scene.add(extra); el.prepend(c);
  const size = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1, a = w / h; X.r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); X.r.setSize(w, h, false); X.cam.aspect = a; X.cam.updateProjectionMatrix(); d = 2.4 / (.573 * Math.min(.52, a * .8)); y = d * .573 * (a > .9 ? .16 : .09); };
  /* streaks of light rushing past */
  const N = 420, sp = new Float32Array(N * 6), st = [], sg = new T.BufferGeometry(); for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, r = 1.6 + Math.random() * 7; st.push([Math.cos(a) * r, Math.sin(a) * r, Math.random() * 60]); }
  sg.setAttribute('position', new T.BufferAttribute(sp, 3)); const sm = new T.LineBasicMaterial({ color: '#bfe6ff', transparent: true, blending: T.AdditiveBlending, depthWrite: false }), lines = new T.LineSegments(sg, sm); lines.frustumCulled = false; extra.add(lines);
  /* leaves thrown out as the planet comes alive */
  const LN = 110, shape = new T.Shape(); shape.moveTo(0, -1); shape.quadraticCurveTo(.75, -.1, 0, 1); shape.quadraticCurveTo(-.75, -.1, 0, -1);
  const lg = new T.ShapeGeometry(shape, 4), lm = new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true }), leaves = new T.InstancedMesh(lg, lm, LN), o = new T.Object3D(), lf = []; leaves.frustumCulled = false; leaves.visible = false; extra.add(leaves);
  const LC = ['#35cf90', '#7ccf4a', '#ffc531', '#1fa35b', '#c8ec7a']; for (let i = 0; i < LN; i++) { lf.push({ v: new T.Vector3(Math.random() - .5, Math.random() - .5, Math.random() * .7).normalize(), s: .6 + Math.random(), r: Math.random() * 6, w: .025 + Math.random() * .035 }); leaves.setColorAt(i, new T.Color(LC[i % 5])); }
  const glowM = X.hold.children[0].material.uniforms.a, up = new T.Vector3(0, 0, 1), q = new T.Quaternion(), YAW = .2, PITCH = .3;
  X.ball.rotation.set(PITCH, YAW - .75, 0); GROW.d.value.copy(up).applyQuaternion(q.setFromEuler(X.ball.rotation).invert());
  const draw = t => {
    const fly = out(t, 0, 2.3), dive = leave ? ease(t, leave, leave + .75) : 0, D3 = (d + (52 - d) * (1 - fly)) * (1 - dive * .55), g = -.1 + 3.7 * ease(t, 1.5, 3.7);
    X.yaw = YAW - 3.2 * (1 - out(t, 0, 4.6)); X.pitch = PITCH; X.ball.rotation.set(PITCH, X.yaw, 0); X.hold.position.set(0, y * (1 - dive), 0); X.cam.position.set(0, 0, D3); X.cl.rotation.y = t * .06;
    GROW.g.value = g; glowM.value = .2 + .55 * ease(t, 1.6, 3.2); X.cl.children.forEach((m, i) => { m.visible = t > 2 + i * .07; });
    X.an.forEach((s, i) => { const a = Math.acos(cl01(vec(...BI[i].at).dot(GROW.d.value), -1, 1)), k = cl01((g - a - .25) / .5, 0, 1), b = k ? 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2) : 0; s.scale.setScalar(.17 * b + 1e-4); s.center.y = 0; });
    const v = 1 - ease(t, .7, 2.1); lines.visible = v > .01; if (lines.visible) { sm.opacity = .85 * v; for (let i = 0; i < N; i++) { const s = st[i], z = D3 - 60 + ((s[2] + t * 42) % 60), j = i * 6; sp[j] = sp[j + 3] = s[0]; sp[j + 1] = sp[j + 4] = s[1]; sp[j + 2] = z; sp[j + 5] = z - 3.2 * v; } sg.attributes.position.needsUpdate = true; }
    const l = t - 2.35; leaves.visible = l > 0 && l < 4; if (leaves.visible) { lm.opacity = Math.min(1, l * 4) * (1 - ease(l, 1.7, 3.2)); lf.forEach((f, i) => { const r = 1.02 + 2.6 * f.s * (1 - Math.exp(-l * 1.1)), a = l * .55 * f.s, x = f.v.x * Math.cos(a) - f.v.y * Math.sin(a), yy = f.v.x * Math.sin(a) + f.v.y * Math.cos(a); o.position.set(x * r, yy * r + X.hold.position.y - l * l * .05, f.v.z * r * .8); o.rotation.set(f.r + l * 3 * f.s, f.r * 2 + l * 2.2, f.r); o.scale.setScalar(f.w * d / 6); o.updateMatrix(); leaves.setMatrixAt(i, o.matrix); }); leaves.instanceMatrix.needsUpdate = true; }
    X.r.render(X.scene, X.cam);
  };
  const finish = () => { if (dead) return; dead = true; document.removeEventListener('visibilitychange', vis); if (ac) { const a = ac; mg.gain.setTargetAtTime(0, a.currentTime, live() ? .3 : .01); setTimeout(() => a.close(), 1500); } cancelAnimationFrame(raf); removeEventListener('resize', size); X.scene.remove(extra); [sg, sm, lg, lm].forEach(m => m.dispose()); leaves.dispose(); GROW.g.value = 9; glowM.value = .75; X.cl.children.forEach(m => { m.visible = true; }); X.yaw = YAW; X.dist = 5; c.remove(); done(); };
  const quit = () => { if (!leave) { leave = Math.max(clock, .01); if (live()) { sc.dive(ac.currentTime + .01); mg.gain.setTargetAtTime(.45, ac.currentTime + .4, .3); } el.classList.add('out'); setTimeout(finish, 800); } };
  /* time follows the pictures actually shown, so a stutter while the phone warms up never skips the story */
  const frame = n => { if (dead) return; raf = requestAnimationFrame(frame); clock += Math.min(.06, (n - (prev || n)) / 1000); prev = n; if (clock > 3) el.classList.add('name'); if (clock > 5.1) quit(); if (!leave) hear(clock); draw(clock); };
  addEventListener('resize', size); size(); draw(0); el.classList.add('on'); document.addEventListener('visibilitychange', vis); want ? wake() : show(); raf = requestAnimationFrame(frame);
  /* tap: the first touch anywhere turns the sound on if the browser was holding it back; the next one skips */
  return { skip: quit, sound: () => sound(!live()), tap: () => { if (want && !live() && !leave) sound(true); else quit(); } };
}
window.PLANET = { mount, unmount, intro };
