// Canvas painters for the space model — the video's visual grammar:
//   liquid = solid blue · solids = saturated red/green/yellow
//   L+X two-phase = diagonal blue⊕X stripes · X+Y subsolidus = horizontal stripes
//   three-phase / eutectic mixture = fine speckle
// Every region is computed from the same quadric model (ternaryMath), so the
// wall diagrams, the isothermal sections and the 3D sheets agree exactly.
import {
  SYS, TE, E, E1, E2, E3, surfTemps, liquidusT, primaryPhase, valleyPoints,
  solvusX, XSOL, T_FLOOR, T_TOP, PHASE_HEX, LIQ_HEX,
} from './ternaryMath'

const GREEK = ['α', 'β', 'γ']
// edge k: left corner, right corner, its binary eutectic, adjacent field ids.
// NOTE: painted with the SECOND corner of each world edge (A→B, B→C, C→A) on
// the canvas LEFT. The wall mesh mirrors its texture (scale-x = −1) so that
// text reads correctly from outside the prism; painting the components in
// reversed order means that after that mirror, each melting point still lands
// on its own world corner — readable AND physically consistent.
export const EDGES = [
  { L: 'B', R: 'A', eut: E1, fL: 1, fR: 0, TmL: SYS.TmB, TmR: SYS.TmA },
  { L: 'C', R: 'B', eut: E2, fL: 2, fR: 1, TmL: SYS.TmC, TmR: SYS.TmB },
  { L: 'A', R: 'C', eut: E3, fL: 0, fR: 2, TmL: SYS.TmA, TmR: SYS.TmC },
]
// rgba fill from hex + alpha — the walls are painted translucent (glass case)
const hexA = (h, a) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  return `rgba(${r},${g},${b},${a})`
}
const CORN = { A: [1, 0, 0], B: [0, 1, 0], C: [0, 0, 1] }
const lerp3 = (p, q, t) => [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * t)

function mulberry32(seed) {
  let a = seed
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

function stripes(ctx, w, h, colA, colB, angleDeg, period = 9) {
  ctx.fillStyle = colA; ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = colB; ctx.lineWidth = period / 2
  const a = (angleDeg * Math.PI) / 180, d = Math.hypot(w, h)
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(a)
  for (let x = -d; x <= d; x += period) { ctx.beginPath(); ctx.moveTo(x, -d); ctx.lineTo(x, d); ctx.stroke() }
  ctx.restore()
}
function speckle(ctx, w, h, base, dots, seed = 7, density = 0.35) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h)
  const rnd = mulberry32(seed), n = w * h * density / 9
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = dots[(rnd() * dots.length) | 0]
    ctx.fillRect(rnd() * w, rnd() * h, 2.4, 2.4)
  }
}
// build an offscreen pattern tile then use as fill
function makePattern(kind, colA, colB, colC) {
  const t = document.createElement('canvas'); t.width = t.height = 36
  const c = t.getContext('2d')
  if (kind === 'diag') stripes(c, 36, 36, colA, colB, 45)
  else if (kind === 'horiz') stripes(c, 36, 36, colA, colB, 90)
  else speckle(c, 36, 36, colA, [colB, colC ?? colB], 13, 0.5)
  return t
}

const label = (ctx, text, x, y, size = 20) => {
  ctx.font = `700 ${size}px -apple-system, system-ui, sans-serif`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.lineWidth = size / 5; ctx.strokeStyle = 'rgba(10,15,40,.85)'; ctx.lineJoin = 'round'
  ctx.strokeText(text, x, y); ctx.fillStyle = '#fff'; ctx.fillText(text, x, y)
}

