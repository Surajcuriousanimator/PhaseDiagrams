import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal.jsx'
import { SpaceEngine } from '../three/spaceEngine.js'
import { genericModel } from '../three/models/genericModel.js'
import { TE } from '../three/ternaryMath.js'
import { TempSlicer, TopView } from '../components/ModelControls.jsx'

// slider range follows the system: floor up to the highest melting point
const T_MIN_CUT = genericModel.Tfloor
const T_MAX_CUT = genericModel.Tmax

// plain HTML + three.js: the engine owns the canvas; React only mounts a div
function SpaceModelView({ cutT, onEngine }) {
  const ref = useRef(null)
  const engRef = useRef(null)
  useEffect(() => {
    const eng = new SpaceEngine(ref.current, genericModel)
    engRef.current = eng
    onEngine?.(eng)
    return () => { eng.dispose(); engRef.current = null; onEngine?.(null) }
  }, [])
  useEffect(() => { engRef.current?.setCutT(cutT) }, [cutT])
  return <div ref={ref} style={{ width: '100%', height: '100%' }} />
}

export default function TernaryEutectic() {
  const [cutT, setCutT] = useState(T_MAX_CUT)
  const [engine, setEngine] = useState(null)

  return (
    <main className="page wrap prose">
      <Reveal className="page-head">
        <p className="eyebrow">Chapter 05 · the ternary eutectic</p>
        <h1>The ternary eutectic</h1>
        <p className="lead">A solid space model you can genuinely cut: slide the temperature down and material above the cut is removed — the cut face is the true isothermal section, and the drained liquid region opens onto the sculpted liquidus beneath a translucent melt pool.</p>
      </Reveal>

      <Reveal as="section">
        <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 300px' }} className="lab-grid">
            <div style={{ height: 'min(70vh, 660px)', background: 'var(--bg-sunken)' }}>
              <SpaceModelView cutT={cutT} onEngine={setEngine} />
            </div>
            <div style={{ padding: 24, borderLeft: '1px solid var(--line-soft)' }}>
              <div className="panel-title">Slice temperature</div>
              <TempSlicer min={T_MIN_CUT} max={T_MAX_CUT} value={cutT} onChange={setCutT} />
              <p className="hint" style={{ marginTop: 10 }}>
                {cutT < TE
                  ? 'Below the ternary eutectic — the block is fully solid; the cut face shows α + β + γ with the eutectic mixture.'
                  : 'Everything hotter than this temperature is cut away. Flat face = section through solid and mush; the blue pool is remaining liquid, with the liquidus surface visible beneath it.'}
              </p>
              <TopView engine={engine} />
              <p className="hint" style={{ marginTop: 14 }}>Drag to orbit · scroll to zoom.</p>
            </div>
          </div>
        </div>
        <div className="legend">
          <span className="chip"><i style={{ background: 'var(--phase-a)' }} />Primary α (A)</span>
          <span className="chip"><i style={{ background: 'var(--phase-b)' }} />Primary β (B)</span>
          <span className="chip"><i style={{ background: 'var(--phase-c)' }} />Primary γ (C)</span>
          <span className="chip"><i style={{ background: '#fff', border: '1px solid var(--line)' }} />Cotectic valley</span>
          <span className="chip"><i style={{ background: 'var(--phase-l)' }} />Liquid pool</span>
        </div>
      </Reveal>

      <Reveal as="section">
        <h2>How the solid is built</h2>
        <p>The three binary eutectic diagrams stand on the edges of the composition triangle as the block's faces. From each corner's melting point a curved <strong>liquidus surface</strong> sweeps inward; where two surfaces meet they form a <strong>cotectic valley</strong> (white), and all three valleys drain to the <strong>ternary eutectic E</strong> — the lowest point of the whole liquidus and the last liquid to freeze.</p>
        <div className="callout"><p>At E four phases coexist — L + α + β + γ. Gibbs' rule gives F = C − P + 1 = 3 − 4 + 1 = <strong>0</strong>: an invariant point, fixed temperature and fixed composition.</p></div>
      </Reveal>

      <Reveal as="section">
        <h2>What the cut shows</h2>
        <ul>
          <li><strong>Above every melting point</strong> — nothing is cut; the full sculpted liquidus is exposed.</li>
          <li><strong>Between the binary and ternary eutectics</strong> — the flat cut face grows inward: L+X two-phase stripes, three-phase tie-triangles, and solid rims, while the liquid pool shrinks toward E.</li>
          <li><strong>At and below E</strong> — the pool vanishes at a single point; the block is entirely solid.</li>
        </ul>
        <div className="callout"><p>See the same method applied to real ceramic systems in <Link to="/ceramics/mas">MgO–Al₂O₃–SiO₂ and Al₂O₃–SiO₂–ZrO₂</Link>.</p></div>
      </Reveal>
    </main>
  )
}
