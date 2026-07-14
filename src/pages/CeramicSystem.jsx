import { useEffect, useRef, useState, useMemo } from 'react'
import { useParams, Navigate, Link } from 'react-router-dom'
import Reveal from '../components/Reveal.jsx'
import CeramicDiagram, { PhaseLegend } from '../components/CeramicDiagram.jsx'
import { SpaceEngine } from '../three/spaceEngine.js'
import { CERAMIC_MODELS } from '../three/models/ceramicModels.js'
import { SYSTEMS, PHASES } from '../data/ceramicSystems.js'
import { TempSlicer, TopView } from '../components/ModelControls.jsx'

function CeramicSpaceView({ model, cutT, onEngine }) {
  const ref = useRef(null)
  const engRef = useRef(null)
  useEffect(() => {
    const eng = new SpaceEngine(ref.current, model)
    engRef.current = eng
    onEngine?.(eng)
    return () => { eng.dispose(); engRef.current = null; onEngine?.(null) }
  }, [model])
  useEffect(() => { engRef.current?.setCutT(cutT) }, [cutT])
  return <div ref={ref} style={{ width: '100%', height: '100%' }} />
}

export default function CeramicSystem() {
  const { id } = useParams()
  const system = SYSTEMS[id]
  const model = CERAMIC_MODELS[id]
  const [patterns, setPatterns] = useState(true)
  const [joins, setJoins] = useState(false)
  const [engine, setEngine] = useState(null)

  // slider range follows the system: floor up to the highest melting point
  const range = useMemo(() => (model ? [model.Tfloor, model.Tmax] : [1000, 2800]), [model])
  const [cutT, setCutT] = useState(0)
  const cutVal = cutT || range[1]
  useEffect(() => { setCutT(0) }, [id])

  if (!system) return <Navigate to="/ceramics/mas" replace />

  const legendKeys = [...system.corners.map((c) => c.key), ...system.compounds.map((c) => c.key)]

  return (
    <main className="page wrap prose">
      <Reveal className="page-head">
        <p className="eyebrow">Ceramic system · {system.short}</p>
        <h1>{system.name}</h1>
        <p className="lead">{system.tagline}</p>
        <div className="toggle-group" style={{ marginTop: 18 }}>
          {Object.values(SYSTEMS).map((s) => (
            <Link key={s.id} to={`/ceramics/${s.id}`} className={`btn ${s.id === id ? 'btn-primary' : 'btn-ghost'}`} style={{ padding: '8px 16px', fontSize: 14 }}>{s.short}</Link>
          ))}
        </div>
      </Reveal>

      {/* 3D sliced solid space model */}
      <Reveal as="section">
        <h2>The space model — cut it anywhere</h2>
        <p>A solid block you can genuinely slice: material hotter than the cut temperature is removed, the cut face shows the primary-phase map (same hatch patterns as the 2D projection below), and remaining liquid sits as a translucent pool over the exposed liquidus surface. The melting points and invariant temperatures are real values; the surface between them is interpolated.</p>
        <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 280px' }} className="lab-grid">
            <div style={{ height: 'min(64vh, 600px)', background: 'var(--bg-sunken)' }}>
              <CeramicSpaceView model={model} cutT={cutVal} onEngine={setEngine} />
            </div>
            <div style={{ padding: 20, borderLeft: '1px solid var(--line-soft)' }}>
              <div className="panel-title">Slice temperature</div>
              <TempSlicer min={range[0]} max={range[1]} value={cutVal} onChange={setCutT} />
              <p className="hint" style={{ marginTop: 10 }}>Range runs to the system's highest melting point ({range[1]}°C — {system.corners.reduce((a, c) => (c.mp > a.mp ? c : a)).label}).</p>
              <TopView engine={engine} />
              <p className="hint" style={{ marginTop: 14 }}>Drag to orbit · scroll to zoom.</p>
            </div>
          </div>
        </div>
        <div className="callout"><p><strong>Note:</strong> corner melting points, compound compositions, binary eutectics and the labelled ternary invariant <em>temperatures</em> are real values. The surface <em>between</em> those anchors is interpolated, and interior liquid compositions of invariants are placed within their compatibility triangle — treat curvature as schematic, the anchor points as exact.</p></div>
      </Reveal>

      {/* 2D projection */}
      <Reveal as="section">
        <h2>Liquidus projection & primary phase fields</h2>
        <p>The top-down map. Each region is patterned by the <strong>primary crystallising phase</strong>; boundaries are the cotectic (Alkemade) lines and their junctions are invariant points. Hover to read composition and the primary phase.</p>
        <div className="panel">
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 260px', gap: 24, alignItems: 'start' }} className="chart-grid">
            <CeramicDiagram system={system} patterns={patterns} showJoins={joins} showInvariants />
            <div>
              <div className="toggle-group" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <button className={patterns ? 'on' : ''} onClick={() => setPatterns((v) => !v)}>Phase patterns</button>
                <button className={joins ? 'on' : ''} onClick={() => setJoins((v) => !v)}>Compatibility joins</button>
              </div>
              <p className="hint" style={{ marginTop: 12 }}>Turn on <b>compatibility joins</b> to see the subsolidus tie-lines between coexisting solids — each small triangle is a stable three-phase assemblage.</p>
            </div>
          </div>
          <div style={{ marginTop: 18 }}>
            <div className="panel-title">Phases &amp; patterns</div>
            <PhaseLegend keys={legendKeys} />
          </div>
        </div>
      </Reveal>

      {/* compounds & reactions */}
      <Reveal as="section">
        <h2>Compounds & invariant reactions</h2>
        <div className="grid cols-2">
          <div className="card">
            <span className="kicker">Intermediate compounds</span>
            <ul style={{ marginTop: 8 }}>
              {system.compounds.map((c) => (
                <li key={c.key}><strong>{PHASES[c.key].name}</strong> — {PHASES[c.key].formula} · melts {c.melt} ≈ {c.mp}°C</li>
              ))}
            </ul>
          </div>
          <div className="card">
            <span className="kicker">Ternary invariants</span>
            <ul style={{ marginTop: 8 }}>
              {system.invariants.map((v) => (
                <li key={v.label}><strong>{v.label}</strong> — {v.note}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="callout"><p>{system.note}</p></div>
      </Reveal>
    </main>
  )
}