// ---------- wall (binary T–x diagram), edge k ----------
export function paintWall(k, W = 640, H = 640) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d')
  const E_ = EDGES[k]
  const pL = CORN[E_.L], pR = CORN[E_.R]
  const py = (T) => ((T_TOP - T) / (T_TOP - T_FLOOR)) * H
  const px = (u) => u * W
  const Tliq = (u) => { const s = surfTemps(...lerp3(pL, pR, u)); return Math.max(s[E_.fL], s[E_.fR]) }
  // eutectic position along edge = 1 − (left corner's coordinate at the eutectic)
  const q = E_.eut
  const ue = 1 - [q.a, q.b, q.c][['A', 'B', 'C'].indexOf(E_.L)]
  const Te = E_.eut.T, ye = py(Te)
  const cL = PHASE_HEX[E_.fL], cR = PHASE_HEX[E_.fR]
  const gL = GREEK[E_.fL], gR = GREEK[E_.fR]

  // 1. liquid everywhere — translucent: the wall is a glass face, the opaque
  // liquidus sculpture inside stays visible through it
  g.fillStyle = hexA(LIQ_HEX, 0.20); g.fillRect(0, 0, W, H)

  const liqPath = (from, to, n = 48) => { for (let i = 0; i <= n; i++) { const u = from + (to - from) * i / n; g.lineTo(px(u), py(Tliq(u))) } }
  const solidusPts = (corner) => { // [top, knee] control for quadratic
    const x0 = corner === 'L' ? 0 : W, Tm = corner === 'L' ? E_.TmL : E_.TmR
    const xs = corner === 'L' ? px(XSOL) : px(1 - XSOL)
    return { x0, yTop: py(Tm), xs, cpx: x0 + (xs - x0) * 0.25, cpy: py(Tm) + (ye - py(Tm)) * 0.55 }
  }
  const solvusX_ = (corner, T) => {
    const sx = solvusX(T, Te)
    return corner === 'L' ? px(sx) : px(1 - sx)
  }

  // 2. two-phase lenses L+α / L+β (diagonal stripes blue⊕colour, translucent)
  for (const side of ['L', 'R']) {
    const s = solidusPts(side), col = side === 'L' ? cL : cR
    const u0 = side === 'L' ? 0 : 1
    const pat = g.createPattern(makePattern('diag', hexA(LIQ_HEX, 0.30), hexA(col, 0.55)), 'repeat')
    g.save(); g.beginPath()
    g.moveTo(s.x0, s.yTop); liqPath(u0, ue); g.lineTo(px(ue), ye)
    g.lineTo(s.xs, ye); g.quadraticCurveTo(s.cpx, s.cpy, s.x0, s.yTop)
    g.closePath(); g.clip(); g.fillStyle = pat; g.fillRect(0, 0, W, H); g.restore()
  }

  // 3. single-phase solid α / β (solid colour, bounded by solidus+solvus)
  for (const side of ['L', 'R']) {
    const s = solidusPts(side), col = side === 'L' ? cL : cR
    g.save(); g.beginPath()
    g.moveTo(s.x0, s.yTop)
    g.quadraticCurveTo(s.cpx, s.cpy, s.xs, ye)
    // solvus: from (xs, Te) down to narrower at floor
    g.quadraticCurveTo(s.xs, (ye + H) / 2, solvusX_(side, T_FLOOR), H)
    g.lineTo(s.x0, H); g.closePath()
    g.clip(); g.fillStyle = hexA(col, 0.55); g.fillRect(0, 0, W, H); g.restore()
  }

  // 4. sub-eutectic α+β (horizontal stripes, translucent)
  {
    const pat = g.createPattern(makePattern('horiz', hexA(cL, 0.5), hexA(cR, 0.5)), 'repeat')
    g.save(); g.beginPath()
    g.moveTo(px(XSOL), ye)
    g.lineTo(px(1 - XSOL), ye)
    g.quadraticCurveTo(px(1 - XSOL), (ye + H) / 2, solvusX_('R', T_FLOOR), H)
    g.lineTo(solvusX_('L', T_FLOOR), H)
    g.quadraticCurveTo(px(XSOL), (ye + H) / 2, px(XSOL), ye)
    g.closePath(); g.clip(); g.fillStyle = pat; g.fillRect(0, 0, W, H); g.restore()
  }

  // 5. boundary lines
  g.strokeStyle = 'rgba(8,12,35,.9)'; g.lineWidth = 3.4
  g.beginPath(); g.moveTo(px(0), py(Tliq(0))); liqPath(0, 1); g.stroke()          // liquidus
  g.lineWidth = 2.4
  g.beginPath(); g.moveTo(px(XSOL), ye); g.lineTo(px(1 - XSOL), ye); g.stroke()   // isotherm
  for (const side of ['L', 'R']) {
    const s = solidusPts(side)
    g.beginPath(); g.moveTo(s.x0, s.yTop); g.quadraticCurveTo(s.cpx, s.cpy, s.xs, ye); g.stroke()
    g.beginPath(); g.moveTo(s.xs, ye); g.quadraticCurveTo(s.xs, (ye + H) / 2, solvusX_(side, T_FLOOR), H); g.stroke()
  }
  g.fillStyle = '#fff'; g.strokeStyle = 'rgba(8,12,35,.9)'; g.lineWidth = 2.5
  g.beginPath(); g.arc(px(ue), ye, 6, 0, 7); g.fill(); g.stroke()                 // eutectic point

  // 6. labels
  label(g, 'L', W / 2, py((T_TOP + Math.max(E_.TmL, E_.TmR)) / 2), 30)
  label(g, `L+${gL}`, px(Math.max(0.13, ue * 0.42)), py((Tliq(ue * 0.45) + Te) / 2 + 14), 19)
  label(g, `L+${gR}`, px(Math.min(0.9, ue + (1 - ue) * 0.62)), py((Tliq(ue + (1 - ue) * 0.55) + Te) / 2 + 14), 19)
  label(g, gL, px(0.05), py((Te + T_FLOOR) / 2), 22)
  label(g, gR, px(0.95), py((Te + T_FLOOR) / 2), 22)
  label(g, `${gL}+${gR}`, W / 2, py((Te + T_FLOOR) / 2), 21)
  label(g, `${Te}°`, px(ue) + 30, ye - 14, 16)
  return cv
}

