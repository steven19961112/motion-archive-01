import * as THREE from 'three'
import Lenis from 'lenis'

// ── Renderer ──────────────────────────────────────────────────────────────────
const canvas = document.querySelector('#canvas')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)

// ── Scene & Camera ────────────────────────────────────────────────────────────
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x050812)
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 500)
camera.position.set(0, 14, 30)

// ── Terrain Shaders ───────────────────────────────────────────────────────────
const vertexShader = /* glsl */`
  uniform float uTime;
  uniform float uRevealPeak;
  varying float vElevation; varying vec3 vNormal; varying vec3 vWorldPos;
  varying vec4 vClipPos;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
  }
  float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<6;i++){v+=a*noise(p);p=p*2.1+vec2(1.7,9.2);a*=0.5;}return v;}
  float getHeight(vec2 p){
    float h=fbm(p*0.07+uTime*0.003)*10.0+fbm(p*0.22)*3.5;
    float d=length(p);h+=exp(-d*d*0.009)*16.0*uRevealPeak;return h-2.5;
  }
  void main(){
    vec3 pos=position;pos.y=getHeight(pos.xz);vElevation=pos.y;
    float eps=0.8,hR=getHeight(position.xz+vec2(eps,0)),hU=getHeight(position.xz+vec2(0,eps));
    vNormal=normalize(vec3(-(hR-pos.y)/eps,1.0,-(hU-pos.y)/eps));
    vec4 world=modelMatrix*vec4(pos,1.0);vWorldPos=world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
    vClipPos=gl_Position;
  }
`
const fragmentShader = /* glsl */`
  uniform vec3 uSunDir;
  uniform vec2 uMouse;
  uniform float uReveal;
  uniform float uTime;
  varying float vElevation; varying vec3 vNormal; varying vec3 vWorldPos;
  varying vec4 vClipPos;

  float chash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float cnoise(vec2 p){
    vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);
    return mix(mix(chash(i),chash(i+vec2(1,0)),u.x),mix(chash(i+vec2(0,1)),chash(i+vec2(1,1)),u.x),u.y);
  }

  void main(){
    float t=clamp((vElevation+2.5)/22.0,0.0,1.0);
    vec3 c=mix(mix(vec3(0.04,0.06,0.14),vec3(0.18,0.22,0.32),smoothstep(0.0,0.55,t)),vec3(0.78,0.83,0.93),smoothstep(0.72,1.0,t));
    c*=(0.38+0.62*max(dot(normalize(vNormal),normalize(uSunDir)),0.0));
    c+=vec3(0.1,0.15,0.35)*pow(max(dot(normalize(vNormal),normalize(vec3(-1,0.5,-1))),0.0),3.0)*0.25;
    float fog=1.0-exp(-length(vWorldPos-cameraPosition)*0.012);
    c=mix(c,vec3(0.04,0.06,0.15),fog);

    // ── 雲海效果 (玉山揭示時) ──
    float cloudMask = clamp((3.5 - vElevation) / 6.5, 0.0, 1.0);
    float cn1 = cnoise(vWorldPos.xz * 0.055 + uTime * 0.012);
    float cn2 = cnoise(vWorldPos.xz * 0.110 + uTime * 0.020 + vec2(4.1, 2.7));
    float cn3 = cnoise(vWorldPos.xz * 0.220 + uTime * 0.030 + vec2(1.3, 8.5));
    float cloudTex = cn1 * 0.55 + cn2 * 0.30 + cn3 * 0.15;
    vec3 cloudDark  = vec3(0.48, 0.56, 0.72);
    vec3 cloudLight = vec3(0.80, 0.85, 0.95);
    vec3 cloudCol = mix(cloudDark, cloudLight, cloudTex);
    // 雲的邊緣微發光
    cloudCol += vec3(0.08, 0.12, 0.22) * smoothstep(0.5, 1.0, cloudTex);
    float cloudAlpha = cloudMask * uReveal;
    c = mix(c, cloudCol, cloudAlpha);

    // 滑鼠微光暈
    vec2 ndc=vClipPos.xy/vClipPos.w;
    float md=length(ndc-uMouse);
    float glow=smoothstep(0.30,0.0,md)*0.38;
    c+=vec3(0.12,0.30,0.72)*glow;

    gl_FragColor=vec4(c,1.0);
  }
`
const geo = new THREE.PlaneGeometry(250, 250, 320, 320)
geo.rotateX(-Math.PI / 2)
const mat = new THREE.ShaderMaterial({
  vertexShader, fragmentShader,
  uniforms: {
    uTime:       { value: 0 },
    uSunDir:     { value: new THREE.Vector3(1.5, 2, 0.5).normalize() },
    uMouse:      { value: new THREE.Vector2(9, 9) },
    uReveal:     { value: 0 },
    uRevealPeak: { value: 0 }
  }
})
scene.add(new THREE.Mesh(geo, mat))

