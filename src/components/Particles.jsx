import { useEffect, useRef } from 'react'

// mulberry32 — deterministic layouts so re-renders don't reshuffle
const rng = (seed) => { let a = seed; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// ---------------- ParticleCircle ----------------
// A microstructure "peephole": the circle is split by phase fraction; solid
// phases show an ordered crystal lattice, liquids show jiggling particles.
export function ParticleCircle({ items, size = 176 }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d')
    const R = size / 2 - 4, cx = size / 2, cy = size / 2

    // liquid particle sets, persistent across frames
    const rand = rng(42)
    const liquidDots = items.map((it) => {
      if (!it.liquid) return null
      const n = Math.max(8, Math.round(90 * it.frac))
      return Array.from({ length: n }, () => ({
        a: rand() * Math.PI * 2, r: Math.sqrt(rand()) * R,
        va: (rand() - 0.5) * 0.9, vr: (rand() - 0.5) * 1.6,
      }))
    })

    let start = -Math.PI / 2
    const wedges = items.map((it) => {
      const w = { it, a0: start, a1: start + it.frac * Math.PI * 2 }
      start = w.a1
      return w
    })

    const wedgePath = (w) => {
      ctx.beginPath()
      if (w.a1 - w.a0 >= Math.PI * 2 - 1e-4) ctx.arc(cx, cy, R, 0, 7)
      else { ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, w.a0, w.a1); ctx.closePath() }
    }

    let raf = 0, t = 0
    const draw = () => {
      t += 0.03
      ctx.clearRect(0, 0, size, size)
      wedges.forEach((w, wi) => {
        ctx.save()
        wedgePath(w); ctx.clip()
        // pale phase-tinted background
        ctx.fillStyle = w.it.color + '22'
        ctx.fillRect(0, 0, size, size)
        ctx.fillStyle = w.it.color
        if (w.it.liquid) {
          for (const d of liquidDots[wi]) {
            d.a += d.va * 0.02; d.r += d.vr * 0.6
            if (d.r > R - 3) { d.r = R - 3; d.vr *= -1 }
            if (d.r < 2) { d.r = 2; d.vr *= -1 }
            ctx.beginPath()
            ctx.arc(cx + Math.cos(d.a) * d.r, cy + Math.sin(d.a) * d.r, 3.1, 0, 7)
            ctx.fill()
          }
        } else {
          // triangular crystal lattice with a faint thermal vibration
          const s = 13
          for (let row = 0, y = cy - R; y < cy + R; y += s * 0.866, row++) {
            for (let x = cx - R + (row % 2 ? s / 2 : 0); x < cx + R; x += s) {
              const jx = Math.sin(t * 2 + x * 0.7 + y) * 0.7
              const jy = Math.cos(t * 2 + y * 0.7 + x) * 0.7
              ctx.beginPath(); ctx.arc(x + jx, y + jy, 3.1, 0, 7); ctx.fill()
            }
          }
        }
        ctx.restore()
        // wedge divider
        if (wedges.length > 1) {
          ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2
          ctx.beginPath(); ctx.moveTo(cx, cy)
          ctx.lineTo(cx + Math.cos(w.a0) * R, cy + Math.sin(w.a0) * R); ctx.stroke()
        }
      })
      ctx.strokeStyle = 'var(--line)'
      ctx.strokeStyle = 'rgba(128,134,150,.55)'; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke()
      raf = requestAnimationFrame(draw)
    }
    draw()   // always animate: liquids flow, solids vibrate in their lattice
    return () => cancelAnimationFrame(raf)
  }, [JSON.stringify(items.map((i) => [i.name, +i.frac.toFixed(2), i.liquid, i.color])), size])
  return <canvas ref={ref} width={size} height={size} style={{ width: size, height: size, flexShrink: 0 }} />
}

// ---------------- MoleculeBox ----------------
// Animated water molecules (Mickey-shaped) in a box: ice lattice, liquid
// puddle, vapour, or supercritical fluid.
export function MoleculeBox({ mode, width = 250, height = 190 }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d')
    const rand = rng(7)
    const mols = []
    if (mode === 'solid') {
      const s = 30
      for (let y = height - 22; y > 24; y -= s * 0.9)
        for (let x = 24 + ((y / s) | 0) % 2 * s / 2; x < width - 20; x += s)
          mols.push({ x, y, hx: x, hy: y, vx: 0, vy: 0 })
    } else {
      const n = mode === 'liquid' ? 26 : mode === 'gas' ? 10 : 34
      for (let i = 0; i < n; i++) mols.push({
        x: 20 + rand() * (width - 40),
        y: mode === 'liquid' ? height * 0.45 + rand() * (height * 0.45) : 20 + rand() * (height - 40),
        vx: (rand() - 0.5) * (mode === 'gas' ? 3.4 : mode === 'critical' ? 3 : 0.9),
        vy: (rand() - 0.5) * (mode === 'gas' ? 3.4 : mode === 'critical' ? 3 : 0.9),
      })
    }
    let raf = 0, t = 0
    const molecule = (x, y, rot) => {
      ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill()
      ctx.beginPath(); ctx.arc(x + Math.cos(rot - 0.6) * 7, y + Math.sin(rot - 0.6) * 7, 3, 0, 7); ctx.fill()
      ctx.beginPath(); ctx.arc(x + Math.cos(rot + 0.6) * 7, y + Math.sin(rot + 0.6) * 7, 3, 0, 7); ctx.fill()
    }
    const draw = () => {
      t += 0.03
      ctx.clearRect(0, 0, width, height)
      ctx.strokeStyle = 'rgba(128,134,150,.5)'; ctx.lineWidth = 1.5
      ctx.strokeRect(6, 6, width - 12, height - 12)
      if (mode === 'liquid') {
        ctx.fillStyle = 'rgba(43,75,255,.10)'
        ctx.fillRect(8, height * 0.42, width - 16, height * 0.58 - 8)
      }
      ctx.fillStyle = mode === 'solid' ? '#7fb2ff' : mode === 'critical' ? '#9b6bff' : '#2b4bff'
      for (const m of mols) {
        if (mode === 'solid') {
          const jx = Math.sin(t * 3 + m.hx) * 1.3, jy = Math.cos(t * 3 + m.hy) * 1.3
          molecule(m.hx + jx, m.hy + jy, -Math.PI / 2)
        } else {
          m.x += m.vx; m.y += m.vy
          if (m.x < 16 || m.x > width - 16) m.vx *= -1
          const yMin = mode === 'liquid' ? height * 0.44 : 16
          if (m.y < yMin || m.y > height - 16) m.vy *= -1
          m.x = Math.max(14, Math.min(width - 14, m.x))
          m.y = Math.max(yMin - 2, Math.min(height - 14, m.y))
          molecule(m.x, m.y, Math.atan2(m.vy, m.vx) + Math.PI / 2)
        }
      }
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [mode, width, height])
  return <canvas ref={ref} width={width} height={height} style={{ width: '100%', maxWidth: width }} />
}
