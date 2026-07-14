import { useMemo, useRef, useState } from 'react'

// SVG equilateral triangle: A top, B bottom-left, C bottom-right
const S = 380, PAD = 46
const A = [S / 2 + PAD, PAD]
const B = [PAD, S * 0.866 + PAD]
const C = [S + PAD, S * 0.866 + PAD]
const VB = S + PAD * 2

const bary = (a, b, c) => [
  a * A[0] + b * B[0] + c * C[0],
  a * A[1] + b * B[1] + c * C[1],
]
function cart2bary(x, y) {
  const det = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
  let a = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / det
  let b = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / det
  let c = 1 - a - b
  a = Math.max(0, a); b = Math.max(0, b); c = Math.max(0, c)
  const s = a + b + c
  return [a / s, b / s, c / s]
}

export default function CompositionTriangle() {
  const [p, setP] = useState([0.3, 0.3, 0.4]) // a,b,c = A,B,C
  const [guides, setGuides] = useState(true)
  const svgRef = useRef(null)
  const [a, b, c] = p
  const [mx, my] = useMemo(() => bary(a, b, c), [a, b, c])

  const drag = (e) => {
    const r = svgRef.current.getBoundingClientRect()
    const x = (e.clientX - r.left) * (VB / r.width)
    const y = (e.clientY - r.top) * (VB / r.height)
    setP(cart2bary(x, y))
  }
  const onDown = (e) => { drag(e); const mv = (ev) => drag(ev)
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up) }

  const grid = []
  for (let k = 1; k < 10; k++) {
    const t = k / 10
    grid.push([bary(t, 1 - t, 0), bary(t, 0, 1 - t)])   // const a
    grid.push([bary(1 - t, t, 0), bary(0, t, 1 - t)])   // const b
    grid.push([bary(1 - t, 0, t), bary(0, 1 - t, t)])   // const c
  }

  return (
    <div className="panel">
      <div className="panel-title">Interactive · Read a composition — drag the point</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.2fr) 1fr', gap: 20, alignItems: 'center' }} className="chart-grid">
        <svg ref={svgRef} viewBox={`0 0 ${VB} ${VB}`} style={{ width: '100%', cursor: 'crosshair', touchAction: 'none' }} onPointerDown={onDown}>
          {grid.map(([p1, p2], i) => (
            <line key={i} x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} stroke="var(--line-soft)" strokeWidth="1" />
          ))}
          <polygon points={`${A} ${B} ${C}`} fill="none" stroke="var(--text-mut)" strokeWidth="1.5" />

          {guides && (
            <>
              <line x1={mx} y1={my} {...end(bary(a, 1 - a, 0))} stroke="var(--phase-a)" strokeWidth="1.5" strokeDasharray="3 3" />
              <line x1={mx} y1={my} {...end(bary(1 - b, b, 0))} stroke="var(--phase-b)" strokeWidth="1.5" strokeDasharray="3 3" />
              <line x1={mx} y1={my} {...end(bary(1 - c, 0, c))} stroke="var(--phase-c)" strokeWidth="1.5" strokeDasharray="3 3" />
            </>
          )}

          <circle cx={mx} cy={my} r="7" fill="var(--accent)" stroke="var(--bg-elev)" strokeWidth="2.5" />
          <text x={A[0]} y={A[1] - 14} textAnchor="middle" fontWeight="700" fontSize="16" fill="var(--phase-a)">A</text>
          <text x={B[0] - 12} y={B[1] + 20} textAnchor="middle" fontWeight="700" fontSize="16" fill="var(--phase-b)">B</text>
          <text x={C[0] + 12} y={C[1] + 20} textAnchor="middle" fontWeight="700" fontSize="16" fill="var(--phase-c)">C</text>
        </svg>

        <div>
          {[['A', a, 'var(--phase-a)'], ['B', b, 'var(--phase-b)'], ['C', c, 'var(--phase-c)']].map(([n, v, col]) => (
            <div key={n} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 4 }}>
                <span style={{ color: col, fontWeight: 600 }}>{n}</span>
                <span className="mono">{(v * 100).toFixed(0)} at%</span>
              </div>
              <div style={{ height: 8, background: 'var(--bg-sunken)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ width: `${v * 100}%`, height: '100%', background: col }} />
              </div>
            </div>
          ))}
          <div className="toggle-group" style={{ marginTop: 14 }}>
            <button className={guides ? 'on' : ''} onClick={() => setGuides(g => !g)}>Reading guides</button>
          </div>
          <p className="hint">Each vertex is 100% of one component. The fraction of A is the distance from the point to the opposite edge (BC), measured along the A axis. The three always sum to 100%.</p>
        </div>
      </div>
    </div>
  )
}
const end = ([x, y]) => ({ x2: x, y2: y })
