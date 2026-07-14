import { useEffect, useRef, useState, useMemo } from 'react'
import { PHASES } from '../data/ceramicSystems'

const N = 460, PAD = 46
// true equilateral triangle: side S = full available width, height = S·√3/2,
// vertically centered in the leftover space so it isn't stretched tall.
const S_SIDE = N - 2 * PAD
const TRI_H = S_SIDE * 0.8660254
const TRI_TOP = PAD + (S_SIDE - TRI_H) / 2
const A = [N / 2, TRI_TOP], B = [PAD, TRI_TOP + TRI_H], C = [N - PAD, TRI_TOP + TRI_H]   // top, left, right
const bary = (x) => [x[0] * A[0] + x[1] * B[0] + x[2] * C[0], x[0] * A[1] + x[1] * B[1] + x[2] * C[1]]
function pix2bary(px, py) {
  const det = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
  const a = ((B[1] - C[1]) * (px - C[0]) + (C[0] - B[0]) * (py - C[1])) / det
  const b = ((C[1] - A[1]) * (px - C[0]) + (A[0] - C[0]) * (py - C[1])) / det
  return [a, b, 1 - a - b]
}
const dist2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

// per-phase hatch patterns (pat id -> generator)
const D = Math.PI / 180
const PAT = {
  0:  { dot: true, s: 9 },
  1:  { a: 0,   s: 8 },
  2:  { a: 90,  s: 8 },
  3:  { a: 45,  s: 7 },
  4:  { a: 135, s: 7 },
  5:  { a: 0,   s: 10, cross: 90 },
  6:  { a: 30,  s: 8 },
  7:  { a: 120, s: 8 },
  8:  { a: 45,  s: 10, cross: 135 },
  9:  { a: 60,  s: 7 },
  10: { a: 90,  s: 5 },
}
export function onPattern(pat, x, y) {
  const p = PAT[pat]
  if (!p) return false
  if (p.dot) return (x % p.s < 2.2) && (y % p.s < 2.2)
  const line = (deg) => { const a = deg * D; return ((x * Math.cos(a) + y * Math.sin(a)) % p.s + p.s) % p.s < 2 }
  return line(p.a) || (p.cross != null && line(p.cross))
}

