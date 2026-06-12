import * as THREE from 'three'
import Lenis from 'lenis'

// ── Renderer ──────────────────────────────────────────────────────────────────
const canvas = document.querySelector('#canvas')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 2000)
camera.position.set(0, 4, 20)
camera.lookAt(0, 6, 0)

// ── Sky shader (fullscreen quad) ──────────────────────────────────────────────
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uP: { value: 0 } },
  vertexShader: `void main(){ gl_Position = vec4(position.xy, 1.0, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform float uP;
    void main(){
      float y = gl_FragCoord.y / ${window.innerHeight.toFixed(1)};

      // 5 個顏色段：深夜 → 點火橙 → 黎明藍 → 高空深藍 → 太空黑
      vec3 b0=vec3(0.02,0.02,0.04), t0=vec3(0.03,0.03,0.09); // 深夜
      vec3 b1=vec3(0.18,0.06,0.01), t1=vec3(0.06,0.03,0.12); // 點火
      vec3 b2=vec3(0.04,0.10,0.28), t2=vec3(0.01,0.02,0.08); // 高空
      vec3 b3=vec3(0.0),            t3=vec3(0.0);              // 太空

      vec3 bot, top;
      if(uP < 0.30){ float t=uP/0.30; bot=mix(b0,b1,t); top=mix(t0,t1,t); }
      else if(uP < 0.62){ float t=(uP-0.30)/0.32; bot=mix(b1,b2,t); top=mix(t1,t2,t); }
      else { float t=(uP-0.62)/0.38; bot=mix(b2,b3,t); top=mix(t2,t3,t); }

      gl_FragColor = vec4(mix(bot, top, y), 1.0);
    }
  `,
  depthWrite: false,
})
const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat)
skyMesh.renderOrder = -1
scene.add(skyMesh)

// ── 地面 ──────────────────────────────────────────────────────────────────────
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: 0x080810, roughness: 0.95 })
)
ground.rotation.x = -Math.PI / 2
scene.add(ground)

// ── 發射台 ────────────────────────────────────────────────────────────────────
function makePad() {
  const g = new THREE.Group()
  const gray = new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: 0.8, metalness: 0.3 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x111118, roughness: 0.7, metalness: 0.4 })

  const base = new THREE.Mesh(new THREE.BoxGeometry(6, 0.4, 6), gray)
  base.position.y = 0.2
  g.add(base)

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.6, 16), dark)
  pedestal.position.y = 1.2
  g.add(pedestal)

  // 4 支撐臂
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 0.16), gray)
      arm.position.set(sx * 1.8, 1.8, sz * 1.8)
      g.add(arm)
    }
  }
  return g
}
scene.add(makePad())

