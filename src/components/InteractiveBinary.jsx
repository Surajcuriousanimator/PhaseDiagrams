import { useEffect, useMemo, useRef, useState } from 'react'
import { BINARY_TYPES, PHK, regionsAtSafe } from '../binary/binaryTypes.js'
import { ParticleCircle } from './Particles.jsx'

const W = 620, H = 470, M = { l: 54, r: 22, t: 20, b: 44 }
const PW = W - M.l - M.r, PH = H - M.t - M.b
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

function paintType(type) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d')
  const px = (x) => M.l + x * PW
  const py = (T) => M.t + ((type.Thi - T) / (type.Thi - type.Tlo)) * PH
  const uT = (Y) => type.Thi - ((Y - M.t) / PH) * (type.Thi - type.Tlo)

  g.fillStyle = 'rgba(127,134,150,.07)'; g.fillRect(M.l, M.t, PW, PH)
  const img = g.getImageData(M.l, M.t, PW, PH), d = img.data
  for (let yy = 0; yy < PH; yy++) {
    const T = uT(M.t + yy + 0.5)
    const regions = regionsAtSafe(type, T)
    let ri = 0
    for (let xx = 0; xx < PW; xx++) {
      const x = (xx + 0.5) / PW
      while (ri < regions.length - 1 && x > regions[ri].to) ri++
      const r = regions[ri]
      const o = (yy * PW + xx) * 4
      let c
      if (r.ph.length === 1) {
        const [rr, gg, bb] = hex(PHK[r.ph[0]].color)
        c = [255 - (255 - rr) * 0.30, 255 - (255 - gg) * 0.30, 255 - (255 - bb) * 0.30]
      } else {
        const k = ((xx + yy) / 7 | 0) % 2 ? r.ph[0] : r.ph[1]
        const [rr, gg, bb] = hex(PHK[k].color)
        c = [255 - (255 - rr) * 0.48, 255 - (255 - gg) * 0.48, 255 - (255 - bb) * 0.48]
      }
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255
    }
    ri = 0
  }
  g.putImageData(img, M.l, M.t)

  // boundary curves: plot every interval break per row
  g.fillStyle = 'rgba(12,18,45,.85)'
  for (let yy = 0; yy < PH; yy++) {
    const T = uT(M.t + yy + 0.5)
    const regions = regionsAtSafe(type, T)
    for (let i = 0; i < regions.length - 1; i++) {
      const X = px(regions[i].to)
      g.fillRect(X - 1, M.t + yy, 2, 1)
    }
  }
  // isotherms + labels
  g.strokeStyle = 'rgba(12,18,45,.85)'; g.lineWidth = 2
  g.font = '600 12px system-ui'; g.textAlign = 'center'; g.fillStyle = '#3c465f'
  for (const iso of type.isotherms) {
    g.beginPath(); g.moveTo(px(iso.x1), py(iso.T)); g.lineTo(px(iso.x2), py(iso.T)); g.stroke()
    g.fillText(iso.label, px((iso.x1 + iso.x2) / 2), py(iso.T) + 16)
  }
  // frame + axis labels
  g.strokeStyle = 'rgba(127,134,150,.5)'; g.lineWidth = 1.2
  g.strokeRect(M.l, M.t, PW, PH)
  g.fillStyle = '#8a91a5'; g.font = '700 14px system-ui'
  g.textAlign = 'left'; g.fillText(type.A, M.l, H - 12)
  g.textAlign = 'right'; g.fillText(type.B, W - M.r, H - 12)
  g.font = '600 12px system-ui'
  g.textAlign = 'center'; g.fillText(`at% ${type.B} →`, M.l + PW / 2, H - 12)
  g.textAlign = 'right'
  for (const T of [type.Tlo, Math.round((type.Tlo + type.Thi) / 2 / 50) * 50, type.Thi]) {
    g.fillText(String(T), M.l - 6, py(T) + 4)
  }
  return cv
}