// ── 雲海層 ────────────────────────────────────────────────────────────────────
const cloudVS = `
  varying vec2 vUV;
  void main(){ vUV = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
`
const cloudFS = `
  uniform float uTime;
  uniform float uReveal;
  uniform float uMaxOp;
  uniform vec2  uDrift;   // 各層漂移方向
  uniform float uScale;   // 雲形大小
  uniform float uWave;    // 波動強度
  varying vec2 vUV;

  float ch(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float cn(vec2 p){
    vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);
    return mix(mix(ch(i),ch(i+vec2(1,0)),u.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),u.x),u.y);
  }
  float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<5;i++){v+=a*cn(p);p=p*2.0+vec2(1.7,9.2);a*=0.5;}return v;}

  void main(){
    // 波動扭曲 UV：讓雲邊緣「呼吸」流動
    float wx = sin(vUV.y * 3.5 + uTime * 0.9)  * uWave;
    float wy = cos(vUV.x * 2.8 + uTime * 0.7)  * uWave;
    float wx2= sin(vUV.y * 6.0 + uTime * 1.4) * uWave * 0.4;

    vec2 base = vUV * uScale + uTime * uDrift;
    vec2 uv1  = base + vec2(wx, wy);
    vec2 uv2  = base * 1.7 + uTime * uDrift * 0.6 + vec2(5.3, 2.1) + vec2(wx2, wx2);
    vec2 uv3  = base * 3.2 + uTime * uDrift * 0.3 + vec2(1.8, 7.4);

    // 多尺度：大雲團 + 中層紋理 + 細節
    float d = fbm(uv1 * 1.5) * 0.55
            + fbm(uv2)        * 0.30
            + fbm(uv3 * 1.2)  * 0.15;

    // 柔化邊緣
    float cloud = smoothstep(0.36, 0.80, d);

    // 邊緣淡出（讓雲自然消散在視野中）
    vec2 e = abs(vUV - 0.5) * 2.0;
    float edgeFade = 1.0 - smoothstep(0.38, 1.0, max(e.x, e.y));

    // 層次色：底部藍灰 → 雲體白 → 頂端發光
    vec3 col = mix(vec3(0.52, 0.63, 0.82), vec3(0.91, 0.94, 0.98), cloud);
    col = mix(col, vec3(1.0, 1.0, 1.0), smoothstep(0.70, 1.0, d) * 0.45);

    gl_FragColor = vec4(col, cloud * edgeFade * uReveal * uMaxOp);
  }
`
function addCloud(y, drift, maxOp, scale, wave, size) {
  const g = new THREE.PlaneGeometry(size, size, 1, 1)
  g.rotateX(-Math.PI / 2)
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uTime:   { value: 0 },
      uReveal: { value: 0 },
      uMaxOp:  { value: maxOp },
      uDrift:  { value: new THREE.Vector2(...drift) },
      uScale:  { value: scale },
      uWave:   { value: wave }
    },
    vertexShader: cloudVS, fragmentShader: cloudFS,
    transparent: true, depthWrite: false, side: THREE.DoubleSide
  })
  const mesh = new THREE.Mesh(g, m)
  mesh.position.y = y
  mesh.userData.baseY = y
  scene.add(mesh)
  return mesh
}
// 各層：不同方向、速度、大小、波動強度
const cloudMeshes = [
  addCloud(1.5,  [ 0.014,  0.006], 0.82, 1.0, 0.028, 280),  // 底層：雲海
  addCloud(5.5,  [-0.010,  0.008], 0.55, 1.4, 0.020, 265),  // 中層：飄浮
  addCloud(10.0, [ 0.007, -0.012], 0.38, 0.8, 0.014, 250),  // 上層：薄霧
  addCloud(17.0, [ 0.022,  0.004], 0.22, 0.6, 0.010, 320),  // 天空：輕雲
  addCloud(21.5, [-0.016,  0.007], 0.14, 0.5, 0.007, 300),  // 高天：薄薄一抹
]

