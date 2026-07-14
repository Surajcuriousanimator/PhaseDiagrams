import { useState } from 'react'

export default function GibbsRule() {
  const [C, setC] = useState(2)
  const [P, setP] = useState(2)
  const [constP, setConstP] = useState(true)
  const F = C - P + (constP ? 1 : 2)
  const invariant = F === 0

  return (
    <div className="panel">
      <div className="panel-title">Interactive · Gibbs phase rule</div>
      <div className="eq eq-block">
        F = C − P + {constP ? '1' : '2'} = {C} − {P} + {constP ? 1 : 2} = <b style={{ color: invariant ? 'var(--phase-a)' : 'var(--accent)' }}>{F}</b>
      </div>
      <div className="control-row"><label>Components C</label>
        <input type="range" min="1" max="4" step="1" value={C} onChange={(e) => setC(+e.target.value)} />
        <span className="readout">{C}</span></div>
      <div className="control-row"><label>Phases P</label>
        <input type="range" min="1" max="5" step="1" value={P} onChange={(e) => setP(+e.target.value)} />
        <span className="readout">{P}</span></div>
      <div className="toggle-group" style={{ marginTop: 6 }}>
        <button className={constP ? 'on' : ''} onClick={() => setConstP(true)}>Constant pressure (condensed)</button>
        <button className={!constP ? 'on' : ''} onClick={() => setConstP(false)}>P, T & composition</button>
      </div>
      <p className="hint" style={{ marginTop: 14 }}>
        {F < 0
          ? 'F < 0 is impossible — that many phases cannot coexist at equilibrium for this system.'
          : invariant
            ? 'F = 0 → invariant: fixed temperature and fixed compositions (e.g. a eutectic, or a triple point).'
            : `F = ${F} → ${F} variable${F > 1 ? 's' : ''} (temperature and/or composition) can change while these phases coexist.`}
      </p>
    </div>
  )
}
