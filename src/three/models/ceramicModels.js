// MAS and AZS wrapped as SpaceEngine models.
// Liquidus = inverse-distance interpolation anchored at the CITED points
// (corner melting points, compound melting points, binary eutectics, ternary
// invariants) — anchors exact, curvature between them schematic.
// Primary fields = nearest compound/corner, drawn with the SAME hatch
// patterns as the 2D CeramicDiagram so 2D and 3D read as one system.
import { SYSTEMS, PHASES } from '../../data/ceramicSystems'
import { onPattern } from '../../components/CeramicDiagram'

const LIQ = '#2b4bff'
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

function buildModel(system) {
  const corners3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  const centroid = (keys) => {
    const m = Object.fromEntries(system.compounds.map((c) => [c.key, c.x]))
    system.corners.forEach((c, i) => { m[c.key] = corners3[i] })
    const pts = keys.map((k) => m[k]).filter(Boolean)
    return [0, 1, 2].map((i) => pts.reduce((a, p) => a + p[i], 0) / pts.length)
  }
  const anchors = [
    ...system.corners.map((c, i) => ({ x: corners3[i], T: c.mp })),
    ...system.compounds.map((c) => ({ x: c.x, T: c.mp })),
    ...system.binaries.map((b) => ({ x: b.x, T: b.T })),
    ...system.invariants.map((v) => ({ x: v.x || centroid(v.solids), T: v.T })),
  ]
  const sites = [
    ...system.corners.map((c, i) => ({ key: c.key, x: corners3[i] })),
    ...system.compounds.map((c) => ({ key: c.key, x: c.x })),
  ]
  const liquidus = (a, b, c) => {
    let num = 0, den = 0
    for (const an of anchors) {
      const d = (a - an.x[0]) ** 2 + (b - an.x[1]) ** 2 + (c - an.x[2]) ** 2 + 1e-4
      const w = 1 / (d * d); num += w * an.T; den += w
    }
    return num / den
  }
  const nearest = (a, b, c) => {
    let k = sites[0].key, bd = Infinity
    for (const s of sites) {
      const d = (a - s.x[0]) ** 2 + (b - s.x[1]) ** 2 + (c - s.x[2]) ** 2
      if (d < bd) { bd = d; k = s.key }
    }
    return k
  }

  const Tmax = Math.max(...system.corners.map((c) => c.mp))
  const Tinv = Math.min(...system.invariants.map((v) => v.T))
  const Tfloor = Math.round(Tinv - 130)
  const Ttop = Tmax + 40

  // shared per-pixel painter: phase pattern map, optionally banded by T
  const paintPhases = (S, pad, { bands, lightness }) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = S
    const g = cv.getContext('2d')
    const A = [S / 2, pad], B = [pad, S - pad], C = [S - pad, S - pad]
    const det = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
    const img = g.createImageData(S, S), d = img.data
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const a = ((B[1] - C[1]) * (x + 0.5 - C[0]) + (C[0] - B[0]) * (y + 0.5 - C[1])) / det
      const b = ((C[1] - A[1]) * (x + 0.5 - C[0]) + (A[0] - C[0]) * (y + 0.5 - C[1])) / det
      const c = 1 - a - b, o = (y * S + x) * 4
      if (a < -0.004 || b < -0.004 || c < -0.004) { d[o + 3] = 0; continue }
      const ph = PHASES[nearest(a, b, c)]
      const [r, gg, bb] = hex(ph.color)
      let t = onPattern(ph.pat, x, y) ? lightness - 0.3 : lightness
      let band = 1
      if (bands) band = ((liquidus(a, b, c) - Tinv) / 60 | 0) % 2 ? 1 : 0.88
      d[o] = (255 - (255 - r) * (1 - t)) * band
      d[o + 1] = (255 - (255 - gg) * (1 - t)) * band
      d[o + 2] = (255 - (255 - bb) * (1 - t)) * band
      d[o + 3] = 255
    }
    g.putImageData(img, 0, 0)
    g.strokeStyle = 'rgba(30,38,60,.85)'; g.lineWidth = 3
    g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.lineTo(...C); g.closePath(); g.stroke()
    return { cv, g, A, B, C }
  }

  const paintTop = (S, pad) => {
    const { cv, g, A, B, C } = paintPhases(S, pad, { bands: true, lightness: 0.48 })
    const xy = (p) => [p[0] * A[0] + p[1] * B[0] + p[2] * C[0], p[0] * A[1] + p[1] * B[1] + p[2] * C[1]]
    for (const inv of system.invariants) {
      const [px, py] = xy(inv.x || centroid(inv.solids))
      g.fillStyle = inv.type === 'eutectic' ? '#a855f7' : '#0071e3'
      g.strokeStyle = '#fff'; g.lineWidth = 2
      g.beginPath(); g.arc(px, py, S / 110, 0, 7); g.fill(); g.stroke()
    }
    return cv
  }

  const paintSection = (T, S, pad) => paintPhases(S, pad, { bands: false, lightness: 0.58 }).cv

  // wall k: the ACTUAL binary diagram of that edge — line compounds at their
  // stoichiometric compositions, cited eutectic isotherms per segment,
  // L+X hatched fields between liquidus and isotherm, and labelled two-phase
  // assemblages below. Canvas LEFT = corner k+1 (the engine mirrors faces).
  const paintWall = (k) => {
    const W = 720, H = 720
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H
    const g = cv.getContext('2d')
    const iR = k, iL = (k + 1) % 3
    const cR = system.corners[iR], cL = system.corners[iL]
    const pL = corners3[iL], pR = corners3[iR]
    const opp = 3 - iL - iR
    const py = (T) => ((Ttop - T) / (Ttop - Tfloor)) * H
    const liqAt = (u) => liquidus(...[0, 1, 2].map((i) => pL[i] + (pR[i] - pL[i]) * u))
    const lab = (text, x, y, size = 18, col = '#1a2340') => {
      g.font = `700 ${size}px system-ui`; g.textAlign = 'center'
      g.lineWidth = size / 4.5; g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineJoin = 'round'
      g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y)
    }

    g.fillStyle = '#f6f7f9'; g.fillRect(0, 0, W, H)

    // items along the edge: left corner phase, on-edge compounds, right corner
    const edgeComps = system.compounds
      .filter((c) => c.x[opp] < 0.02)
      .map((c) => ({ key: c.key, u: c.x[iR], mp: c.mp }))
      .sort((a, b) => a.u - b.u)
    const items = [
      { key: cL.key, u: 0, mp: cL.mp },
      ...edgeComps,
      { key: cR.key, u: 1, mp: cR.mp },
    ]
    const eutectics = system.binaries
      .filter((bn) => bn.x[opp] < 0.02)
      .map((bn) => ({ u: bn.x[iR], T: bn.T }))

    // liquid above the liquidus
    g.fillStyle = 'rgba(43,75,255,.20)'
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0)
    for (let i = 96; i >= 0; i--) g.lineTo((i / 96) * W, py(liqAt(i / 96)))
    g.closePath(); g.fill()

    // per segment (between adjacent items): isotherm, L+X hatch, X+Y field
    for (let s = 0; s < items.length - 1; s++) {
      const a = items[s], b = items[s + 1]
      const inSeg = eutectics.filter((e) => e.u >= a.u - 0.01 && e.u <= b.u + 0.01)
      const Te = inSeg.length ? Math.min(...inSeg.map((e) => e.T)) : Math.min(a.mp, b.mp) - 150
      const x0 = a.u * W, x1 = b.u * W, ye = py(Te)
      // mushy L+X zone: between liquidus and isotherm (hatched)
      g.save()
      g.beginPath(); g.moveTo(x0, ye); g.lineTo(x1, ye)
      for (let i = 24; i >= 0; i--) { const u = a.u + (b.u - a.u) * i / 24; g.lineTo(u * W, Math.min(py(liqAt(u)), ye)) }
      g.closePath(); g.clip()
      g.fillStyle = 'rgba(43,75,255,.10)'; g.fillRect(x0, 0, x1 - x0, H)
      g.strokeStyle = 'rgba(43,75,255,.4)'; g.lineWidth = 3
      for (let x = x0 - H; x < x1; x += 13) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + H, 0); g.stroke() }
      g.restore()
      // isotherm line + temperature
      g.strokeStyle = 'rgba(20,28,55,.85)'; g.lineWidth = 2.4
      g.beginPath(); g.moveTo(x0, ye); g.lineTo(x1, ye); g.stroke()
      if (inSeg.length) lab(`${Te}°`, (x0 + x1) / 2, ye - 10, 15)
      // subsolidus two-phase assemblage
      const t1 = PHASES[a.key], t2 = PHASES[b.key]
      g.fillStyle = 'rgba(120,128,150,.10)'
      g.fillRect(x0, ye, x1 - x0, H - ye)
      if (x1 - x0 > 70) lab(`${t1.name} + ${t2.name}`, (x0 + x1) / 2, (ye + H) / 2, 14, '#454f68')
    }

    // liquidus curve on top
    g.strokeStyle = 'rgba(20,28,55,.95)'; g.lineWidth = 3.4
    g.beginPath()
    for (let i = 0; i <= 96; i++) { const u = i / 96; const x = u * W, y = py(liqAt(u)); i ? g.lineTo(x, y) : g.moveTo(x, y) }
    g.stroke()

    // line compounds: vertical lines up to the liquidus, coloured + labelled
    for (const c of edgeComps) {
      const x = c.u * W
      g.strokeStyle = PHASES[c.key].color; g.lineWidth = 4
      g.beginPath(); g.moveTo(x, H); g.lineTo(x, py(liqAt(c.u))); g.stroke()
      g.save(); g.translate(x - 7, H - 14); g.rotate(-Math.PI / 2)
      g.font = '700 15px system-ui'; g.textAlign = 'left'
      g.lineWidth = 3.4; g.strokeStyle = 'rgba(255,255,255,.92)'
      g.strokeText(PHASES[c.key].name, 0, 0)
      g.fillStyle = '#1a2340'; g.fillText(PHASES[c.key].name, 0, 0)
      g.restore()
    }
    // eutectic points
    for (const e of eutectics) {
      g.fillStyle = '#fff'; g.strokeStyle = 'rgba(20,28,55,.9)'; g.lineWidth = 2
      g.beginPath(); g.arc(e.u * W, py(e.T), 6, 0, 7); g.fill(); g.stroke()
    }
    lab(`${cL.label} ${cL.mp}°`, 86, py(cL.mp) - 14, 19)
    lab(`${cR.label} ${cR.mp}°`, W - 86, py(cR.mp) - 14, 19)
    lab('L', W / 2, py((Ttop + Math.max(cL.mp, cR.mp)) / 2), 30)
    return cv
  }

  return {
    Tfloor, Ttop, Tmax,
    poolMinT: Tinv,
    liquidColor: LIQ,
    liquidus,
    paintTop, paintSection, paintWall,
    cornerLabels: system.corners.map((c) => ({ text: c.label, sub: `${c.mp}°`, T: c.mp })),
    points: system.invariants.map((v) => ({
      text: v.label.split(' ')[0], sub: `${v.T}°`,
      p: v.x || centroid(v.solids), T: v.T, minCut: v.T,
    })),
  }
}

export const CERAMIC_MODELS = Object.fromEntries(
  Object.entries(SYSTEMS).map(([id, sys]) => [id, buildModel(sys)]))
