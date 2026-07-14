import { useEffect, useMemo, useRef, useState } from 'react'

// Symmetric regular-solution model:
//   G_mix(x) = RT[x ln x + (1−x)ln(1−x)] + Ω x(1−x)
// Binodal (miscibility limit) = the two minima  dG/dx = 0.
// Spinodal (limit of stability) = the inflections  d²G/dx² = 0
//   → x = ½ ± √(¼ − RT/2Ω),  and the critical point T_c = Ω/2R at x = ½.
const R = 8.314
const TC_C = 900                 // chosen critical temperature (°C)
const OMEGA = 2 * R * (TC_C + 273.15)
const K = (c) => c + 273.15

const d1 = (x, T) => R * K(T) * (Math.log(x) - Math.log(1 - x)) + OMEGA * (1 - 2 * x)
const Gmix = (x, T) => R * K(T) * (x * Math.log(x) + (1 - x) * Math.log(1 - x)) + OMEGA * x * (1 - x)

// binodal composition < 0.5 (bisection on dG/dx=0), or 0.5 if above Tc
function binodal(T) {
  if (T >= TC_C) return 0.5
  let lo = 1e-4, hi = 0.5
  // dG/dx > 0 at small x, < 0 near 0.5 (inside gap) — find the root
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (d1(m, T) > 0) lo = m; else hi = m }
  return (lo + hi) / 2
}
function spinodal(T) {
  const r = 0.25 - R * K(T) / (2 * OMEGA)
  return r > 0 ? 0.5 - Math.sqrt(r) : 0.5
}

