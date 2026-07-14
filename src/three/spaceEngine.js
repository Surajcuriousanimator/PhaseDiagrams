// Pure three.js (no React) engine for a ternary space model as a REAL sliced
// solid. System-agnostic: pass a `model` describing the liquidus + painters.
//   · block top surface: y = min(liquidus(p), T_cut) — actual geometry
//   · walls: strips up to min(edge liquidus, T_cut) — physically shorten
//   · flat cut regions textured with the true isothermal section; un-cut
//     regions show the sculpted liquidus (one combined, pixel-switched map)
//   · liquid = translucent VOLUME: pool surface at T_cut + side skirts down
//     to the liquidus along the prism faces, pinching to zero at the shore
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { bary2xz, CORNER } from './ternaryMath'

const CORN3 = { A: [1, 0, 0], B: [0, 1, 0], C: [0, 0, 1] }
const EDGE_PAIRS = [['A', 'B'], ['B', 'C'], ['C', 'A']]
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const lerp3 = (p, q, t) => [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * t)

const TEX_S = 768
const PADR = 26 / 560
const PAD = TEX_S * PADR
const CA = [TEX_S / 2, PAD], CB = [PAD, TEX_S - PAD], CC = [TEX_S - PAD, TEX_S - PAD]
const baryToPx = (p) => [
  p[0] * CA[0] + p[1] * CB[0] + p[2] * CC[0],
  p[0] * CA[1] + p[1] * CB[1] + p[2] * CC[1],
]
const baryToUV = (p) => { const [x, y] = baryToPx(p); return [x / TEX_S, 1 - y / TEX_S] }

const N_TOP = 180
const M_WALL = 128
const MODEL_H = 2.2