export default function InteractiveBinary() {
  const [typeId, setTypeId] = useState('eut')
  const type = useMemo(() => BINARY_TYPES.find((t) => t.id === typeId), [typeId])
  const [pick, setPick] = useState({ x: 0.42, T: null })
  const cvRef = useRef(null)
  const baseRef = useRef(null)

  useEffect(() => { baseRef.current = paintType(type); setPick({ x: 0.42, T: null }); redraw() }, [type])

  const analyze = (x, T) => {
    const regions = regionsAtSafe(type, T)
    let i = 0, x0 = 0
    while (i < regions.length - 1 && x > regions[i].to) { x0 = regions[i].to; i++ }
    const r = regions[i], x1 = r.to
    if (r.ph.length === 1) return { names: r.ph, items: [{ key: r.ph[0], frac: 1 }] }
    const f2 = (x - x0) / (x1 - x0)
    return { names: r.ph, items: [{ key: r.ph[0], frac: 1 - f2 }, { key: r.ph[1], frac: f2 }], tie: [x0, x1] }
  }
  const res = pick.T != null ? analyze(pick.x, pick.T) : null

  const redraw = () => {
    const cv = cvRef.current; if (!cv || !baseRef.current) return
    const g = cv.getContext('2d')
    g.clearRect(0, 0, W, H)
    g.drawImage(baseRef.current, 0, 0)
  }
  useEffect(() => {
    redraw()
    if (pick.T == null) return
    const g = cvRef.current.getContext('2d')
    const px = (x) => M.l + x * PW
    const py = (T) => M.t + ((type.Thi - T) / (type.Thi - type.Tlo)) * PH
    const r = analyze(pick.x, pick.T)
    if (r.tie) {
      g.strokeStyle = 'rgba(12,18,45,.9)'; g.lineWidth = 1.6; g.setLineDash([2, 3])
      g.beginPath(); g.moveTo(px(r.tie[0]), py(pick.T)); g.lineTo(px(r.tie[1]), py(pick.T)); g.stroke()
      g.setLineDash([])
      for (const [xi, ki] of [[r.tie[0], r.names[0]], [r.tie[1], r.names[1]]]) {
        g.fillStyle = PHK[ki].color; g.strokeStyle = '#fff'; g.lineWidth = 1.6
        g.beginPath(); g.arc(px(xi), py(pick.T), 4.5, 0, 7); g.fill(); g.stroke()
      }
    }
    g.fillStyle = '#0071e3'; g.strokeStyle = '#fff'; g.lineWidth = 2.5
    g.beginPath(); g.arc(px(pick.x), py(pick.T), 7, 0, 7); g.fill(); g.stroke()
  }, [pick, type])

  const onPoint = (e) => {
    const rect = cvRef.current.getBoundingClientRect()
    const cx = (e.clientX - rect.left) * (W / rect.width)
    const cy = (e.clientY - rect.top) * (H / rect.height)
    const x = Math.min(1, Math.max(0, (cx - M.l) / PW))
    const T = Math.min(type.Thi, Math.max(type.Tlo, type.Thi - ((cy - M.t) / PH) * (type.Thi - type.Tlo)))
    setPick({ x, T })
  }
  const onDown = (e) => {
    onPoint(e)
    const mv = (ev) => onPoint(ev)
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up)
  }

  return (
    <div className="panel">
      <div className="panel-title">Interactive · real systems, every reaction type — click or drag anywhere</div>
      <div className="toggle-group" style={{ marginBottom: 16 }}>
        {BINARY_TYPES.map((t) => (
          <button key={t.id} className={t.id === typeId ? 'on' : ''} onClick={() => setTypeId(t.id)}>
            {t.name} · {t.system}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.5fr) 1fr', gap: 24, alignItems: 'center' }} className="chart-grid">
        <canvas ref={cvRef} width={W} height={H}
          style={{ width: '100%', cursor: 'crosshair', touchAction: 'none', borderRadius: 12 }}
          onPointerDown={onDown} />
        <div>
          <p style={{ fontSize: 14 }}>{type.note}</p>
          {res ? (
            <div style={{ marginTop: 14, padding: '14px 16px', background: 'var(--bg-sunken)', borderRadius: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--text-mut)', textTransform: 'uppercase', letterSpacing: '.08em' }}>
                {(pick.x * 100).toFixed(0)} at% {type.B} · {pick.T.toFixed(0)}°C
              </div>
              <div style={{ fontSize: 22, fontWeight: 600, margin: '4px 0 10px' }}>
                {res.names.map((k) => PHK[k].name).join(' + ')}
              </div>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 120 }}>
                  {res.items.map(({ key, frac }) => (
                    <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '6px 0' }}>
                      <span style={{ width: 13, height: 13, borderRadius: 4, background: PHK[key].color, flexShrink: 0 }} />
                      <span style={{ fontWeight: 600, minWidth: 26 }}>{PHK[key].name}</span>
                      <div style={{ flex: 1, height: 8, background: 'var(--line-soft)', borderRadius: 4, overflow: 'hidden' }}>
                        <div style={{ width: `${frac * 100}%`, height: '100%', background: PHK[key].color }} />
                      </div>
                      <span className="mono" style={{ fontSize: 13 }}>{(frac * 100).toFixed(0)}%</span>
                    </div>
                  ))}
                </div>
                <ParticleCircle size={150} items={res.items.map(({ key, frac }) => ({
                  name: PHK[key].name, frac, color: PHK[key].color, liquid: PHK[key].liquid,
                }))} />
              </div>
              <p className="hint" style={{ marginTop: 8 }}>The circle is a microstructure peephole — liquids flow, solids vibrate in an ordered lattice.</p>
            </div>
          ) : (
            <p className="hint" style={{ marginTop: 12 }}>Click anywhere on the diagram to see the phases, their lever-rule amounts, and how their particles look.</p>
          )}
        </div>
      </div>
    </div>
  )
}
