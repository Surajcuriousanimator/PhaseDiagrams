import { useState, useEffect } from 'react'
import { Routes, Route, NavLink, Link, useLocation } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Fundamentals from './pages/Fundamentals.jsx'
import Reading from './pages/Reading.jsx'
import Binary from './pages/Binary.jsx'
import Ternary from './pages/Ternary.jsx'
import TernaryEutectic from './pages/TernaryEutectic.jsx'
import CeramicSystem from './pages/CeramicSystem.jsx'
import IronCarbon from './pages/IronCarbon.jsx'
import Quiz from './pages/Quiz.jsx'

const NAV = [
  ['/fundamentals', 'Fundamentals'],
  ['/reading', 'Reading'],
  ['/binary', 'Binary'],
  ['/ternary', 'Ternary'],
  ['/ternary-eutectic', 'Eutectic'],
  ['/ceramics/mas', 'Ceramics'],
  ['/iron-carbon', 'Fe–C'],
  ['/quiz', 'Quiz'],
]

function useTheme() {
  const [theme, setTheme] = useState(() =>
    localStorage.getItem('pd-theme') ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('pd-theme', theme)
  }, [theme])
  return [theme, () => setTheme(t => (t === 'dark' ? 'light' : 'dark'))]
}

function Nav() {
  const [theme, toggle] = useTheme()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => { setOpen(false) }, [loc])
  return (
    <nav className="nav">
      <div className="wrap">
        <Link to="/" className="brand"><img src="favicon.svg" alt="" width="22" height="22" />Phase Diagrams Lab</Link>
        <div className={`nav-links ${open ? 'open' : ''}`}>
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>{label}</NavLink>
          ))}
        </div>
        <button className="theme-btn" onClick={toggle} aria-label="Toggle theme">
          {theme === 'dark' ? '☀' : '☾'}
        </button>
        <button className="menu-btn" onClick={() => setOpen(o => !o)} aria-label="Menu">☰</button>
      </div>
    </nav>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap" style={{ flexDirection: 'column', gap: 8 }}>
        <span style={{ color: 'var(--text-soft)', fontWeight: 500 }}>
          Developed by the Department of Ceramic Technology, Anna University Chennai — ACT Campus
        </span>
        <span>Professor: Manisha Vidyavathy · Professor: Reena Sarathy · Student: Suraj</span>
      </div>
    </footer>
  )
}

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <>
      <Nav />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/fundamentals" element={<Fundamentals />} />
        <Route path="/reading" element={<Reading />} />
        <Route path="/binary" element={<Binary />} />
        <Route path="/ternary" element={<Ternary />} />
        <Route path="/ternary-eutectic" element={<TernaryEutectic />} />
        <Route path="/ceramics/:id" element={<CeramicSystem />} />
        <Route path="/iron-carbon" element={<IronCarbon />} />
        <Route path="/quiz" element={<Quiz />} />
      </Routes>
      <Footer />
    </>
  )
}
