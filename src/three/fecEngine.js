// Fe–Fe₃C as an extruded, REALLY sliceable 3D block (pure three.js).
// The 2D diagram is the block's front/back faces; the top is the liquidus
// profile extruded in depth. Cutting at T removes all material above it:
// faces shorten, the cut face shows the phase bands at that temperature,
// and remaining liquid is a translucent pool over the drained liquidus.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { PT, X_MAX, T_MIN, FEC_COL, analyzeFeC, liquidusFeC, primaryFeC } from '../fec/feCData'
import { paintFeC } from '../fec/paintFeC'

const W_X = 3.4, D_Z = 1.1, MODEL_H = 2.1
const T_FLOOR = T_MIN, T_TOP = PT.TmFe + 30
const NX = 256
const TEXW = 1024, TEXH = 64
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

export class FeCEngine {
  constructor(container) {
    this.container = container
    container.style.position = 'relative'
    this.tempToY = (T) => ((T - T_FLOOR) / (T_TOP - T_FLOOR)) * MODEL_H
    this.xToW = (x) => (x / X_MAX - 0.5) * W_X

    const w = container.clientWidth || 600, h = container.clientHeight || 480
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(w, h)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100)
    this.camera.position.set(2.6, 2.2, 4.4)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enablePan = false
    this.controls.minDistance = 2.2
    this.controls.maxDistance = 9
    this.controls.maxPolarAngle = Math.PI * 0.58
    this.controls.target.set(0, MODEL_H * 0.42, 0)
    this.controls.addEventListener('change', () => this.render())

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.95))
    const d1 = new THREE.DirectionalLight(0xffffff, 0.7); d1.position.set(4, 9, 5)
    const d2 = new THREE.DirectionalLight(0xdfe8ff, 0.3); d2.position.set(-6, 5, -5)
    this.scene.add(d1, d2)

    // column data
    this.cols = []
    for (let i = 0; i <= NX; i++) {
      const x = (i / NX) * X_MAX
      this.cols.push({ x, wx: this.xToW(x), yLiq: this.tempToY(liquidusFeC(x)) })
    }

    this.#buildMeshes()
    this.#buildLabels()
    this.setCutT(T_TOP)

    this.ro = new ResizeObserver(() => this.#resize())
    this.ro.observe(container)
    this.raf = 0
    this.#animate()
  }

  #stripGeometry(zA, zB, vScale) {
    // NX+1 column pairs spanning z = zA..zB; y set per cut
    const nV = (NX + 1) * 2
    const pos = new Float32Array(nV * 3), uv = new Float32Array(nV * 2)
    const ind = []
    this.cols.forEach((c, m) => {
      pos[m * 6] = c.wx; pos[m * 6 + 1] = 0; pos[m * 6 + 2] = zA
      pos[m * 6 + 3] = c.wx; pos[m * 6 + 4] = 0; pos[m * 6 + 5] = zB
      uv[m * 4] = m / NX; uv[m * 4 + 1] = 0
      uv[m * 4 + 2] = m / NX; uv[m * 4 + 3] = vScale
      if (m < NX) ind.push(2 * m, 2 * m + 2, 2 * m + 1, 2 * m + 1, 2 * m + 2, 2 * m + 3)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    g.setIndex(ind)
    g.computeVertexNormals()
    return g
  }

  #faceGeometry(z) {
    // vertical face at depth z: columns from floor to dynamic top
    const nV = (NX + 1) * 2
    const pos = new Float32Array(nV * 3), uv = new Float32Array(nV * 2)
    const ind = []
    this.cols.forEach((c, m) => {
      pos[m * 6] = c.wx; pos[m * 6 + 1] = 0; pos[m * 6 + 2] = z
      pos[m * 6 + 3] = c.wx; pos[m * 6 + 4] = c.yLiq; pos[m * 6 + 5] = z
      uv[m * 4] = m / NX; uv[m * 4 + 1] = 0
      uv[m * 4 + 2] = m / NX; uv[m * 4 + 3] = c.yLiq / MODEL_H
      if (m < NX) ind.push(2 * m, 2 * m + 2, 2 * m + 1, 2 * m + 1, 2 * m + 2, 2 * m + 3)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    g.setIndex(ind)
    g.computeVertexNormals()
    return g
  }

  #buildMeshes() {
    // top texture (combined sculpture/section) + pool alpha texture
    this.topCv = document.createElement('canvas'); this.topCv.width = TEXW; this.topCv.height = TEXH
    this.topTex = new THREE.CanvasTexture(this.topCv)
    this.topTex.colorSpace = THREE.SRGBColorSpace
    this.poolCv = document.createElement('canvas'); this.poolCv.width = TEXW; this.poolCv.height = 4
    this.poolTex = new THREE.CanvasTexture(this.poolCv)

    // top surface strip (z front..back)
    this.topGeo = this.#stripGeometry(D_Z / 2, -D_Z / 2, 1)
    this.scene.add(new THREE.Mesh(this.topGeo, new THREE.MeshStandardMaterial({
      map: this.topTex, roughness: 0.85, metalness: 0, side: THREE.DoubleSide,
    })))

    // front/back faces with the full 2D diagram (plot area only)
    const faceTex = new THREE.CanvasTexture(paintFeC({ W: 1400, H: 1000, axes: false }))
    faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 8
    this.faceGeos = [this.#faceGeometry(D_Z / 2), this.#faceGeometry(-D_Z / 2)]
    for (const g of this.faceGeos) {
      this.scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: faceTex, side: THREE.DoubleSide })))
    }

    // end caps (x = 0 and x = 6.7)
    const endMat = new THREE.MeshBasicMaterial({ color: 0xb7bdcb, side: THREE.DoubleSide })
    this.endGeos = []
    for (const i of [0, NX]) {
      const c = this.cols[i]
      const g = new THREE.PlaneGeometry(D_Z, 1)
      g.rotateY(Math.PI / 2)
      const mesh = new THREE.Mesh(g, endMat)
      mesh.position.set(c.wx, 0, 0)
      this.endGeos.push({ mesh, col: c })
      this.scene.add(mesh)
    }

    // liquid pool: top sheet + front/back skirts
    const poolMat = new THREE.MeshBasicMaterial({
      map: this.poolTex, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    })
    this.poolTopGeo = this.#stripGeometry(D_Z / 2, -D_Z / 2, 1)
    this.scene.add(new THREE.Mesh(this.poolTopGeo, poolMat))
    const skirtMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(FEC_COL.L), transparent: true, opacity: 0.32,
      depthWrite: false, side: THREE.DoubleSide,
    })
    this.skirtGeos = [this.#faceGeometry(D_Z / 2), this.#faceGeometry(-D_Z / 2)]
    for (const g of this.skirtGeos) this.scene.add(new THREE.Mesh(g, skirtMat))

    // floor + outline
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W_X, D_Z),
      new THREE.MeshBasicMaterial({ color: 0xd9dde6, side: THREE.DoubleSide }))
    floor.rotation.x = -Math.PI / 2
    floor.position.y = 0.0005
    this.scene.add(floor)
    const o = [[-W_X / 2, D_Z / 2], [W_X / 2, D_Z / 2], [W_X / 2, -D_Z / 2], [-W_X / 2, -D_Z / 2], [-W_X / 2, D_Z / 2]]
    this.scene.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(o.map(([x, z]) => new THREE.Vector3(x, 0, z))),
      new THREE.LineBasicMaterial({ color: 0x475069 })))
  }

  #buildLabels() {
    this.labels = []
    const mk = (text, sub, x, T, minCut = -Infinity) => {
      const el = document.createElement('div')
      el.className = 'tag3d'
      el.style.position = 'absolute'
      el.style.pointerEvents = 'none'
      el.innerHTML = sub ? `${text}<span> ${sub}</span>` : text
      this.container.appendChild(el)
      this.labels.push({ el, worldPos: new THREE.Vector3(this.xToW(x), this.tempToY(T) + 0.06, 0), minCut })
    }
    mk('Fe', `${PT.TmFe}°`, 0, PT.TmFe)
    mk('eutectic', `4.3 · ${PT.Teut}°`, PT.xEut, PT.Teut, PT.Teut)
    mk('Fe₃C', '6.7 wt%C', X_MAX, PT.TmC)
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
    this.cutT = T
    const effT = clamp(T, T_FLOOR, T_TOP)
    const yCut = this.tempToY(effT)

    const setStripY = (geo, yOf) => {
      const p = geo.attributes.position
      this.cols.forEach((c, m) => { const y = yOf(c); p.setY(m * 2, y[0]); p.setY(m * 2 + 1, y[1]) })
      p.needsUpdate = true
    }
    // solid top: both depth rows at min(liq, cut)
    setStripY(this.topGeo, (c) => { const y = Math.min(c.yLiq, yCut); return [y, y] })
    // faces: floor..min(liq,cut); uv follows
    for (const g of this.faceGeos) {
      const p = g.attributes.position, u = g.attributes.uv
      this.cols.forEach((c, m) => {
        const yTop = Math.min(c.yLiq, yCut)
        p.setY(m * 2 + 1, yTop)
        u.setY(m * 2 + 1, yTop / MODEL_H)
      })
      p.needsUpdate = true; u.needsUpdate = true
    }
    // end caps: scale to current height
    for (const { mesh, col } of this.endGeos) {
      const hgt = Math.max(0.0001, Math.min(col.yLiq, yCut))
      mesh.scale.y = hgt
      mesh.position.y = hgt / 2
    }
    // pool: top sheet flat at cut; skirts from min(liq,cut) up to cut
    setStripY(this.poolTopGeo, () => [yCut - 0.002, yCut - 0.002])
    for (const g of this.skirtGeos) {
      const p = g.attributes.position
      this.cols.forEach((c, m) => {
        const yBot = Math.min(c.yLiq, yCut)
        p.setY(m * 2, yBot)
        p.setY(m * 2 + 1, yCut)
      })
      p.needsUpdate = true
    }

    clearTimeout(this._texTimer)
    this._texTimer = setTimeout(() => this.#rebuildTextures(effT), 50)
    this.render()
  }

  #rebuildTextures(effT) {
    const g = this.topCv.getContext('2d')
    const img = g.createImageData(TEXW, TEXH), d = img.data
    const pg = this.poolCv.getContext('2d')
    const pimg = pg.createImageData(TEXW, 4), pd = pimg.data
    const [lr, lg2, lb] = hex(FEC_COL.L)
    for (let xx = 0; xx < TEXW; xx++) {
      const x = (xx / (TEXW - 1)) * X_MAX
      const Tl = liquidusFeC(x)
      let cols
      if (Tl <= effT) {
        // drained liquid — exposed liquidus, coloured by primary phase + contour band
        const band = ((Tl - PT.Teut) / 30 | 0) % 2 ? 1 : 0.85
        const c = hex(FEC_COL[primaryFeC(x)]).map((v) => v * band)
        cols = () => c
        pd[xx * 4] = lr; pd[xx * 4 + 1] = lg2; pd[xx * 4 + 2] = lb; pd[xx * 4 + 3] = 96
        pd[(TEXW + xx) * 4] = lr; pd[(TEXW + xx) * 4 + 1] = lg2; pd[(TEXW + xx) * 4 + 2] = lb; pd[(TEXW + xx) * 4 + 3] = 96
        pd[(2 * TEXW + xx) * 4 + 3] = 96; pd[(2 * TEXW + xx) * 4] = lr; pd[(2 * TEXW + xx) * 4 + 1] = lg2; pd[(2 * TEXW + xx) * 4 + 2] = lb
        pd[(3 * TEXW + xx) * 4 + 3] = 96; pd[(3 * TEXW + xx) * 4] = lr; pd[(3 * TEXW + xx) * 4 + 1] = lg2; pd[(3 * TEXW + xx) * 4 + 2] = lb
      } else {
        // cut through solid/mush — phase bands at this temperature
        const res = analyzeFeC(x, effT)
        if (res.phases.length === 1) {
          const [r, gg, b] = hex(FEC_COL[res.phases[0].name])
          const c = [255 - (255 - r) * 0.35, 255 - (255 - gg) * 0.35, 255 - (255 - b) * 0.35]
          cols = () => c
        } else {
          const c1 = hex(FEC_COL[res.phases[0].name]), c2 = hex(FEC_COL[res.phases[1].name])
          cols = (yy) => ((yy / 6 | 0) % 2 ? c1 : c2).map((v) => 255 - (255 - v) * 0.55)
        }
      }
      for (let yy = 0; yy < TEXH; yy++) {
        const c = cols(yy), o = (yy * TEXW + xx) * 4
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255
      }
    }
    g.putImageData(img, 0, 0)
    pg.putImageData(pimg, 0, 0)
    this.topTex.needsUpdate = true
    this.poolTex.needsUpdate = true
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