// ── 火箭 ──────────────────────────────────────────────────────────────────────
function makeRocket() {
  const g = new THREE.Group()

  const white  = new THREE.MeshStandardMaterial({ color: 0xe8eaf0, roughness: 0.2, metalness: 0.5 })
  const dark   = new THREE.MeshStandardMaterial({ color: 0x181820, roughness: 0.5, metalness: 0.4 })
  const blue   = new THREE.MeshStandardMaterial({ color: 0x2244aa, roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide })
  const orange = new THREE.MeshStandardMaterial({ color: 0xcc4411, roughness: 0.3, metalness: 0.5, side: THREE.DoubleSide })
  const glass  = new THREE.MeshStandardMaterial({ color: 0x66aaee, emissive: 0x112233, roughness: 0.05, metalness: 0.1 })

  // ── 主體 ──────────────────────────────────────────────────────────────────
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 7.5, 32), white)
  body.position.y = 4.0
  g.add(body)

  // ── 鼻錐 ──────────────────────────────────────────────────────────────────
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.8, 32), white)
  nose.position.y = 9.15
  g.add(nose)

  // ── 底部裙段（略寬）──────────────────────────────────────────────────────
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.76, 0.9, 32), dark)
  skirt.position.y = 0.7
  g.add(skirt)

  // ── 引擎噴嘴（上窄下寬的倒錐）──────────────────────────────────────────
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.38, 0.85, 24), dark)
  nozzle.position.y = -0.42
  g.add(nozzle)

  // ── 裝飾條紋 ──────────────────────────────────────────────────────────────
  const stripeGeo = new THREE.CylinderGeometry(0.625, 0.625, 0.26, 32)
  ;[3.0, 5.5, 7.2].forEach(y => {
    const s = new THREE.Mesh(stripeGeo, blue)
    s.position.y = y
    g.add(s)
  })

  // ── 橘紅段（下半部）──────────────────────────────────────────────────────
  const redBand = new THREE.Mesh(new THREE.CylinderGeometry(0.625, 0.625, 1.6, 32), orange)
  redBand.position.y = 1.5
  g.add(redBand)

  // ── 舷窗 ──────────────────────────────────────────────────────────────────
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.21, 20), glass)
  win.position.set(0.63, 6.0, 0)
  win.rotation.y = Math.PI / 2
  g.add(win)

  // ── LOGO 方塊（裝飾）──────────────────────────────────────────────────────
  const logo = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.5), blue)
  logo.position.set(0.65, 4.5, 0)
  g.add(logo)

  // ── 4 個尾翼 ──────────────────────────────────────────────────────────────
  // ShapeGeometry 在 XY 平面，DoubleSide 所以兩面都看得到
  const finShape = new THREE.Shape()
  finShape.moveTo(0,   0)      // 翼根底部（火箭中心線）
  finShape.lineTo(0,   2.0)    // 翼根頂部（沿火箭向上）
  finShape.lineTo(1.8, 0)      // 翼尖（往外延伸）
  finShape.closePath()
  const finGeo = new THREE.ShapeGeometry(finShape)

  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2   // 0, 90, 180, 270 度
    const fin = new THREE.Mesh(finGeo, blue)
    // ShapeGeometry 在 XY 平面，X 方向朝外、Y 方向朝上
    // 繞 Y 軸旋轉 angle 讓四片翼朝不同方向
    fin.rotation.y = angle
    fin.position.y = 0.1
    g.add(fin)
  }

  return g
}

const rocket = makeRocket()
rocket.position.set(0, 2.4, 0)
scene.add(rocket)

// ── 引擎光源 ──────────────────────────────────────────────────────────────────
const engineLight = new THREE.PointLight(0xff7700, 0, 25)
rocket.add(engineLight)

const glowMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.3, 12, 12),
  new THREE.MeshBasicMaterial({ color: 0xffcc44, transparent: true, opacity: 0 })
)
glowMesh.position.y = -0.45
rocket.add(glowMesh)

// ── 排氣粒子（主火焰）──────────────────────────────────────────────────────────
const EX = 3000
const exPos    = new Float32Array(EX * 3)
const exVelArr = new Float32Array(EX * 3)
const exLife   = new Float32Array(EX)
const exMaxL   = new Float32Array(EX)
const exSz     = new Float32Array(EX)

function resetEx(i, ry) {
  const r = Math.random() * 0.18
  const a = Math.random() * Math.PI * 2
  exPos[i*3]   = Math.cos(a) * r
  exPos[i*3+1] = ry - 0.45
  exPos[i*3+2] = Math.sin(a) * r
  const spread = 0.06
  exVelArr[i*3]   = (Math.random()-0.5) * spread
  exVelArr[i*3+1] = -(1.5 + Math.random() * 4.0)
  exVelArr[i*3+2] = (Math.random()-0.5) * spread
  exMaxL[i] = 0.3 + Math.random() * 0.5
  exLife[i]  = exMaxL[i]
  exSz[i]    = 1.0 + Math.random() * 3.5
}
for (let i = 0; i < EX; i++) { resetEx(i, 2.4); exLife[i] = Math.random() * exMaxL[i] }

const exGeo = new THREE.BufferGeometry()
exGeo.setAttribute('position', new THREE.BufferAttribute(exPos, 3))
exGeo.setAttribute('aLife',    new THREE.BufferAttribute(exLife, 1))
exGeo.setAttribute('aSize',    new THREE.BufferAttribute(exSz, 1))

