import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal.jsx'

const QUESTIONS = [
  { q: 'For a binary system at constant pressure, how many phases can coexist at an invariant point?', o: ['2', '3', '4', '1'], a: 1,
    why: 'P + F = C + 1 with C = 2 and F = 0 gives P = 3 — e.g. L + α + β at a eutectic.' },
  { q: 'The eutectic reaction is…', o: ['L + α ⇌ β', 'α ⇌ β + γ', 'L ⇌ α + β', 'L₁ ⇌ L₂ + α'], a: 2,
    why: 'One liquid freezes simultaneously into two solids. L + α ⇌ β is peritectic; α ⇌ β + γ is eutectoid; L₁ ⇌ L₂ + α is monotectic.' },
  { q: 'An alloy sits in a two-phase field. What does the tie-line give you?', o: ['The amounts of each phase', 'The compositions of the two phases', 'The cooling rate', 'The number of phases'], a: 1,
    why: 'The tie-line ends on the boundaries give each phase\'s composition; the lever rule then gives the amounts.' },
  { q: 'x(B) = 40%, two-phase field with α at 10% B and L at 60% B. Fraction of liquid?', o: ['40%', '50%', '60%', '75%'], a: 2,
    why: 'Lever rule: f(L) = (40 − 10)/(60 − 10) = 30/50 = 60%.' },
  { q: 'Water\'s fusion line slopes backwards (negative dP/dT). This means…', o: ['Ice is denser than water', 'Pressure melts ice', 'Water cannot boil under pressure', 'The triple point is at 100 °C'], a: 1,
    why: 'Because ice is LESS dense than water, pressurising it favours the denser liquid — ice melts under pressure.' },
  { q: 'In a ternary system at constant pressure, the ternary eutectic has F = …', o: ['0', '1', '2', '3'], a: 0,
    why: 'F = C − P + 1 = 3 − 4 + 1 = 0: four phases (L + three solids), invariant.' },
  { q: 'A cotectic (univariant) valley on a ternary liquidus is…', o: ['A tie-triangle', 'The intersection of two liquidus surfaces', 'An isothermal section', 'The solidus'], a: 1,
    why: 'Where two primary-phase liquidus sheets meet, liquid coexists with two solids — the valleys drain to the ternary eutectic.' },
  { q: 'On a composition triangle, the fraction of component A at point P is read from…', o: ['The distance to vertex A', 'The distance to the side opposite A', 'The angle at A', 'The length of side BC'], a: 1,
    why: 'Each component\'s fraction is proportional to the perpendicular distance from the OPPOSITE side.' },
  { q: 'In a three-phase tie-triangle, the amount of phase α for alloy P equals…', o: ['area(Pβγ)/area(αβγ)', 'area(Pαβ)/area(αβγ)', 'the distance Pα', '1/3 always'], a: 0,
    why: 'The lever rule generalises: each phase\'s fraction is the area of the sub-triangle OPPOSITE its corner over the total.' },
  { q: 'Cordierite (2MgO·2Al₂O₃·5SiO₂) matters to ceramists mainly because…', o: ['It melts above 2000 °C', 'Its glass-ceramics have very low thermal expansion', 'It is a superconductor', 'It is the hardest oxide'], a: 1,
    why: 'Cordierite bodies and glass-ceramics exploit the ~1355–1465 °C region of MgO–Al₂O₃–SiO₂ for low-expansion, thermal-shock-resistant parts.' },
  { q: 'The AZS (Al₂O₃–ZrO₂–SiO₂) ternary eutectic near 1700–1710 °C involves…', o: ['mullite + zirconia + liquid SiO₂', 'spinel + forsterite', 'zircon only', 'corundum + periclase'], a: 0,
    why: 'L → mullite + ZrO₂ + SiO₂ at ≈1705 °C (≈11 SiO₂ · 31 ZrO₂ · 58 Al₂O₃ wt%) — the basis of fused-cast AZS refractories.' },
  { q: 'Zircon (ZrSiO₄) is special on the AZS diagram because it…', o: ['Melts congruently at 2700 °C', 'Dissociates to ZrO₂ + SiO₂ near 1675 °C', 'Is a liquid at room temperature', 'Contains alumina'], a: 1,
    why: 'Zircon breaks down to zirconia + silica around 1673–1687 °C, so its primary field is small.' },
  { q: 'The eutectoid reaction in Fe–C at 727 °C produces…', o: ['Ledeburite', 'Pearlite (α + Fe₃C)', 'δ-ferrite', 'Graphite only'], a: 1,
    why: 'γ(0.76 wt%C) → α(0.022) + Fe₃C — the lamellar mixture called pearlite, central to steel heat treatment.' },
  { q: 'Cast irons differ from steels because their carbon content is…', o: ['Below 0.02 wt%', 'Exactly 0.76 wt%', 'Above ~2.14 wt%', 'Above 6.7 wt%'], a: 2,
    why: 'Alloys beyond the γ solubility limit (2.14 wt%C) pass through the 1147 °C eutectic — that\'s cast iron territory.' },
  { q: 'A congruently melting compound (like Mg₂Si) does what to a binary diagram?', o: ['Makes it metastable', 'Splits it into two independent simple systems', 'Removes the eutectic', 'Adds a miscibility gap'], a: 1,
    why: 'A compound melting to a liquid of its own composition acts as a pure component — the diagram divides into two back-to-back eutectic systems.' },
]

