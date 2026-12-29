import * as THREE from "three";

import {
  createArena
} from "./Kotoba_Arenas/arena.js";


// ======================================================
// §1 BROWSER + CANVAS INITIALIZATION
// ======================================================

const canvas = document.getElementById("Kotoba_bg");

if (!(canvas instanceof HTMLCanvasElement)) {

  throw new Error(
    "Kotoba Gambit: missing canvas#Kotoba_bg. " +
    "Check Kotoba_Layout.astro."
  );

}

console.info("[Kotoba] Canvas found.");


// ======================================================
// §2 RENDERER
// ======================================================

const isMobile =
  window.matchMedia("(max-width:768px)").matches;

const calm =
  window.matchMedia(
    "(prefers-reduced-motion:reduce)"
  ).matches;

const dpr = Math.min(
  window.devicePixelRatio || 1,
  isMobile ? 1.25 : 1.5
);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isMobile,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(dpr);

const scene = new THREE.Scene();

// ======================================================
// INTRO WORLD — OBJECTS THAT DISAPPEAR IN ARENA MODE
// ======================================================

const introObjects = [];

function addIntroObject(object) {
  introObjects.push(object);
  scene.add(object);
  return object;
}

const camera = new THREE.PerspectiveCamera(
  60,
  1,
  0.1,
  2000
);

console.info("[Kotoba] Renderer created.");

const U = { uTime: { value: 0 } };
const sm = (v, f, u = {}, o = {}) => new THREE.ShaderMaterial(Object.assign({ vertexShader: v, fragmentShader: f, uniforms: u }, o));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Shared GLSL: sky gradient + low sun, horizon haze colour
const SKY = `const vec3 HZ=vec3(1.,.89,.9);
vec3 sky(vec3 d){float h=clamp(d.y,0.,1.);
vec3 c=mix(HZ,vec3(.62,.8,.96),smoothstep(0.,.35,h));
c=mix(c,vec3(.3,.55,.9),smoothstep(.3,.95,h));
float s=max(dot(d,normalize(vec3(-.35,.28,-1.))),0.);
return c+vec3(1.,.85,.7)*(pow(s,24.)*.35+pow(s,400.)*1.5);}`;
const VW = `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

// Lighting: directional sun + ambient fill
const ambient = new THREE.HemisphereLight(
  0xffead9,
  0x292438,
  1.4
);

	addIntroObject(ambient);

const keyLight = new THREE.DirectionalLight(
  0xffdfc0,
  2
);

keyLight.position.set(-10, 18, -2);
keyLight.target.position.set(0, 0, -14);

	scene.add(keyLight, keyLight.target);

// §2 STATIONS (same idea as your universe: scroll picks camera pose) ──
const STATIONS = [
  { pos: V(0, 10, 96),   look: V(0, 10, -260) }, // sky, Fuji, torii
  { pos: V(6, 6, 34),    look: V(-2, -1, -6) },  // skimming the pond
  { pos: V(0, 13.5, -13), look: V(0, -2, -14) } // looking down: koi over the board
];
const camPos = STATIONS[0].pos.clone(), camLook = STATIONS[0].look.clone();
const tPos = camPos.clone(), tLook = camLook.clone();
camera.position.copy(camPos);

// §2B BOARD I CAMERA
const ARENA_CAMERA = {
  position: V(0, 9, 7),
  lookAt: V(0, 0.9, -14)
};

// §3 SKY ─────────────────────────────────────────────────
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 16),
  sm(`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     `varying vec3 vD;${SKY}void main(){gl_FragColor=vec4(sky(normalize(vD)),1.);}`, {},
     { side: THREE.BackSide, depthWrite: false, depthTest: false }));
sky.renderOrder = -10; sky.frustumCulled = false; 	addIntroObject(sky);

