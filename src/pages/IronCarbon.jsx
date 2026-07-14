import { useEffect, useRef, useState } from 'react'
import Reveal from '../components/Reveal.jsx'
import { FeCEngine } from '../three/fecEngine.js'
import { paintFeC } from '../fec/paintFeC.js'
import { analyzeFeC, FEC_COL, FEC_NAME, PT, X_MAX, T_MIN } from '../fec/feCData.js'
import { TempSlicer } from '../components/ModelControls.jsx'

const CHART_W = 1040, CHART_H = 760
const ML = 74, MR = 26, MT = 24, MB = 56

// 2D interactive: painted canvas + click/drag inspector
function FeC2D() {
  const cvRef = useRef(null)
  const [pick, setPick] = useState(null)   // { x, T, res }

  useEffect(() => {
    const ctx = cvRef.current.getContext('2d')
    ctx.drawImage(paintFeC({ W: CHART_W, H: CHART_H, axes: true }), 0, 0)
  }, [])

  const onPoint = (e) => {
    const r = cvRef.current.getBoundingClientRect()
    const cx = (e.clientX - r.left) * (CHART_W / r.width)
    const cy = (e.clientY - r.top) * (CHART_H / r.height)
    const x = ((cx - ML) / (CHART_W - ML - MR)) * X_MAX
    const T = 1600 - ((cy - MT) / (CHART_H - MT - MB)) * (1600 - 400)
    if (x < 0 || x > X_MAX || T < 400 || T > 1600) return
    setPick({ x, T, res: analyzeFeC(x, T) })
  }
  const onDown = (e) => {
    onPoint(e)
    const mv = (ev) => onPoint(ev)
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up)
  }

  const markerStyle = pick ? {
    left: `${((ML + (pick.x / X_MAX) * (CHART_W - ML - MR)) / CHART_W) * 100}%`,
    top: `${((MT + ((1600 - pick.T) / 1200) * (CHART_H - MT - MB)) / CHART_H) * 100}%`,
  } : null

  return (
    <div className="panel">
      <div className="panel-title">Interactive · Fe–Fe₃C diagram — click or drag to inspect</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.5fr) 1fr', gap: 24, alignItems: 'center' }} className="chart-grid">
        <div style={{ position: 'relative' }}>
          <canvas ref={cvRef} width={CHART_W} height={CHART_H}
            style={{ width: '100%', cursor: 'crosshair', touchAction: 'none', borderRadius: 12 }}
            onPointerDown={onDown} />
          {pick && (
            <span style={{ position: 'absolute', width: 14, height: 14, borderRadius: '50%',
              background: 'var(--accent)', border: '2.5px solid #fff', transform: 'translate(-50%,-50%)',
              pointerEvents: 'none', ...markerStyle }} />
          )}
        </div>
        <div>
          {pick ? (
            <div style={{ padding: '16px 18px', background: 'var(--bg-sunken)', borderRadius: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--text-mut)', textTransform: 'uppercase', letterSpacing: '.08em' }}>
                {pick.x.toFixed(2)} wt% C · {pick.T.toFixed(0)}°C
              </div>
              <div style={{ fontSize: 24, fontWeight: 600, margin: '6px 0 12px' }}>{pick.res.region}</div>
              {pick.res.phases.map((p) => (
                <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '7px 0' }}>
                  <span style={{ width: 14, height: 14, borderRadius: 4, background: FEC_COL[p.name], flexShrink: 0 }} />
                  <span style={{ fontWeight: 600, minWidth: 44 }}>{p.name}</span>
                  <div style={{ flex: 1, height: 8, background: 'var(--line-soft)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ width: `${p.frac * 100}%`, height: '100%', background: FEC_COL[p.name] }} />
                  </div>
                  <span className="mono" style={{ fontSize: 13 }}>{(p.frac * 100).toFixed(0)}%</span>
                </div>
              ))}
              <p className="hint" style={{ marginTop: 10 }}>{pick.res.phases.map((p) => FEC_NAME[p.name]).join(' · ')}</p>
            </div>
          ) : (
            <p className="hint">Click anywhere on the diagram to read the phases present and their lever-rule fractions.</p>
          )}
          <div className="legend" style={{ flexDirection: 'column', gap: 6, marginTop: 16 }}>
            {Object.entries(FEC_COL).map(([k, c]) => (
              <span key={k} className="chip"><i style={{ background: c }} />{k} — {FEC_NAME[k]}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function FeC3D({ cutT }) {
  const ref = useRef(null)
  const engRef = useRef(null)
  useEffect(() => {
    const eng = new FeCEngine(ref.current)
    engRef.current = eng
    return () => { eng.dispose(); engRef.current = null }
  }, [])
  useEffect(() => { engRef.current?.setCutT(cutT) }, [cutT])
  return <div ref={ref} style={{ width: '100%', height: '100%' }} />
}

export default function IronCarbon() {
  const [cutT, setCutT] = useState(PT.TmFe)

  return (
    <main className="page wrap prose">
      <Reveal className="page-head">
        <p className="eyebrow">Special system · steel & cast iron</p>
        <h1>The iron–carbon diagram</h1>
        <p className="lead">The most consequential phase diagram in engineering — Fe–Fe₃C up to 6.7 wt% carbon, with the peritectic, eutectic (ledeburite) and eutectoid (pearlite) reactions, in 2D and as a sliceable 3D block.</p>
      </Reveal>

      <Reveal as="section">
        <FeC2D />
      </Reveal>

      <Reveal as="section">
        <h2>The block model in 3D</h2>
        <p>The same diagram extruded into a solid. Slide the temperature: material hotter than the cut is removed, the cut face shows the phase bands at that temperature across all compositions, and remaining liquid sits as a translucent pool over the exposed liquidus.</p>
        <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 300px' }} className="lab-grid">
            <div style={{ height: 'min(64vh, 600px)', background: 'var(--bg-sunken)' }}>
              <FeC3D cutT={cutT} />
            </div>
            <div style={{ padding: 24, borderLeft: '1px solid var(--line-soft)' }}>
              <div className="panel-title">Slice temperature</div>
              <TempSlicer min={T_MIN} max={PT.TmFe} value={cutT} onChange={setCutT} />
              <p className="hint" style={{ marginTop: 10 }}>
                Slider range is set by the highest melting point — pure iron at {PT.TmFe}°C.
                Try {PT.Teut}° (eutectic), {PT.Teid}° (eutectoid), and just above {PT.Tper}° (peritectic).
              </p>
              <p className="hint" style={{ marginTop: 14 }}>Drag to orbit · scroll to zoom.</p>
            </div>
          </div>
        </div>
      </Reveal>

      <Reveal as="section">
        <h2>The three invariant reactions</h2>
        <div className="grid cols-3">
          <div className="card"><span className="kicker">Peritectic · {PT.Tper}°C</span>
            <div className="eq eq-block" style={{ fontSize: 15, margin: '6px 0 10px' }}>L (0.53) + δ (0.09) ⇌ γ (0.17)</div>
            <p style={{ fontSize: 14 }}>Relevant to continuous casting of low-carbon steel.</p></div>
          <div className="card"><span className="kicker">Eutectic · {PT.Teut}°C</span>
            <div className="eq eq-block" style={{ fontSize: 15, margin: '6px 0 10px' }}>L (4.30) ⇌ γ (2.14) + Fe₃C</div>
            <p style={{ fontSize: 14 }}>Ledeburite — the basis of all cast irons (&gt;2.14 wt% C).</p></div>
          <div className="card"><span className="kicker">Eutectoid · {PT.Teid}°C</span>
            <div className="eq eq-block" style={{ fontSize: 15, margin: '6px 0 10px' }}>γ (0.76) ⇌ α (0.022) + Fe₃C</div>
            <p style={{ fontSize: 14 }}>Pearlite — the lamellar α+Fe₃C mixture at the heart of steel heat treatment.</p></div>
        </div>
        <div className="callout"><p>These are the standard reference points for the Fe–Fe₃C system. Fe₃C (cementite) is metastable — the stable Fe–graphite system lies slightly above it; boundaries here are drawn piecewise-linear between the anchor points.</p></div>
      </Reveal>
    </main>
  )
}