// ── Background Stars ──────────────────────────────────────────────────────────
const BG = 4500
const bgPos = new Float32Array(BG * 3)
for (let i = 0; i < BG; i++) {
  const t = Math.random() * Math.PI * 2
  const p = Math.random() * Math.PI * 0.5 + 0.1
  const r = 46 + Math.random() * 10
  bgPos[i*3]   = r * Math.cos(p) * Math.sin(t)
  bgPos[i*3+1] = r * Math.sin(p) + 15
  bgPos[i*3+2] = -r * Math.cos(p) * Math.cos(t) - 20
}
const bgGeo = new THREE.BufferGeometry()
bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPos, 3))
const bgMat = new THREE.ShaderMaterial({
  uniforms: {
    uOp:    { value: 0 },
    uT:     { value: 0 },
    uWarp:  { value: 0 },
    uCamPos:{ value: new THREE.Vector3() }
  },
  vertexShader: `
    uniform float uT; uniform float uWarp; uniform vec3 uCamPos;
    varying float vTwinkle;
    void main(){
      float seed  = fract(position.x * 13.7 + position.z * 7.3);
      float freq  = 1.0 + seed * 3.0;
      float phase = seed * 6.283;
      vTwinkle = 0.45 + 0.55 * sin(uT * freq + phase);

      // 穿梭：星星從相機位置向外衝
      vec3 pos = position;
      if(uWarp > 0.001){
        vec3 dir  = normalize(pos - uCamPos);
        float dist = length(pos - uCamPos);
        pos = uCamPos + dir * (dist + uWarp * 30.0);
      }

      float s = 0.16 + seed * 0.13;
      vec4 mv = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = (s * 260.0 * (1.0 + uWarp * 3.5)) / -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform float uOp; uniform float uWarp;
    varying float vTwinkle;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d > 0.5) discard;
      float a   = 1.0 - smoothstep(0.1, 0.5, d);
      vec3  col = mix(vec3(0.82, 0.90, 1.0), vec3(1.0, 1.0, 1.0), vTwinkle + uWarp * 0.5);
      gl_FragColor = vec4(col, a * uOp * (0.6 + 0.4 * vTwinkle));
    }`,
  transparent: true, depthWrite: false
})
scene.add(new THREE.Points(bgGeo, bgMat))

// ── Constellation Data ────────────────────────────────────────────────────────
// sv(theta_deg, phi_deg): theta=0 → forward (-z), phi = elevation above horizon
function sv(td, pd, r = 50) {
  const t = td * Math.PI / 180, p = pd * Math.PI / 180
  return new THREE.Vector3(
    r * Math.cos(p) * Math.sin(t),
    r * Math.sin(p) + 15,
    -r * Math.cos(p) * Math.cos(t) - 20
  )
}