// model = {
//   Tfloor, Ttop, poolMinT, liquidColor,
//   liquidus(a, b, c) -> T,
//   paintTop(S, pad) -> canvas          (sculpted liquidus map)
//   paintSection(T, S, pad) -> canvas   (isothermal section)
//   paintWall(k) -> canvas              (binary face; canvas LEFT = edge's 2nd corner)
//   cornerLabels: [{ text, sub, T }] ×3 (A, B, C)
//   points: [{ text, sub, p: [a,b,c], T, minCut }]
// }
export class SpaceEngine {
  constructor(container, model, opts = {}) {
    this.model = model
    this.opts = opts
    this.container = container
    container.style.position = 'relative'
    this.yF = 0
    this.yT = MODEL_H
    this.tempToY = (T) => ((T - model.Tfloor) / (model.Ttop - model.Tfloor)) * MODEL_H

    const w = container.clientWidth || 600, h = container.clientHeight || 480
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(w, h)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100)
    this.camera.position.set(3.4, 2.7, 4.3)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enablePan = false
    this.controls.minDistance = 2.4
    this.controls.maxDistance = 9
    this.controls.maxPolarAngle = Math.PI * 0.58
    this.controls.target.set(0, MODEL_H * 0.42, 0)
    if (opts.autoRotate) { this.controls.autoRotate = true; this.controls.autoRotateSpeed = 0.8 }
    this.controls.addEventListener('change', () => this.render())

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.95))
    const d1 = new THREE.DirectionalLight(0xffffff, 0.7); d1.position.set(4, 9, 5)
    const d2 = new THREE.DirectionalLight(0xdfe8ff, 0.3); d2.position.set(-6, 5, -5)
    this.scene.add(d1, d2)

    this.#precompute()
    this.#buildMeshes()
    if (opts.labels === false) this.labels = []
    else this.#buildLabels()

    this.setCutT(model.Ttop)

    this.ro = new ResizeObserver(() => this.#resize())
    this.ro.observe(container)
    this.raf = 0
    this.#animate()
  }

  #precompute() {
    const { model } = this
    const sc = model.paintTop(TEX_S, PAD)
    this.sculptData = sc.getContext('2d').getImageData(0, 0, TEX_S, TEX_S)
    const det = (CB[1] - CC[1]) * (CA[0] - CC[0]) + (CC[0] - CB[0]) * (CA[1] - CC[1])
    this.liqPx = new Float32Array(TEX_S * TEX_S)
    for (let y = 0; y < TEX_S; y++) for (let x = 0; x < TEX_S; x++) {
      const a = ((CB[1] - CC[1]) * (x + 0.5 - CC[0]) + (CC[0] - CB[0]) * (y + 0.5 - CC[1])) / det
      const b = ((CC[1] - CA[1]) * (x + 0.5 - CC[0]) + (CA[0] - CC[0]) * (y + 0.5 - CC[1])) / det
      const c = 1 - a - b
      this.liqPx[y * TEX_S + x] = (a < -0.004 || b < -0.004 || c < -0.004) ? -1 : model.liquidus(a, b, c)
    }
    this.topVerts = []
    for (let i = 0; i <= N_TOP; i++) for (let j = 0; j <= N_TOP - i; j++) {
      const a = i / N_TOP, b = j / N_TOP, c = 1 - a - b
      const [x, z] = bary2xz(a, b, c)
      this.topVerts.push({ x, z, yLiq: this.tempToY(model.liquidus(a, b, c)), uv: baryToUV([a, b, c]) })
    }
    this.wallCols = EDGE_PAIRS.map(([n1, n2]) => {
      const cols = []
      for (let m = 0; m <= M_WALL; m++) {
        const t = m / M_WALL
        const p = lerp3(CORN3[n1], CORN3[n2], t)
        const [x, z] = bary2xz(...p)
        cols.push({ x, z, yLiq: this.tempToY(model.liquidus(...p)), t })
      }
      return cols
    })
  }

  #buildMeshes() {
    const { model } = this
    const idx = (i, j) => (i * (2 * N_TOP + 3 - i)) / 2 + j

    this.combinedCv = document.createElement('canvas')
    this.combinedCv.width = this.combinedCv.height = TEX_S
    this.combinedTex = new THREE.CanvasTexture(this.combinedCv)
    this.combinedTex.colorSpace = THREE.SRGBColorSpace
    this.combinedTex.anisotropy = 8
    this.lakeCv = document.createElement('canvas')
    this.lakeCv.width = this.lakeCv.height = TEX_S
    this.lakeTex = new THREE.CanvasTexture(this.lakeCv)
    this.lakeTex.colorSpace = THREE.SRGBColorSpace

    // top surface (dynamic y)
    {
      const nV = this.topVerts.length
      const pos = new Float32Array(nV * 3), uv = new Float32Array(nV * 2)
      this.topVerts.forEach((v, k) => {
        pos[k * 3] = v.x; pos[k * 3 + 1] = v.yLiq; pos[k * 3 + 2] = v.z
        uv[k * 2] = v.uv[0]; uv[k * 2 + 1] = v.uv[1]
      })
      const ind = []
      for (let i = 0; i < N_TOP; i++) for (let j = 0; j < N_TOP - i; j++) {
        ind.push(idx(i, j), idx(i + 1, j), idx(i, j + 1))
        if (j < N_TOP - i - 1) ind.push(idx(i, j + 1), idx(i + 1, j), idx(i + 1, j + 1))
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
      g.setIndex(ind)
      g.computeVertexNormals()
      this.topGeo = g
      this.scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({
        map: this.combinedTex, roughness: 0.85, metalness: 0, side: THREE.DoubleSide,
      })))
    }

    // walls + liquid side-skirts (both dynamic strips over the same columns)
    const liquidMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(model.liquidColor), transparent: true, opacity: 0.32,
      depthWrite: false, side: THREE.DoubleSide,
    })
    this.wallGeos = []
    this.skirtGeos = []
    this.wallCols.forEach((cols, k) => {
      const mkStrip = () => {
        const nV = (M_WALL + 1) * 2
        const pos = new Float32Array(nV * 3), uv = new Float32Array(nV * 2)
        const ind = []
        cols.forEach((c, m) => {
          pos[m * 6] = c.x; pos[m * 6 + 1] = this.yF; pos[m * 6 + 2] = c.z
          pos[m * 6 + 3] = c.x; pos[m * 6 + 4] = c.yLiq; pos[m * 6 + 5] = c.z
          uv[m * 4] = 1 - c.t; uv[m * 4 + 1] = 0
          uv[m * 4 + 2] = 1 - c.t; uv[m * 4 + 3] = (c.yLiq - this.yF) / MODEL_H
          if (m < M_WALL) ind.push(2 * m, 2 * m + 2, 2 * m + 1, 2 * m + 1, 2 * m + 2, 2 * m + 3)
        })
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
        g.setIndex(ind)
        g.computeVertexNormals()
        return g
      }
      const wg = mkStrip()
      this.wallGeos.push(wg)
      const tex = new THREE.CanvasTexture(model.paintWall(k))
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
      this.scene.add(new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })))
      const sg = mkStrip()                      // liquid skirt: bottom follows the cut solid, top = pool level
      this.skirtGeos.push(sg)
      this.scene.add(new THREE.Mesh(sg, liquidMat))
    })

    const flatTri = () => {
      const g = new THREE.BufferGeometry()
      const pos = [], uv = []
      for (const k of ['A', 'B', 'C']) {
        const [x, z] = bary2xz(...CORN3[k])
        pos.push(x, 0, z); uv.push(...baryToUV(CORN3[k]))
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      g.setIndex([0, 2, 1]); g.computeVertexNormals()
      return g
    }

    const floorTex = new THREE.CanvasTexture(model.paintSection(model.Tfloor, TEX_S, PAD))
    floorTex.colorSpace = THREE.SRGBColorSpace; floorTex.anisotropy = 8
    const floorMesh = new THREE.Mesh(flatTri(),
      new THREE.MeshBasicMaterial({ map: floorTex, side: THREE.DoubleSide }))
    floorMesh.position.y = this.yF + 0.001
    this.scene.add(floorMesh)

    this.lakeMesh = new THREE.Mesh(flatTri(), new THREE.MeshBasicMaterial({
      map: this.lakeTex, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }))
    this.scene.add(this.lakeMesh)

    const basePts = ['A', 'B', 'C', 'A'].map((n) => new THREE.Vector3(CORNER[n][0], this.yF, CORNER[n][1]))
    this.scene.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(basePts),
      new THREE.LineBasicMaterial({ color: 0x475069 })))
  }

  #buildLabels() {
    const { model } = this
    this.labels = []
    const mk = (text, sub, worldPos) => {
      const el = document.createElement('div')
      el.className = 'tag3d'
      el.style.position = 'absolute'
      el.style.pointerEvents = 'none'
      el.innerHTML = sub ? `${text}<span> ${sub}</span>` : text
      this.container.appendChild(el)
      const entry = { el, worldPos: new THREE.Vector3(...worldPos), visible: true, minCut: -Infinity }
      this.labels.push(entry)
      return entry
    }
    ;['A', 'B', 'C'].forEach((n, i) => {
      const cl = model.cornerLabels[i]
      mk(cl.text, cl.sub, [CORNER[n][0], this.tempToY(cl.T) + 0.1, CORNER[n][1]])
    })
    for (const pt of model.points || []) {
      const [x, z] = bary2xz(...pt.p)
      const entry = mk(pt.text, pt.sub, [x, this.tempToY(pt.T), z])
      entry.minCut = pt.minCut ?? -Infinity
    }
  }

  #updateLabels() {
    const w = this.container.clientWidth, h = this.container.clientHeight
    const v = new THREE.Vector3()
    for (const l of this.labels) {
      v.copy(l.worldPos).project(this.camera)
      const vis = this.cutT > l.minCut && v.z < 1
      l.el.style.display = vis ? '' : 'none'
      if (vis) {
        l.el.style.left = `${(v.x * 0.5 + 0.5) * w}px`
        l.el.style.top = `${(-v.y * 0.5 + 0.5) * h}px`
        l.el.style.transform = 'translate(-50%, -120%)'
      }
    }
  }

  setCutT(T) {
    const { model } = this
    this.cutT = T
    const effT = clamp(T, model.Tfloor, model.Ttop)
    const yCut = this.tempToY(effT)

    const pos = this.topGeo.attributes.position
    this.topVerts.forEach((v, k) => pos.setY(k, Math.min(v.yLiq, yCut)))
    pos.needsUpdate = true
    this.topGeo.computeVertexNormals()

    this.wallGeos.forEach((g, k) => {
      const p = g.attributes.position, u = g.attributes.uv
      this.wallCols[k].forEach((c, m) => {
        const yTop = Math.min(c.yLiq, yCut)
        p.setY(m * 2 + 1, yTop)
        u.setY(m * 2 + 1, (yTop - this.yF) / MODEL_H)
      })
      p.needsUpdate = true; u.needsUpdate = true
    })

    // liquid volume side-skirts: from the cut solid surface up to pool level;
    // zero height (invisible) wherever the liquidus is above the cut
    const poolVisible = !this.opts.noLiquid && effT > model.poolMinT
    this.skirtGeos.forEach((g, k) => {
      const p = g.attributes.position
      this.wallCols[k].forEach((c, m) => {
        const yBot = Math.min(c.yLiq, yCut)
        p.setY(m * 2, yBot)
        p.setY(m * 2 + 1, poolVisible ? yCut : yBot)
      })
      p.needsUpdate = true
    })

    this.lakeMesh.position.y = yCut - 0.002
    this.lakeMesh.visible = poolVisible

    clearTimeout(this._texTimer)
    this._texTimer = setTimeout(() => this.#rebuildTextures(effT), 50)
    this.render()
  }

  #rebuildTextures(effT) {
    const { model } = this
    const sec = model.paintSection(effT, TEX_S, PAD)
    const secData = sec.getContext('2d').getImageData(0, 0, TEX_S, TEX_S)
    const out = new ImageData(TEX_S, TEX_S)
    const lake = new ImageData(TEX_S, TEX_S)
    const sd = this.sculptData.data, xd = secData.data, od = out.data, ld = lake.data
    const [lr, lg, lb] = [1, 3, 5].map((i) => parseInt(model.liquidColor.slice(i, i + 2), 16))
    for (let i = 0; i < this.liqPx.length; i++) {
      const T = this.liqPx[i], o = i * 4
      if (T < 0) continue
      if (T <= effT) {
        od[o] = sd[o]; od[o + 1] = sd[o + 1]; od[o + 2] = sd[o + 2]; od[o + 3] = sd[o + 3]
        ld[o] = lr; ld[o + 1] = lg; ld[o + 2] = lb; ld[o + 3] = 96
      } else {
        od[o] = xd[o]; od[o + 1] = xd[o + 1]; od[o + 2] = xd[o + 2]; od[o + 3] = xd[o + 3]
      }
    }
    this.combinedCv.getContext('2d').putImageData(out, 0, 0)
    this.lakeCv.getContext('2d').putImageData(lake, 0, 0)
    this.combinedTex.needsUpdate = true
    this.lakeTex.needsUpdate = true
    this.texReady = true
    this.onTexUpdate?.()                 // notify listeners (e.g. the 2D top view)
    this.render()
  }

  render() {
    this.renderer.render(this.scene, this.camera)
    this.#updateLabels()
  }

  #animate() {
    this.raf = requestAnimationFrame(() => this.#animate())
    this.controls.update()
  }

  #resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight
    if (!w || !h) return
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
    this.render()
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    clearTimeout(this._texTimer)
    this.ro.disconnect()
    this.controls.dispose()
    this.labels.forEach((l) => l.el.remove())
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose()
      if (o.material) { (o.material.map ?? {}).dispose?.(); o.material.dispose() }
    })
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