// §4 MOUNTAINS: Fuji + hazy ranges, layered for depth ───────
const RV = `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const RF = `uniform vec3 uTop;uniform float uH,uSnow;varying vec3 vP;void main(){
float h=clamp(vP.y/uH,0.,1.);vec3 c=mix(vec3(1.,.89,.9),uTop,smoothstep(0.,.8,h));
float l=.66+.035*sin(vP.x*.33)+.025*sin(vP.x*.9+1.);
c=mix(c,vec3(1.,.96,.97),uSnow*smoothstep(l,l+.015,h));gl_FragColor=vec4(c,1.);}`;
function ridge(fn, w, z, top, H, snow) {
  const s = new THREE.Shape(); s.moveTo(-w, -8);
  for (let i = 0; i <= 90; i++) { const x = -w + 2 * w * i / 90; s.lineTo(x, fn(x)); }
  s.lineTo(w, -8);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), sm(RV, RF, { uTop: { value: new THREE.Vector3(...top) }, uH: { value: H }, uSnow: { value: snow } }));
  m.position.z = z; 	addIntroObject(m);
}
ridge(x => 16 + 11 * Math.sin(x * .018) + 7 * Math.sin(x * .06 + 1.3) + 4 * Math.sin(x * .15), 520, -330, [.6, .65, .84], 34, 0);
ridge(x => { const a = Math.abs(x); return a < 14 ? 112 : 112 * Math.pow(Math.max(0, 1 - (a - 14) / 176), 1.7); }, 190, -280, [.27, .33, .62], 112, 1);
ridge(x => 4 + 16 * Math.exp(-(((x + 120) / 45) ** 2)) + 12 * Math.exp(-(((x - 150) / 55) ** 2)), 300, -190, [.16, .3, .36], 28, 0);

// Torii gate standing in the water
const red = new THREE.MeshBasicMaterial({ color: 0xd8402a }), tor = new THREE.Group();
const bar = (w, h, d, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), red); m.position.y = y; tor.add(m); };
[-4, 4].forEach(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.55, .65, 15, 10), red); p.position.set(x, 6.5, 0); tor.add(p); });
bar(15, 1.1, 1.3, 13.3); bar(11, .8, 1, 10.6);
tor.position.set(28, 0, -60); 	addIntroObject(tor);

// §5 CLOUDS: soft sprites drifting slowly ───────────────────
const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
const cx = cv.getContext('2d');
for (let i = 0; i < 9; i++) {
  const px = 40 + i * 22 + Math.random() * 10, py = 72 + Math.random() * 16 - Math.sin(i / 8 * Math.PI) * 22, r = 26 + Math.random() * 22;
  const g = cx.createRadialGradient(px, py, 0, px, py, r);
  g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  cx.fillStyle = g; cx.fillRect(0, 0, 256, 128);
}
const cloudTex = new THREE.CanvasTexture(cv), clouds = [];
cloudTex.colorSpace = THREE.SRGBColorSpace; // npm three is colour-managed
for (let i = 0; i < 14; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: 0xfff3f1, transparent: true, opacity: .55 + Math.random() * .35, depthWrite: false }));
  const k = 90 + Math.random() * 90;
  s.scale.set(k, k * .38, 1);
  s.position.set((Math.random() - .5) * 620, 38 + Math.random() * 80, -130 - Math.random() * 250);
  s.userData.v = .5 + Math.random(); clouds.push(s); 	addIntroObject(s);
}

// §6 POND: chessboard floor, koi, then a see-through water surface ──
const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), sm(VW,
`uniform float uTime;varying vec3 vW;void main(){
vec2 q=vW.xz-vec2(0.,-14.);q+=.1*vec2(sin(q.y*1.7+uTime*1.3),cos(q.x*1.5+uTime*1.1));
vec2 b=q/2.4+4.,f=fract(b);
float inb=step(0.,b.x)*step(b.x,8.)*step(0.,b.y)*step(b.y,8.);
float chk=mod(floor(b.x)+floor(b.y),2.);
vec3 tile=mix(vec3(.06,.1,.14),vec3(.66,.72,.7),chk);
tile*=.7+.3*smoothstep(0.,.04,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
vec3 mud=vec3(.04,.11,.13)+.03*sin(q.x*2.3)*sin(q.y*2.1);
vec3 c=mix(mud,tile,inb);
c+=vec3(.5,.9,.9)*.1*smoothstep(.3,1.,sin(q.x*2.6+uTime*.9)*sin(q.y*2.9-uTime*1.1));
c=mix(c,vec3(.02,.2,.26),.45);gl_FragColor=vec4(c,1.);}`, { uTime: U.uTime }));
floor.rotation.x = -Math.PI / 2; floor.position.set(0, -3.2, -150); 	addIntroObject(floor);

const koiMat = seed => sm(
`uniform float uTime,uSeed;varying vec2 vUv;void main(){vUv=uv;float t=uv.x;
float w=max(sin(3.1416*pow(t,1.5))*.42,(1.-smoothstep(0.,.2,t))*.5);
vec3 p=position;p.y=(uv.y-.5)*w*1.7+sin(t*7.-uTime*6.+uSeed*10.)*.16*(1.-t)*(1.-t);
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
`uniform float uSeed;varying vec2 vUv;void main(){
float n=sin(vUv.x*14.+uSeed*20.)*sin(vUv.y*9.+uSeed*7.)+.6*sin(vUv.x*5.+uSeed*3.);
vec3 c=vec3(1.,.97,.93);
c=mix(c,vec3(1.,.5,.12),smoothstep(.05,.4,n));
c=mix(c,vec3(.88,.1,.08),smoothstep(.75,1.,n));
c=mix(c,vec3(.9,.18,.1),smoothstep(.86,.97,vUv.x)*step(.5,fract(uSeed*7.)));
gl_FragColor=vec4(mix(c,vec3(.03,.22,.28),.3),1.);}`,
  { uTime: U.uTime, uSeed: { value: seed } }, { side: THREE.DoubleSide });
const koi = [];
for (let i = 0; i < (isMobile ? 5 : 8); i++) {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .8, 28, 2), koiMat(Math.random()));
  m.rotation.x = -Math.PI / 2; g.add(m); g.scale.setScalar(.8 + Math.random() * .7); 	addIntroObject(g);
  koi.push({ g, cx: (Math.random() - .5) * 10, cz: -14 + (Math.random() - .5) * 10, rx: 3 + Math.random() * 6, rz: 3 + Math.random() * 5, s: .12 + Math.random() * .1, ph: Math.random() * 6.28, y: -1.2 - Math.random() * 1.4 });
}