const exMat = new THREE.ShaderMaterial({
  uniforms: { uOn: { value: 0 } },
  vertexShader: `
    attribute float aLife; attribute float aSize; varying float vLife;
    void main(){
      vLife = aLife;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * aLife * (280.0 / -mv.z);
      gl_Position  = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform float uOn; varying float vLife;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d > 0.5) discard;
      float core = 1.0 - smoothstep(0.0, 0.15, d);
      float glow = 1.0 - smoothstep(0.1, 0.5, d);
      float a = (core * 0.9 + glow * 0.5) * vLife * uOn;
      // 核心白→橙→紅漸層
      vec3 col = mix(vec3(1.0,0.22,0.02), vec3(1.0,0.88,0.5), vLife);
      col = mix(col, vec3(1.0,1.0,0.9), core * smoothstep(0.7,1.0,vLife));
      gl_FragColor = vec4(col, a);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
})
scene.add(new THREE.Points(exGeo, exMat))

// ── 火花粒子 ──────────────────────────────────────────────────────────────────
const SP_N = 600
const spPos    = new Float32Array(SP_N * 3)
const spVelArr = new Float32Array(SP_N * 3)
const spLife   = new Float32Array(SP_N)
const spMaxL   = new Float32Array(SP_N)

function resetSpark(i, ry) {
  spPos[i*3]   = (Math.random()-0.5) * 0.3
  spPos[i*3+1] = ry - 0.45
  spPos[i*3+2] = (Math.random()-0.5) * 0.3
  const angle = Math.random() * Math.PI * 2
  const speed = 0.8 + Math.random() * 2.5
  const vDown = -(0.5 + Math.random() * 1.5)
  spVelArr[i*3]   = Math.cos(angle) * speed * 0.5
  spVelArr[i*3+1] = vDown
  spVelArr[i*3+2] = Math.sin(angle) * speed * 0.5
  spMaxL[i] = 0.4 + Math.random() * 0.8
  spLife[i]  = spMaxL[i]
}
for (let i = 0; i < SP_N; i++) { resetSpark(i, 2.4); spLife[i] = Math.random() * spMaxL[i] }

const spGeo = new THREE.BufferGeometry()
spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3))
spGeo.setAttribute('aLife',    new THREE.BufferAttribute(spLife, 1))

const spMat = new THREE.ShaderMaterial({
  uniforms: { uOn: { value: 0 } },
  vertexShader: `
    attribute float aLife; varying float vLife;
    void main(){
      vLife = aLife;
      vec4 mv = modelViewMatrix * vec4(position,1.0);
      gl_PointSize = (1.5 + aLife * 3.0) * (250.0/-mv.z);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform float uOn; varying float vLife;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d > 0.5) discard;
      float a = (1.0 - smoothstep(0.0, 0.5, d)) * vLife * uOn;
      vec3 col = mix(vec3(1.0,0.5,0.0), vec3(1.0,1.0,0.6), vLife);
      gl_FragColor = vec4(col, a * 0.85);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
})
scene.add(new THREE.Points(spGeo, spMat))

// ── 衝擊波環 ──────────────────────────────────────────────────────────────────
const shockwaves = []
function spawnShockwave(ry) {
  const count = 128
  const pos = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2
    pos[i*3]   = Math.cos(a)
    pos[i*3+1] = ry
    pos[i*3+2] = Math.sin(a)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const mat = new THREE.LineBasicMaterial({
    color: 0xff8800, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending,
  })
  const ring = new THREE.LineLoop(geo, mat)
  ring.userData = { life: 1.0, ry }
  scene.add(ring)
  shockwaves.push(ring)
}
let lastShockT = -99

// ── 凝結尾跡 ──────────────────────────────────────────────────────────────────
const TRAIL = 800
const trailPos  = new Float32Array(TRAIL * 3)
const trailLife = new Float32Array(TRAIL)
const trailPtr  = { v: 0 }

for (let i = 0; i < TRAIL; i++) {
  trailPos[i*3] = 0; trailPos[i*3+1] = -999; trailPos[i*3+2] = 0
  trailLife[i] = 0
}
const trailGeo = new THREE.BufferGeometry()
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3))
trailGeo.setAttribute('aLife',    new THREE.BufferAttribute(trailLife, 1))

const trailMat = new THREE.ShaderMaterial({
  uniforms: { uOn: { value: 0 } },
  vertexShader: `
    attribute float aLife; varying float vLife;
    void main(){
      vLife = aLife;
      vec4 mv = modelViewMatrix * vec4(position,1.0);
      gl_PointSize = (2.0 + aLife*8.0) * (200.0/-mv.z);
      gl_Position = projectionMatrix*mv;
    }`,
  fragmentShader: `
    uniform float uOn; varying float vLife;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d>0.5) discard;
      float a = (1.0-smoothstep(0.1,0.5,d)) * vLife * 0.28 * uOn;
      gl_FragColor = vec4(0.85,0.88,0.95,a);
    }`,
  transparent: true, depthWrite: false,
})
scene.add(new THREE.Points(trailGeo, trailMat))
let trailTimer = 0

