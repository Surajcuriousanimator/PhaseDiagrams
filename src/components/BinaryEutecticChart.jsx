import { useMemo, useRef, useState } from 'react'
import { ParticleCircle } from './Particles.jsx'

// --- model (generic A–B eutectic), all linear boundaries for clarity ---
const TmA = 1000, TmB = 800, TE = 500, Tmin = 300, Tmax = 1080
const xE = 0.6, xSolA = 0.15, xSolB = 0.90

const leftLiq  = (T) => xE * (TmA - T) / (TmA - TE)                       // T in [TE,TmA]
const rightLiq = (T) => xE + (1 - xE) * (T - TE) / (TmB - TE)            // T in [TE,TmB]
const solidusA = (T) => xSolA * (TmA - T) / (TmA - TE)                    // T in [TE,TmA]
const solidusB = (T) => xSolB + (1 - xSolB) * (T - TE) / (TmB - TE)      // T in [TE,TmB]
const solvusA  = (T) => xSolA * (0.35 + 0.65 * (T - Tmin) / (TE - Tmin)) // T in [Tmin,TE]
const solvusB  = (T) => xSolB + (0.98 - xSolB) * (TE - T) / (TE - Tmin)  // T in [Tmin,TE]

function analyze(x, T) {
  if (T >= TE) {
    const sA = T <= TmA ? solidusA(T) : -1
    const xLL = T <= TmA ? leftLiq(T) : -1
    const xRL = T <= TmB ? rightLiq(T) : 2
    if (T <= TmA && x < sA) return { phases: ['α'], f: [1] }
    if (T <= TmA && x < xLL) return { region: 'α + L', phases: ['α', 'L'],
      tie: [sA, xLL], fA: (xLL - x) / (xLL - sA), fL: (x - sA) / (xLL - sA), lever: ['α', 'L'] }
    if (x < xRL) return { region: 'Liquid', phases: ['L'], f: [1] }
    const sB = T <= TmB ? solidusB(T) : 2
    if (x < sB) return { region: 'L + β', phases: ['L', 'β'],
      tie: [xRL, sB], fL: (sB - x) / (sB - xRL), fB: (x - xRL) / (sB - xRL), lever: ['L', 'β'] }
    return { phases: ['β'], f: [1] }
  }
  const svA = solvusA(T), svB = solvusB(T)
  if (x < svA) return { phases: ['α'], f: [1] }
  if (x < svB) return { region: 'α + β', phases: ['α', 'β'],
    tie: [svA, svB], fA: (svB - x) / (svB - svA), fB: (x - svA) / (svB - svA), lever: ['α', 'β'] }
  return { phases: ['β'], f: [1] }
}

const W = 560, H = 420, M = { l: 52, r: 24, t: 24, b: 46 }
const PW = W - M.l - M.r, PH = H - M.t - M.b
const px = (x) => M.l + x * PW
const py = (T) => M.t + (Tmax - T) / (Tmax - Tmin) * PH
const poly = (fn, t0, t1, n = 40) => {
  const p = []
  for (let i = 0; i <= n; i++) { const T = t0 + (t1 - t0) * i / n; p.push(`${px(fn(T))},${py(T)}`) }
  return p.join(' ')
}

const COL = { α: 'var(--phase-a)', β: 'var(--phase-c)', L: 'var(--phase-l)' }

function phaseItems(res) {
  if (!res.tie) return [{ name: res.phases[0], frac: 1 }]
  const [n0, n1] = res.lever
  const map = { α: res.fA, β: res.fB, L: res.fL }
  return [{ name: n0, frac: map[n0] }, { name: n1, frac: map[n1] }]
}

