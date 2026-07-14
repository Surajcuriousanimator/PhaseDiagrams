// Real ceramic ternary systems — data driven, all in WEIGHT PERCENT (ceramic convention).
// Compound compositions are computed from stoichiometry (exact).
// Invariant-point TEMPERATURES are published values (cited in `sources`).
// Interior liquid compositions of ternary invariants are placed inside their
// compatibility triangle (schematic where a precise composition wasn't cited);
// this is flagged in the UI.  Field boundaries are drawn from nearest-composition
// (Alkemade) geometry — topology is correct, exact curvature is schematic.

// Oxide molar masses (g/mol) for wt% <-> mol conversions
const M = { MgO: 40.30, Al2O3: 101.96, SiO2: 60.08, ZrO2: 123.22 }

// helper: composition from an oxide-unit formula, in wt% of the 3 chosen components (order = comps)
function wt(comps, units) {
  const mass = comps.map((c) => (units[c] || 0) * M[c])
  const tot = mass.reduce((a, b) => a + b, 0)
  return mass.map((m) => m / tot) // fractions, sum = 1, in comps order
}

// phase registry: colour + a pattern id (0..) used for hatching
export const PHASES = {
  periclase:  { name: 'Periclase',   formula: 'MgO',          color: '#8b5cf6', pat: 0 },
  corundum:   { name: 'Corundum',    formula: 'Al₂O₃',        color: '#ff6b57', pat: 1 },
  cristobalite:{name: 'Cristobalite',formula: 'SiO₂',         color: '#38bdf8', pat: 2 },
  zirconia:   { name: 'Zirconia',    formula: 'ZrO₂',         color: '#f59e0b', pat: 3 },
  mullite:    { name: 'Mullite',     formula: '3Al₂O₃·2SiO₂', color: '#ef4444', pat: 4 },
  spinel:     { name: 'Spinel',      formula: 'MgAl₂O₄',      color: '#a855f7', pat: 5 },
  forsterite: { name: 'Forsterite',  formula: 'Mg₂SiO₄',      color: '#22c55e', pat: 6 },
  enstatite:  { name: 'Protoenstatite', formula: 'MgSiO₃',   color: '#14b8a6', pat: 7 },
  cordierite: { name: 'Cordierite',  formula: '2MgO·2Al₂O₃·5SiO₂', color: '#ec4899', pat: 8 },
  sapphirine: { name: 'Sapphirine',  formula: '4MgO·5Al₂O₃·2SiO₂', color: '#f97316', pat: 9 },
  zircon:     { name: 'Zircon',      formula: 'ZrSiO₄',       color: '#84cc16', pat: 10 },
}

// ---------------- MgO–Al₂O₃–SiO₂  (MAS) ----------------
const MAS_C = ['SiO2', 'MgO', 'Al2O3'] // top, left, right
const mas = (u) => wt(MAS_C, u)
const MAS = {
  id: 'mas',
  name: 'MgO–Al₂O₃–SiO₂',
  short: 'MAS',
  tagline: 'Cordierite ceramics · glass-ceramics · low-expansion bodies',
  comps: MAS_C,
  corners: [
    { key: 'cristobalite', label: 'SiO₂', mp: 1723 },
    { key: 'periclase',    label: 'MgO',  mp: 2825 },
    { key: 'corundum',     label: 'Al₂O₃', mp: 2054 },
  ],
  unit: 'wt%',
  // intermediate compounds (exact wt% positions)
  compounds: [
    { key: 'mullite',    x: mas({ Al2O3: 3, SiO2: 2 }), mp: 1840, melt: 'incongruent' },
    { key: 'spinel',     x: mas({ MgO: 1, Al2O3: 1 }),  mp: 2135, melt: 'congruent' },
    { key: 'forsterite', x: mas({ MgO: 2, SiO2: 1 }),   mp: 1890, melt: 'congruent' },
    { key: 'enstatite',  x: mas({ MgO: 1, SiO2: 1 }),   mp: 1557, melt: 'incongruent' },
    { key: 'cordierite', x: mas({ MgO: 2, Al2O3: 2, SiO2: 5 }), mp: 1465, melt: 'incongruent' },
    { key: 'sapphirine', x: mas({ MgO: 4, Al2O3: 5, SiO2: 2 }), mp: 1482, melt: 'incongruent' },
  ],
  // binary eutectics on the edges (edge: pair of corner indices), wt% of edge components
  binaries: [
    { name: 'SiO₂–Al₂O₃ (mullite–cristobalite) eutectic', T: 1587, x: mas({ SiO2: 94.5 / 60.08, Al2O3: 5.5 / 101.96 }) },
    { name: 'MgO–SiO₂ (protoenstatite–cristobalite) eutectic', T: 1543, x: mas({ MgO: 35 / 40.30, SiO2: 65 / 60.08 }) },
    { name: 'MgO–SiO₂ (forsterite–protoenstatite) eutectic', T: 1557, x: mas({ MgO: 50 / 40.30, SiO2: 50 / 60.08 }) },
    { name: 'MgO–Al₂O₃ (spinel–corundum) eutectic', T: 1925, x: mas({ MgO: 22 / 40.30, Al2O3: 78 / 101.96 }) },
  ],
  // ternary invariants — TEMPERATURES cited; composition = centroid of the 3 solids (schematic)
  invariants: [
    { type: 'eutectic', T: 1355, solids: ['enstatite', 'cordierite', 'cristobalite'],
      label: 'E₁ 1355°C', note: 'L → protoenstatite + cordierite + tridymite (lowest melting in system)' },
    { type: 'eutectic', T: 1364, solids: ['forsterite', 'enstatite', 'cordierite'],
      label: 'E₂ 1364°C', note: 'L → forsterite + protoenstatite + cordierite' },
    { type: 'peritectic', T: 1440, solids: ['cordierite', 'mullite', 'cristobalite'],
      label: 'P 1440°C', note: 'L + mullite → cordierite + tridymite (approx.)' },
  ],
  // subsolidus compatibility (Alkemade) triangles — which 3 solids coexist (exact topology)
  compatibility: [
    ['periclase', 'forsterite', 'spinel'],
    ['forsterite', 'spinel', 'sapphirine'],
    ['forsterite', 'sapphirine', 'cordierite'],
    ['forsterite', 'cordierite', 'enstatite'],
    ['enstatite', 'cordierite', 'cristobalite'],
    ['cordierite', 'sapphirine', 'mullite'],
    ['cordierite', 'mullite', 'cristobalite'],
    ['sapphirine', 'spinel', 'corundum'],
    ['sapphirine', 'corundum', 'mullite'],
  ],
  note: 'Below 1386 °C cordierite + corundum is unstable — the stable join is mullite + spinel (sapphirine field). The 1355 °C eutectic is exploited in cordierite glass-ceramics.',
  sources: [
    ['ACerS — Levin, Robbins & McMurdie, Phase Diagrams for Ceramists (system 712)', 'https://www.ceramics.org'],
    ['Re-investigation of central MgO–Al₂O₃–SiO₂ (cordierite): J. Petrology 2(3):324', 'https://academic.oup.com/petrology/article-abstract/2/3/324/1475527'],
    ['Cordierite/sapphirine phase relations — J. Mater. Sci.', 'https://link.springer.com/article/10.1007/BF00540878'],
    ['Thermodynamic assessment of MgO–Al₂O₃–SiO₂ — J. Mater. Res. (2005)', 'https://link.springer.com/article/10.1557/JMR.2005.0123'],
  ],
}