const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), sm(VW,
`uniform float uTime;varying vec3 vW;${SKY}void main(){
vec3 v=normalize(vW-cameraPosition);vec2 p=vW.xz;float t=uTime;
vec2 g=vec2(.35*cos(p.x*.7+t*.8)+.4*cos((p.x+p.y)*1.3+t*1.1),.4*cos(p.y*.9-t*.6)+.4*cos((p.x+p.y)*1.3+t*1.1));
vec3 n=normalize(vec3(-g.x*.05,1.,-g.y*.05));
vec3 r=reflect(v,n);r.y=abs(r.y);
float f=pow(1.-clamp(dot(-v,n),0.,1.),3.);
vec3 c=mix(vec3(.03,.24,.3),sky(r),clamp(f*1.3+.1,0.,1.));
float a=clamp(.16+f*.9,0.,1.);
float fg=smoothstep(140.,420.,length(vW.xz-cameraPosition.xz));
c=mix(c,HZ,fg);a=max(a,fg);gl_FragColor=vec4(c,a);}`,
  { uTime: U.uTime }, { transparent: true, depthWrite: false }));
water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -150); water.renderOrder = 1; 	addIntroObject(water);

// §7 SAKURA: GPU-animated petals wrapped around the camera ──── beautifully inspired by https://www.shadertoy.com/view/4sX3zB
const PN = isMobile ? 600 : 1400, SZ = V(60, 36, 60);
const pp = new Float32Array(PN * 3), ps = new Float32Array(PN);
for (let i = 0; i < PN; i++) { pp.set([Math.random() * SZ.x, Math.random() * SZ.y, Math.random() * SZ.z], i * 3); ps[i] = Math.random(); }
const pg = new THREE.BufferGeometry();
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
pg.setAttribute('aSeed', new THREE.BufferAttribute(ps, 1));
const PU = { uTime: U.uTime, uCam: { value: camera.position }, uSize: { value: SZ }, uPx: { value: 1 } };
const petals = new THREE.Points(pg, sm(
`uniform float uTime,uPx;uniform vec3 uCam,uSize;attribute float aSeed;varying float vA,vR,vS;
void main(){vec3 p=position;
p.y-=uTime*(.9+aSeed*.8);p.x+=uTime*.4+sin(uTime*.8+aSeed*40.)*1.2;p.z+=cos(uTime*.7+aSeed*30.)*1.2;
vec3 r=mod(p-uCam,uSize)-.5*uSize;vec3 u=r/uSize+.5;
vec3 w=uCam+r;w.y=max(w.y,.06);
vec4 mv=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mv;
gl_PointSize=clamp(.3*uPx/-mv.z,1.,60.);
vA=smoothstep(0.,.12,u.y)*(1.-smoothstep(.88,1.,u.y))*(1.-smoothstep(.38,.5,max(abs(r.x)/uSize.x,abs(r.z)/uSize.z)))*smoothstep(1.,5.,-mv.z);
vR=aSeed*6.283+uTime*(.6+aSeed);vS=aSeed;}`,
`varying float vA,vR,vS;void main(){
vec2 c=gl_PointCoord-.5;float s=sin(vR),k=cos(vR);vec2 q=vec2(k*c.x-s*c.y,s*c.x+k*c.y);
float d=length(vec2(q.x*1.5,q.y*.95));float a=(1.-smoothstep(.4,.5,d))*vA;if(a<.02)discard;
vec3 col=mix(vec3(1.,.74,.84),vec3(1.,.93,.95),vS);
col=mix(col,vec3(.96,.5,.7),(1.-smoothstep(0.,.4,d))*.45);gl_FragColor=vec4(col,a);}`,
  PU, { transparent: true, depthWrite: false }));
