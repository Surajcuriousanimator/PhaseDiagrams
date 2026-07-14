// Fe–Fe₃C (metastable) diagram data — standard textbook values
// (Callister; ASM Handbook Vol. 3): Tm(Fe) 1538 °C, δ→γ 1394 °C, γ→α 912 °C,
// peritectic 1495 °C (L 0.53 / δ 0.09 / γ 0.17 wt%C),
// eutectic 1147 °C (L 4.30 / γ 2.14, ledeburite),
// eutectoid 727 °C (γ 0.76 / α 0.022, pearlite), Fe₃C at 6.70 wt%C.
// Boundaries are piecewise-linear between these anchor points (standard for
// teaching diagrams; real curves bow slightly).

export const X_MAX = 6.7
export const T_MIN = 400, T_MAX = 1600

export const PT = {
  TmFe: 1538, TdG: 1394, TgA: 912,
  Tper: 1495, xLper: 0.53, xDper: 0.09, xGper: 0.17,
  Teut: 1147, xEut: 4.30, xGeut: 2.14,
  Teid: 727, xEid: 0.76, xAeid: 0.022,
  TmC: 1227,              // metastable Fe₃C liquidus terminus (approx.)
  xC: 6.7,
}

export const FEC_COL = {
  L: '#2b4bff', 'δ': '#d9c400', 'γ': '#28b40e', 'α': '#e02a1c', 'Fe₃C': '#4b5563',
}
export const FEC_NAME = {
  L: 'Liquid', 'δ': 'δ-ferrite (bcc)', 'γ': 'Austenite (fcc)', 'α': 'Ferrite (bcc)', 'Fe₃C': 'Cementite',
}

const lin = (T, T1, x1, T2, x2) => x1 + (x2 - x1) * (T - T1) / (T2 - T1)
const P = PT

// boundary x(T) helpers
export const xLiqD = (T) => lin(T, P.TmFe, 0, P.Tper, P.xLper)          // L/δ liquidus
export const xSolD = (T) => lin(T, P.TmFe, 0, P.Tper, P.xDper)          // δ solidus
export const xLiqG = (T) => lin(T, P.Tper, P.xLper, P.Teut, P.xEut)     // L/γ liquidus
export const xSolG = (T) => lin(T, P.Tper, P.xGper, P.Teut, P.xGeut)    // γ solidus
export const xLiqC = (T) => lin(T, P.Teut, P.xEut, P.TmC, P.xC)         // L/Fe₃C liquidus
export const xDGl = (T) => lin(T, P.TdG, 0, P.Tper, P.xDper)            // δ/(δ+γ)
export const xDGr = (T) => lin(T, P.TdG, 0, P.Tper, P.xGper)            // (δ+γ)/γ
export const xA3 = (T) => lin(T, P.TgA, 0, P.Teid, P.xEid)              // γ/(α+γ)
export const xAG = (T) => lin(T, P.TgA, 0, P.Teid, P.xAeid)             // α/(α+γ)
export const xAcm = (T) => lin(T, P.Teid, P.xEid, P.Teut, P.xGeut)      // γ/(γ+Fe₃C)
export const xSolv = (T) => lin(T, P.Teid, P.xAeid, T_MIN, 0.006)       // α solvus

// liquidus (upper envelope) — used by the 3D block's sculpted top
export function liquidusFeC(x) {
  if (x <= P.xLper) return P.TmFe - (P.TmFe - P.Tper) * x / P.xLper
  if (x <= P.xEut) return P.Tper - (P.Tper - P.Teut) * (x - P.xLper) / (P.xEut - P.xLper)
  return P.Teut + (P.TmC - P.Teut) * (x - P.xEut) / (P.xC - P.xEut)
}
export const primaryFeC = (x) => (x <= P.xLper ? 'δ' : x <= P.xEut ? 'γ' : 'Fe₃C')

// phases present at (x wt%C, T °C): [{ name, frac }] via the lever rule
export function analyzeFeC(x, T) {
  const two = (n1, x1, n2, x2) => {
    const f2 = (x - x1) / (x2 - x1)
    return { region: `${n1} + ${n2}`, phases: [{ name: n1, frac: 1 - f2 }, { name: n2, frac: f2 }] }
  }
  const one = (n) => ({ region: n, phases: [{ name: n, frac: 1 }] })

  if (T > P.Tper) {
    const s = xSolD(T), l = xLiqD(T)
    if (T > P.TmFe || x >= l) return one('L')
    if (x < s) return one('δ')
    return two('δ', s, 'L', l)
  }
  if (T > P.TdG) {
    if (x < xDGl(T)) return one('δ')
    if (x < xDGr(T)) return two('δ', xDGl(T), 'γ', xDGr(T))
    if (x < xSolG(T)) return one('γ')
    if (x < xLiqG(T)) return two('γ', xSolG(T), 'L', xLiqG(T))
    return one('L')
  }
  if (T > P.Teut) {
    if (x < xSolG(T)) return one('γ')
    if (x < xLiqG(T)) return two('γ', xSolG(T), 'L', xLiqG(T))
    if (T <= P.TmC && x >= xLiqC(T)) return two('L', xLiqC(T), 'Fe₃C', P.xC)
    return one('L')
  }
  if (T > P.Teid) {
    if (T <= P.TgA && x < xAG(T)) return one('α')
    if (T <= P.TgA && x < xA3(T)) return two('α', xAG(T), 'γ', xA3(T))
    if (x < xAcm(T)) return one('γ')
    return two('γ', xAcm(T), 'Fe₃C', P.xC)
  }
  if (x < xSolv(T)) return one('α')
  return two('α', xSolv(T), 'Fe₃C', P.xC)
}
