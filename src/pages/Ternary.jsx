import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal.jsx'
import CompositionTriangle from '../components/CompositionTriangle.jsx'
import LiquidusProjection from '../components/LiquidusProjection.jsx'

export default function Ternary() {
  return (
    <main className="page wrap prose">
      <Reveal className="page-head">
        <p className="eyebrow">Chapter 04</p>
        <h1>Ternary diagrams</h1>
        <p className="lead">Three components need two composition axes — so the base becomes a triangle and the full diagram becomes a three-dimensional solid. We read it through slices.</p>
      </Reveal>

      <Reveal as="section">
        <h2>The composition triangle</h2>
        <p>Each corner of an equilateral triangle is 100% of one component; each edge is a binary system. A point inside fixes all three amounts at once — and because they must sum to 100%, specifying two gives the third. To read a component, measure the distance from the side <em>opposite</em> its vertex.</p>
        <CompositionTriangle />
      </Reveal>

      <Reveal as="section">
        <h2>Four ways to slice the solid</h2>
        <p>The full ternary diagram lives in a triangular prism: composition on the base, temperature going up. Since we can’t draw in 4D, we take sections:</p>
        <div className="grid cols-2">
          <div className="card"><span className="kicker">Isothermal section</span><h3>A horizontal cut</h3>
            <p>Fix the temperature and slice. You see phase fields on the triangle: single-phase regions, two-phase regions crossed by <strong>tie-lines</strong>, and three-phase <strong>tie-triangles</strong>.</p></div>
          <div className="card"><span className="kicker">Isopleth</span><h3>A vertical cut</h3>
            <p>Fix a composition path and plot temperature vs. composition along it — it looks like a binary diagram, but tie-lines generally do <em>not</em> lie in the section plane, so you can’t apply the lever rule directly.</p></div>
          <div className="card"><span className="kicker">Liquidus projection</span><h3>Shadow from above</h3>
            <p>Project the liquidus surface straight down. You get primary-phase fields, <strong>univariant (cotectic) lines</strong> and temperature contours — a contour map of the freezing surface.</p></div>
          <div className="card"><span className="kicker">Lever rule, extended</span><h3>Lines and triangles</h3>
            <p>In a two-phase field the lever rule works along the tie-line. In a three-phase tie-triangle, each phase fraction is the <strong>area</strong> of the opposite sub-triangle over the whole.</p></div>
        </div>
      </Reveal>

      <Reveal as="section">
        <h2>Lever rule in a tie-triangle</h2>
        <p>When an alloy P sits inside a three-phase triangle with corners α, β, γ, the amount of each phase is the area of the sub-triangle <em>opposite</em> that corner, divided by the total area:</p>
        <div className="eq eq-block">F<sub>α</sub> = area(Pβγ)/area(αβγ) &nbsp; F<sub>β</sub> = area(Pαγ)/area(αβγ) &nbsp; F<sub>γ</sub> = area(Pαβ)/area(αβγ)</div>
      </Reveal>

      <Reveal as="section">
        <h2>Reading the liquidus projection</h2>
        <p>This is the top-down view of the very same surface you’ll rotate in the next chapter. The primary-phase fields, the cotectic valleys and the ternary eutectic E are all here — flattened onto the triangle.</p>
        <LiquidusProjection />
      </Reveal>

      <Reveal as="section" className="card link" style={{ marginTop: 20 }}>
        <Link to="/ternary-eutectic" style={{ display: 'block' }}>
          <span className="kicker">Chapter 05</span>
          <h3>See it in three dimensions →</h3>
          <p>Lift the projection back into 3D and explore the ternary eutectic liquidus surface you can rotate and slice.</p>
        </Link>
      </Reveal>
    </main>
  )
}