// ── 地面煙霧 ──────────────────────────────────────────────────────────────────
const SM = 600
const smPos    = new Float32Array(SM * 3)
const smVelArr = new Float32Array(SM * 3)
const smLife   = new Float32Array(SM)

for (let i = 0; i < SM; i++) {
  const r = Math.random() * 3.0, a = Math.random() * Math.PI * 2
  smPos[i*3] = Math.cos(a)*r; smPos[i*3+1] = 0.2; smPos[i*3+2] = Math.sin(a)*r
  smVelArr[i*3] = (Math.random()-0.5)*0.4; smVelArr[i*3+1] = 0.06+Math.random()*0.18; smVelArr[i*3+2] = (Math.random()-0.5)*0.4
  smLife[i] = Math.random()
}
const smGeo = new THREE.BufferGeometry()
smGeo.setAttribute('position', new THREE.BufferAttribute(smPos, 3))
smGeo.setAttribute('aLife',    new THREE.BufferAttribute(smLife, 1))
const smMat = new THREE.ShaderMaterial({
  uniforms: { uOn: { value: 0 } },
  vertexShader: `
    attribute float aLife; varying float vLife;
    void main(){
      vLife = aLife;
      vec4 mv = modelViewMatrix * vec4(position,1.0);
      gl_PointSize = (4.0 + aLife*22.0) * (200.0/-mv.z);
      gl_Position = projectionMatrix*mv;
    }`,
  fragmentShader: `
    uniform float uOn; varying float vLife;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d>0.5) discard;
      float a = (1.0-smoothstep(0.15,0.5,d)) * vLife * 0.22 * uOn;
      vec3 col = mix(vec3(0.6,0.55,0.45), vec3(0.4,0.4,0.44), vLife);
      gl_FragColor = vec4(col, a);
    }`,
  transparent: true, depthWrite: false,
})
scene.add(new THREE.Points(smGeo, smMat))

// ── 星星 ──────────────────────────────────────────────────────────────────────
const ST = 2800
const stPos = new Float32Array(ST * 3)
for (let i = 0; i < ST; i++) {
  stPos[i*3]   = (Math.random()-0.5) * 800
  stPos[i*3+1] = 30 + Math.random() * 500
  stPos[i*3+2] = (Math.random()-0.5) * 800
}
const stGeo = new THREE.BufferGeometry()
stGeo.setAttribute('position', new THREE.BufferAttribute(stPos, 3))
const stMat = new THREE.ShaderMaterial({
  uniforms: { uOp: { value: 0 }, uT: { value: 0 } },
  vertexShader: `
    uniform float uT; varying float vTw;
    void main(){
      float s = fract(position.x*13.7+position.z*7.3);
      vTw = 0.55 + 0.45*sin(uT*(1.0+s*3.0)+s*6.28);
      vec4 mv = modelViewMatrix*vec4(position,1.0);
      gl_PointSize = (0.7+s*1.6)*(260.0/-mv.z);
      gl_Position = projectionMatrix*mv;
    }`,
  fragmentShader: `
    uniform float uOp; varying float vTw;
    void main(){
      float d = distance(gl_PointCoord,vec2(0.5));
      if(d>0.5) discard;
      float a = (1.0-smoothstep(0.1,0.5,d))*uOp*(0.4+0.6*vTw);
      gl_FragColor = vec4(0.88,0.93,1.0,a);
    }`,
  transparent: true, depthWrite: false,
})
scene.add(new THREE.Points(stGeo, stMat))

// ── 燈光 ──────────────────────────────────────────────────────────────────────
scene.add(new THREE.AmbientLight(0xffffff, 0.18))
const moon = new THREE.DirectionalLight(0x8899cc, 0.8)
moon.position.set(-6, 12, 5)
scene.add(moon)
scene.add(Object.assign(new THREE.DirectionalLight(0x334466, 0.35), { position: new THREE.Vector3(8, 4, -10) }))

// ── Lenis ─────────────────────────────────────────────────────────────────────
const lenis = new Lenis({ lerp: 0.07 })
let sp = 0
lenis.on('scroll', ({ progress }) => { sp = progress })