export default function Spinodal() {
  const [T, setT] = useState(650)
  const gRef = useRef(null)
  const tRef = useRef(null)

  const b = useMemo(() => binodal(T), [T])
  const s = useMemo(() => spinodal(T), [T])

  // free-energy curve
  useEffect(() => {
    const cv = gRef.current, g = cv.getContext('2d')
    const W = cv.width, H = cv.height, M = { l: 40, r: 16, t: 18, b: 34 }
    const PW = W - M.l - M.r, PH = H - M.t - M.b
    g.clearRect(0, 0, W, H)
    // sample G, find range
    const xs = [], gs = []
    for (let i = 1; i < 400; i++) { const x = i / 400; xs.push(x); gs.push(Gmix(x, T)) }
    const gmin = Math.min(...gs), gmax = Math.max(...gs, 0)
    const px = (x) => M.l + x * PW
    const py = (v) => M.t + (gmax - v) / (gmax - gmin) * PH
    // region shading: unstable (inside spinodal), metastable (binodal→spinodal)
    if (T < TC_C) {
      g.fillStyle = 'rgba(224,42,28,.12)'; g.fillRect(px(s), M.t, px(1 - s) - px(s), PH)
      g.fillStyle = 'rgba(217,196,0,.14)'
      g.fillRect(px(b), M.t, px(s) - px(b), PH); g.fillRect(px(1 - s), M.t, px(1 - b) - px(1 - s), PH)
    }
    // curve
    g.strokeStyle = '#2b4bff'; g.lineWidth = 2.4; g.beginPath()
    xs.forEach((x, i) => { const X = px(x), Y = py(gs[i]); i ? g.lineTo(X, Y) : g.moveTo(X, Y) })
    g.stroke()
    // common-tangent (binodal) line + points
    if (T < TC_C) {
      const yb = Gmix(b, T)
      g.strokeStyle = 'rgba(40,180,14,.9)'; g.lineWidth = 1.6; g.setLineDash([4, 3])
      g.beginPath(); g.moveTo(px(b), py(yb)); g.lineTo(px(1 - b), py(yb)); g.stroke(); g.setLineDash([])
      const dot = (x, col) => { g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 1.6
        g.beginPath(); g.arc(px(x), py(Gmix(x, T)), 4.5, 0, 7); g.fill(); g.stroke() }
      dot(b, '#28b40e'); dot(1 - b, '#28b40e'); dot(s, '#e02a1c'); dot(1 - s, '#e02a1c')
    }
    g.fillStyle = '#8a91a5'; g.font = '600 11px system-ui'; g.textAlign = 'center'
    g.fillText('composition x →', M.l + PW / 2, H - 8)
    g.save(); g.translate(12, M.t + PH / 2); g.rotate(-Math.PI / 2); g.fillText('G of mixing', 0, 0); g.restore()
  }, [T, b, s])

  // T-x miscibility gap
  useEffect(() => {
    const cv = tRef.current, g = cv.getContext('2d')
    const W = cv.width, H = cv.height, M = { l: 40, r: 16, t: 18, b: 34 }
    const PW = W - M.l - M.r, PH = H - M.t - M.b
    const Tlo = 200, Thi = 1050
    const px = (x) => M.l + x * PW
    const py = (t) => M.t + (Thi - t) / (Thi - Tlo) * PH
    g.clearRect(0, 0, W, H)
    // fill: unstable (inside spinodal, red), metastable (binodal-spinodal, yellow), stable (blue)
    const img = g.getImageData(M.l, M.t, PW, PH), d = img.data
    for (let yy = 0; yy < PH; yy++) {
      const t = Thi - (yy + 0.5) / PH * (Thi - Tlo)
      const bx = binodal(t), sx = spinodal(t)
      for (let xx = 0; xx < PW; xx++) {
        const x = (xx + 0.5) / PW, o = (yy * PW + xx) * 4
        let c
        if (t >= TC_C || x < bx || x > 1 - bx) c = [214, 224, 255]          // single phase
        else if (x < sx || x > 1 - sx) c = [250, 240, 190]                  // metastable
        else c = [250, 205, 200]                                           // unstable
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255
      }
    }
    g.putImageData(img, M.l, M.t)
    const curve = (fn, col) => { g.strokeStyle = col; g.lineWidth = 2.4; g.beginPath()
      let started = false
      for (let t = Tlo; t <= TC_C; t += 4) { const x = fn(t); const X = px(x), Y = py(t); started ? g.lineTo(X, Y) : (g.moveTo(X, Y), started = true) }
      for (let t = TC_C; t >= Tlo; t -= 4) { const x = 1 - fn(t); g.lineTo(px(x), py(t)) }
      g.stroke() }
    curve(binodal, 'rgba(40,140,20,.95)')      // binodal (miscibility gap)
    curve(spinodal, 'rgba(200,40,25,.95)')     // spinodal
    // critical point + current-T line
    g.fillStyle = '#7a1fa2'; g.beginPath(); g.arc(px(0.5), py(TC_C), 4.5, 0, 7); g.fill()
    g.strokeStyle = 'rgba(12,18,45,.6)'; g.lineWidth = 1.4; g.setLineDash([3, 3])
    g.beginPath(); g.moveTo(M.l, py(T)); g.lineTo(W - M.r, py(T)); g.stroke(); g.setLineDash([])
    g.fillStyle = '#8a91a5'; g.font = '600 11px system-ui'; g.textAlign = 'center'
    g.fillText('composition x →', M.l + PW / 2, H - 8)
    g.textAlign = 'right'; g.fillText(`${Math.round(TC_C)}°`, M.l - 5, py(TC_C) + 4)
    g.save(); g.translate(12, M.t + PH / 2); g.rotate(-Math.PI / 2); g.fillText('Temperature', 0, 0); g.restore()
  }, [T])

  const inside = T < TC_C
  return (
    <div className="panel">
      <div className="panel-title">Interactive · miscibility gap & spinodal decomposition</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }} className="chart-grid">
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-mut)', marginBottom: 6 }}>Free energy of mixing at {T}°C</div>
          <canvas ref={gRef} width={340} height={260} style={{ width: '100%', borderRadius: 10 }} />
        </div>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-mut)', marginBottom: 6 }}>T–x miscibility gap</div>
          <canvas ref={tRef} width={340} height={260} style={{ width: '100%', borderRadius: 10 }} />
        </div>
      </div>
      <div className="control-row" style={{ marginTop: 8 }}>
        <label style={{ minWidth: 84 }}>Temperature</label>
        <input type="range" min="200" max="1050" step="5" value={T} onChange={(e) => setT(+e.target.value)} />
        <span className="readout">{T}°C</span>
      </div>
      <div className="legend" style={{ marginTop: 8 }}>
        <span className="chip"><i style={{ background: '#d6e0ff' }} />single phase (stable)</span>
        <span className="chip"><i style={{ background: '#faf0be' }} />metastable — nucleation &amp; growth</span>
        <span className="chip"><i style={{ background: '#faccc8' }} />unstable — spinodal decomposition</span>
      </div>
      <p className="hint" style={{ marginTop: 10 }}>
        {inside
          ? <>Between the <b style={{ color: '#28b40e' }}>binodal</b> (∂G/∂x common tangent) and the <b style={{ color: '#e02a1c' }}>spinodal</b> (∂²G/∂x² = 0), the solution is metastable — it needs a nucleation barrier to unmix. <b>Inside the spinodal</b> ∂²G/∂x² &lt; 0, so <i>every</i> composition fluctuation lowers the free energy: the phases separate spontaneously by uphill diffusion, with no nucleation, into a fine interconnected microstructure. This is how many glasses (e.g. borosilicate → Vycor) and alloys phase-separate.</>
          : <>Above the critical temperature {TC_C}°C the free-energy curve has a single minimum — the components mix completely. Cool below it and a miscibility gap opens.</>}
      </p>
    </div>
  )
}
