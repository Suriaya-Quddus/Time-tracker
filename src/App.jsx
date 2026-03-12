import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom'
import Tasks from './pages/Tasks'
import Analyze from './pages/Analyze'
import Info from './pages/Info'
import Settings from './pages/Settings'
import ErrorBoundary from './components/ErrorBoundary'
import { fetchOptions } from './api/client'
import './App.css'

function Navigation() {
  const location = useLocation()
  const isActive = (path) => location.pathname === path

  return (
    <nav className="navbar" aria-label="Main navigation">
      <div className="nav-container">
        <h1 className="nav-title">Time Tracker</h1>
        <div className="nav-links">
          <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`} aria-current={isActive('/') ? 'page' : undefined}>Tasks</Link>
          <Link to="/analyze" className={`nav-link ${isActive('/analyze') ? 'active' : ''}`} aria-current={isActive('/analyze') ? 'page' : undefined}>Analyze</Link>
          <Link to="/settings" className={`nav-link ${isActive('/settings') ? 'active' : ''}`} aria-current={isActive('/settings') ? 'page' : undefined}>Settings</Link>
          <Link to="/info" className={`nav-link ${isActive('/info') ? 'active' : ''}`} aria-current={isActive('/info') ? 'page' : undefined}>Info</Link>
        </div>
      </div>
    </nav>
  )
}

function App() {
  const [theme, setTheme] = useState('light')
  const [alternativeMode, setAlternativeMode] = useState(false)

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const options = await fetchOptions()
        const loadedTheme = options.theme || 'light'
        setTheme(loadedTheme)
        setAlternativeMode(options.alternative === 1)
        document.documentElement.setAttribute('data-theme', loadedTheme)
      } catch (err) {
        console.error('Error loading settings:', err)
        document.documentElement.setAttribute('data-theme', 'light')
      }
    }
    loadSettings()

    const handleAlternativeModeChange = (event) => setAlternativeMode(event.detail)
    window.addEventListener('alternativeModeChanged', handleAlternativeModeChange)
    return () => window.removeEventListener('alternativeModeChanged', handleAlternativeModeChange)
  }, [])

  return (
    <ErrorBoundary>
      <Router>
        <div className="app">
          <Navigation />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Tasks alternativeMode={alternativeMode} />} />
              <Route path="/analyze" element={<Analyze />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/info" element={<Info />} />
            </Routes>
          </main>
        </div>
      </Router>
    </ErrorBoundary>
  )
}

export default App
