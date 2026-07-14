// Ternary eutectic model built from CURVED surfaces (quadrics), not planes.
//
// Each primary-phase liquidus is a quadric surface T(a,b,c) = Σ Qk·mk(a,b,c),
// mk = [a², b², c², ab, ac, bc], solved (6×6) through six anchor conditions:
//   • its pure-component melting point (corner),
//   • the two binary eutectic points on its adjacent edges,
//   • the ternary eutectic E,
//   • two mid-edge "sag" points that give the binary liquidus its curvature.
// Because a quadric restricted to an edge is exactly the quadratic curve we
// paint on the prism wall, the 3D sheets meet the wall diagrams with perfect
// continuity — the property that makes the model read as one solid.
// The liquidus is max() of the three quadrics: valleys are true conic
// intersections and all three meet at E by construction.

export const SYS = {
  TmA: 1000, TmB: 920, TmC: 1060,
  aE1: 0.45, TE_AB: 780,   // eutectic on A–B edge (fraction of A)
  bE2: 0.50, TE_BC: 810,   // eutectic on B–C edge (fraction of B)
  aE3: 0.40, TE_CA: 850,   // eutectic on C–A edge (fraction of A)
}

// chosen invariant point (fixed, so all three quadrics pass through it)
export const E = { a: 0.35, b: 0.37, c: 0.28 }
export const TE = 705

const SAG = 0.16 // fraction of (Tm − Te) the binary liquidus BULGES above its chord (convex, domed sheets like the reference video)

const mono = ([a, b, c]) => [a * a, b * b, c * c, a * b, a * c, b * c]

function solve6(rows, rhs) { // Gaussian elimination, 6×6
  const M = rows.map((r, i) => [...r, rhs[i]])
  for (let col = 0; col < 6; col++) {
    let piv = col
    for (let r = col + 1; r < 6; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r
    ;[M[col], M[piv]] = [M[piv], M[col]]
    for (let r = 0; r < 6; r++) {
      if (r === col || M[r][col] === 0) continue
      const f = M[r][col] / M[col][col]
      for (let k = col; k <= 6; k++) M[r][k] -= f * M[col][k]
    }
  }
  return M.map((r, i) => r[6] / M[i][i])
}

// anchor points per field: [corner, eutectic1, eutectic2, E, sagMid1, sagMid2]
function fieldQuadric(corner, Tm, eA, TeA, eB, TeB) {
  const mid = (p, q) => [0, 1, 2].map((i) => (p[i] + q[i]) / 2)
  const rows = [corner, eA, eB, [E.a, E.b, E.c], mid(corner, eA), mid(corner, eB)].map(mono)
  const rhs = [Tm, TeA, TeB, TE,
    (Tm + TeA) / 2 + SAG * (Tm - TeA),
    (Tm + TeB) / 2 + SAG * (Tm - TeB)]
  return solve6(rows, rhs)
}

const pA = [1, 0, 0], pB = [0, 1, 0], pC = [0, 0, 1]
const e1p = [SYS.aE1, 1 - SYS.aE1, 0]        // on A–B
const e2p = [0, SYS.bE2, 1 - SYS.bE2]        // on B–C
const e3p = [SYS.aE3, 0, 1 - SYS.aE3]        // on C–A

export const QUAD = {
  a: fieldQuadric(pA, SYS.TmA, e1p, SYS.TE_AB, e3p, SYS.TE_CA),
  b: fieldQuadric(pB, SYS.TmB, e1p, SYS.TE_AB, e2p, SYS.TE_BC),
  c: fieldQuadric(pC, SYS.TmC, e2p, SYS.TE_BC, e3p, SYS.TE_CA),
}

const evalQ = (Q, p) => { const m = mono(p); let s = 0; for (let i = 0; i < 6; i++) s += Q[i] * m[i]; return s }

// Suppress a quadric where its own barycentric coordinate is tiny (foreign
// corners it has no anchors near). τ=0.15 is below every anchor coordinate of
// the field it belongs to, so the penalty is exactly 0 on all anchors, sag
// points, own edges and own valleys — pure extrapolation guard.
const PEN_T = 0.15, PEN_K = 5e4
const pen = (q) => { const d = PEN_T - q; return d > 0 ? PEN_K * d * d * d : 0 }

export function surfTemps(a, b, c) {
  const p = [a, b, c]
  return [evalQ(QUAD.a, p) - pen(a), evalQ(QUAD.b, p) - pen(b), evalQ(QUAD.c, p) - pen(c)]
}
export function primaryPhase(a, b, c) {
  const [A, B, C] = surfTemps(a, b, c)
  return A >= B ? (A >= C ? 0 : 2) : (B >= C ? 1 : 2)
}
export function liquidusT(a, b, c) {
  const s = surfTemps(a, b, c)
  return Math.max(s[0], s[1], s[2])
}

export const E1 = { a: e1p[0], b: e1p[1], c: e1p[2], T: SYS.TE_AB }
export const E2 = { a: e2p[0], b: e2p[1], c: e2p[2], T: SYS.TE_BC }
export const E3 = { a: e3p[0], b: e3p[1], c: e3p[2], T: SYS.TE_CA }

// ---- valley curves: locus T_i = T_j traced from each binary eutectic to E ----
const FIELD_OF_EUT = [[0, 1], [1, 2], [0, 2]] // e1:α-β, e2:β-γ, e3:α-γ
export function valleyPoints(k, n = 40) {
  const eut = [E1, E2, E3][k]
  const [fi, fj] = FIELD_OF_EUT[k]
  const Qs = [QUAD.a, QUAD.b, QUAD.c]
  const start = [eut.a, eut.b, eut.c], end = [E.a, E.b, E.c]
  const dir = [0, 1, 2].map((i) => end[i] - start[i])
  // perpendicular direction within the simplex plane
  const perp = [dir[1] - dir[2], dir[2] - dir[0], dir[0] - dir[1]]
  const pts = []
  for (let s = 0; s <= n; s++) {
    const t = s / n
    const g = [0, 1, 2].map((i) => start[i] + dir[i] * t)
    // refine perpendicular offset u so that T_i(p) = T_j(p), by bisection
    const f = (u) => {
      const p = [0, 1, 2].map((i) => g[i] + perp[i] * u)
      return evalQ(Qs[fi], p) - evalQ(Qs[fj], p)
    }
    let lo = -0.2, hi = 0.2
    if (f(lo) * f(hi) < 0) {
      for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; (f(lo) * f(m) <= 0) ? hi = m : lo = m }
    } else { lo = hi = 0 }
    const u = (lo + hi) / 2
    const p = [0, 1, 2].map((i) => g[i] + perp[i] * u)
    pts.push({ p, T: evalQ(Qs[fi], p) })
  }
  return pts
}

