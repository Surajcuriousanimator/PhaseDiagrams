import { useEffect, useRef, useState } from 'react'

// slider + typed temperature input (commits on Enter/blur, clamped to range)
export function TempSlicer({ min, max, value, onChange }) {
  const [text, setText] = useState(String(value))
  useEffect(() => { setText(String(value)) }, [value])
  const commit = () => {
    const v = parseFloat(text)
    if (Number.isFinite(v)) onChange(Math.min(max, Math.max(min, Math.round(v))))
    else setText(String(value))
  }
  return (
    <div className="control-row">
      <label style={{ minWidth: 24 }}>T</label>
      <input type="range" min={min} max={max} step="5" value={value}
        onChange={(e) => onChange(+e.target.value)} />
      <input type="number" className="readout" value={text} min={min} max={max}
        style={{ width: 84, border: '1px solid var(--line)', fontFamily: 'var(--mono)',
          background: 'var(--bg-sunken)', color: 'var(--text)', padding: '4px 6px', borderRadius: 8 }}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') { commit(); e.target.blur() } }} />
      <span style={{ fontSize: 13, color: 'var(--text-mut)' }}>°C</span>
    </div>
  )
}

// live plan (top-down) view of the sliced model — draws the engine's combined
// surface/section map with the liquid pool overlaid, updating on every re-cut
export function TopView({ engine }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!engine) return
    const cv = ref.current
    const ctx = cv.getContext('2d')
    // the texture draws its triangle in a square box; compress vertically to
    // √3/2 so the displayed top view is a true equilateral triangle
    const H = cv.width * 0.8660254
    const y0 = (cv.height - H) / 2
    const draw = () => {
      ctx.clearRect(0, 0, cv.width, cv.height)
      ctx.save()
      ctx.translate(cv.width, 0); ctx.scale(-1, 1)   // mirror to match the 3D orientation (green right, yellow left)
      ctx.drawImage(engine.combinedCv, 0, y0, cv.width, H)
      ctx.drawImage(engine.lakeCv, 0, y0, cv.width, H)
      ctx.restore()
    }
    engine.onTexUpdate = draw
    if (engine.texReady) draw()   // covers the case where the first rebuild beat us
    return () => { if (engine.onTexUpdate === draw) engine.onTexUpdate = null }
  }, [engine])
  return (
    <div style={{ marginTop: 16 }}>
      <div className="panel-title" style={{ marginBottom: 8 }}>Top view</div>
      <canvas ref={ref} width={280} height={280} style={{ width: '100%', maxWidth: 250 }} />
    </div>
  )
}