// 12 zodiac constellations — 三列均分在畫面中間 70%
// 上列 phi=70, 中列 phi=61, 下列 phi=54
const CONS = [
  // ─── 上列 (phi≈70) ────────────────────────────────────────
  { name:'雙魚座', en:'PISCES',
    c:[-44,70], s:[[-5,2],[-2,5],[1,2],[-2,-1],[5,3],[8,1],[10,4],[7,-1]], l:[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[2,4]] },
  { name:'牡羊座', en:'ARIES',
    c:[-14,72], s:[[0,0],[6,3],[10,1],[15,-1]], l:[[0,1],[1,2],[2,3]] },
  { name:'金牛座', en:'TAURUS',
    c:[14,72],  s:[[0,0],[5,2],[9,0],[13,2],[13,-2],[5,-3]], l:[[0,1],[1,2],[2,3],[2,4],[0,5]] },
  { name:'雙子座', en:'GEMINI',
    c:[44,70],  s:[[-4,4],[-4,-3],[4,4],[4,-3],[0,2],[0,-1]], l:[[0,1],[2,3],[0,2],[1,3],[4,5]] },

  // ─── 中列 (phi≈61) ────────────────────────────────────────
  { name:'水瓶座', en:'AQUARIUS',
    c:[-47,61], s:[[-6,2],[0,4],[6,2],[3,-1],[0,-4],[-4,-2]], l:[[0,1],[1,2],[2,3],[3,4],[4,5]] },
  { name:'摩羯座', en:'CAPRICORN',
    c:[-16,62], s:[[-6,3],[0,4],[6,3],[4,0],[0,-2],[-4,-3]], l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]] },
  { name:'巨蟹座', en:'CANCER',
    c:[16,62],  s:[[0,4],[5,0],[0,-4],[-5,0]], l:[[0,1],[1,2],[2,3],[3,0]] },
  { name:'獅子座', en:'LEO',
    c:[47,61],  s:[[-5,0],[-3,4],[2,3],[5,0],[3,-3],[0,-4],[8,0]], l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[3,6]] },

  // ─── 下列 (phi≈54) ────────────────────────────────────────
  { name:'天蠍座', en:'SCORPIUS',
    c:[-37,55], s:[[0,3],[4,1],[8,0],[11,-2],[12,-5],[9,-7],[6,-7]], l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]] },
  { name:'射手座', en:'SAGITTARIUS',
    c:[-12,56], s:[[0,0],[5,4],[8,2],[5,-2],[0,-3],[-4,0],[4,0]], l:[[0,1],[1,2],[2,3],[3,4],[4,0],[0,5],[2,6]] },
  { name:'處女座', en:'VIRGO',
    c:[12,56],  s:[[0,5],[4,2],[7,0],[4,-4],[0,-5],[-4,0]], l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]] },
  { name:'天秤座', en:'LIBRA',
    c:[37,55],  s:[[-6,2],[0,5],[6,2],[0,0],[-4,-3],[4,-3]], l:[[0,1],[1,2],[0,3],[2,3],[3,4],[3,5]] },
]

// Build flattened geometry arrays
const allMeta = [] // constellation index per star
const posArr = [], colArr = [], szArr = []

CONS.forEach((con, ci) => {
  con.ws = [] // world star positions
  con.s.forEach(([dt, dp]) => {
    const v = sv(con.c[0] + dt, con.c[1] + dp)
    con.ws.push(v)
    posArr.push(v.x, v.y, v.z)
    colArr.push(0.78, 0.88, 1.0)
    szArr.push(1.8)
    allMeta.push(ci)
  })
  con.center3d = sv(con.c[0], con.c[1])
})

const cGeo = new THREE.BufferGeometry()
cGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posArr), 3))
cGeo.setAttribute('aColor',   new THREE.BufferAttribute(new Float32Array(colArr), 3))
cGeo.setAttribute('aSize',    new THREE.BufferAttribute(new Float32Array(szArr),  1))

// Custom shader: soft circular stars with per-vertex color & size
const cMat = new THREE.ShaderMaterial({
  uniforms: { uOp: { value: 0 } },
  vertexShader: `
    attribute float aSize; attribute vec3 aColor; varying vec3 vC;
    void main(){
      vC = aColor;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * (260.0 / -mv.z);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform float uOp; varying vec3 vC;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d > 0.5) discard;
      float a = 1.0 - smoothstep(0.2, 0.5, d);
      gl_FragColor = vec4(vC, a * uOp);
    }`,
  transparent: true, depthWrite: false
})
const cPoints = new THREE.Points(cGeo, cMat)
scene.add(cPoints)

// One LineSegments per constellation (hidden by default)
const lineObjs = CONS.map(con => {
  const lp = []
  con.l.forEach(([a, b]) => lp.push(...con.ws[a].toArray(), ...con.ws[b].toArray()))
  const lg = new THREE.BufferGeometry()
  lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lp), 3))
  const lm = new THREE.LineBasicMaterial({ color: 0x5588dd, transparent: true, opacity: 0, depthWrite: false })
  const lo = new THREE.LineSegments(lg, lm)
  scene.add(lo)
  return lo
})

