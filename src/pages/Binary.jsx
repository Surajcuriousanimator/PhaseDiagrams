import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal.jsx'
import InteractiveBinary from '../components/InteractiveBinary.jsx'
import Spinodal from '../components/Spinodal.jsx'

// small schematic of an invariant reaction. shape: 'split' (one→two) or 'merge' (two→one)
function Glyph({ shape, top, bottom }) {
  const w = 200, h = 130, iso = 70, cx = 100
  const merge = shape === 'merge'
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%' }}>
      <line x1="20" y1={iso} x2={w - 20} y2={iso} stroke="var(--text)" strokeWidth="1.6" />
      {/* boundary V */}
      {!merge ? (
        <>
          <path d={`M40 18 L${cx} ${iso}`} stroke="var(--phase-l)" strokeWidth="1.8" fill="none" />
          <path d={`M160 18 L${cx} ${iso}`} stroke="var(--phase-l)" strokeWidth="1.8" fill="none" />
          <path d={`M${cx} ${iso} L55 ${h - 12}`} stroke="var(--phase-a)" strokeWidth="1.8" fill="none" />
          <path d={`M${cx} ${iso} L145 ${h - 12}`} stroke="var(--phase-c)" strokeWidth="1.8" fill="none" />
          <circle cx={cx} cy={iso} r="3.5" fill="var(--accent)" />
        </>
      ) : (
        <>
          <path d={`M55 12 L${cx} ${iso}`} stroke="var(--phase-a)" strokeWidth="1.8" fill="none" />
          <path d={`M145 12 L${cx} ${iso}`} stroke="var(--phase-l)" strokeWidth="1.8" fill="none" />
          <path d={`M${cx} ${iso} L40 ${h - 12}`} stroke="var(--phase-c)" strokeWidth="1.8" fill="none" />
          <path d={`M${cx} ${iso} L160 ${h - 12}`} stroke="var(--phase-c)" strokeWidth="1.8" fill="none" />
          <circle cx={cx} cy={iso} r="3.5" fill="var(--accent)" />
        </>
      )}
      {top.map((t, i) => (
        <text key={i} x={top.length === 1 ? cx : 45 + i * 110} y={merge ? 26 : 30}
          textAnchor="middle" fontSize="13" fill="var(--text-soft)">{t}</text>
      ))}
      {bottom.map((t, i) => (
        <text key={i} x={bottom.length === 1 ? cx : 50 + i * 100} y={h - 6}
          textAnchor="middle" fontSize="13" fill="var(--text-soft)">{t}</text>
      ))}
    </svg>
  )
}

const REACTIONS = [
  ['Eutectic', 'L ⇌ α + β', 'split', ['L'], ['α', 'β'], 'Pb–Sn, Al–Si, Cu–Ag'],
  ['Eutectoid', 'α ⇌ β + γ', 'split', ['α'], ['β', 'γ'], 'Fe–C (pearlite)'],
  ['Peritectic', 'L + α ⇌ β', 'merge', ['L', 'α'], ['β'], 'Cu–Fe, Pb–In'],
  ['Peritectoid', 'α + β ⇌ γ', 'merge', ['α', 'β'], ['γ'], 'Al–Cu'],
  ['Monotectic', 'L₁ ⇌ L₂ + α', 'split', ['L₁'], ['L₂', 'α'], 'Cu–Pb, Al–In'],
  ['Monotectoid', 'α₁ ⇌ α₂ + β', 'split', ['α₁'], ['α₂', 'β'], 'Al–Zn'],
  ['Syntectic', 'L₁ + L₂ ⇌ α', 'merge', ['L₁', 'L₂'], ['α'], 'Na–Zn'],
]

export default function Binary() {
  return (
    <main className="page wrap prose">
      <Reveal className="page-head">
        <p className="eyebrow">Chapter 03</p>
        <h1>Binary systems</h1>
        <p className="lead">Two components, temperature up the side. Every binary diagram is built from a small vocabulary of field shapes and invariant reactions.</p>
      </Reveal>

      <Reveal as="section">
        <h2>Every type, one playground</h2>
        <p>Pick a diagram type, then click or drag anywhere in it: you get the phases present, their lever-rule amounts, and a live microstructure peephole — liquids flow, solids sit in a vibrating crystal lattice.</p>
        <InteractiveBinary />
      </Reveal>

      <Reveal as="section">
        <h2>The seven invariant reactions</h2>
        <p>An <strong>invariant reaction</strong> (F = 0) happens at a fixed temperature where three phases meet on a horizontal isotherm. On cooling, one phase field either <em>splits</em> into two or two <em>merge</em> into one. The “–oid” reactions are the same topology but entirely in the solid state.</p>
        <div className="grid cols-3" style={{ marginTop: 28 }}>
          {REACTIONS.map(([name, eq, shape, top, bottom, ex], i) => (
            <Reveal key={name} delay={(i % 3) * 60} className="card">
              <span className="kicker">{name}</span>
              <div className="eq eq-block" style={{ margin: '4px 0 12px', fontSize: 16 }}>{eq}</div>
              <Glyph shape={shape} top={top} bottom={bottom} />
              <p style={{ fontSize: 13, marginTop: 10 }}><strong>e.g.</strong> {ex}</p>
            </Reveal>
          ))}
        </div>
      </Reveal>

      <Reveal as="section">
        <h2>Eutectic in depth</h2>
        <p>The eutectic is the workhorse of ceramic and solder systems. Below the eutectic isotherm the liquid transforms into a fine two-phase mixture <span className="eq">L ⇌ α + β</span>. Alloys away from the eutectic composition first grow a <strong>primary</strong> (proeutectic) phase, then the remaining liquid — now at the eutectic composition — freezes as the lamellar eutectic. The <Link to="/reading">lever rule</Link> gives the amounts at every step. Try it on the interactive diagram in Chapter 02.</p>
        <div className="callout"><p><strong>Congruent transformations</strong> — a compound that melts without changing composition (e.g. Mg₂Si) splits a diagram into two independent, back-to-back eutectic sub-systems. That is exactly how complex ceramic diagrams are decomposed.</p></div>
      </Reveal>

      <Reveal as="section">
        <h2>Miscibility gaps & spinodal decomposition</h2>
        <p>When a solid solution has a positive heat of mixing, cooling it opens a <strong>miscibility gap</strong> — the single phase lowers its free energy by unmixing into two. <em>How</em> it unmixes depends on where you are inside the gap, and that is set by the curvature of the free-energy curve:</p>
        <Spinodal />
        <p>Spinodal decomposition matters directly in ceramics and glass science: controlled phase separation in borosilicate glass is what makes <strong>Vycor</strong> and pyrex-type products, and it governs the fine two-phase textures in many glass-ceramics.</p>
      </Reveal>

      <Reveal as="section" className="card link" style={{ marginTop: 20 }}>
        <Link to="/ternary" style={{ display: 'block' }}>
          <span className="kicker">Next</span>
          <h3>Add a third component →</h3>
          <p>One more element turns the line into a triangle and the diagram into a solid. On to ternary systems.</p>
        </Link>
      </Reveal>
    </main>
  )
}
