// Real binary systems, each illustrating one classic reaction type.
// Melting points, fusion enthalpies and invariant (eutectic/peritectic/…)
// temperatures & compositions are real standard values. Liquidus lines are
// CURVED via the van 't Hoff ideal-solution relation, fitted through the real
// melting point and the real invariant point; solvus lines are Arrhenius
// curves; solidus arms are gently bowed. No boundary is a straight line.
// x = 0 is the LEFT element, x = 1 the RIGHT element; composition axis is at%.
import { idealLens, vhBranch, solvus, arc } from './curveHelpers.js'

export const PHK = {
  L: { name: 'L', color: '#2b4bff', liquid: true },
  L1: { name: 'L₁', color: '#2b4bff', liquid: true },
  L2: { name: 'L₂', color: '#38b6ff', liquid: true },
  a: { name: 'α', color: '#e02a1c', liquid: false },
  b: { name: 'β', color: '#28b40e', liquid: false },
  g: { name: 'γ', color: '#d9c400', liquid: false },
}

// fusion enthalpies (J/mol)
const dH = { Cu: 13260, Ni: 17480, Au: 12550, Pb: 4770, Sn: 7030, Ag: 11280, Pt: 22170, Al: 10710, Zn: 7320, Na: 2600 }

// Sanitised region breakpoints: clamp each to [prev, 1] so two-phase slivers
// that pinch to zero width near an invariant never produce a crossing/NaN.
export function regionsAtSafe(type, T) {
  let prev = 0
  const out = []
  for (const seg of type.regionsAt(T)) {
    const to = Math.max(prev, Math.min(1, Number.isFinite(seg.to) ? seg.to : prev))
    out.push({ to, ph: seg.ph })
    prev = to
  }
  if (out.length) out[out.length - 1].to = 1
  return out
}

// ---- Cu–Ni isomorphous (ideal-solution lens, both boundaries exact curves) ----
const cuni = idealLens(1085, dH.Cu, 1455, dH.Ni)

// ---- Pb–Sn eutectic ----
const pbLiq = vhBranch(327, 'A', 183, 0.619)   // Pb liquidus, through eutectic
const snLiq = vhBranch(232, 'B', 183, 0.619)   // Sn liquidus, through eutectic
const pbSolv = solvus(183, 0.19, 100, 0.02)    // α solvus (Sn in Pb)
const snSolv = solvus(183, 0.025, 100, 0.005)  // β solvus (Pb in Sn), x measured from Sn

// ---- Ag–Pt peritectic (Pt left, higher-melting) ----
const ptLiq = vhBranch(1768, 'A', 1186, 0.55)  // Pt(α) liquidus down to peritectic
const agLiq = vhBranch(962, 'B', 1186, 0.55)   // Ag liquidus up to peritectic

// ---- Cu–Pb monotectic ----
const cuLiqM = vhBranch(1085, 'A', 955, 0.36)  // Cu liquidus to monotectic