// ── 北極星 (Polaris) ──────────────────────────────────────────────────────────
const polarisPos = sv(0, 84)  // 天頂，視野正中央
const polarisGeo = new THREE.BufferGeometry()
polarisGeo.setAttribute('position', new THREE.BufferAttribute(
  new Float32Array([polarisPos.x, polarisPos.y, polarisPos.z]), 3
))
const polarisMat = new THREE.ShaderMaterial({
  uniforms: { uOp: { value: 0 } },
  vertexShader: `
    uniform float uT;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = (10.0 + sin(uT * 2.2) * 2.5) * (260.0 / -mv.z);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform float uOp;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d > 0.5) discard;
      float core = 1.0 - smoothstep(0.0, 0.18, d);
      float glow = (1.0 - smoothstep(0.15, 0.5, d)) * 0.5;
      float a = clamp(core + glow, 0.0, 1.0);
      vec3 col = mix(vec3(0.82, 0.91, 1.0), vec3(1.0, 1.0, 1.0), core);
      gl_FragColor = vec4(col, a * uOp);
    }`,
  transparent: true, depthWrite: false
})
const polarisPoints = new THREE.Points(polarisGeo, polarisMat)
scene.add(polarisPoints)
let polarisHovered = false

// ── Labels & Hints ────────────────────────────────────────────────────────────
// ── 背景音樂 ─────────────────────────────────────────────────────────────────
let audio = null, bgCtx = null, bgGain = null, bgSource = null
let isPlaying = false
const FADE_IN  = 3.5  // 淡入秒數
const FADE_OUT = 3.0  // 淡出秒數
const MAX_VOL  = 0.80

function playMusic() {
  if (!bgCtx) {
    bgCtx    = new (window.AudioContext || window.webkitAudioContext)()
    bgGain   = bgCtx.createGain()
    bgGain.gain.value = 0
    bgGain.connect(bgCtx.destination)

    audio = new Audio('./bgm.m4a')
    audio.loop = true
    bgSource = bgCtx.createMediaElementSource(audio)
    bgSource.connect(bgGain)
  }
  bgCtx.resume()
  audio.play().catch(() => {})
  isPlaying = true
  musicBtn.classList.add('playing')

  // 絲滑淡入
  bgGain.gain.cancelScheduledValues(bgCtx.currentTime)
  bgGain.gain.setValueAtTime(bgGain.gain.value, bgCtx.currentTime)
  bgGain.gain.linearRampToValueAtTime(MAX_VOL, bgCtx.currentTime + FADE_IN)
}

function stopMusic() {
  if (!bgGain) return
  isPlaying = false
  musicBtn.classList.remove('playing')

  // 絲滑淡出
  bgGain.gain.cancelScheduledValues(bgCtx.currentTime)
  bgGain.gain.setValueAtTime(bgGain.gain.value, bgCtx.currentTime)
  bgGain.gain.linearRampToValueAtTime(0, bgCtx.currentTime + FADE_OUT)
  setTimeout(() => audio?.pause(), FADE_OUT * 1000 + 100)
}

// 結尾時隨 endP 自動降音
function updateAudio(fp, revP, skyP, warpP, endP) {
  if (!bgGain || !isPlaying) return
  const target = MAX_VOL * (1 - endP * 0.75)  // 結尾降至 25% 音量
  bgGain.gain.setTargetAtTime(target, bgCtx.currentTime, 0.8)
}

const musicBtn = document.querySelector('#musicBtn')
musicBtn.addEventListener('click', () => isPlaying ? stopMusic() : playMusic())

// ── Labels & Hints ────────────────────────────────────────────────────────────
const labelWrap = document.querySelector('#conLabel')
const labelName = document.querySelector('#conName')
const labelEn   = document.querySelector('#conNameEn')
const skyHint   = document.querySelector('#skyHint')
const vignetteEl = document.querySelector('#vignette')
const endTextEl  = document.querySelector('#endText')
const flashEl    = document.querySelector('#flash')