// ---------------- Al₂O₃–SiO₂–ZrO₂  (AZS) ----------------
const AZS_C = ['SiO2', 'ZrO2', 'Al2O3'] // top, left, right
const azs = (u) => wt(AZS_C, u)
const AZS = {
  id: 'azs',
  name: 'Al₂O₃–SiO₂–ZrO₂',
  short: 'AZS',
  tagline: 'Fused-cast refractories · mullite–zirconia composites · reaction sintering',
  comps: AZS_C,
  corners: [
    { key: 'cristobalite', label: 'SiO₂', mp: 1723 },
    { key: 'zirconia',     label: 'ZrO₂', mp: 2710 },
    { key: 'corundum',     label: 'Al₂O₃', mp: 2054 },
  ],
  unit: 'wt%',
  compounds: [
    { key: 'mullite', x: azs({ Al2O3: 3, SiO2: 2 }), mp: 1840, melt: 'incongruent' },
    { key: 'zircon',  x: azs({ ZrO2: 1, SiO2: 1 }),  mp: 1687, melt: 'dissociates' },
  ],
  binaries: [
    { name: 'SiO₂–Al₂O₃ (mullite–cristobalite) eutectic', T: 1587, x: azs({ SiO2: 94.5 / 60.08, Al2O3: 5.5 / 101.96 }) },
    { name: 'SiO₂–ZrO₂ (cristobalite–zirconia) eutectic', T: 1687, x: azs({ SiO2: 62 / 60.08, ZrO2: 38 / 123.22 }) },
    { name: 'Al₂O₃–ZrO₂ (corundum–zirconia) eutectic', T: 1910, x: azs({ Al2O3: 57.5 / 101.96, ZrO2: 42.5 / 123.22 }) },
  ],
  invariants: [
    { type: 'eutectic', T: 1705, solids: ['mullite', 'zirconia', 'cristobalite'],
      x: [0.11, 0.31, 0.58], // cited liquid composition (SiO₂,ZrO₂,Al₂O₃ wt%)
      label: 'E 1705°C', note: 'L → mullite + zirconia + SiO₂ (≈11 SiO₂ · 31 ZrO₂ · 58 Al₂O₃ wt%)' },
    { type: 'peritectic', T: 1760, solids: ['corundum', 'mullite', 'zirconia'],
      label: 'P 1760°C', note: 'L + corundum → mullite + zirconia (approx.)' },
  ],
  compatibility: [
    ['corundum', 'mullite', 'zirconia'],
    ['mullite', 'zirconia', 'zircon'],
    ['mullite', 'zircon', 'cristobalite'],
  ],
  note: 'Zircon (ZrSiO₄) dissociates to ZrO₂ + SiO₂ near 1673–1687 °C, so its primary field is small. The mullite + zirconia tie-line underpins ZTM (zirconia-toughened mullite) refractories.',
  sources: [
    ['Revised phase equilibria, Al₂O₃–ZrO₂–SiO₂ (Pena & De Aza) — J. Eur. Ceram. Soc.', 'https://www.sciencedirect.com/science/article/abs/pii/095522199290062I'],
    ['Phase equilibria in Al₂O₃–SiO₂–ZrO₂: calculation & experiment (2021)', 'https://www.researchgate.net/publication/354865640'],
    ['Al₂O₃–ZrO₂ eutectic 1910 °C / 42.5 wt% ZrO₂ — J. Mater. Sci. (Fischer, Doman et al.)', 'https://link.springer.com/article/10.1007/BF00586307'],
    ['ZrO₂–SiO₂ eutectic & zircon stability — J. Eur. Ceram. Soc.', 'https://www.sciencedirect.com/science/article/abs/pii/S0955221915300583'],
  ],
}

export const SYSTEMS = { mas: MAS, azs: AZS }
export const SYSTEM_LIST = [MAS, AZS]