// ---------- isothermal section at cutT ----------
// pad: triangle inset. Returns canvas whose triangle A(top) B(bl) C(br)
export function paintSection(cutT, S = 560, pad = 26) {
  const cv = document.createElement('canvas'); cv.width = S; cv.height = S
  const g = cv.getContext('2d')
  const A = [S / 2, pad], B = [pad, S - pad], C = [S - pad, S - pad]
  const xy = (p) => [p[0] * A[0] + p[1] * B[0] + p[2] * C[0], p[0] * A[1] + p[1] * B[1] + p[2] * C[1]]
  const det = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
  const bary = (x, y) => {
    const a = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / det
    const b = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / det
    return [a, b, 1 - a - b]
  }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const PC = PHASE_HEX.map(hex), LC = hex(LIQ_HEX)
  const eutOf = [Math.min(E1.T, E3.T), Math.min(E1.T, E2.T), Math.min(E2.T, E3.T)] // corner A,B,C
  const rnd = mulberry32(99)

  const img = g.createImageData(S, S), d = img.data
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const p = bary(x + 0.5, y + 0.5), o = (y * S + x) * 4
    if (p[0] < -0.004 || p[1] < -0.004 || p[2] < -0.004) { d[o + 3] = 0; continue }
    let col
    const Tl = liquidusT(...p)
    // single-phase solid rims near corners
    let solidCorner = -1
    for (let kk = 0; kk < 3; kk++) if (1 - p[kk] < solvusX(cutT, eutOf[kk])) solidCorner = kk
    if (cutT >= Tl) col = LC
    else if (solidCorner >= 0) col = PC[solidCorner]
    else if (cutT > TE) {
      const f = primaryPhase(...p)
      col = (((x + y) / 8) | 0) % 2 ? LC : PC[f]        // diagonal stripes L+X
    } else {
      const m = Math.min(p[0], p[1], p[2])
      if (m < 0.055) {                                   // edge band: X+Y stripes
        const k = p.indexOf(m)                           // absent component
        const pair = [0, 1, 2].filter((i) => i !== k)
        col = ((y / 7) | 0) % 2 ? PC[pair[0]] : PC[pair[1]]
      } else {                                           // ternary eutectic speckle
        const h = ((x >> 2) * 7349 + (y >> 2) * 1259) % 100
        col = h < 34 ? PC[0] : h < 67 ? PC[1] : PC[2]
        if (h % 7 === 3) col = [244, 244, 244]
      }
    }
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255
  }
  g.putImageData(img, 0, 0)

  // three-phase tie-triangles (speckled), for each valley whose binary Te > cutT > TE
  if (cutT > TE) {
    const edgeCorners = [['A', 'B'], ['B', 'C'], ['C', 'A']]
    for (let k = 0; k < 3; k++) {
      if (cutT >= [E1, E2, E3][k].T) continue
      const vp = valleyPoints(k, 60)
      let Lp = null
      for (let i = 1; i < vp.length; i++) if (vp[i].T <= cutT) {
        const t = (cutT - vp[i - 1].T) / (vp[i].T - vp[i - 1].T || 1)
        Lp = [0, 1, 2].map((j) => vp[i - 1].p[j] + (vp[i].p[j] - vp[i - 1].p[j]) * t); break
      }
      if (!Lp) continue
      const [cA, cB] = edgeCorners[k].map((n) => CORN[n])
      const sx = solvusX(cutT, [E1, E2, E3][k].T)
      const S1 = lerp3(cA, cB, sx), S2 = lerp3(cB, cA, sx)
      const pat = g.createPattern(makePattern('speck', '#f2f2f2', LIQ_HEX, PHASE_HEX[k === 0 ? 0 : k === 1 ? 1 : 2]), 'repeat')
      g.save(); g.beginPath()
      g.moveTo(...xy(Lp)); g.lineTo(...xy(S1)); g.lineTo(...xy(S2)); g.closePath()
      g.clip(); g.fillStyle = pat; g.fillRect(0, 0, S, S)
      g.restore()
      g.strokeStyle = 'rgba(8,12,35,.75)'; g.lineWidth = 1.6
      g.beginPath(); g.moveTo(...xy(Lp)); g.lineTo(...xy(S1)); g.lineTo(...xy(S2)); g.closePath(); g.stroke()
    }
  }

  g.strokeStyle = 'rgba(8,12,35,.85)'; g.lineWidth = 3
  g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.lineTo(...C); g.closePath(); g.stroke()
  return cv
}
export const SECTION_UV = (S = 560, pad = 26) => ({
  A: [0.5, 1 - pad / S], B: [pad / S, pad / S], C: [1 - pad / S, pad / S],
})