export default function Quiz() {
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState(null)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)
  const q = QUESTIONS[i]

  const choose = (idx) => {
    if (picked != null) return
    setPicked(idx)
    if (idx === q.a) setScore((s) => s + 1)
  }
  const next = () => {
    if (i + 1 >= QUESTIONS.length) { setDone(true); return }
    setI(i + 1); setPicked(null)
  }
  const restart = () => { setI(0); setPicked(null); setScore(0); setDone(false) }

  return (
    <main className="page wrap prose">
      <Reveal className="page-head">
        <p className="eyebrow">Chapter 08 · check yourself</p>
        <h1>Quiz</h1>
        <p className="lead">Fifteen questions spanning the whole course — phase rule to Fe–C. Instant feedback with the reasoning.</p>
      </Reveal>

      {done ? (
        <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: 15, color: 'var(--text-mut)', textTransform: 'uppercase', letterSpacing: '.1em' }}>Result</div>
          <div style={{ fontSize: 64, fontWeight: 700, margin: '10px 0' }}>{score} / {QUESTIONS.length}</div>
          <p style={{ margin: '0 auto 26px', maxWidth: 420 }}>
            {score >= 13 ? 'Outstanding — you read phase diagrams like a ceramist.'
              : score >= 9 ? 'Solid. Revisit the chapters behind the ones you missed and try again.'
              : 'A good start — walk the chapters once more; the interactives make it stick.'}
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={restart}>Try again</button>
            <Link to="/fundamentals" className="btn btn-ghost">Back to Chapter 01</Link>
          </div>
        </div>
      ) : (
        <div className="panel">
          <div style={{ display: 'flex', gap: 5, marginBottom: 22 }}>
            {QUESTIONS.map((_, k) => (
              <span key={k} style={{ flex: 1, height: 5, borderRadius: 3,
                background: k < i ? 'var(--accent)' : k === i ? 'var(--phase-c)' : 'var(--line)' }} />
            ))}
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-mut)', marginBottom: 8 }}>Question {i + 1} of {QUESTIONS.length} · score {score}</div>
          <h3 style={{ fontSize: 21, marginBottom: 18 }}>{q.q}</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {q.o.map((opt, idx) => {
              const state = picked == null ? '' : idx === q.a ? 'right' : idx === picked ? 'wrong' : ''
              return (
                <button key={idx} onClick={() => choose(idx)}
                  style={{
                    textAlign: 'left', padding: '13px 16px', borderRadius: 12, fontSize: 15, cursor: picked == null ? 'pointer' : 'default',
                    border: `1.5px solid ${state === 'right' ? '#28b40e' : state === 'wrong' ? '#e02a1c' : 'var(--line)'}`,
                    background: state === 'right' ? 'rgba(40,180,14,.12)' : state === 'wrong' ? 'rgba(224,42,28,.10)' : 'var(--bg-elev)',
                    color: 'var(--text)', fontWeight: state === 'right' ? 600 : 400,
                  }}>
                  {String.fromCharCode(65 + idx)}. {opt}{state === 'right' ? '  ✓' : state === 'wrong' ? '  ✗' : ''}
                </button>
              )
            })}
          </div>
          {picked != null && (
            <div className="callout" style={{ marginTop: 18 }}>
              <p><strong>{picked === q.a ? 'Correct.' : 'Not quite.'}</strong> {q.why}</p>
            </div>
          )}
          <div style={{ marginTop: 18, textAlign: 'right' }}>
            <button className="btn btn-primary" onClick={next} disabled={picked == null}
              style={{ opacity: picked == null ? 0.4 : 1 }}>
              {i + 1 >= QUESTIONS.length ? 'See result →' : 'Next →'}
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
