import { useState } from 'react'
import Reveal from '../components/Reveal.jsx'
import GibbsRule from '../components/GibbsRule.jsx'
import { MoleculeBox } from '../components/Particles.jsx'

function StatesDemo() {
  const [heat, setHeat] = useState(20)
  const mode = heat < 35 ? 'solid' : heat < 72 ? 'liquid' : 'gas'
  const label = { solid: 'Solid — particles vibrate in a fixed lattice', liquid: 'Liquid — particles touch but flow', gas: 'Gas — particles fly free' }[mode]
  return (
    <div className="panel">
      <div className="panel-title">Interactive · what a “phase” is — heat the box</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 1fr', gap: 24, alignItems: 'center' }} className="chart-grid">
        <MoleculeBox mode={mode} width={300} height={210} />
        <div>
          <div className="control-row">
            <label style={{ minWidth: 46 }}>Heat</label>
            <input type="range" min="0" max="100" value={heat} onChange={(e) => setHeat(+e.target.value)} />
            <span className="readout">{mode}</span>
          </div>
          <p style={{ fontSize: 15, marginTop: 12 }}><strong>{label}.</strong></p>
          <p className="hint" style={{ marginTop: 8 }}>Each arrangement is a <b>phase</b>: physically distinct, homogeneous, separated from the others by a boundary where properties jump. A phase diagram is simply the map of which arrangement wins at each temperature, pressure and composition.</p>
        </div>
      </div>
    </div>
  )
}

const OXIDES = { MgO: 40.30, 'Al₂O₃': 101.96, 'SiO₂': 60.08, 'ZrO₂': 123.22, CaO: 56.08, 'TiO₂': 79.87, 'Fe₂O₃': 159.69 }

function Converter() {
  const [A, setA] = useState('Al₂O₃')
  const [B, setB] = useState('SiO₂')
  const [wtA, setWtA] = useState(60)
  const molA = (wtA / OXIDES[A]) / (wtA / OXIDES[A] + (100 - wtA) / OXIDES[B]) * 100
  const Sel = ({ value, onChange }) => (
    <select value={value} onChange={(e) => onChange(e.target.value)}
      style={{ background: 'var(--bg-sunken)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 8, padding: '6px 10px', font: '600 14px var(--font)' }}>
      {Object.keys(OXIDES).map((k) => <option key={k}>{k}</option>)}
    </select>
  )
  const Bar = ({ label, val }) => (
    <div style={{ margin: '10px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
        <span style={{ color: 'var(--text-mut)' }}>{label}</span>
        <span className="mono">{val.toFixed(1)}% {A} · {(100 - val).toFixed(1)}% {B}</span>
      </div>
      <div style={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', border: '1px solid var(--line)' }}>
        <div style={{ width: `${val}%`, background: 'var(--phase-a)' }} />
        <div style={{ flex: 1, background: 'var(--phase-b)' }} />
      </div>
    </div>
  )
  return (
    <div className="panel">
      <div className="panel-title">Interactive · wt% ↔ mol% — the units trap</div>
      <div className="control-row" style={{ gap: 10 }}>
        <Sel value={A} onChange={setA} /> <span style={{ color: 'var(--text-mut)' }}>+</span> <Sel value={B} onChange={setB} />
      </div>
      <div className="control-row" style={{ marginTop: 10 }}>
        <label style={{ minWidth: 70 }}>wt% {A}</label>
        <input type="range" min="0" max="100" value={wtA} onChange={(e) => setWtA(+e.target.value)} />
        <span className="readout">{wtA}%</span>
      </div>
      <Bar label="by weight" val={wtA} />
      <Bar label="by moles" val={molA} />
      <p className="hint">Same mixture, two different numbers — {OXIDES[A] > OXIDES[B] ? `${A} is heavier per formula unit, so its mol% is smaller than its wt%` : `${A} is lighter per formula unit, so its mol% is larger than its wt%`}. Always check the axis label before reading a diagram: alloy handbooks use wt%, ceramic diagrams usually mol%.</p>
    </div>
  )
}

export default function Fundamentals() {
  return (
    <main className="page wrap prose">
      <Reveal className="page-head">
        <p className="eyebrow">Chapter 01</p>
        <h1>Fundamentals</h1>
        <p className="lead">Three ideas power every phase diagram: what a phase is, how many can coexist, and how composition is counted. Play with all three.</p>
      </Reveal>

      <Reveal as="section">
        <StatesDemo />
        <div className="callout"><p>Everything on a phase diagram assumes <strong>thermodynamic equilibrium</strong> — two phases coexist when every component has the same chemical potential in both: <span className="eq">μᵢ<sup>α</sup> = μᵢ<sup>β</sup></span>. That one condition draws every boundary you'll ever read.</p></div>
        <p><strong>Components</strong> are what you mix (Al₂O₃ and SiO₂); <strong>phases</strong> are the distinct homogeneous regions that result (a melt, mullite crystals, cristobalite). Solid phases get Greek letters — α, β, γ — or formula names like Mg₂Si and Cu₅Zn₈.</p>
      </Reveal>

      <Reveal as="section">
        <h2>Gibbs’ phase rule — the law of the map</h2>
        <p>The phase rule counts <strong>degrees of freedom</strong> F — how many knobs (temperature, pressure, composition) you can turn while keeping the same phases. When <strong>F = 0</strong> the equilibrium is <em>invariant</em>: it happens at exactly one temperature and one set of compositions. Every eutectic and triple point is an F = 0 story.</p>
        <GibbsRule />
      </Reveal>

      <Reveal as="section">
        <h2>Composition — count atoms or weigh them?</h2>
        <Converter />
      </Reveal>
    </main>
  )
}