// ── Interaction ───────────────────────────────────────────────────────────────
const raycaster = new THREE.Raycaster()
raycaster.params.Points.threshold = 2.8
const mouse     = new THREE.Vector2(-999, -999)
const panTarget = new THREE.Vector2(0, 0)
const pan       = new THREE.Vector2(0, 0)
let hCI = -1, sCI = -1, skyAlpha = 0
const smoothMouse = new THREE.Vector2(9, 9)

window.addEventListener('mousemove', e => {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1
  if (skyAlpha > 0.2) {
    panTarget.x = mouse.x * 45   // horizontal pan range
    panTarget.y = mouse.y * 28   // vertical pan range
  }
})

canvas.addEventListener('click', () => {
  if (skyAlpha < 0.15) return
  raycaster.setFromCamera(mouse, camera)
  const hits = raycaster.intersectObject(cPoints)
  if (hits.length) {
    const ci = allMeta[hits[0].index]
    sCI = sCI === ci ? -1 : ci
  } else {
    sCI = -1
  }
})

// ── Lenis ─────────────────────────────────────────────────────────────────────
const lenis = new Lenis({ lerp: 0.08 })
let sp = 0

const titleBlock  = document.querySelector('.title-block')
const scrollHint  = document.querySelector('.scroll-hint')
const infoOverlay = document.querySelector('.info-overlay')

lenis.on('scroll', ({ scroll, progress }) => {
  sp = progress
  titleBlock.style.opacity = Math.max(0, 1 - scroll / 180)
  scrollHint.style.opacity = Math.max(0, 1 - scroll / 180)
  // Mountain info: fade in at ~30%, fade out at ~55%
  const revF = Math.max(0, Math.min(1, (progress - 0.28) / 0.14))
  const skyF = Math.max(0, Math.min(1, (progress - 0.50) / 0.10))
  infoOverlay.style.opacity = Math.max(0, revF - skyF * 2).toFixed(3)
})

// ── Resize ────────────────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})

// ── Helpers ───────────────────────────────────────────────────────────────────
function ss(x) { return x * x * (3 - 2 * x) } // smoothstep