petals.frustumCulled = false; petals.renderOrder = 2; 	addIntroObject(petals);

const arena = createArena(scene);


// ======================================================
// DIALOGUE BUBBLE — WORLD TO SCREEN PROJECTION
// ======================================================

const arenaBubble =
  document.querySelector("#board1-bubble");

const bubbleWorldPosition = new THREE.Vector3();
const bubbleScreenPosition = new THREE.Vector3();

function updateArenaBubblePosition() {

  if (
    !arenaMode ||
    !arenaBubble ||
    arenaBubble.hidden
  ) {
    return;
  }

  // Get the opponent's world position.
  arena.opponent.getWorldPosition(
    bubbleWorldPosition
  );

  // Position the bubble above their head.
  bubbleWorldPosition.y += 2.15;

  // Project 3D position into normalized screen coordinates.
  bubbleScreenPosition
    .copy(bubbleWorldPosition)
    .project(camera);

  const x =
    (bubbleScreenPosition.x * 0.5 + 0.5) *
    window.innerWidth;

  const y =
    (-bubbleScreenPosition.y * 0.5 + 0.5) *
    window.innerHeight;

  const inFront = bubbleScreenPosition.z > -1 &&
                  bubbleScreenPosition.z < 1;

  const onScreen =
    Math.abs(bubbleScreenPosition.x) < 1.15 &&
    Math.abs(bubbleScreenPosition.y) < 1.15;

  arenaBubble.style.visibility =
    inFront && onScreen ? "visible" : "hidden";

  arenaBubble.style.left =
    `${Math.min(Math.max(x, 150), window.innerWidth - 150)}px`;

  arenaBubble.style.top =
    `${Math.max(y - 8, 75)}px`;

}

// §8 SCROLL → CAMERA TARGET + PANEL SYNC ────────────────────
const panels = [...document.querySelectorAll('.panel')];
let active = 0;
const quintic = t => t < .5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2;

function onScroll() {

  if (arenaMode) return;

  const max =
    document.documentElement.scrollHeight - innerHeight;

  if (max <= 0) return;


  if (max <= 0) return;
  const raw = Math.min(Math.max(scrollY / max, 0), 1) * (STATIONS.length - 1);
  const i = Math.min(Math.floor(raw), STATIONS.length - 2), t = quintic(raw - i);
  tPos.lerpVectors(STATIONS[i].pos, STATIONS[i + 1].pos, t);
  tLook.lerpVectors(STATIONS[i].look, STATIONS[i + 1].look, t);
  const n = t > .5 ? i + 1 : i;
  if (n !== active) { active = n; panels.forEach((p, k) => p.classList.toggle('active', k === n)); }
}

// ======================================================
// SCROLL + POINTER LISTENERS
// ======================================================

window.addEventListener(
  "scroll",
  onScroll,
  { passive: true }
);

let mx = 0;
let my = 0;

window.addEventListener(
  "pointermove",
  event => {
    mx = event.clientX / window.innerWidth - 0.5;
    my = event.clientY / window.innerHeight - 0.5;
  },
  { passive: true }
);

// ======================================================
// ARENA MODE CONTROLLER + ATMOSPHERE
// ======================================================

let arenaMode = false;

const ARENA_NIGHT = new THREE.Color(0x141127);

function setArenaAtmosphere(active) {

  // Remove the original pond environment.
  introObjects.forEach(object => {
    object.visible = !active;
  });

  // Replace the open sky with the arena's night atmosphere.
  scene.background = active
    ? ARENA_NIGHT
    : null;

  scene.fog = active
    ? new THREE.Fog(0x141127, 25, 145)
    : null;

  // Adjust the existing lighting.
  ambient.intensity = active ? 0.85 : 1.4;
  keyLight.intensity = active ? 1.15 : 2;
}