export const BINARY_TYPES = [
  {
    id: 'iso', name: 'Isomorphous', system: 'Cu–Ni', A: 'Cu', B: 'Ni',
    note: 'Copper–nickel: completely soluble in both liquid and solid (both fcc, similar size). Liquidus and solidus here are the exact ideal-solution lens computed from the real melting points and fusion enthalpies — the classic cigar, genuinely curved.',
    Tlo: 1000, Thi: 1500, TmL: 1085, TmR: 1455, isotherms: [],
    regionsAt(T) {
      if (T >= 1455) return [{ to: 1, ph: ['L'] }]
      if (T <= 1085) return [{ to: 1, ph: ['a'] }]
      const { xLiq, xSol } = cuni(T)
      return [
        { to: xLiq, ph: ['L'] },
        { to: xSol, ph: ['L', 'a'] },
        { to: 1, ph: ['a'] },
      ]
    },
  },
  {
    id: 'isomin', name: 'Isomorphous · minimum', system: 'Au–Cu', A: 'Au', B: 'Cu',
    note: 'Gold–copper: complete solubility, but negative deviation pulls the liquidus down to a congruent minimum near 910 °C, where liquid and solid meet at one composition. (Ordered Au₃Cu / AuCu superlattices form far below and are omitted.)',
    Tlo: 800, Thi: 1150, TmL: 1064, TmR: 1085, xm: 0.5, Tm: 910, isotherms: [],
    regionsAt(T) {
      const { xm } = this
      if (T >= 1085) return [{ to: 1, ph: ['L'] }]
      if (T <= 910) return [{ to: 1, ph: ['a'] }]
      // two curved lenses meeting at the minimum, liquid pool in the middle
      const sL = xm * (1 - arc(T, 1064, 0, 910, 1, 0.35))
      const lL = xm * (1 - arc(T, 1064, 0, 910, 1, -0.25))
      const lR = xm + (1 - xm) * arc(T, 1085, 0, 910, 1, -0.25)
      const sR = xm + (1 - xm) * arc(T, 1085, 0, 910, 1, 0.35)
      const out = []
      if (T < 1064) { out.push({ to: sL, ph: ['a'] }); out.push({ to: lL, ph: ['a', 'L'] }) }
      out.push({ to: lR, ph: ['L'] })
      out.push({ to: sR, ph: ['L', 'a'] })
      out.push({ to: 1, ph: ['a'] })
      return out
    },
  },
  {
    id: 'eut', name: 'Eutectic', system: 'Pb–Sn', A: 'Pb', B: 'Sn',
    note: 'Lead–tin solder: the classic eutectic. Both liquidus branches are van ’t Hoff curves fitted to the real melting points and the eutectic (183 °C, 61.9 wt% Sn); the terminal solid-solubility limits follow Arrhenius solvus curves.',
    Tlo: 100, Thi: 350, TmL: 327, TmR: 232,
    isotherms: [{ T: 183, x1: 0.19, x2: 0.975, label: 'eutectic 183 °C · 61.9 wt% Sn' }],
    regionsAt(T) {
      if (T > 183) {
        const out = []
        if (T <= 327) {
          out.push({ to: arc(T, 327, 0, 183, 0.19, 0.05), ph: ['a'] })
          out.push({ to: pbLiq(T), ph: ['a', 'L'] })
        }
        const rl = T <= 232 ? snLiq(T) : 1
        out.push({ to: rl, ph: ['L'] })
        if (T <= 232) {
          out.push({ to: arc(T, 232, 1, 183, 0.975, 0.03), ph: ['L', 'b'] })
          out.push({ to: 1, ph: ['b'] })
        }
        return out
      }
      return [
        { to: pbSolv(T), ph: ['a'] },
        { to: 1 - snSolv(T), ph: ['a', 'b'] },
        { to: 1, ph: ['b'] },
      ]
    },
  },
  {
    id: 'peri', name: 'Peritectic', system: 'Ag–Pt', A: 'Pt', B: 'Ag',
    note: 'Silver–platinum: on cooling, liquid reacts with the Pt-rich solid to make a new solid — L + α ⇌ β at 1186 °C. The Pt and Ag liquidus branches are van ’t Hoff curves; β grows as a rim where liquid meets α, so the reaction is often incomplete. (Pt 1768 °C, Ag 962 °C.)',
    Tlo: 800, Thi: 1820, TmL: 1768, TmR: 962,
    isotherms: [{ T: 1186, x1: 0.25, x2: 0.8, label: 'peritectic 1186 °C' }],
    regionsAt(T) {
      if (T > 1186) {
        const out = []
        if (T <= 1768) {
          out.push({ to: arc(T, 1768, 0, 1186, 0.25, 0.06), ph: ['a'] })
          out.push({ to: ptLiq(T), ph: ['a', 'L'] })
        }
        return [...out, { to: 1, ph: ['L'] }]
      }
      if (T > 962) return [
        { to: arc(T, 1186, 0.25, 800, 0.16, 0.04), ph: ['a'] },
        { to: arc(T, 1186, 0.45, 800, 0.4, 0.04), ph: ['a', 'b'] },
        { to: arc(T, 1186, 0.55, 962, 1, -0.05), ph: ['b'] },
        { to: agLiq(T), ph: ['b', 'L'] },
        { to: 1, ph: ['L'] },
      ]
      return [
        { to: arc(T, 1186, 0.25, 800, 0.16, 0.04), ph: ['a'] },
        { to: arc(T, 1186, 0.45, 800, 0.4, 0.04), ph: ['a', 'b'] },
        { to: 1, ph: ['b'] },
      ]
    },
  },
  {
    id: 'eutd', name: 'Eutectoid', system: 'Cu–Al', A: 'Cu', B: 'Al',
    note: 'Aluminium bronze: a fully solid-state eutectic. The bcc β phase decomposes to α (fcc Cu) + γ₂ at 565 °C — same topology as a eutectic, but no liquid is ever involved (analogous to austenite → pearlite in steel). All arms are Arrhenius/bowed solid-state curves.',
    Tlo: 300, Thi: 1085, TmL: 1085, TmR: 900,
    isotherms: [{ T: 565, x1: 0.08, x2: 0.32, label: 'eutectoid 565 °C · 11.8 wt% Al' }],
    regionsAt(T) {
      if (T >= 1000) return [{ to: 1, ph: ['g'] }]
      if (T > 565) return [
        { to: solvus(565, 0.08, 1000, 0.001)(T), ph: ['a'] },
        { to: arc(T, 1000, 0, 565, 0.19, 0.05), ph: ['a', 'g'] },
        { to: T > 900 ? 1 : arc(T, 900, 1, 565, 0.4, -0.04), ph: ['g'] },
        ...(T <= 900 ? [
          { to: arc(T, 900, 1, 565, 0.32, -0.03), ph: ['g', 'b'] },
          { to: 1, ph: ['b'] },
        ] : []),
      ]
      return [
        { to: solvus(565, 0.08, 300, 0.02)(T), ph: ['a'] },
        { to: 1 - solvus(565, 0.68, 300, 0.55)(T), ph: ['a', 'b'] },
        { to: 1, ph: ['b'] },
      ]
    },
  },
  {
    id: 'perid', name: 'Peritectoid', system: 'Ag–Al', A: 'Ag', B: 'Al',
    note: 'Silver–aluminium: a solid-state peritectoid. Two solids react on cooling to form a third — α + β ⇌ γ near 610 °C. Because atoms must diffuse through solids, it is sluggish and often needs long anneals. Boundaries are bowed solid-state curves.',
    Tlo: 300, Thi: 1000, TmL: 962, TmR: 660,
    isotherms: [{ T: 610, x1: 0.25, x2: 0.55, label: 'peritectoid 610 °C' }],
    regionsAt(T) {
      if (T > 610) return [
        { to: arc(T, 1000, 0.3, 610, 0.25, 0.05), ph: ['a'] },
        { to: arc(T, 1000, 0.5, 610, 0.55, 0.05), ph: ['a', 'b'] },
        { to: 1, ph: ['b'] },
      ]
      return [
        { to: arc(T, 610, 0.25, 300, 0.18, 0.03), ph: ['a'] },
        { to: arc(T, 610, 0.33, 300, 0.35, 0.03), ph: ['a', 'g'] },
        { to: arc(T, 610, 0.47, 300, 0.45, -0.02), ph: ['g'] },
        { to: arc(T, 610, 0.55, 300, 0.62, -0.03), ph: ['g', 'b'] },
        { to: 1, ph: ['b'] },
      ]
    },
  },
  {
    id: 'mono', name: 'Monotectic', system: 'Cu–Pb', A: 'Cu', B: 'Pb',
    note: 'Copper–lead: two liquids that barely mix, like oil and water. L₁ ⇌ α(Cu) + L₂ at 955 °C, capped by a curved miscibility dome; the lead-rich liquid finally freezes almost pure at a 326 °C eutectic. A bearing-alloy classic.',
    Tlo: 250, Thi: 1150, TmL: 1085, TmR: 327,
    isotherms: [
      { T: 955, x1: 0.05, x2: 0.63, label: 'monotectic 955 °C' },
      { T: 326, x1: 0.02, x2: 0.99, label: 'eutectic 326 °C' },
    ],
    regionsAt(T) {
      if (T > 955) {
        const out = []
        if (T <= 1085) {
          out.push({ to: arc(T, 1085, 0, 955, 0.05, 0.03), ph: ['a'] })
          out.push({ to: cuLiqM(T), ph: ['a', 'L1'] })
        }
        // curved liquid miscibility dome above the monotectic (Tc ≈ 1250 °C)
        const s = Math.max(0, (1 - Math.pow(Math.max(0, (T - 955) / (1250 - 955)), 0.5)))
        const lo = 0.36 - 0.31 * s, hi = 0.36 + 0.30 * s
        if (T < 1250) { out.push({ to: lo, ph: ['L1'] }); out.push({ to: hi, ph: ['L1', 'L2'] }) }
        out.push({ to: 1, ph: ['L2'] })
        return out
      }
      if (T > 326) return [
        { to: arc(T, 955, 0.05, 326, 0.02, 0.02), ph: ['a'] },
        { to: arc(T, 955, 0.63, 326, 0.985, -0.06), ph: ['a', 'L2'] },
        { to: 1, ph: ['L2'] },
      ]
      return [
        { to: 0.02, ph: ['a'] },
        { to: 0.99, ph: ['a', 'b'] },
        { to: 1, ph: ['b'] },
      ]
    },
  },
  {
    id: 'syn', name: 'Syntectic', system: 'Na–Zn', A: 'Na', B: 'Zn',
    note: 'Sodium–zinc: two distinct liquids react together to crystallise one solid — L₁ + L₂ ⇌ NaZn₁₃ at 557 °C. Rare, and notable because the compound melts higher than either pure metal (Na 98 °C, Zn 420 °C).',
    Tlo: 60, Thi: 700, TmL: 98, TmR: 420,
    isotherms: [{ T: 557, x1: 0.35, x2: 0.66, label: 'syntectic 557 °C · NaZn₁₃' }],
    regionsAt(T) {
      if (T > 557) {
        if (T >= 640) return [{ to: 1, ph: ['g'] }]
        const s = Math.sqrt((640 - T) / 83)
        return [
          { to: 0.5 - 0.16 * s, ph: ['L1'] },
          { to: 0.42, ph: ['L1', 'g'] },
          { to: 0.58, ph: ['g'] },
          { to: 0.5 + 0.16 * s, ph: ['g', 'L2'] },
          { to: 1, ph: ['L2'] },
        ]
      }
      if (T > 420) return [
        { to: arc(T, 557, 0.35, 420, 0.06, 0.05), ph: ['L1'] },
        { to: arc(T, 557, 0.44, 420, 0.4, 0.03), ph: ['L1', 'g'] },
        { to: arc(T, 557, 0.56, 420, 0.6, -0.03), ph: ['g'] },
        { to: arc(T, 557, 0.66, 420, 0.9, -0.05), ph: ['g', 'L2'] },
        { to: 1, ph: ['L2'] },
      ]
      if (T > 98) return [
        { to: 0.02, ph: ['a'] },
        { to: 0.45, ph: ['a', 'g'] },
        { to: 0.6, ph: ['g'] },
        { to: arc(T, 420, 0.9, 98, 0.99, -0.02), ph: ['g', 'L2'] },
        { to: 1, ph: ['L2'] },
      ]
      return [
        { to: 0.02, ph: ['a'] },
        { to: 0.6, ph: ['a', 'g'] },
        { to: 1, ph: ['g'] },
      ]
    },
  },
]
