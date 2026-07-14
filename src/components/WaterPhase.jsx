import { useEffect, useRef, useState } from 'react'
import { MoleculeBox } from './Particles.jsx'

// schematic P–T water diagram: T −100…500 °C, P on log10 scale 1e−3…1e3 atm
const W = 560, H = 420, M = { l: 62, r: 20, t: 20, b: 46 }
const PW = W - M.l - M.r, PH = H - M.t - M.b
const T0 = -100, T1 = 500, LP0 = -3, LP1 = 3
const TRIPLE = { T: 0.01, lp: Math.log10(0.006) }
const CRIT = { T: 374, lp: Math.log10(218) }

const px = (T) => M.l + ((T - T0) / (T1 - T0)) * PW
const py = (lp) => M.t + ((LP1 - lp) / (LP1 - LP0)) * PH

// boundaries in (T, log10 P)
const subLp = (T) => TRIPLE.lp + (T - TRIPLE.T) * 0.028            // sublimation (T < triple)
const vapLp = (T) => TRIPLE.lp + (CRIT.lp - TRIPLE.lp) * Math.pow((T - TRIPLE.T) / (CRIT.T - TRIPLE.T), 0.72)
const fusT = (lp) => TRIPLE.T - (lp - TRIPLE.lp) * 1.4             // fusion: slight NEGATIVE slope (ice anomaly)

function phaseAt(T, lp) {
  if (T >= CRIT.T && lp >= CRIT.lp) return 'critical'
  if (T < fusT(lp) && lp > subLp(Math.min(T, TRIPLE.T))) return 'solid'
  if (T < TRIPLE.T) return lp > subLp(T) ? 'solid' : 'gas'
  return lp > vapLp(Math.min(T, CRIT.T)) ? (T < fusT(lp) ? 'solid' : 'liquid') : 'gas'
}
const PHASE_META = {
  solid: { name: 'Ice (solid)', color: '#7fb2ff', desc: 'Molecules locked in an open hexagonal lattice — which is why ice floats.' },
  liquid: { name: 'Water (liquid)', color: '#2b4bff', desc: 'Molecules stay in contact but slide past each other freely.' },
  gas: { name: 'Steam (vapour)', color: '#38b6ff', desc: 'Molecules fly independently, far apart, filling any container.' },
  critical: { name: 'Supercritical fluid', color: '#9b6bff', desc: 'Beyond 374 °C / 218 atm — no boundary between liquid and gas at all.' },
}
const PRESETS = [
  ['Ice', -40, 0], ['Water', 25, 0], ['Steam', 200, 0],
  ['Triple point', TRIPLE.T, TRIPLE.lp + 0.001], ['Supercritical', 420, 2.6],
]

function paintDiagram() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d')
  // region fills per pixel
  const img = g.createImageData(PW, PH), d = img.data
  const cols = { solid: [200, 222, 255], liquid: [178, 192, 255], gas: [214, 236, 252], critical: [225, 210, 255] }
  for (let yy = 0; yy < PH; yy++) for (let xx = 0; xx < PW; xx++) {
    const T = T0 + ((xx + 0.5) / PW) * (T1 - T0)
    const lp = LP1 - ((yy + 0.5) / PH) * (LP1 - LP0)
    const c = cols[phaseAt(T, lp)]
    const o = (yy * PW + xx) * 4
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255
  }
  g.putImageData(img, M.l, M.t)
  // boundary curves
  g.strokeStyle = 'rgba(12,18,45,.85)'; g.lineWidth = 2.6
  g.beginPath()
  for (let T = T0; T <= TRIPLE.T; T += 2) { const Y = py(subLp(T)); T === T0 ? g.moveTo(px(T), Y) : g.lineTo(px(T), Y) }
  g.stroke()
  g.beginPath()
  for (let T = TRIPLE.T; T <= CRIT.T; T += 2) { const Y = py(vapLp(T)); T === TRIPLE.T ? g.moveTo(px(T), Y) : g.lineTo(px(T), Y) }
  g.stroke()
  g.beginPath()
  for (let lp = TRIPLE.lp; lp <= LP1; lp += 0.05) { const X = px(fusT(lp)); lp === TRIPLE.lp ? g.moveTo(X, py(lp)) : g.lineTo(X, py(lp)) }
  g.stroke()
  // key points
  const dot = (T, lp, col) => { g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2
    g.beginPath(); g.arc(px(T), py(lp), 5.5, 0, 7); g.fill(); g.stroke() }
  dot(TRIPLE.T, TRIPLE.lp, '#e02a1c'); dot(CRIT.T, CRIT.lp, '#9b6bff')
  const lab = (t, x, y, size = 14) => { g.font = `700 ${size}px system-ui`; g.textAlign = 'center'
    g.lineWidth = size / 4.5; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(t, x, y)
    g.fillStyle = '#1a2340'; g.fillText(t, x, y) }
  lab('SOLID', px(-60), py(1.6), 16); lab('LIQUID', px(150), py(1.8), 16)
  lab('VAPOUR', px(240), py(-1.7), 16); lab('supercritical', px(448), py(2.7), 12)
  lab('triple point 0.01°C · 0.006 atm', px(150), py(TRIPLE.lp) + 18, 12)
  lab('critical point 374°C · 218 atm', px(CRIT.T - 60), py(CRIT.lp) - 12, 12)
  // frame + axes
  g.strokeStyle = 'rgba(127,134,150,.5)'; g.lineWidth = 1.2; g.strokeRect(M.l, M.t, PW, PH)
  g.fillStyle = '#8a91a5'; g.font = '600 12px system-ui'; g.textAlign = 'center'
  for (const T of [-100, 0, 100, 200, 300, 400, 500]) g.fillText(String(T), px(T), H - 26)
  g.fillText('Temperature (°C) →', M.l + PW / 2, H - 8)
  g.textAlign = 'right'
  for (const lp of [-3, -1, 0, 1, 3]) g.fillText(`10${lp === 0 ? '⁰' : lp === 1 ? '¹' : lp === -1 ? '⁻¹' : lp === 3 ? '³' : '⁻³'}`, M.l - 6, py(lp) + 4)
  g.save(); g.translate(16, M.t + PH / 2); g.rotate(-Math.PI / 2)
  g.textAlign = 'center'; g.fillText('Pressure (atm, log)', 0, 0); g.restore()
  return cv
}

