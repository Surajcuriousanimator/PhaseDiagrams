// The teaching A–B–C eutectic wrapped as a SpaceEngine model.
import { SYS, liquidusT, TE, E, T_FLOOR, T_TOP, LIQ_HEX } from '../ternaryMath'
import { paintWall, paintSection, paintLiquidusTop } from '../modelSkins'

export const genericModel = {
  Tfloor: T_FLOOR,
  Ttop: T_TOP,
  Tmax: Math.max(SYS.TmA, SYS.TmB, SYS.TmC),   // slider ceiling = highest melting point
  poolMinT: TE,
  liquidColor: LIQ_HEX,
  liquidus: liquidusT,
  paintTop: (S, pad) => paintLiquidusTop(S, pad),
  paintSection: (T, S, pad) => paintSection(T, S, pad),
  paintWall: (k) => paintWall(k),
  cornerLabels: [
    { text: 'A', sub: `${SYS.TmA}°`, T: SYS.TmA },
    { text: 'B', sub: `${SYS.TmB}°`, T: SYS.TmB },
    { text: 'C', sub: `${SYS.TmC}°`, T: SYS.TmC },
  ],
  points: [{ text: 'E', sub: `${TE}°`, p: [E.a, E.b, E.c], T: TE, minCut: TE }],
}