// Listen for Board I opening and closing.
document.addEventListener("kotoba:arena-mode", event => {

let mx = 0;
let my = 0;

window.addEventListener(
  "pointermove",
  e => {
    mx = e.clientX / window.innerWidth - 0.5;
    my = e.clientY / window.innerHeight - 0.5;
  },
  { passive: true }
);

  const requestedMode =
    event.detail?.active === true;

  if (requestedMode === arenaMode) return;

  arenaMode = requestedMode;

  // Show or hide the actual 3D board.
  arena.setVisible(arenaMode);

  // Change the atmosphere.
  setArenaAtmosphere(arenaMode);

  // Activate the corresponding interface.
  document.body.classList.toggle(
    "arena-on",
    arenaMode
  );

  // Restore the scroll-selected camera when leaving.
  if (!arenaMode) {
    onScroll();
  }

  console.info(
    `[Kotoba] ${arenaMode ? "Entering" : "Leaving"} Arena`,
    {
      arenaVisible: arena.root.visible,
      introWorldVisible: !arenaMode,
      bodyClasses: document.body.className
    }
  );

});

// ======================================================
// §9 LOOP — SINGLE WORLD UPDATE
// ======================================================

const clock = new THREE.Clock();

function animate() {

  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.1);

  // --------------------------------------------------
  // GLOBAL TIME
  // --------------------------------------------------

  U.uTime.value += dt * (calm ? 0.25 : 1);

  const T = U.uTime.value;


  // --------------------------------------------------
  // CAMERA TARGET
  // --------------------------------------------------

  const targetPosition =
    arenaMode
      ? ARENA_CAMERA.position
      : tPos;

  const targetLook =
    arenaMode
      ? ARENA_CAMERA.lookAt
      : tLook;


  // Smooth camera transitions.
  camPos.lerp(
    targetPosition,
    1 - Math.exp(-3 * dt)
  );

  camLook.lerp(
    targetLook,
    1 - Math.exp(-7 * dt)
  );


  // --------------------------------------------------
  // CAMERA PARALLAX
  // --------------------------------------------------

  // Keep the battle camera relatively stable.
  const parallax = arenaMode ? 0.15 : 1;

  camera.position.set(
    camPos.x + mx * 1.5 * parallax,
    camPos.y - my * 0.8 * parallax,
    camPos.z
  );

  camera.lookAt(
    camLook.x + mx * 3 * parallax,
    camLook.y,
    camLook.z
  );


  // --------------------------------------------------
  // SKY
  // --------------------------------------------------

  sky.position.copy(camera.position);


  // --------------------------------------------------
  // CLOUDS
  // --------------------------------------------------

  clouds.forEach(c => {

    c.position.x += c.userData.v * dt * 2;

    if (c.position.x > 330) {
      c.position.x = -330;
    }

  });


  // --------------------------------------------------
  // KOI
  // --------------------------------------------------

  koi.forEach(k => {

    const a = k.ph + T * k.s;

    const dx = -k.rx * Math.sin(a);
    const dz = k.rz * Math.cos(a);

    k.g.position.set(
      k.cx + k.rx * Math.cos(a),
      k.y + Math.sin(T + k.ph) * 0.15,
      k.cz + k.rz * Math.sin(a)
    );

    k.g.rotation.y = Math.atan2(-dz, dx);

  });


// --------------------------------------------------
// ARENA + DIALOGUE + RENDER
// --------------------------------------------------

arena.update(dt, T);

camera.updateMatrixWorld();

updateArenaBubblePosition();

renderer.render(scene, camera);
}

// ======================================================
// §10 RESIZE + INITIALIZATION
// ======================================================

function resize() {

  const width = window.innerWidth;
  const height = window.innerHeight;

  renderer.setSize(width, height, false);

  camera.aspect = width / height;
  camera.fov = width < 768 ? 75 : 60;

  camera.updateProjectionMatrix();

  PU.uPx.value =
    height * dpr /
    (2 * Math.tan(camera.fov * Math.PI / 360));

}

// Register resize.
window.addEventListener("resize", resize);

// Set initial dimensions.
resize();

// Set the initial camera and panel.
onScroll();

// START THE RENDER LOOP.
animate();

console.info("[Kotoba Gambit] Three.js world initialized.");