// ── DOM ───────────────────────────────────────────────────────────────────────
const openingEl   = document.querySelector('#opening')
const countdownEl = document.querySelector('#countdown')
const atmoHintEl  = document.querySelector('#atmoHint')
const spaceTextEl = document.querySelector('#spaceText')

// ── Helpers ───────────────────────────────────────────────────────────────────
function ss(x) { return x*x*(3-2*x) }
function ph(p, s, e) { return ss(Math.max(0, Math.min((p-s)/(e-s), 1))) }

// ── Particle update ───────────────────────────────────────────────────────────
let lastT = 0

function updateEx(dt, ry, on) {
  const pos  = exGeo.attributes.position.array
  const life = exGeo.attributes.aLife.array
  for (let i = 0; i < EX; i++) {
    if (!on) { life[i] = 0; continue }
    life[i] -= dt * 2.2
    if (life[i] <= 0) {
      resetEx(i, ry)
    } else {
      pos[i*3]   += exVelArr[i*3]   * dt * 60
      pos[i*3+1] += exVelArr[i*3+1] * dt * 60
      pos[i*3+2] += exVelArr[i*3+2] * dt * 60
      // 向外擴散 (熱浮力模擬)
      exVelArr[i*3]   *= 1.008
      exVelArr[i*3+2] *= 1.008
    }
  }
  exGeo.attributes.position.needsUpdate = true
  exGeo.attributes.aLife.needsUpdate    = true
}

function updateSparks(dt, ry, on) {
  const pos  = spGeo.attributes.position.array
  const life = spGeo.attributes.aLife.array
  for (let i = 0; i < SP_N; i++) {
    if (!on) { life[i] = 0; continue }
    life[i] -= dt * 1.6
    if (life[i] <= 0) {
      resetSpark(i, ry)
    } else {
      pos[i*3]   += spVelArr[i*3]   * dt * 60
      pos[i*3+1] += spVelArr[i*3+1] * dt * 60
      pos[i*3+2] += spVelArr[i*3+2] * dt * 60
      spVelArr[i*3+1] -= 0.006  // 重力
    }
  }
  spGeo.attributes.position.needsUpdate = true
  spGeo.attributes.aLife.needsUpdate    = true
}

function updateShockwaves(dt) {
  for (let j = shockwaves.length - 1; j >= 0; j--) {
    const sw = shockwaves[j]
    sw.userData.life -= dt * 1.4
    if (sw.userData.life <= 0) {
      scene.remove(sw)
      shockwaves.splice(j, 1)
      continue
    }
    const s = 1.0 + (1.0 - sw.userData.life) * 6.0
    sw.scale.set(s, 1, s)
    sw.material.opacity = sw.userData.life * 0.7
  }
}

function updateTrail(dt, ry, liftFrac) {
  const pos  = trailGeo.attributes.position.array
  const life = trailGeo.attributes.aLife.array
  // age existing
  for (let i = 0; i < TRAIL; i++) {
    if (life[i] > 0) life[i] -= dt * 0.28
  }
  // spawn new trail points if moving fast enough
  if (liftFrac > 0.05) {
    trailTimer += dt
    if (trailTimer > 0.04) {
      trailTimer = 0
      const idx = trailPtr.v % TRAIL
      pos[idx*3]   = (Math.random()-0.5)*0.3
      pos[idx*3+1] = ry - 0.5
      pos[idx*3+2] = (Math.random()-0.5)*0.3
      life[idx] = 1.0
      trailPtr.v++
    }
  }
  trailGeo.attributes.position.needsUpdate = true
  trailGeo.attributes.aLife.needsUpdate    = true
}

function updateSmoke(dt, on) {
  const pos  = smGeo.attributes.position.array
  const life = smGeo.attributes.aLife.array
  for (let i = 0; i < SM; i++) {
    if (!on) { life[i] = 0; continue }
    life[i] -= dt * 0.28
    if (life[i] <= 0) {
      life[i] = 1.0
      const r = Math.random()*3.0, a = Math.random()*Math.PI*2
      pos[i*3] = Math.cos(a)*r; pos[i*3+1] = 0.2; pos[i*3+2] = Math.sin(a)*r
      smVelArr[i*3] = (Math.random()-0.5)*0.4
      smVelArr[i*3+1] = 0.06+Math.random()*0.18
      smVelArr[i*3+2] = (Math.random()-0.5)*0.4
    } else {
      pos[i*3]   += smVelArr[i*3]   * dt * 28
      pos[i*3+1] += smVelArr[i*3+1] * dt * 28
      pos[i*3+2] += smVelArr[i*3+2] * dt * 28
    }
  }
  smGeo.attributes.position.needsUpdate = true
  smGeo.attributes.aLife.needsUpdate    = true
}