export default function CeramicDiagram({ system, patterns = true, showJoins = false, showInvariants = true }) {
  const ref = useRef(null)
  const [cur, setCur] = useState(null)

  const sites = useMemo(() => ([
    { key: system.corners[0].key, x: [1, 0, 0] },
    { key: system.corners[1].key, x: [0, 1, 0] },
    { key: system.corners[2].key, x: [0, 0, 1] },
    ...system.compounds.map((c) => ({ key: c.key, x: c.x })),
  ]), [system])

  const nearest = (p) => {
    let best = sites[0], bd = Infinity
    for (const s of sites) { const d = dist2(p, s.x); if (d < bd) { bd = d; best = s } }
    return best.key
  }

  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d')
    const img = ctx.createImageData(N, N), d = img.data
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const p = pix2bary(x + 0.5, y + 0.5), o = (y * N + x) * 4
      if (p[0] < -0.003 || p[1] < -0.003 || p[2] < -0.003) { d[o + 3] = 0; continue }
      const ph = PHASES[nearest(p)]
      const [r, g, b] = hex(ph.color)
      let t = 0.72                                  // lighten toward white
      if (patterns && onPattern(ph.pat, x, y)) t = 0.36
      d[o] = 255 - (255 - r) * (1 - t); d[o + 1] = 255 - (255 - g) * (1 - t); d[o + 2] = 255 - (255 - b) * (1 - t); d[o + 3] = 255
    }
    ctx.putImageData(img, 0, 0)

    const ink = getComputedStyle(cv).color
    // triangle + corner labels
    ctx.strokeStyle = 'rgba(130,140,155,.9)'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.lineTo(...C); ctx.closePath(); ctx.stroke()
    ctx.fillStyle = ink; ctx.font = '700 15px system-ui'; ctx.textAlign = 'center'
    ctx.fillText(system.corners[0].label, A[0], A[1] - 12)
    ctx.textAlign = 'right'; ctx.fillText(system.corners[1].label, B[0] + 4, B[1] + 20)
    ctx.textAlign = 'left'; ctx.fillText(system.corners[2].label, C[0] - 4, C[1] + 20)
    ctx.textAlign = 'center'

    // compatibility (Alkemade) join lines
    if (showJoins) {
      ctx.strokeStyle = 'rgba(20,20,25,.55)'; ctx.lineWidth = 1
      const byKey = Object.fromEntries(sites.map((s) => [s.key, s.x]))
      const drawn = new Set()
      for (const tri of system.compatibility) for (let i = 0; i < 3; i++) {
        const k1 = tri[i], k2 = tri[(i + 1) % 3], id = [k1, k2].sort().join()
        if (drawn.has(id) || !byKey[k1] || !byKey[k2]) continue
        drawn.add(id)
        ctx.beginPath(); ctx.moveTo(...bary(byKey[k1])); ctx.lineTo(...bary(byKey[k2])); ctx.stroke()
      }
    }

    // compound points
    ctx.font = '600 12px system-ui'
    for (const c of system.compounds) {
      const [px, py] = bary(c.x)
      ctx.fillStyle = PHASES[c.key].color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.arc(px, py, 4.5, 0, 7); ctx.fill(); ctx.stroke()
      ctx.fillStyle = ink; ctx.fillText(PHASES[c.key].name, px, py - 9)
    }
    // binary eutectics
    for (const bn of system.binaries) {
      const [px, py] = bary(bn.x)
      ctx.fillStyle = '#fff'; ctx.strokeStyle = ink; ctx.lineWidth = 1.2
      ctx.beginPath(); ctx.arc(px, py, 3.5, 0, 7); ctx.fill(); ctx.stroke()
      ctx.fillStyle = ink; ctx.font = '600 10px system-ui'; ctx.fillText(`${bn.T}°`, px, py + (py > N / 2 ? 14 : -8))
    }
    // ternary invariants
    if (showInvariants) for (const inv of system.invariants) {
      const bc = inv.x || centroid(inv.solids, sites)
      const [px, py] = bary(bc)
      ctx.fillStyle = inv.type === 'eutectic' ? '#a855f7' : '#0071e3'
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.arc(px, py, 6, 0, 7); ctx.fill(); ctx.stroke()
      ctx.fillStyle = ink; ctx.font = '700 12px system-ui'
      ctx.fillText(inv.label, px, py + (inv.type === 'eutectic' ? -11 : 20))
    }
    // cursor
    if (cur) {
      const [px, py] = bary(cur)
      ctx.strokeStyle = '#0071e3'; ctx.fillStyle = '#0071e3'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.arc(px, py, 5, 0, 7); ctx.stroke()
    }
  }, [system, patterns, showJoins, showInvariants, cur, sites])

  const move = (e) => {
    const r = ref.current.getBoundingClientRect()
    const p = pix2bary((e.clientX - r.left) * (N / r.width), (e.clientY - r.top) * (N / r.height))
    if (p[0] >= -0.02 && p[1] >= -0.02 && p[2] >= -0.02) setCur(p); else setCur(null)
  }

  return (
    <div>
      <canvas ref={ref} width={N} height={N}
        style={{ width: '100%', maxWidth: 480, color: 'var(--text)', cursor: 'crosshair', touchAction: 'none' }}
        onPointerMove={move} onPointerLeave={() => setCur(null)} />
      {cur && (
        <div className="readout" style={{ display: 'inline-block', marginTop: 8 }}>
          {system.corners[0].label} {(cur[0] * 100).toFixed(0)} · {system.corners[1].label} {(cur[1] * 100).toFixed(0)} · {system.corners[2].label} {(cur[2] * 100).toFixed(0)} {system.unit} → primary <b>{PHASES[nearest(cur)].name}</b>
        </div>
      )}
    </div>
  )
}

export function PhaseLegend({ keys }) {
  return (
    <div className="legend" style={{ gap: 12 }}>
      {keys.map((k) => <Swatch key={k} phase={PHASES[k]} />)}
    </div>
  )
}
function Swatch({ phase }) {
  const ref = useRef(null)
  useEffect(() => {
    const ctx = ref.current.getContext('2d')
    const [r, g, b] = hex(phase.color)
    ctx.clearRect(0, 0, 26, 26)
    for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) {
      const t = onPattern(phase.pat, x, y) ? 0.36 : 0.72
      ctx.fillStyle = `rgb(${255 - (255 - r) * (1 - t)},${255 - (255 - g) * (1 - t)},${255 - (255 - b) * (1 - t)})`
      ctx.fillRect(x, y, 1, 1)
    }
  }, [phase])
  return (
    <span className="chip">
      <canvas ref={ref} width={26} height={26} style={{ width: 26, height: 26, borderRadius: 5, border: '1px solid var(--line)' }} />
      {phase.name} <span style={{ color: 'var(--text-mut)', fontSize: 12 }}>{phase.formula}</span>
    </span>
  )
}

function centroid(keys, sites) {
  const m = Object.fromEntries(sites.map((s) => [s.key, s.x]))
  const pts = keys.map((k) => m[k]).filter(Boolean)
  return [0, 1, 2].map((i) => pts.reduce((a, p) => a + p[i], 0) / pts.length)
}
