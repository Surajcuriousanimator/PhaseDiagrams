import { useEffect, useRef, useState } from 'react'
import { liquidusT, primaryPhase, SYS, E, E1, E2, E3, TE, PHASE_HEX } from '../three/ternaryMath'

const N = 420, PAD = 40
// true equilateral triangle: side S = full available width, height = S·√3/2,
// vertically centered in the leftover space so it isn't stretched tall.
const S_SIDE = N - 2 * PAD
const TRI_H = S_SIDE * 0.8660254
const TRI_TOP = PAD + (S_SIDE - TRI_H) / 2
const A = [N / 2, TRI_TOP], B = [PAD, TRI_TOP + TRI_H], C = [N - PAD, TRI_TOP + TRI_H]
const bary = (a, b, c) => [a * A[0] + b * B[0] + c * C[0], a * A[1] + b * B[1] + c * C[1]]
function pix2bary(x, y) {
  const det = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
  const a = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / det
  const b = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / det
  return [a, b, 1 - a - b]
}
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const PRGB = PHASE_HEX.map(hex2rgb)

export default function LiquidusProjection() {
  const ref = useRef(null)
  const [cutT, setCutT] = useState(880)

  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d')
    const img = ctx.createImageData(N, N)
    const d = img.data
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const [a, b, c] = pix2bary(x + 0.5, y + 0.5)
        const o = (y * N + x) * 4
        if (a < -0.002 || b < -0.002 || c < -0.002) { d[o + 3] = 0; continue }
        const p = primaryPhase(a, b, c)
        const T = liquidusT(a, b, c)
        const liquid = T < cutT
        const [r, g, bl] = PRGB[p]
        // light phase tint; if still liquid at cutT, wash toward violet
        const shade = 0.62 + 0.32 * (T - TE) / (SYS.TmC - TE)
        let R = 255 - (255 - r) * (1 - shade) * 0.9
        let G = 255 - (255 - g) * (1 - shade) * 0.9
        let Bc = 255 - (255 - bl) * (1 - shade) * 0.9
        if (liquid) { R = R * 0.45 + 168 * 0.55; G = G * 0.45 + 85 * 0.55; Bc = Bc * 0.45 + 247 * 0.55 }
        d[o] = R; d[o + 1] = G; d[o + 2] = Bc; d[o + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)

    // overlays
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(120,130,145,.8)'
    ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.lineTo(...C); ctx.closePath(); ctx.stroke()

    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5
    for (const s of [E1, E2, E3]) {
      ctx.beginPath(); ctx.moveTo(...bary(s.a, s.b, s.c)); ctx.lineTo(...bary(E.a, E.b, E.c)); ctx.stroke()
    }
    const dot = (pt, col, label, dy = -9) => {
      const [px, py] = bary(pt.a ?? pt[0], pt.b ?? pt[1], pt.c ?? pt[2])
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 5, 0, 7); ctx.fill()
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke()
      ctx.fillStyle = getComputedStyle(cv).color; ctx.font = '600 13px system-ui'
      ctx.fillText(label, px + 7, py + dy)
    }
    ctx.fillStyle = getComputedStyle(cv).color; ctx.font = '700 15px system-ui'
    ctx.fillText('A', A[0] - 5, A[1] - 8); ctx.fillText('B', B[0] - 18, B[1] + 6); ctx.fillText('C', C[0] + 6, C[1] + 6)
    dot(E1, '#fff', 'e₁'); dot(E2, '#fff', 'e₂'); dot(E3, '#fff', 'e₃')
    dot(E, '#a855f7', `E ${Math.round(TE)}°`, -10)
  }, [cutT])

  return (
    <div className="panel">
      <div className="panel-title">Interactive · Liquidus projection & isothermal slice</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 300px', gap: 24, alignItems: 'center' }} className="chart-grid">
        <canvas ref={ref} width={N} height={N} style={{ width: '100%', maxWidth: 460, color: 'var(--text)' }} />
        <div>
          <div className="legend" style={{ flexDirection: 'column', gap: 8 }}>
            <span className="chip"><i style={{ background: 'var(--phase-a)' }} />Primary α (A-rich)</span>
            <span className="chip"><i style={{ background: 'var(--phase-b)' }} />Primary β (B-rich)</span>
            <span className="chip"><i style={{ background: 'var(--phase-c)' }} />Primary γ (C-rich)</span>
            <span className="chip"><i style={{ background: 'var(--phase-l)' }} />Still liquid at this T</span>
          </div>
          <div className="control-row" style={{ marginTop: 16 }}><label>Slice T</label>
            <input type="range" min={Math.round(TE)} max={SYS.TmC} step="2" value={cutT} onChange={(e) => setCutT(+e.target.value)} />
            <span className="readout">{cutT}°</span></div>
          <p className="hint">White lines are the <b>cotectic valleys</b>; they run downhill from each binary eutectic (e₁,e₂,e₃) and meet at the <b>ternary eutectic E</b> — the last liquid to freeze. Lower the slice temperature and watch the liquid region shrink onto E.</p>
        </div>
      </div>
    </div>
  )
}