export default function WaterPhase() {
  const cvRef = useRef(null)
  const baseRef = useRef(null)
  const [pick, setPick] = useState({ T: 25, lp: 0 })
  const phase = phaseAt(pick.T, pick.lp)

  useEffect(() => { baseRef.current = paintDiagram() }, [])
  useEffect(() => {
    const cv = cvRef.current, g = cv.getContext('2d')
    g.clearRect(0, 0, W, H)
    if (baseRef.current) g.drawImage(baseRef.current, 0, 0)
    g.fillStyle = '#0071e3'; g.strokeStyle = '#fff'; g.lineWidth = 2.5
    g.beginPath(); g.arc(px(pick.T), py(pick.lp), 7, 0, 7); g.fill(); g.stroke()
  }, [pick])

  const onPoint = (e) => {
    const r = cvRef.current.getBoundingClientRect()
    const cx = (e.clientX - r.left) * (W / r.width)
    const cy = (e.clientY - r.top) * (H / r.height)
    const T = Math.min(T1, Math.max(T0, T0 + ((cx - M.l) / PW) * (T1 - T0)))
    const lp = Math.min(LP1, Math.max(LP0, LP1 - ((cy - M.t) / PH) * (LP1 - LP0)))
    setPick({ T, lp })
  }
  const onDown = (e) => {
    onPoint(e)
    const mv = (ev) => onPoint(ev)
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up)
  }

  const meta = PHASE_META[phase]
  return (
    <div className="panel">
      <div className="panel-title">Interactive · water P–T diagram — click or drag, watch the molecules</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) 1fr', gap: 24, alignItems: 'center' }} className="chart-grid">
        <canvas ref={cvRef} width={W} height={H}
          style={{ width: '100%', cursor: 'crosshair', touchAction: 'none', borderRadius: 12 }}
          onPointerDown={onDown} />
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-mut)', textTransform: 'uppercase', letterSpacing: '.08em' }}>
            {pick.T.toFixed(0)}°C · {Math.pow(10, pick.lp) < 0.1 ? Math.pow(10, pick.lp).toExponential(0) : Math.pow(10, pick.lp).toFixed(pick.lp > 1.3 ? 0 : 2)} atm
          </div>
          <div style={{ fontSize: 23, fontWeight: 600, margin: '4px 0 10px', color: meta.color }}>{meta.name}</div>
          <MoleculeBox mode={phase} />
          <p className="hint" style={{ marginTop: 8 }}>{meta.desc}</p>
          <div className="toggle-group" style={{ marginTop: 12 }}>
            {PRESETS.map(([label, T, lp]) => (
              <button key={label} onClick={() => setPick({ T, lp })}>{label}</button>
            ))}
          </div>
          <p className="hint" style={{ marginTop: 10 }}>Note the fusion line leans <b>left</b> — pressurising ice melts it. Water is one of the very few substances that does this.</p>
        </div>
      </div>
    </div>
  )
}
