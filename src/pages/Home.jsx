import { Link } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import Reveal from '../components/Reveal.jsx'
import { SpaceEngine } from '../three/spaceEngine.js'
import { genericModel } from '../three/models/genericModel.js'

const CARDS = [
  ['/fundamentals', '01', 'Fundamentals', 'Phases as particles, Gibbs’ phase rule and the wt%↔mol% trap — all interactive.'],
  ['/reading', '02', 'Reading Diagrams', 'The animated water diagram, tie-lines and the lever rule — drag and watch molecules respond.'],
  ['/binary', '03', 'Binary Systems', 'Every diagram type — isomorphous to syntectic — in one click-anywhere playground with live microstructures.'],
  ['/ternary', '04', 'Ternary Diagrams', 'The composition triangle, sections, isopleths and liquidus projections.'],
  ['/ternary-eutectic', '05', 'Ternary Eutectic', 'A solid space model you can genuinely cut, with a live top view and melt pool.'],
  ['/ceramics/mas', '06', 'Ceramic Systems', 'MgO–Al₂O₃–SiO₂ and Al₂O₃–SiO₂–ZrO₂ with real data and sliceable 3D blocks.'],
  ['/iron-carbon', '07', 'Iron–Carbon', 'Fe–Fe₃C in 2D and 3D — peritectic, ledeburite and pearlite with lever-rule readouts.'],
  ['/quiz', '08', 'Quiz', 'Fifteen questions across the whole course. Instant feedback, explanations included.'],
]

function HeroModel() {
  const ref = useRef(null)
  useEffect(() => {
    const eng = new SpaceEngine(ref.current, genericModel, { autoRotate: true, labels: false, noLiquid: true })
    eng.setCutT(genericModel.Ttop)   // full, uncut solid — no slice, no liquid pool
    return () => eng.dispose()
  }, [])
  return <div ref={ref} style={{ width: '100%', height: '100%' }} />
}

export default function Home() {
  return (
    <>
      <header className="hero wrap">
        <div className="hero-glow" aria-hidden="true" />
        <Reveal><p className="eyebrow">Interactive course · for materials & ceramic engineers</p></Reveal>
        <Reveal delay={60}><h1>Phase diagrams,<br />finally intuitive.</h1></Reveal>
        <Reveal delay={120}>
          <p className="lead">Cut solid 3D models, drag through every diagram type, watch molecules melt and freeze — from the phase rule to real ceramic systems.</p>
        </Reveal>
        <Reveal delay={180}>
          <div className="hero-cta">
            <Link to="/fundamentals" className="btn btn-primary">Start learning →</Link>
            <Link to="/ternary-eutectic" className="btn btn-ghost">Cut the 3D eutectic</Link>
          </div>
        </Reveal>
        <div className="hero-canvas">
          <HeroModel />
        </div>
        <p className="hint" style={{ textAlign: 'center', marginTop: -6 }}>A live sliced space model — drag it</p>
      </header>

      <section className="section wrap">
        <Reveal><p className="eyebrow">The path</p></Reveal>
        <Reveal delay={40}><h2 style={{ fontSize: 'clamp(28px,4vw,42px)', marginBottom: 40, maxWidth: 620 }}>
          Eight chapters, from first principles to the quiz.</h2></Reveal>
        <div className="grid cols-3">
          {CARDS.map(([to, n, title, desc], i) => (
            <Reveal key={to} delay={(i % 3) * 60}>
              <Link to={to} className="card link" style={{ display: 'block', height: '100%' }}>
                <span className="kicker">Chapter {n}</span>
                <h3>{title}</h3>
                <p>{desc}</p>
                <span className="arrow">Open →</span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  )
}