// ── Animate ───────────────────────────────────────────────────────────────────
function animate(time = 0) {
  requestAnimationFrame(animate)
  lenis.raf(time)
  smoothMouse.x += (mouse.x - smoothMouse.x) * 0.07
  smoothMouse.y += (mouse.y - smoothMouse.y) * 0.07
  mat.uniforms.uMouse.value.copy(smoothMouse)
  mat.uniforms.uTime.value = time * 0.001

  // ── Scroll phase weights ──
  const revP  = ss(Math.max(0, Math.min((sp - 0.28) / 0.22, 1)))
  mat.uniforms.uReveal.value      = revP
  mat.uniforms.uRevealPeak.value  = ss(Math.min(revP * 1.4, 1))  // 稍早達到頂峰，有衝勁感
  const skyP  = ss(Math.max(0, Math.min((sp - 0.52) / 0.22, 1)))
  const warpP = ss(Math.max(0, Math.min((sp - 0.74) / 0.13, 1)))
  // 雲海：揭示時出現，進入星空後漸消
  const cloudReveal = Math.max(0, revP - skyP * 2.5)
  cloudMeshes.forEach((c, i) => {
    const t = time * 0.001
    c.material.uniforms.uTime.value   = t
    c.material.uniforms.uReveal.value = cloudReveal
    // 各層 y 軸緩慢浮動，頻率與相位不同
    c.position.y = c.userData.baseY + Math.sin(t * (0.18 + i * 0.07) + i * 1.8) * (0.6 + i * 0.4)
  })
  const endP  = ss(Math.max(0, Math.min((sp - 0.86) / 0.14, 1)))
  skyAlpha = skyP

  // ── Phase 1: fly through ──
  const fp = Math.min(sp / 0.30, 1)
  const fx = Math.sin(fp * Math.PI * 1.5) * 12
  const fy = 14 + Math.sin(fp * Math.PI) * 4
  const fz = 30 - fp * 70
  let px = fx, py = fy, pz = fz
  let lx = fx * 0.3, ly = 3, lz = fz - 22

  // ── Phase 2: mountain reveal ──
  px += (0  - px) * revP;  py += (18 - py) * revP;  pz += (55 - pz) * revP
  lx += (0  - lx) * revP;  ly += (14 - ly) * revP;  lz += (0  - lz) * revP

  // ── Phase 3: look at sky ──
  px += (0  - px) * skyP;  py += (22 - py) * skyP;  pz += (35 - pz) * skyP
  lx += (0  - lx) * skyP;  ly += (72 - ly) * skyP;  lz += (-28 - lz) * skyP

  // Mouse pan in sky phase
  pan.x += (panTarget.x - pan.x) * 0.06
  pan.y += (panTarget.y - pan.y) * 0.06
  const panFade = Math.max(0, skyAlpha - warpP * 2)
  if (panFade > 0.1) {
    lx += pan.x * panFade
    ly += pan.y * panFade * 0.4
  }

  // ── Phase 4: 穿梭 ──
  px += (0  - px) * warpP;  py += (55 - py) * warpP;  pz += (-10 - pz) * warpP
  lx += (0  - lx) * warpP;  ly += (65 - ly) * warpP;  lz += (-26 - lz) * warpP

  // ── Phase 5: 北極星結尾 ──
  px += (polarisPos.x      - px) * endP
  py += (polarisPos.y - 12 - py) * endP
  pz += (polarisPos.z + 18 - pz) * endP
  lx += (polarisPos.x - lx) * endP
  ly += (polarisPos.y - ly) * endP
  lz += (polarisPos.z - lz) * endP

  camera.position.set(px, py, pz)
  camera.lookAt(lx, ly, lz)

  // ── Stars visibility ──
  const conFade = Math.max(0, skyP - warpP * 1.5)
  const bgFade  = Math.max(0, skyP - endP * 2.0)
  bgMat.uniforms.uOp.value    = bgFade * 1.1
  bgMat.uniforms.uT.value     = time * 0.001
  bgMat.uniforms.uWarp.value  = warpP
  bgMat.uniforms.uCamPos.value.copy(camera.position)
  cMat.uniforms.uOp.value     = conFade
  polarisMat.uniforms.uOp.value = Math.max(skyP, endP)

  // 遮罩 & 結尾文字
  // 北極星越來越近 → 全白爆光 → 退去顯示文字
  // endP 0.0-0.45：北極星放大接近
  // endP 0.45-0.72：白光爬升填滿畫面（衝進光明）
  // endP 0.72-1.0：白光退去，文字浮現
  let endFlash = 0
  if (endP > 0.42 && endP <= 0.70) {
    endFlash = (endP - 0.42) / 0.28          // 0 → 1
  } else if (endP > 0.70) {
    endFlash = Math.max(0, 1 - (endP - 0.70) / 0.22)  // 1 → 0
  }
  // warp 時有微弱閃光感
  const warpFlash = Math.max(0, warpP * 0.35 - endP * 5)
  flashEl.style.opacity    = Math.min(1, Math.max(endFlash, warpFlash)).toFixed(3)

  // 暗暈在白光退去後出現
  vignetteEl.style.opacity = Math.max(0, endP - 0.72).toFixed(3)
  // 文字在白光完全退去後淡入
  endTextEl.style.opacity  = Math.max(0, (endP - 0.80) / 0.20).toFixed(3)

  // 北極星越近越大
  polarisPoints.scale.setScalar(1 + endP * 18)

  // 五段式音景更新
  updateAudio(fp, revP, skyP, warpP, endP)

  // ── Sky hint & 音樂按鈕 ──
  if (skyHint) skyHint.style.opacity = Math.min(skyP * 3, 1).toFixed(3)
  musicBtn.style.opacity = '1'

  // ── Hover + click interaction ──
  if (skyP > 0.08) {
    raycaster.setFromCamera(mouse, camera)
    const polHits = raycaster.intersectObject(polarisPoints)
    polarisHovered = polHits.length > 0
    const hits = raycaster.intersectObject(cPoints)
    hCI = hits.length ? allMeta[hits[0].index] : -1
    document.body.style.cursor = (hCI >= 0 || polarisHovered) ? 'pointer' : 'default'

    const ca = cGeo.attributes.aColor.array
    const sa = cGeo.attributes.aSize.array
    allMeta.forEach((ci, i) => {
      if (ci === sCI) {
        ca[i*3]=1.0;  ca[i*3+1]=0.95; ca[i*3+2]=0.65; sa[i]=4.5
      } else if (ci === hCI) {
        ca[i*3]=0.92; ca[i*3+1]=0.96; ca[i*3+2]=1.0;  sa[i]=3.2
      } else {
        ca[i*3]=0.78; ca[i*3+1]=0.88; ca[i*3+2]=1.0;  sa[i]=1.8
      }
    })
    cGeo.attributes.aColor.needsUpdate = true
    cGeo.attributes.aSize.needsUpdate  = true
  }

  // ── Line opacity (smooth lerp) ──
  lineObjs.forEach((lo, ci) => {
    const target = ci === sCI ? 0.68 * skyP
                 : ci === hCI ? 0.28 * skyP
                 : 0
    lo.material.opacity += (target - lo.material.opacity) * 0.12
  })

  // ── 北極星標籤 ──
  if (polarisHovered && skyP > 0.1) {
    const s2d = polarisPos.clone().project(camera)
    labelWrap.style.left    = ((s2d.x * 0.5 + 0.5) * window.innerWidth)  + 'px'
    labelWrap.style.top     = ((-s2d.y * 0.5 + 0.5) * window.innerHeight - 85) + 'px'
    labelWrap.style.opacity = skyP.toFixed(3)
    labelName.textContent   = '北極星'
    labelEn.textContent     = 'POLARIS'
  }

  // ── Constellation label (follow 3D center, project to screen) ──
  if (sCI >= 0 && skyP > 0.1 && !polarisHovered) {
    const s2d = CONS[sCI].center3d.clone().project(camera)
    labelWrap.style.left    = ((s2d.x * 0.5 + 0.5) * window.innerWidth)  + 'px'
    labelWrap.style.top     = ((-s2d.y * 0.5 + 0.5) * window.innerHeight - 75) + 'px'
    labelWrap.style.opacity = skyP.toFixed(3)
    labelName.textContent   = CONS[sCI].name
    labelEn.textContent     = CONS[sCI].en
  } else if (!polarisHovered) {
    labelWrap.style.opacity = '0'
  }

  renderer.render(scene, camera)
}
requestAnimationFrame(animate)