// ── Animate ───────────────────────────────────────────────────────────────────
function animate(time = 0) {
  requestAnimationFrame(animate)
  lenis.raf(time)
  const t  = time * 0.001
  const dt = Math.min(t - lastT, 0.05)
  lastT = t

  // 各段進度
  const igniteP = ph(sp, 0.00, 0.20)   // 點火
  const liftP   = ph(sp, 0.18, 0.48)   // 升空
  const atmoP   = ph(sp, 0.45, 0.70)   // 大氣層
  const spaceP  = ph(sp, 0.68, 0.90)   // 太空
  const revealP = ph(sp, 0.88, 1.00)   // 文字揭示

  // ── 倒數 ──────────────────────────────────────────────────────────────────
  if (sp < 0.20) {
    const n = Math.max(0, Math.round(10 * (1 - sp / 0.20)))
    countdownEl.textContent = n === 0 ? 'IGNITION' : `T − ${n}`
    countdownEl.style.color = n <= 3 ? 'rgba(255,110,30,0.95)' : ''
  }
  openingEl.style.opacity = Math.max(0, 1 - sp / 0.24).toFixed(3)

  // ── 引擎效果 ──────────────────────────────────────────────────────────────
  engineLight.intensity      = igniteP * 10
  glowMesh.material.opacity  = igniteP * 0.95
  exMat.uniforms.uOn.value   = igniteP
  smMat.uniforms.uOn.value   = Math.min(igniteP, 1 - liftP * 2)

  moon.intensity = 0.8 + igniteP * 2.0
  moon.color.setRGB(0.53 + igniteP*0.47, 0.60 + igniteP*0.20, 0.80 - igniteP*0.50)

  // ── 火箭位置 ──────────────────────────────────────────────────────────────
  const ry = 2.4 + liftP * 260 + atmoP * 350 + spaceP * 420
  rocket.position.y = ry
  rocket.rotation.z = Math.sin(t * 4.0) * liftP * (1 - liftP) * 0.035

  const isOn = igniteP > 0.04
  updateEx(dt, ry, isOn)
  updateSparks(dt, ry, isOn)
  updateSmoke(dt, isOn && liftP < 0.30)
  updateTrail(dt, ry, liftP)
  updateShockwaves(dt)
  trailMat.uniforms.uOn.value = liftP > 0.08 ? 1 : 0
  spMat.uniforms.uOn.value = igniteP

  // 衝擊波：點火瞬間和初升階段定期生成
  if (isOn && t - lastShockT > (liftP > 0.05 ? 1.8 : 0.5)) {
    spawnShockwave(rocket.position.y - 0.45)
    lastShockT = t
  }

  // ── 相機 ──────────────────────────────────────────────────────────────────
  // 開場仰拍，升空後跟著上升（比火箭慢一點，讓火箭衝出畫面）
  const camFollow = liftP * 260 * 0.52 + atmoP * 350 * 0.55 + spaceP * 420 * 0.50
  const camZ = 20 + atmoP * 18 + spaceP * 22

  camera.position.set(
    Math.sin(t * 0.06) * (1.2 - spaceP * 1.2),
    4 + camFollow,
    camZ
  )
  camera.lookAt(0, ry + 6, 0)

  // ── Sky & Stars ───────────────────────────────────────────────────────────
  skyMat.uniforms.uP.value   = sp
  stMat.uniforms.uOp.value   = ph(sp, 0.58, 0.80)
  stMat.uniforms.uT.value    = t

  // ── UI ────────────────────────────────────────────────────────────────────
  const atmoShow = Math.max(0, Math.min(atmoP * 4, 1 - (atmoP - 0.55) * 5))
  atmoHintEl.style.opacity  = atmoShow.toFixed(3)
  spaceTextEl.style.opacity = revealP.toFixed(3)

  renderer.render(scene, camera)
}
animate()

// ── Resize ────────────────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})
