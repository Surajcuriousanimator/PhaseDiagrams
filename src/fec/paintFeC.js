// Canvas painter for the Fe–Fe₃C diagram. Two modes:
//   axes: true  → full 2D figure with axes/labels (Iron–Carbon page)
//   axes: false → plot area only (texture for the 3D block's faces)
import {
  PT, X_MAX, T_MIN, T_MAX, FEC_COL, analyzeFeC, liquidusFeC,
  xLiqD, xSolD, xLiqG, xSolG, xLiqC, xDGl, xDGr, xA3, xAG, xAcm, xSolv,
} from './feCData'

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

export function paintFeC({ W = 1040, H = 760, axes = true } = {}) {
  const ML = axes ? 74 : 0, MR = axes ? 26 : 0, MT = axes ? 24 : 0, MB = axes ? 56 : 0
  const PW = W - ML - MR, PH = H - MT - MB
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d')
  const px = (x) => ML + (x / X_MAX) * PW
  const py = (T) => MT + ((T_MAX - T) / (T_MAX - T_MIN)) * PH
  const ux = (X) => ((X - ML) / PW) * X_MAX
  const uy = (Y) => T_MAX - ((Y - MT) / PH) * (T_MAX - T_MIN)

  if (axes) { g.fillStyle = '#fbfbfd'; g.fillRect(0, 0, W, H) }
  else { g.fillStyle = '#f6f7f9'; g.fillRect(0, 0, W, H) }

  // region fills, per pixel: single phase = pastel tint, two-phase = stripes
  const img = g.getImageData(ML, MT, PW, PH), d = img.data
  for (let yy = 0; yy < PH; yy++) for (let xx = 0; xx < PW; xx++) {
    const res = analyzeFeC(ux(ML + xx + 0.5), uy(MT + yy + 0.5))
    const o = (yy * PW + xx) * 4
    let col
    if (res.phases.length === 1) {
      const [r, gg, b] = hex(FEC_COL[res.phases[0].name])
      const t = 0.72
      col = [255 - (255 - r) * (1 - t), 255 - (255 - gg) * (1 - t), 255 - (255 - b) * (1 - t)]
    } else {
      const n = ((xx + yy) / 8 | 0) % 2 ? res.phases[0].name : res.phases[1].name
      const [r, gg, b] = hex(FEC_COL[n])
      const t = 0.55
      col = [255 - (255 - r) * (1 - t), 255 - (255 - gg) * (1 - t), 255 - (255 - b) * (1 - t)]
    }
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255
  }
  g.putImageData(img, ML, MT)

  // boundary lines
  const seg = (fn, T1, T2, w = 2.6) => {
    g.lineWidth = w; g.beginPath()
    for (let i = 0; i <= 40; i++) {
      const T = T1 + (T2 - T1) * i / 40
      const X = px(fn(T)), Y = py(T)
      i ? g.lineTo(X, Y) : g.moveTo(X, Y)
    }
    g.stroke()
  }
  g.strokeStyle = 'rgba(15,22,48,.9)'
  seg(xLiqD, PT.TmFe, PT.Tper, 3.2); seg(xLiqG, PT.Tper, PT.Teut, 3.2); seg(xLiqC, PT.Teut, PT.TmC, 3.2)
  seg(xSolD, PT.TmFe, PT.Tper); seg(xSolG, PT.Tper, PT.Teut)
  seg(xDGl, PT.TdG, PT.Tper); seg(xDGr, PT.TdG, PT.Tper)
  seg(xA3, PT.TgA, PT.Teid); seg(xAG, PT.TgA, PT.Teid); seg(xAcm, PT.Teid, PT.Teut)
  seg(xSolv, PT.Teid, T_MIN + 1)
  // isotherms
  const iso = (T, x1, x2) => { g.lineWidth = 2.2; g.beginPath(); g.moveTo(px(x1), py(T)); g.lineTo(px(x2), py(T)); g.stroke() }
  iso(PT.Tper, PT.xDper, PT.xLper); iso(PT.Teut, PT.xGeut, PT.xC); iso(PT.Teid, PT.xAeid, PT.xC)
  // Fe₃C line compound
  g.lineWidth = 3.2; g.beginPath(); g.moveTo(px(PT.xC), py(T_MIN)); g.lineTo(px(PT.xC), py(PT.TmC)); g.stroke()

  // key points
  const dot = (x, T) => { g.fillStyle = '#fff'; g.strokeStyle = 'rgba(15,22,48,.9)'; g.lineWidth = 2
    g.beginPath(); g.arc(px(x), py(T), 5, 0, 7); g.fill(); g.stroke() }
  dot(PT.xLper, PT.Tper); dot(PT.xEut, PT.Teut); dot(PT.xEid, PT.Teid)

  const lab = (text, x, T, size = 19, col = '#1a2340') => {
    g.font = `700 ${size}px -apple-system, system-ui, sans-serif`; g.textAlign = 'center'
    g.lineWidth = size / 5; g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineJoin = 'round'
    g.strokeText(text, px(x), py(T)); g.fillStyle = col; g.fillText(text, px(x), py(T))
  }
  lab('L', 3.2, 1460, 26)
  lab('δ', 0.06, 1470, 17)
  lab('γ (austenite)', 0.9, 1040, 20)
  lab('γ + L', 2.6, 1290)
  lab('L + Fe₃C', 5.6, 1180, 17)
  lab('γ + Fe₃C', 4.2, 950)
  lab('α', 0.16, 810, 18)
  lab('α + γ', 0.45, 830, 15)
  lab('α + Fe₃C', 3.4, 560)
  lab('Fe₃C', PT.xC - 0.22, 800, 16)
  lab(`eutectic 1147° · 4.3`, PT.xEut, PT.Teut + 26, 14)
  lab(`eutectoid 727° · 0.76`, PT.xEid + 1.1, PT.Teid + 26, 14)
  lab(`peritectic 1495°`, PT.xLper + 1.05, PT.Tper + 14, 13)

  if (axes) {
    g.strokeStyle = 'rgba(90,98,120,.6)'; g.lineWidth = 1.4
    g.strokeRect(ML, MT, PW, PH)
    g.fillStyle = '#5a6278'; g.font = '600 15px system-ui'; g.textAlign = 'center'
    for (const x of [0, 1, 2, 3, 4, 5, 6, 6.7]) g.fillText(String(x), px(x), H - 28)
    g.fillText('wt% C →', ML + PW / 2, H - 8)
    g.textAlign = 'right'
    for (const T of [400, 600, 727, 912, 1147, 1394, 1495, 1538]) g.fillText(String(T), ML - 8, py(T) + 5)
    g.save(); g.translate(18, MT + PH / 2); g.rotate(-Math.PI / 2)
    g.textAlign = 'center'; g.fillText('Temperature (°C)', 0, 0); g.restore()
  }
  return cv
}