// ── 星光牌 ────────────────────────────────────────────────────────────────────
const QUOTES = [
  '黑夜之所以存在，是為了讓星光更加耀眼',
  '你不需要知道全部的路，只需邁出下一步',
  '有些光，需要走進黑暗才能看見',
  '你所恐懼的，往往是你最需要面對的門',
  '放下不需要帶走的，你才能走得更遠',
  '每一次心碎，都是心變得更大的機會',
  '不是所有事都需要理解，有些事只需要感受',
  '你正在成為你需要成為的樣子',
  '此刻的迷茫，是下一個清晰的序章',
  '宇宙中每顆星都曾是黑暗，才燃起了光',
  '你值得被溫柔對待，包括被你自己',
  '停下來不是放棄，是為了聽見內心的聲音',
  '所有你失去的，都是為了讓你騰出空間',
  '你的敏感，是你與世界深刻連結的天賦',
  '慢下來，你才能感受到生命的質地',
  '不必追逐，你本來就是你所尋找的',
  '那些沒有答案的問題，本身就是一種修行',
  '你的存在本身，就是一種意義',
  '迷路不是失敗，而是找到另一條路的開始',
  '沉默的時候，宇宙正在悄悄為你準備答案',
]

let lastIdx = -1
const cardBtn    = document.querySelector('#cardBtn')
const cardQuote  = document.querySelector('#cardQuote')

cardBtn.addEventListener('click', () => {
  let idx
  do { idx = Math.floor(Math.random() * QUOTES.length) } while (idx === lastIdx)
  lastIdx = idx

  cardQuote.classList.remove('visible')
  setTimeout(() => {
    cardQuote.textContent = QUOTES[idx]
    cardQuote.classList.add('visible')
  }, 350)
})
