import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import IssuerPage from './components/IssuerPage'
import VerifierPage from './components/VerifierPage'
import './App.css'

function App() {
  return (
    <Router>
      <div className="app">
        <nav className="navbar">
          <div className="nav-container">
            <h1 className="nav-title">🔐 Kube Credential</h1>
            <div className="nav-links">
              <Link to="/" className="nav-link">Issue Credential</Link>
              <Link to="/verify" className="nav-link">Verify Credential</Link>
            </div>
          </div>
        </nav>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<IssuerPage />} />
            <Route path="/verify" element={<VerifierPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App