// ---------- liquidus top-surface texture, painted in barycentric space ----------
// Same triangle layout as paintSection (A top, B bottom-left, C bottom-right),
// mapped onto the curved sheet via barycentric UVs — so field colours,
// temperature contour bands, valley curves and E are pixel-exact with zero
// interpolation artifacts at field boundaries.
export function paintLiquidusTop(S = 1024, pad = 26) {
  const cv = document.createElement('canvas'); cv.width = S; cv.height = S
  const g = cv.getContext('2d')
  const A = [S / 2, pad], B = [pad, S - pad], C = [S - pad, S - pad]
  const xy = (p) => [p[0] * A[0] + p[1] * B[0] + p[2] * C[0], p[0] * A[1] + p[1] * B[1] + p[2] * C[1]]
  const det = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
  const bary = (x, y) => {
    const a = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / det
    const b = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / det
    return [a, b, 1 - a - b]
  }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const PC = PHASE_HEX.map(hex)

  const img = g.createImageData(S, S), d = img.data
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const p = bary(x + 0.5, y + 0.5), o = (y * S + x) * 4
    if (p[0] < -0.004 || p[1] < -0.004 || p[2] < -0.004) { d[o + 3] = 0; continue }
    const f = primaryPhase(...p)
    const T = liquidusT(...p)
    const band = ((T - TE) / 25 | 0) % 2 ? 1 : 0.84   // isotherm contour bands
    const c = PC[f]
    d[o] = c[0] * band; d[o + 1] = c[1] * band; d[o + 2] = c[2] * band; d[o + 3] = 255
  }
  g.putImageData(img, 0, 0)

  // cotectic valleys + E, in white — drawn in the same barycentric space so
  // they hug the field boundaries exactly
  g.strokeStyle = '#ffffff'; g.lineWidth = S / 140; g.lineJoin = 'round'; g.lineCap = 'round'
  for (let k = 0; k < 3; k++) {
    const vp = valleyPoints(k, 60)
    g.beginPath()
    vp.forEach(({ p }, i) => { const [x, y] = xy(p); i === 0 ? g.moveTo(x, y) : g.lineTo(x, y) })
    g.stroke()
  }
  const [ex, ey] = xy([E.a, E.b, E.c])
  g.fillStyle = '#fff'; g.strokeStyle = 'rgba(8,12,35,.8)'; g.lineWidth = 2.5
  g.beginPath(); g.arc(ex, ey, S / 90, 0, 7); g.fill(); g.stroke()

  g.strokeStyle = 'rgba(8,12,35,.85)'; g.lineWidth = 3
  g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.lineTo(...C); g.closePath(); g.stroke()
  return cv
}
