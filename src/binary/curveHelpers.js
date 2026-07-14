// Physically-grounded curved phase boundaries.
//
// Liquidus lines follow the van 't Hoff / ideal-solution relation
//   ln x_i = (ΔH_i / R)(1/T_m,i − 1/T)
// so a component's liquidus leaves its melting point with the correct
// curvature. For each branch we fit ΔH_eff so the curve passes through BOTH
// the real melting point and the real invariant (eutectic/peritectic) point —
// giving a true curve anchored to real data, not a straight line.
//
// Solvus lines follow an Arrhenius solubility  ln x = A − Q_eff/(RT).
// Solidus arms and a few non-ideal boundaries use a quadratic bow.
// All temperatures in °C on the API; Kelvin internally.

export const R = 8.314
const K = (c) => c + 273.15
const clamp01 = (x) => Math.max(0, Math.min(1, x))

// ideal-solution isomorphous lens (both phases ideal): exact x_B of each phase
// TmA_C, dHA for component A (x=0 end); TmB_C, dHB for B (x=1 end)
export function idealLens(TmA_C, dHA, TmB_C, dHB) {
  const TmA = K(TmA_C), TmB = K(TmB_C)
  return (TC) => {
    const T = K(TC)
    const kA = Math.exp((dHA / R) * (1 / T - 1 / TmA))   // x_A^solid / x_A^liquid
    const kB = Math.exp((dHB / R) * (1 / T - 1 / TmB))   // x_B^solid / x_B^liquid
    const xBl = (1 - kA) / (kB - kA)
    return { xLiq: clamp01(xBl), xSol: clamp01(kB * xBl) }
  }
}

// van 't Hoff liquidus branch for a crystallising component, fitted through its
// melting point AND an anchor point (T_a, x_a). side 'A' → x = 1 − x_A (left
// branch); side 'B' → x = x_B (right branch). Returns x(T °C).
export function vhBranch(Tm_C, side, Ta_C, xa) {
  const Tm = K(Tm_C), Ta = K(Ta_C)
  const xiA = side === 'A' ? (1 - xa) : xa                // mole fraction of the crystallising comp at the anchor
  const c = Math.log(xiA) / (1 / Tm - 1 / Ta)            // = ΔH_eff / R (Kelvin)
  return (TC) => {
    const xi = Math.exp(c * (1 / Tm - 1 / K(TC)))
    return clamp01(side === 'A' ? 1 - xi : xi)
  }
}

// Arrhenius solvus fitted through (T_hi, x_hi) and (T_lo, x_lo). Curved in 1/T.
export function solvus(Thi_C, xHi, Tlo_C, xLo) {
  const Th = K(Thi_C), Tl = K(Tlo_C)
  const QR = Math.log(xHi / xLo) / (1 / Tl - 1 / Th)
  const A = Math.log(xHi) + QR / Th
  return (TC) => clamp01(Math.exp(A - QR / K(TC)))
}

// quadratic-bowed interpolation between anchors (solidus arms, dome sides).
// bow > 0 pulls the curve toward SMALLER x at mid-range.
export function arc(T, T1, x1, T2, x2, bow = 0) {
  const t = (T - T1) / (T2 - T1)
  return clamp01(x1 + (x2 - x1) * t - bow * t * (1 - t))
}

// symmetric miscibility dome half-width vs T (binodal or spinodal), from a peak
// (Tc, xc) down to a base temperature. p shapes the dome (≈0.5 → parabola-ish).
export function dome(TC, Tc, base, half, p = 0.5) {
  if (TC >= Tc) return 0
  return half * Math.pow((Tc - TC) / (Tc - base), p)
}