// ---- solidus / solvus (schematic, consistent walls + sections) ----
// max solid solubility (fraction of the OTHER components) at the eutectic temp
export const XSOL = 0.14
// solubility limit at temperature T for a corner whose eutectic temp is Te
export const solvusX = (T, Te) => T >= Te ? XSOL : XSOL * (0.45 + 0.55 * (T - T_FLOOR) / (Te - T_FLOOR))

// ---- geometry mapping ----
export const R = 1.25
const ANG = { A: Math.PI / 2, B: Math.PI * 7 / 6, C: -Math.PI / 6 }
export const CORNER = {
  A: [R * Math.cos(ANG.A), R * Math.sin(ANG.A)],
  B: [R * Math.cos(ANG.B), R * Math.sin(ANG.B)],
  C: [R * Math.cos(ANG.C), R * Math.sin(ANG.C)],
}
export function bary2xz(a, b, c) {
  return [
    a * CORNER.A[0] + b * CORNER.B[0] + c * CORNER.C[0],
    a * CORNER.A[1] + b * CORNER.B[1] + c * CORNER.C[1],
  ]
}
export const T_FLOOR = 560
export const T_TOP = 1100
export const Y_SCALE = 2.0 / (SYS.TmC - T_FLOOR)
export const tempToY = (T) => (T - T_FLOOR) * Y_SCALE
export function worldAt(a, b, c, T) {
  const [x, z] = bary2xz(a, b, c)
  return [x, tempToY(T), z]
}

// video palette: saturated flat colours — liquid blue, solids red/green/yellow
export const PHASE_HEX = ['#e02a1c', '#28b40e', '#d9c400'] // α β γ
export const LIQ_HEX = '#2b4bff'
