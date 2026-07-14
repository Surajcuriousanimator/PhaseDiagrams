import Reveal from '../components/Reveal.jsx'
import BinaryEutecticChart from '../components/BinaryEutecticChart.jsx'
import WaterPhase from '../components/WaterPhase.jsx'

export default function Reading() {
  return (
    <main className="page wrap prose">
      <Reveal className="page-head">
        <p className="eyebrow">Chapter 02</p>
        <h1>Reading diagrams</h1>
        <p className="lead">Given a temperature and a composition, a phase diagram tells you three things: which phases are present, what each one is made of, and how much of each you have.</p>
      </Reveal>

      <Reveal as="section">
        <h2>Start simple: a unary diagram</h2>
        <p>With one component (C = 1) the axes are pressure and temperature. Water is the classic example: single-phase fields (F = 2), two-phase boundary lines (F = 1), and the <strong>triple point</strong> where solid, liquid and vapour coexist (F = 0). Click around — the molecules react.</p>
        <WaterPhase />
      </Reveal>

      <Reveal as="section">
        <h2>Tie-lines and the lever rule</h2>
        <p>Inside a <strong>two-phase field</strong>, draw a horizontal <strong>tie-line</strong> at your temperature. Where it meets the two boundaries gives the composition of each phase. The overall alloy composition sits somewhere on that line, and its position sets the amounts:</p>
        <div className="eq eq-block">F<sub>α</sub> = (x<sub>L</sub> − x) / (x<sub>L</sub> − x<sub>α</sub>) &nbsp;&nbsp; F<sub>L</sub> = (x − x<sub>α</sub>) / (x<sub>L</sub> − x<sub>α</sub>)</div>
        <p>It is literally a lever balanced at your alloy composition: the phase that is <em>further</em> away in composition is present in the <em>smaller</em> amount. Drag the point below and watch the split update in real time.</p>
      </Reveal>

      <Reveal as="section">
        <BinaryEutecticChart />
      </Reveal>
    </main>
  )
}