export default function BinaryEutecticChart() {
  const [x, setX] = useState(0.35)
  const [T, setT] = useState(650)
  const [revealed, setRevealed] = useState(false)
  const svgRef = useRef(null)
  const res = useMemo(() => analyze(x, T), [x, T])

  const drag = (e) => {
    const r = svgRef.current.getBoundingClientRect()
    const sx = (e.clientX - r.left) * (W / r.width)
    const sy = (e.clientY - r.top) * (H / r.height)
    setX(Math.min(1, Math.max(0, (sx - M.l) / PW)))
    setT(Math.min(Tmax, Math.max(Tmin, Tmax - (sy - M.t) / PH * (Tmax - Tmin))))
  }
  const onDown = (e) => { setRevealed(true); drag(e); const mv = (ev) => drag(ev)
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up) }

  return (
    <>
    <div className="panel">
      <div className="panel-title">Interactive · Binary eutectic A–B — click or drag anywhere</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) 1fr', gap: 24, alignItems: 'center' }} className="chart-grid">
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', cursor: 'crosshair', touchAction: 'none' }} onPointerDown={onDown}>
          {/* axes */}
          <line x1={M.l} y1={M.t} x2={M.l} y2={H - M.b} stroke="var(--line)" />
          <line x1={M.l} y1={H - M.b} x2={W - M.r} y2={H - M.b} stroke="var(--line)" />
          {[300, 500, 700, 900].map((t) => (
            <g key={t}>
              <text x={M.l - 8} y={py(t) + 4} textAnchor="end" fontSize="11" fill="var(--text-mut)">{t}</text>
              <line x1={M.l} y1={py(t)} x2={W - M.r} y2={py(t)} stroke="var(--line-soft)" strokeDasharray="2 4" />
            </g>
          ))}
          <text x={16} y={M.t + PH / 2} fontSize="11" fill="var(--text-mut)" transform={`rotate(-90 16 ${M.t + PH / 2})`} textAnchor="middle">Temperature (°C)</text>
          <text x={M.l} y={H - 14} fontSize="12" fill="var(--text-soft)" textAnchor="start" fontWeight="600">A</text>
          <text x={W - M.r} y={H - 14} fontSize="12" fill="var(--text-soft)" textAnchor="end" fontWeight="600">B</text>
          <text x={M.l + PW / 2} y={H - 14} fontSize="11" fill="var(--text-mut)" textAnchor="middle">composition  x(B) →</text>

          {/* phase-field boundaries */}
          <polyline points={poly(leftLiq, TE, TmA)} fill="none" stroke="var(--phase-l)" strokeWidth="2" />
          <polyline points={poly(rightLiq, TE, TmB)} fill="none" stroke="var(--phase-l)" strokeWidth="2" />
          <polyline points={poly(solidusA, TE, TmA)} fill="none" stroke="var(--phase-a)" strokeWidth="2" />
          <polyline points={poly(solidusB, TE, TmB)} fill="none" stroke="var(--phase-c)" strokeWidth="2" />
          <polyline points={poly(solvusA, Tmin, TE)} fill="none" stroke="var(--phase-a)" strokeWidth="1.6" strokeDasharray="4 3" />
          <polyline points={poly(solvusB, Tmin, TE)} fill="none" stroke="var(--phase-c)" strokeWidth="1.6" strokeDasharray="4 3" />
          {/* eutectic isotherm */}
          <line x1={px(solidusA(TE))} y1={py(TE)} x2={px(solidusB(TE))} y2={py(TE)} stroke="var(--text)" strokeWidth="1.6" />
          <text x={px(xE)} y={py(TE) + 16} fontSize="10" fill="var(--text-mut)" textAnchor="middle">eutectic {TE}°C</text>

          {/* field labels */}
          <text x={px(0.5)} y={py(980)} fontSize="13" fill="var(--phase-l)" textAnchor="middle" fontWeight="600">L</text>
          <text x={px(0.05)} y={py(650)} fontSize="12" fill="var(--phase-a)">α</text>
          <text x={px(0.96)} y={py(650)} fontSize="12" fill="var(--phase-c)">β</text>
          <text x={px(0.3)} y={py(400)} fontSize="12" fill="var(--text-mut)" textAnchor="middle">α + β</text>

          {/* tie line */}
          {res.tie && (
            <g>
              <line x1={px(res.tie[0])} y1={py(T)} x2={px(res.tie[1])} y2={py(T)} stroke="var(--text)" strokeWidth="1.4" strokeDasharray="1 3" />
              <circle cx={px(res.tie[0])} cy={py(T)} r="3.5" fill={COL[res.lever[0]]} />
              <circle cx={px(res.tie[1])} cy={py(T)} r="3.5" fill={COL[res.lever[1]]} />
            </g>
          )}
          {/* marker */}
          <circle cx={px(x)} cy={py(T)} r="6" fill="var(--accent)" stroke="var(--bg-elev)" strokeWidth="2" />
        </svg>

        <div>
          <div className="control-row"><label>x(B)</label>
            <input type="range" min="0" max="1" step="0.005" value={x} onChange={(e) => setX(+e.target.value)} />
            <span className="readout">{(x * 100).toFixed(0)}%</span></div>
          <div className="control-row"><label>Temperature</label>
            <input type="range" min={Tmin} max={Tmax} step="1" value={T} onChange={(e) => setT(+e.target.value)} />
            <span className="readout">{T.toFixed(0)}°</span></div>

          <div style={{ marginTop: 18, padding: '14px 16px', background: 'var(--bg-sunken)', borderRadius: 12 }}>
            <div style={{ fontSize: 12, color: 'var(--text-mut)', textTransform: 'uppercase', letterSpacing: '.08em' }}>Phases present</div>
            <div style={{ fontSize: 22, fontWeight: 600, margin: '4px 0 2px' }}>{res.region || res.phases.join(' ')}</div>
            {res.tie ? (
              <LeverBar res={res} />
            ) : (
              <div style={{ fontSize: 13, color: 'var(--text-soft)' }}>Single-phase field — 100% {res.phases[0]}. No lever rule needed.</div>
            )}
          </div>
          <p className="hint">In a two-phase field the horizontal <b>tie-line</b> ends give each phase's composition; the <b>lever rule</b> gives how much of each.</p>
        </div>
      </div>
    </div>

    {revealed && (
      <div className="panel">
        <div className="panel-title">Phase inspector · at x(B) {(x * 100).toFixed(0)}%, {T.toFixed(0)}°C</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 24, alignItems: 'center' }} className="chart-grid">
          <div>
            <div style={{ fontSize: 22, fontWeight: 600, marginBottom: 10 }}>{res.region || res.phases.join(' ')}</div>
            {phaseItems(res).map((it) => (
              <div key={it.name} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 14, margin: '6px 0' }}>
                <span style={{ width: 14, height: 14, borderRadius: 4, background: COL[it.name], border: '1px solid var(--line)', flexShrink: 0 }} />
                <span style={{ color: COL[it.name], fontWeight: 600 }}>{it.name}</span>
                <span className="mono" style={{ color: 'var(--text-mut)' }}>{(it.frac * 100).toFixed(0)}%</span>
              </div>
            ))}
            <p className="hint" style={{ marginTop: 10 }}>Wedge size = phase amount (lever rule). Liquids flow; solids vibrate in an ordered crystal lattice.</p>
          </div>
          <ParticleCircle size={160} items={phaseItems(res).map((it) => ({
            name: it.name, frac: it.frac, color: it.name === 'α' ? '#e02a1c' : it.name === 'β' ? '#d9c400' : '#2b4bff', liquid: it.name === 'L',
          }))} />
        </div>
      </div>
    )}
    </>
  )
}

function LeverBar({ res }) {
  const [n0, n1] = res.lever
  const map = { α: res.fA, β: res.fB, L: res.fL }
  const p0 = map[n0], p1 = map[n1]
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: 'flex', height: 14, borderRadius: 7, overflow: 'hidden', border: '1px solid var(--line)' }}>
        <div style={{ width: `${p0 * 100}%`, background: COL[n0] }} />
        <div style={{ width: `${p1 * 100}%`, background: COL[n1] }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginTop: 6, fontFamily: 'var(--mono)' }}>
        <span style={{ color: COL[n0] }}>{n0} {(p0 * 100).toFixed(0)}%</span>
        <span style={{ color: COL[n1] }}>{n1} {(p1 * 100).toFixed(0)}%</span>
      </div>
    </div>
  )
}
